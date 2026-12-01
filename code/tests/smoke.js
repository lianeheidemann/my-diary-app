#!/usr/bin/env node
/* Teste de telas: abre cada rota em celular (390px) e computador (1280px),
   nos dois idiomas e nos dois temas. Falha se houver erro de JavaScript,
   arquivo que não carregou ou rolagem horizontal.
   Uso (dentro de code/): npm test   ou   node tests/smoke.js */
const path = require('path');
const { chromium } = require('playwright');

const INDEX = 'file://' + path.join(__dirname, '..', 'index.html');
const ROUTES = ['inicio', 'configuracoes', 'novo', 'novo/demo-1', 'registro/demo-1', 'registro/nao-existe', 'diario', 'visualizacao', 'notas', 'calendario', 'tags', 'favoritos'];
const VIEWPORTS = [{ width: 390, height: 844 }, { width: 1280, height: 800 }];
const LANGS = ['en', 'pt'];
const THEMES = ['dark', 'light'];

(async () => {
  const browser = await chromium.launch();
  const failures = [];
  let checked = 0;
  for (const viewport of VIEWPORTS) for (const lang of LANGS) for (const theme of THEMES) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const label = `${viewport.width}px ${lang} ${theme}`;
    page.on('pageerror', e => failures.push(`${label}: erro de JS: ${e.message}`));
    page.on('requestfailed', r => failures.push(`${label}: não carregou ${r.url()}`));
    await page.goto(INDEX);
    await page.evaluate(([l, th]) => { localStorage.setItem('idioma', l); localStorage.setItem('tema', th); }, [lang, theme]);
    for (const route of ROUTES) {
      await page.goto(`${INDEX}#${route}`);
      await page.reload();
      await page.waitForSelector('.topbar');
      const r = await page.evaluate(() => ({
        title: document.querySelector('.page-title')?.textContent.trim() || '',
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        theme: document.documentElement.dataset.theme,
        lang: document.documentElement.lang,
      }));
      checked++;
      if (!r.title) failures.push(`${label} #${route}: tela sem título (não renderizou)`);
      if (r.overflow) failures.push(`${label} #${route}: rolagem horizontal`);
      if (r.theme !== theme) failures.push(`${label} #${route}: tema "${r.theme}" em vez de "${theme}"`);
      if (!r.lang.startsWith(lang)) failures.push(`${label} #${route}: idioma "${r.lang}" em vez de "${lang}"`);
    }
    await context.close();
  }
  // Fluxo completo de um registro: criar, ver, editar, favoritar, excluir.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`fluxo: erro de JS: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('fluxo: ' + msg); };
    const texts = sel => page.$$eval(sel, els => els.map(e => e.textContent.trim()));
    await page.goto(`${INDEX}#novo`);
    await page.waitForSelector('#save');
    // salvar vazio mostra erro e não sai da tela
    await page.click('#save');
    expect(await page.isVisible('#f-erro'), 'salvar sem texto deveria mostrar erro');
    await page.fill('#f-titulo', 'Teste <b>sem HTML</b>');
    await page.fill('#f-texto', 'Primeira linha\nSegunda linha');
    await page.fill('#f-data', '2026-12-02');
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#inicio');
    await page.waitForSelector('.entry');
    expect((await texts('.entry-info strong'))[0] === 'Teste <b>sem HTML</b>', 'novo registro deveria aparecer primeiro no Início, como texto (não HTML)');
    expect(await page.isVisible('.toast'), 'deveria mostrar o aviso "salvo"');
    // ver
    await page.click('.entry >> nth=0');
    await page.waitForSelector('.entry-view');
    expect((await texts('.entry-view-body'))[0] === 'Primeira linha\nSegunda linha', 'texto do registro deveria aparecer completo');
    // editar
    await page.click('a[href^="#novo/"] >> nth=0');
    await page.waitForSelector('#entry-form[data-id]');
    await page.fill('#f-titulo', 'Título editado');
    await page.click('#save');
    await page.waitForSelector('.entry-view');
    expect((await texts('.entry-view-title'))[0] === 'Título editado', 'edição deveria aparecer na tela do registro');
    // favoritar
    await page.click('#fav');
    await page.goto(`${INDEX}#favoritos`);
    await page.waitForSelector('.entry');
    expect((await texts('.entry-info strong')).includes('Título editado'), 'favoritado deveria aparecer em Favoritos');
    // excluir (cancelar e depois confirmar)
    await page.click('.entry:has-text("Título editado")');
    await page.waitForSelector('#delete');
    await page.click('#delete');
    await page.click('[data-answer="no"]');
    expect(await page.isVisible('.entry-view'), 'cancelar não deveria excluir');
    await page.click('#delete');
    await page.click('[data-answer="yes"]');
    await page.waitForFunction(() => location.hash === '#notas');
    await page.waitForSelector('.entries');
    expect(!(await texts('.entry-info strong')).includes('Título editado'), 'registro excluído não deveria aparecer em Notas');
    // estado vazio
    await page.evaluate(async () => { for (const e of await store.listEntries()) await store.deleteEntry(e.id); });
    await page.goto(`${INDEX}#inicio`);
    await page.reload();
    await page.waitForSelector('.topbar');
    expect(await page.isVisible('.simple-empty'), 'sem registros deveria mostrar o estado vazio');
    await context.close();
  }

  // Backup: exportar (download), importar com confirmação, arquivo inválido.
  {
    const context = await browser.newContext({ acceptDownloads: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`backup: erro de JS: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('backup: ' + msg); };
    await page.goto(`${INDEX}#configuracoes`);
    await page.waitForSelector('#backup-export');
    await page.evaluate(() => store.saveEntry({ date: '2026-12-09', title: 'No backup', body: 'texto' }));
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#backup-export')]);
    const backup = JSON.parse(require('fs').readFileSync(await download.path(), 'utf8'));
    expect(/^my-diary-backup-\d{4}-\d{2}-\d{2}\.json$/.test(download.suggestedFilename()), 'nome do arquivo de backup');
    expect(backup.app === 'my-diary' && backup.data.entries.some(e => e.title === 'No backup'), 'backup deveria conter os registros');
    // apaga tudo e importa de volta
    await page.evaluate(async () => { for (const e of await store.listEntries()) await store.deleteEntry(e.id); });
    await page.setInputFiles('#backup-file', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
    await page.waitForSelector('.dialog');
    expect((await page.textContent('.dialog')).includes('6'), 'confirmação deveria mostrar o resumo do backup');
    await page.click('[data-answer="yes"]');
    await page.waitForFunction(async () => (await store.listEntries()).some(e => e.title === 'No backup'));
    checked++;
    // arquivo inválido: avisa e não muda nada
    await page.setInputFiles('#backup-file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
    await page.waitForSelector('.toast');
    expect(!(await page.isVisible('.dialog')), 'arquivo inválido não deveria pedir confirmação');
    expect((await page.evaluate(async () => (await store.listEntries()).length)) === 6, 'arquivo inválido não deveria mudar os dados');
    expect((await page.evaluate(() => store.storageKind())) === 'indexedDB', 'no navegador o store deveria usar IndexedDB');
    await context.close();
  }

  // Migração: dados antigos do localStorage passam para o IndexedDB.
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${INDEX}#configuracoes`);
    await page.evaluate(() => localStorage.setItem('diario.dados', JSON.stringify({ schemaVersion: 1, entries: [{ id: 'old', date: '2025-01-01', title: 'Antigo', body: 'x', tags: [] }], tags: [], settings: {} })));
    await page.goto(`${INDEX}#notas`);
    await page.reload();
    await page.waitForSelector('.entry');
    const r = await page.evaluate(async () => ({ titles: [...document.querySelectorAll('.entry-info strong')].map(e => e.textContent), kind: await store.storageKind(), old: localStorage.getItem('diario.dados') }));
    checked++;
    if (r.titles.join() !== 'Antigo' || r.kind !== 'indexedDB' || r.old !== null) failures.push('migração localStorage → IndexedDB: ' + JSON.stringify(r));
    await context.close();
  }

  // Fotos: anexar (reduzida para 1600px), miniatura, persistir, ampliar, apagar com o registro.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`fotos: erro de JS: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('fotos: ' + msg); };
    await page.goto(`${INDEX}#novo`);
    await page.waitForSelector('#pick-image');
    const png = Buffer.from(await page.evaluate(() => {
      const c = Object.assign(document.createElement('canvas'), { width: 2400, height: 1200 });
      const g = c.getContext('2d'); g.fillStyle = '#c42a70'; g.fillRect(0, 0, 2400, 1200);
      return c.toDataURL('image/png').split(',')[1];
    }), 'base64');
    await page.setInputFiles('#pick-image', { name: 'foto.png', mimeType: 'image/png', buffer: png });
    await page.waitForSelector('#f-fotos img[src^="data:image/jpeg"]');
    const size = await page.evaluate(() => { const i = document.querySelector('#f-fotos img'); return [i.naturalWidth, i.naturalHeight]; });
    expect(size[0] === 1600 && size[1] === 800, `foto deveria ser reduzida para 1600×800, ficou ${size}`);
    await page.click('#save');                                     // só foto, sem texto: permitido
    await page.waitForFunction(() => location.hash === '#inicio');
    await page.waitForSelector('.entry .entry-photos');
    expect(true, 'cartão deveria indicar a foto');
    await page.click('.entry >> nth=0');
    await page.waitForSelector('#r-fotos img[src^="data:"]');
    await page.reload();
    await page.waitForSelector('#r-fotos img[src^="data:"]');
    expect(true, 'foto deveria continuar depois de recarregar');
    await page.click('#r-fotos [data-photo]');
    expect(await page.isVisible('.lightbox img'), 'tocar na miniatura deveria ampliar a foto');
    await page.click('.lightbox');
    const imgId = await page.getAttribute('#r-fotos img', 'data-img');
    await page.click('#delete');
    await page.click('[data-answer="yes"]');
    await page.waitForFunction(() => location.hash === '#notas');
    expect((await page.evaluate(id => store.getImage(id), imgId)) == null, 'excluir o registro deveria apagar a foto');
    await context.close();
  }

  // Datas reais: o calendário e a tela inicial seguem a data do aparelho.
  const DATE_CASES = [
    // [data simulada, idioma, mês esperado, células do mês, coluna do dia 1 (0 = segunda)]
    ['2026-08-15T10:00:00', 'pt', 'Agosto de 2026', 42, 5],
    ['2027-01-01T09:00:00', 'en', 'January 2027', 35, 4],
    ['2028-02-29T12:00:00', 'pt', 'Fevereiro de 2028', 35, 1],
  ];
  for (const [iso, lang, month, cells, first] of DATE_CASES) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date(iso));
    await page.goto(INDEX);
    await page.evaluate(l => localStorage.setItem('idioma', l), lang);
    await page.goto(`${INDEX}#calendario`);
    await page.reload();
    const cal = await page.evaluate(() => {
      const spans = [...document.querySelectorAll('.calendar-grid span')].slice(7);
      return {
        month: document.querySelector('.calendar-month').textContent,
        cells: spans.length,
        first: spans.findIndex(x => x.textContent === '1'),
        today: document.querySelector('.calendar-grid .today')?.textContent,
      };
    });
    checked++;
    const day = String(new Date(iso).getDate());
    const expect = { month, cells, first, today: day };
    if (JSON.stringify(cal) !== JSON.stringify(expect)) failures.push(`calendário em ${iso.slice(0, 10)}: ${JSON.stringify(cal)} ≠ ${JSON.stringify(expect)}`);
    await context.close();
  }

  await browser.close();
  if (failures.length) {
    console.error(failures.join('\n'));
    console.error(`\n${failures.length} problema(s) em ${checked} telas.`);
    process.exit(1);
  }
  console.log(`OK: ${checked} verificações sem erros (${ROUTES.length} rotas × 2 tamanhos × 2 idiomas × 2 temas + fluxo de registro + backup + migração + fotos + calendário em 3 datas).`);
})().catch(e => { console.error(e); process.exit(1); });
