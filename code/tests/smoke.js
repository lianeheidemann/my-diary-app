#!/usr/bin/env node
/* Teste de telas: abre cada rota em celular (390px) e computador (1280px),
   nos dois idiomas e nos dois temas. Falha se houver erro de JavaScript,
   arquivo que não carregou ou rolagem horizontal.
   Uso (dentro de code/): npm test   ou   node tests/smoke.js */
const path = require('path');
const { chromium } = require('playwright');

const INDEX = 'file://' + path.join(__dirname, '..', 'index.html');
const ROUTES = ['inicio', 'novo', 'diario', 'visualizacao', 'notas', 'calendario', 'tags', 'favoritos'];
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
  await browser.close();
  if (failures.length) {
    console.error(failures.join('\n'));
    console.error(`\n${failures.length} problema(s) em ${checked} telas.`);
    process.exit(1);
  }
  console.log(`OK: ${checked} telas abertas sem erros (${ROUTES.length} rotas × 2 tamanhos × 2 idiomas × 2 temas).`);
})().catch(e => { console.error(e); process.exit(1); });
