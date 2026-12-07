#!/usr/bin/env node
/* Screen test: opens every route on phone (390px) and desktop (1280px),
   in both languages and both themes. Fails on a JavaScript error,
   a file that did not load or horizontal scrolling.
   Usage (inside code/): npm test   or   node tests/smoke.js */
const path = require('path');
const { chromium } = require('playwright');

const INDEX = 'file://' + path.join(__dirname, '..', 'index.html');
const ROUTES = ['home', 'settings', 'new', 'new/demo-1', 'page/demo-1', 'page/does-not-exist', 'diary', 'diary/demo-3', 'view', 'pages', 'calendar', 'calendar/2026-11-28', 'tags', 'tags/tag-ideas', 'favorites', 'search', 'search/ideas'];
const VIEWPORTS = [{ width: 390, height: 844 }, { width: 1280, height: 800 }];
const LANGS = ['en', 'pt'];
const THEMES = ['dark', 'light'];

/* Accessibility checks run in the page on every route: every visible control has
   an accessible name, images have alt, and text reaches WCAG AA contrast (4.5:1,
   3:1 for large text) on solid backgrounds; primary buttons are checked against
   both ends of their gradient. Returns a list of problems. */
function a11yAudit() {
  const out = [];
  const vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !el.closest('[hidden],[aria-hidden=true]'); };
  const desc = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '');
  const name = el => (el.getAttribute('aria-label') || (el.getAttribute('aria-labelledby') || '').split(' ').map(i => document.getElementById(i)?.textContent || '').join('')
    || el.textContent || el.title || (el.labels ? [...el.labels].map(l => l.textContent).join('') : '') || el.placeholder || '').trim();
  for (const el of document.querySelectorAll('button,a[href],[role=button],[role=switch],[role=radio],input,select,textarea,[contenteditable=true]'))
    if (vis(el) && el.type !== 'hidden' && el.type !== 'file' && !name(el)) out.push('control without an accessible name: ' + desc(el));
  for (const el of document.querySelectorAll('img')) if (vis(el) && !el.hasAttribute('alt')) out.push('image without alt: ' + desc(el));
  const rgba = c => { const m = c.match(/[\d.]+/g).map(Number); return c.startsWith('color(') ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; const [r, g, b] = rgba(c); return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; if (rgba(s.backgroundColor)[3] > .9) return s.backgroundColor; } return getComputedStyle(document.body).backgroundColor; };
  const seen = new Set(), walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    if (!walker.currentNode.textContent.trim() || !el || seen.has(el) || !vis(el)) continue;
    seen.add(el);
    const s = getComputedStyle(el), bg = bgOf(el);
    if (!bg || +s.opacity < 1 || rgba(s.color)[3] < .9) continue;
    const size = parseFloat(s.fontSize), need = (size >= 24 || (+s.fontWeight >= 700 && size >= 18.66)) ? 3 : 4.5, r = ratio(s.color, bg);
    if (r < need) out.push(`contrast ${r.toFixed(2)} < ${need}: ${desc(el)} "${walker.currentNode.textContent.trim().slice(0, 20)}"`);
  }
  const probe = document.body.appendChild(document.createElement('i'));
  for (const el of document.querySelectorAll('.primary,.btn-primary,.new-banner')) {
    if (!vis(el)) continue;
    for (const c of ['var(--accent)', 'color-mix(in srgb, var(--accent) 75%, var(--accent-2))']) {
      probe.style.color = c;
      const r = ratio(getComputedStyle(el).color, getComputedStyle(probe).color);
      if (r < 4.5) out.push(`primary button contrast ${r.toFixed(2)} < 4.5: ${desc(el)}`);
    }
  }
  probe.remove();
  return out;
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });   // a fake microphone for the voice test
  const failures = [];
  let checked = 0;
  for (const viewport of VIEWPORTS) for (const lang of LANGS) for (const theme of THEMES) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const label = `${viewport.width}px ${lang} ${theme}`;
    page.on('pageerror', e => failures.push(`${label}: JS error: ${e.message}`));
    page.on('requestfailed', r => failures.push(`${label}: failed to load ${r.url()}`));
    await page.goto(INDEX);
    await page.evaluate(([l, th]) => { localStorage.setItem('lang', l); localStorage.setItem('theme', th); }, [lang, theme]);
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
      if (!r.title) failures.push(`${label} #${route}: screen without a title (did not render)`);
      if (r.overflow) failures.push(`${label} #${route}: horizontal scrolling`);
      if (r.theme !== theme) failures.push(`${label} #${route}: theme "${r.theme}" instead of "${theme}"`);
      if (!r.lang.startsWith(lang)) failures.push(`${label} #${route}: language "${r.lang}" instead of "${lang}"`);
      for (const problem of await page.evaluate(a11yAudit)) failures.push(`${label} #${route}: ${problem}`);
      if (route === 'home' || route === 'pages') {
        checked++;
        const hasSearch = !!(await page.$('.topbar a[href="#search"]'));
        if (hasSearch !== (route === 'pages')) failures.push(`${label} #${route}: search button ${hasSearch ? 'should not be' : 'missing'} in the header`);
      }
      checked++;
      const current = await page.$$eval('[data-nav][aria-current=page]', els => els.length);
      if (route.split('/')[0] in { home: 1, pages: 1, diary: 1, calendar: 1, tags: 1, favorites: 1 } && !current) failures.push(`${label} #${route}: no menu item marked aria-current`);
    }
    await context.close();
  }
  // Full page flow: create, view, edit, favorite, delete.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`flow: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('flow: ' + msg); };
    const texts = sel => page.$$eval(sel, els => els.map(e => e.textContent.trim()));
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#save');
    // saving empty shows an error and stays on the screen
    await page.click('#save');
    expect(await page.isVisible('#f-error'), 'saving without text should show an error');
    await page.fill('#f-title', 'Test <b>no HTML</b>');
    await page.click('#f-body');
    await page.keyboard.type('First line');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Second line');
    await page.fill('#f-date', '2026-12-02');
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    await page.waitForSelector('.page');
    expect((await texts('.page-info strong'))[0] === 'Test <b>no HTML</b>', 'new page should appear first on Home, as text (not HTML)');
    expect(await page.isVisible('.toast'), 'should show the "saved" notice');
    // view
    await page.click('.page >> nth=0');
    await page.waitForSelector('.page-view');
    expect((await page.innerText('.page-view-body')) === 'First line\nSecond line', 'page text should appear in full, line by line');
    // edit
    await page.click('a[href^="#new/"] >> nth=0');
    await page.waitForSelector('#page-form[data-id]');
    await page.fill('#f-title', 'Edited title');
    await page.click('#save');
    await page.waitForSelector('.page-view');
    expect((await texts('.page-view-title'))[0] === 'Edited title', 'the edit should appear on the page screen');
    // favorite
    await page.click('#fav');
    await page.goto(`${INDEX}#favorites`);
    await page.waitForSelector('.page');
    expect((await texts('.page-info strong')).includes('Edited title'), 'favorited page should appear in Favorites');
    // delete (cancel, then confirm)
    await page.click('.page:has-text("Edited title")');
    await page.waitForSelector('#delete');
    await page.click('#delete');
    await page.click('[data-answer="no"]');
    expect(await page.isVisible('.page-view'), 'cancelling should not delete');
    await page.click('#delete');
    await page.click('[data-answer="yes"]');
    await page.waitForFunction(() => location.hash === '#pages');
    await page.waitForSelector('.pages');
    expect(!(await texts('.page-info strong')).includes('Edited title'), 'deleted page should not appear in Pages');
    // empty state
    await page.evaluate(async () => { for (const e of await store.listPages()) await store.deletePage(e.id); });
    await page.goto(`${INDEX}#home`);
    await page.reload();
    await page.waitForSelector('.topbar');
    expect(await page.isVisible('.simple-empty'), 'no pages should show the empty state');
    await context.close();
  }

  // Backup: export (download), import with confirmation, invalid file.
  {
    const context = await browser.newContext({ acceptDownloads: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`backup: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('backup: ' + msg); };
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#backup-export');
    await page.evaluate(() => store.savePage({ date: '2026-12-09', title: 'No backup', body: 'text' }));
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#backup-export')]);
    const backup = JSON.parse(require('fs').readFileSync(await download.path(), 'utf8'));
    expect(/^my-diary-backup-\d{4}-\d{2}-\d{2}\.json$/.test(download.suggestedFilename()), 'backup file name');
    expect(backup.app === 'my-diary' && backup.data.pages.some(e => e.title === 'No backup'), 'backup should contain the pages');
    // delete everything and import it back
    await page.evaluate(async () => { for (const e of await store.listPages()) await store.deletePage(e.id); });
    await page.setInputFiles('#backup-file', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
    await page.waitForSelector('.dialog');
    expect((await page.textContent('.dialog')).includes('6'), 'confirmation should show the backup summary');
    await page.click('[data-answer="yes"]');
    await page.waitForFunction(async () => (await store.listPages()).some(e => e.title === 'No backup'));
    checked++;
    // invalid file: warns and changes nothing
    await page.setInputFiles('#backup-file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
    await page.waitForSelector('.toast');
    expect(!(await page.isVisible('.dialog')), 'an invalid file should not ask for confirmation');
    expect((await page.evaluate(async () => (await store.listPages()).length)) === 6, 'an invalid file should not change the data');
    expect((await page.evaluate(() => store.storageKind())) === 'indexedDB', 'in the browser the store should use IndexedDB');
    await context.close();
  }

  // Migration: old localStorage data moves to IndexedDB.
  {
    const context = await browser.newContext();
    // the old data must be there before any page script opens the store (every screen reads it)
    await context.addInitScript(() => {
      if (location.protocol !== 'file:' || sessionStorage.getItem('test.seeded')) return;
      sessionStorage.setItem('test.seeded', '1');
      localStorage.setItem('diario.dados', JSON.stringify({ schemaVersion: 1, entries: [{ id: 'old', date: '2025-01-01', title: 'Old', body: 'x', tags: [] }], tags: [], settings: {} }));
    });
    const page = await context.newPage();
    await page.goto(`${INDEX}#pages`);
    await page.waitForSelector('.page');
    const r = await page.evaluate(async () => ({ titles: [...document.querySelectorAll('.page-info strong')].map(e => e.textContent), kind: await store.storageKind(), old: localStorage.getItem('diario.dados') }));
    checked++;
    if (r.titles.join() !== 'Old' || r.kind !== 'indexedDB' || r.old !== null) failures.push('localStorage → IndexedDB migration: ' + JSON.stringify(r));
    await context.close();
  }

  // Photos in the text: inserted at the cursor (resized to 1600px), kept after saving, enlarge, removed photos are deleted,
  // deleting the page deletes them; only ids of our own photos survive the sanitizer.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`photos: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('photos: ' + msg); };
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#pick-image');
    const png = Buffer.from(await page.evaluate(() => {
      const c = Object.assign(document.createElement('canvas'), { width: 2400, height: 1200 });
      const g = c.getContext('2d'); g.fillStyle = '#c42a70'; g.fillRect(0, 0, 2400, 1200);
      return c.toDataURL('image/png').split(',')[1];
    }), 'base64');
    // Type two lines, put the cursor at the end of the first one, then pick two photos at once.
    await page.click('#f-body');
    await page.keyboard.type('Before the photo');
    await page.keyboard.press('Enter');
    await page.keyboard.type('After the photo');
    await page.evaluate(() => {
      const first = document.querySelector('#f-body').firstChild;
      const node = first.nodeType === 3 ? first : first.firstChild;
      const r = document.createRange(); r.setStart(node, node.length); r.collapse(true);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      document.querySelector('#f-body').dispatchEvent(new Event('keyup'));
    });
    await page.setInputFiles('#pick-image', [{ name: 'a.png', mimeType: 'image/png', buffer: png }, { name: 'b.png', mimeType: 'image/png', buffer: png }]);
    await page.waitForFunction(() => document.querySelectorAll('#f-body img[data-img][src^="data:image/jpeg"]').length === 2);
    expect(true, 'two photos picked at once are both placed in the text');
    const order = await page.evaluate(() => {
      const t = document.querySelector('#f-body').innerText; const html = document.querySelector('#f-body').innerHTML;
      return [t.indexOf('Before the photo'), html.indexOf('<img'), html.indexOf('After the photo')];
    });
    expect(order[0] === 0 && order[1] > 0 && order[1] < order[2], `photos go where the cursor is (between the lines), got ${order}`);
    await page.waitForFunction(() => [...document.querySelectorAll('#f-body img')].every(i => i.complete && i.naturalWidth > 0));
    const size = await page.evaluate(() => { const i = document.querySelector('#f-body img'); return [i.naturalWidth, i.naturalHeight]; });
    expect(size[0] === 1600 && size[1] === 800, `photo should be resized to 1600×800, got ${size}`);
    const removedId = await page.evaluate(() => { const i = document.querySelectorAll('#f-body img')[1]; const id = i.dataset.img; i.remove(); return id; });
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    await page.waitForSelector('.page .page-photos');
    expect(true, 'card should show the photo indicator');
    const saved = await page.evaluate(async () => (await store.listPages())[0].body);
    expect(/<img data-img="img-[a-z0-9-]+" alt="">/.test(saved) && !saved.includes('src='), `saved HTML keeps only the photo id, got ${saved.slice(0, 120)}`);
    expect((await page.evaluate(id => store.getImage(id), removedId)) == null, 'a photo removed from the text is deleted when saving');
    await page.click('.page >> nth=0');
    await page.waitForSelector('.page-view-body img[data-img][src^="data:"]');
    await page.reload();
    await page.waitForSelector('.page-view-body img[data-img][src^="data:"]');
    expect(true, 'photo in the text is still there after reloading');
    await page.click('.page-view-body img');
    expect(await page.isVisible('.lightbox img'), 'tapping the photo should enlarge it');
    await page.click('.lightbox');
    const imgId = await page.getAttribute('.page-view-body img', 'data-img');
    const exported = await page.evaluate(async id => !!(await store.exportAll()).images[id], imgId);
    expect(exported, 'the backup includes photos placed in the text');
    await page.goto(`${INDEX}#diary/${await page.evaluate(async () => (await store.listPages())[0].id)}`);
    await page.waitForSelector('.book-copy img[data-img][src^="data:"]');
    expect(true, 'the book shows photos placed in the text');
    const clean = await page.evaluate(() => sanitizeHtml('<p>a<img src="https://x.test/a.png"><img data-img="img-abc-123" src="data:x" onerror="alert(1)"><img data-img="../evil"></p>'));
    expect(clean === '<p>a<img data-img="img-abc-123" alt=""></p>', `sanitizer keeps only our photo ids, got ${clean}`);
    await page.goto(`${INDEX}#page/${await page.evaluate(async () => (await store.listPages())[0].id)}`);
    await page.waitForSelector('#delete');
    await page.click('#delete');
    await page.click('[data-answer="yes"]');
    await page.waitForFunction(() => location.hash === '#pages');
    expect((await page.evaluate(id => store.getImage(id), imgId)) == null, 'deleting the page should delete its photos');
    await context.close();
  }

  // The 5 samples show the formatting (both languages): checklist, numbered list, alignment, backgrounds, text size,
  // highlighter, text color, sub-items and a link.
  for (const lang of ['en', 'pt']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`samples: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push(`samples ${lang}: ` + msg); };
    await page.goto(INDEX);
    await page.evaluate(l => localStorage.setItem('lang', l), lang);
    const look = async id => { await page.goto(`${INDEX}#page/${id}`); await page.reload(); await page.waitForSelector('.page-view-body');
      await page.waitForFunction(() => [...document.querySelectorAll('.page-view-body img[data-img]')].every(i => i.complete));
      return page.$eval('.page-view-body', b => ({ cls: b.className, size: b.dataset.size || '', b: b.querySelectorAll('b').length, ul: b.querySelectorAll('ul:not([data-type])').length,
        ol: b.querySelectorAll('ol').length, check: b.querySelectorAll('ul[data-type=checklist] li').length, done: b.querySelectorAll('li[data-checked=true]').length,
        s: b.querySelectorAll('s').length, u: b.querySelectorAll('u').length, center: b.querySelectorAll('[data-align=center]').length, right: b.querySelectorAll('[data-align=right]').length, text: b.textContent.length,
        img: [...b.querySelectorAll('img[data-img]')].filter(i => i.complete && i.naturalWidth > 0).map(i => i.dataset.width || 'large').join(','), hl: b.querySelectorAll('[data-hl]').length, color: b.querySelectorAll('[data-color]').length, sub: b.querySelectorAll('li > ul, ul > ul').length, a: b.querySelectorAll('a[href^="https://"][target=_blank]').length,
        quote: b.querySelectorAll('blockquote').length, hr: b.querySelectorAll('hr').length, box: [...b.querySelectorAll('[data-box]')].map(x => x.dataset.box).join(','),
        fs: b.querySelectorAll('[data-fs]').length, font: b.querySelectorAll('[data-font]').length, indent: b.querySelectorAll('[data-indent]').length })); };
    const d1 = await look('demo-1'); expect(d1.b >= 2 && d1.ul >= 1 && d1.sub === 2 && d1.a === 1 && d1.hl === 1 && d1.color === 1 && d1.text > 100, `demo-1 bold, bullets with sub-items, link, highlighter, color ${JSON.stringify(d1)}`);
    const d2 = await look('demo-2'); expect(d2.check === 5 && d2.done === 2 && d2.u === 1 && d2.cls.includes('nb-lined'), `demo-2 checklist on lined paper ${JSON.stringify(d2)}`);
    const d3 = await look('demo-3'); expect(d3.ol === 1 && d3.s === 1 && d3.cls.includes('nb-lemon'), `demo-3 numbered list ${JSON.stringify(d3)}`);
    const d4 = await look('demo-4'); expect(d4.img === 'medium' && d4.center === 2 && d4.size === '16' && d4.cls.includes('nb-lavender'), `demo-4 centered quote, size 16 ${JSON.stringify(d4)}`);
    for (const id of ['demo-2', 'demo-3', 'demo-4']) { const d = await look(id); expect(d.hl === 1 && d.color >= 1, `${id} uses the highlighter and a color ${JSON.stringify(d)}`); }
    { const d = await look('demo-1'); expect(d.quote === 1 && d.hr === 1 && d.box === 'idea', `demo-1 quote, divider, idea box ${JSON.stringify(d)}`); }
    { const d = await look('demo-2'); expect(d.fs === 1 && d.box === 'reminder', `demo-2 large title, reminder box ${JSON.stringify(d)}`); }
    { const d = await look('demo-3'); expect(d.indent === 1 && d.font === 1 && d.fs === 1, `demo-3 indented small typewriter note ${JSON.stringify(d)}`); }
    { const d = await look('demo-4'); expect(d.quote === 1 && d.font === 1 && d.box === 'gratitude', `demo-4 handwritten quote, gratitude box ${JSON.stringify(d)}`); }
    const d5 = await look('demo-5'); expect(d5.check === 3 && d5.done === 3 && d5.right === 1 && d5.cls.includes('nb-mint') && d5.sub === 1 && d5.hl === 1 && d5.color === 1 && d5.img === 'small' && d5.hr === 1 && d5.font === 1, `demo-5 checklist done, right-aligned ${JSON.stringify(d5)}`);
    await context.close();
  }

  // Book: bookmark ribbon. #diary (no id) opens on the bookmarked page; one bookmark; falls back to the latest.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`bookmark: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('bookmark: ' + msg); };
    const shown = async () => { await page.waitForSelector('.book'); return page.getAttribute('#book-mark', 'data-id'); };
    const openBook = async () => { await page.goto(`${INDEX}#home`); await page.goto(`${INDEX}#diary`); return shown(); };
    expect((await openBook()) === 'demo-1', 'without a bookmark the book opens on the latest page');
    await page.goto(`${INDEX}#diary/demo-3`);
    await page.waitForSelector('#book-mark');
    expect((await page.getAttribute('#book-mark', 'aria-pressed')) === 'false' && (await page.getAttribute('#book-mark', 'aria-label')) === 'Bookmark this page', 'ribbon off, with a name');
    const r = await page.evaluate(() => { const a = document.querySelector('#book-mark').getBoundingClientRect(), b = document.querySelector('.book-date').getBoundingClientRect(); return a.bottom <= b.top || a.right <= b.left || a.left >= b.right; });
    expect(r, 'the ribbon does not cover the date');
    await page.click('#book-mark');
    await page.waitForSelector('.toast');
    expect((await page.getAttribute('#book-mark', 'aria-pressed')) === 'true' && (await page.evaluate(() => store.getSetting('bookmark'))) === 'demo-3', 'tapping marks this page');
    expect((await openBook()) === 'demo-3', 'the book opens on the bookmarked page');
    expect((await page.getAttribute('#book-mark', 'aria-pressed')) === 'true', 'the bookmarked page shows the ribbon on');
    await page.goto(`${INDEX}#diary/demo-2`);
    await page.waitForSelector('#book-mark');
    await page.click('#book-mark');
    await page.waitForFunction(async () => (await store.getSetting('bookmark')) === 'demo-2');
    expect((await openBook()) === 'demo-2', 'marking another page moves the bookmark');
    await page.click('#book-mark');
    await page.waitForFunction(async () => (await store.getSetting('bookmark')) === '');
    expect((await openBook()) === 'demo-1', 'removing the bookmark opens the latest page again');
    await page.evaluate(async () => { await store.setSetting('bookmark', 'demo-4'); await store.deletePage('demo-4'); });
    expect((await openBook()) === 'demo-1', 'a deleted bookmarked page falls back to the latest one');
    await context.close();
  }

  // Book footer: only "Open page", which opens that page.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(`${INDEX}#diary/demo-1`);
    await page.waitForSelector('.book-foot');
    const links = await page.$$eval('.book-foot a, .book-foot button', els => els.map(e => [e.textContent.trim(), e.getAttribute('href')]));
    checked++;
    if (JSON.stringify(links) !== JSON.stringify([['Open page', '#page/demo-1']])) failures.push('book footer: only "Open page" expected, got ' + JSON.stringify(links));
    await context.close();
  }

  // Book: only the page background, no decoration drawn over the text.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('book: ' + msg); };
    await page.goto(`${INDEX}#diary/demo-3`);
    await page.waitForSelector('.book');
    expect((await page.$$('.book-branch')).length === 0, 'the book has no plant drawing');
    await context.close();
  }

  // Older pages with photos attached below the text still show them (thumbnail, enlarge).
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`old photos: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('old photos: ' + msg); };
    await page.goto(`${INDEX}#home`);
    await page.waitForSelector('.page');
    const id = await page.evaluate(async () => {
      const img = await store.saveImage('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');
      return (await store.savePage({ date: '2026-11-10', title: 'Old photo', body: '<p>x</p>', images: [img] })).id;
    });
    await page.goto(`${INDEX}#page/${id}`);
    await page.waitForSelector('#r-photos img[src^="data:"]');
    await page.click('#r-photos [data-photo]');
    expect(await page.isVisible('.lightbox img'), 'attached photo still opens full screen');
    await context.close();
  }

  // Editor: bold, checklist (tap the box), and the HTML sanitizer.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`editor: JS error: ${e.message}`));
    page.on('dialog', d => { failures.push('editor: unexpected dialog ' + d.message()); d.dismiss(); });
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('editor: ' + msg); };
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#f-body');
    await page.keyboard.type('plain ');
    await page.click('[data-cmd="bold"]');
    expect((await page.getAttribute('[data-cmd="bold"]', 'aria-pressed')) === 'true', 'bold button should show it is on');
    await page.keyboard.type('strong');
    await page.click('[data-cmd="bold"]');
    await page.keyboard.press('Enter');
    await page.click('[data-cmd="checklist"]');
    await page.keyboard.type('buy flowers');
    const box = await page.$eval('#f-body ul[data-type="checklist"] > li', li => { const r = li.getBoundingClientRect(); return { x: r.left + 4, y: r.top + r.height / 2 }; });
    await page.mouse.click(box.x, box.y);
    expect((await page.getAttribute('#f-body li', 'data-checked')) === 'true', 'tapping the box should check the item');
    const offset = await page.$eval('#f-body ul[data-type="checklist"] > li', li => {
      const range = document.createRange(); range.selectNodeContents(li.firstChild);
      const text = range.getClientRects()[0], box = getComputedStyle(li, '::before');
      return Math.abs(li.getBoundingClientRect().top + parseFloat(box.top) + parseFloat(box.height) / 2 - (text.top + text.height / 2));
    });
    expect(offset <= 2, `checklist box should be centered on the first line of text (off by ${offset}px)`);
    await page.fill('#f-title', 'Formatted');
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    const saved = await page.evaluate(async () => (await store.listPages()).find(e => e.title === 'Formatted').body);
    expect(/<b>strong<\/b>/.test(saved), `bold should be saved as <b>: ${saved}`);
    expect(/<ul data-type="checklist"><li data-checked="true">buy flowers<\/li><\/ul>/.test(saved), `checked checklist item should be saved: ${saved}`);
    // anything outside the allowlist is dropped, on save and on display
    const id = await page.evaluate(async () => (await store.savePage({ date: '2026-12-08', title: 'Unsafe', body: '<img src=x onerror="window.pwned=1"><b onclick="window.pwned=2">ok</b><script>window.pwned=3</script><a href="javascript:alert(1)">link</a>' })).id);
    await page.goto(`${INDEX}#page/${id}`);
    await page.waitForSelector('.page-view-body b');
    await page.goto(`${INDEX}#diary/${id}`);
    await page.waitForSelector('.book-copy b');
    const r = await page.evaluate(() => ({ pwned: window.pwned, html: document.querySelector('.book-copy').innerHTML }));
    expect(r.pwned === undefined && r.html === '<b>ok</b>link', `unsafe HTML should be removed: ${JSON.stringify(r)}`);
    // numbered list and alignment
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#f-body');
    await page.click('[data-cmd="numbered"]');
    await page.keyboard.type('first');
    await page.keyboard.press('Enter');
    await page.keyboard.type('second');
    expect((await page.getAttribute('[data-cmd="numbered"]', 'aria-pressed')) === 'true', 'numbered button shows it is on');
    await page.click('[data-cmd="list"]');                       // numbers → bullets
    expect(await page.$eval('#f-body', el => !!el.querySelector('ul') && !el.querySelector('ol')), 'numbered list converts to bullets');
    await page.click('[data-cmd="numbered"]');                   // and back
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');                          // leave the list
    await page.keyboard.type('Centered title');
    // one alignment button: each tap goes to the next alignment and its icon follows
    const alignState = () => page.$eval('[data-cmd="align"]', b => b.dataset.align + '|' + b.getAttribute('aria-label'));
    const paraAlign = () => page.evaluate(() => { const n = getSelection().anchorNode; const b = (n.nodeType === 1 ? n : n.parentElement).closest('div, p, li'); return b && b.id !== 'f-body' ? (b.dataset.align || 'left') : 'left'; });
    expect((await alignState()) === 'left|Alignment: left', 'alignment button starts at left');
    const seen = [];
    for (let i = 0; i < 4; i++) { await page.click('[data-cmd="align"]'); seen.push((await alignState()).split('|')[0] + '/' + (await paraAlign())); }
    expect(seen.join() === 'center/center,right/right,justify/justify,left/left', `tapping cycles center → right → justify → left: ${seen}`);
    await page.click('[data-cmd="align"]');                      // center
    expect((await page.getAttribute('[data-cmd="align"]', 'aria-pressed')) === 'true' && (await alignState()) === 'center|Alignment: center', 'button shows "center" and is highlighted');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Justified paragraph');
    await page.click('[data-cmd="align"]');                      // the new line was center → right
    expect((await alignState()).startsWith('right'), 'next tap on the new line goes to right');
    await page.click('#f-body div[data-align="center"]');        // caret back in the centered title
    await page.waitForFunction(() => document.querySelector('[data-cmd="align"]').dataset.align === 'center');
    expect(true, 'moving the caret updates the icon to that paragraph');
    await page.fill('#f-title', 'Aligned');
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    const aligned = await page.evaluate(async () => (await store.listPages()).find(e => e.title === 'Aligned').body);
    expect(/<ol><li>first<\/li><li>second<\/li><\/ol>/.test(aligned), `numbered list saved as <ol>: ${aligned}`);
    expect(/<div data-align="center">Centered title<\/div>/.test(aligned) && /<div data-align="right">Justified paragraph<\/div>/.test(aligned) && !/style=/.test(aligned), `alignment saved as data-align, never style: ${aligned}`);
    const shown = await page.evaluate(async () => { const e = (await store.listPages()).find(x => x.title === 'Aligned'); location.hash = '#page/' + e.id; await new Promise(r => setTimeout(r, 300)); return getComputedStyle(document.querySelector('.page-view-body [data-align="center"]')).textAlign; });
    expect(shown === 'center', `alignment shown in the page (${shown})`);
    expect(await page.evaluate(() => sanitizeHtml('<p style="text-align:justify;color:red">a</p><div data-align="evil">b</div>')) === '<p data-align="justify">a</p><div>b</div>', 'sanitizer keeps only known alignments');
    // the old toolbar buttons that did nothing are gone
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('.toolbar');
    expect((await page.$$('.toolbar [data-cmd]')).length === 18 && (await page.$$('.attach')).length === 3, 'toolbar should have B/I/U/S, highlighter, color, size/font, link, clear, 3 lists, alignment, 2 indents, quote, box and divider; attach row: image, camera and microphone');
    const rows = await page.$$eval('.toolbar [data-cmd]', bs => new Set(bs.map(b => Math.round(b.getBoundingClientRect().top))).size);
    expect(rows === 1, `all tools are in one row on a phone (${rows} rows)`);
    // the row scrolls sideways; the arrow at the end shows the hidden tools and then goes back
    await page.waitForSelector('.tool-more:not([hidden])');
    const align = await page.$('.toolbar [data-cmd="divider"]');
    const inView = async () => page.evaluate(el => { const r = el.getBoundingClientRect(), s = document.querySelector('.tool-strip').getBoundingClientRect(); return r.right <= s.right + 1 && r.left >= s.left - 1; }, align);
    expect(!(await inView()), 'on a phone some tools start hidden to the right');
    for (let i = 0; i < 6 && (await page.getAttribute('.tool-more', 'data-end')) !== 'true'; i++) { await page.click('.tool-more'); await page.waitForTimeout(100); }
    await page.waitForFunction(() => document.querySelector('.tool-more').dataset.end === 'true');
    expect(await inView(), '› shows the hidden tools');
    expect((await page.getAttribute('.tool-more', 'aria-label')) === 'Back to the first tools', 'at the end the arrow goes back');
    await page.click('.tool-more');
    await page.waitForFunction(() => document.querySelector('.tool-strip').scrollLeft === 0);
    expect(true, '‹ goes back to the first tools');
    await context.close();
  }

  // Text size per page: editor preview, page screen, book, default, checklist alignment.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`size: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('size: ' + msg); };
    const size = sel => page.$eval(sel, el => getComputedStyle(el).fontSize);
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-size');
    expect((await page.$$eval('#f-size option', o => o.map(x => x.value))).join() === ',7,8,9,10,11,12,13,14,15,16,17,18,19,20', 'options: default + 7 to 20');
    expect((await size('#f-body')) === '14px', 'default size is 14px');
    expect((await page.textContent('#f-size option')).includes('14'), 'the "Default" option shows 14');
    await page.selectOption('#f-size', '9');
    expect((await size('#f-body')) === '9px', 'the editor previews the chosen size');
    await page.fill('#f-title', 'Small text');
    await page.click('#f-body');
    await page.keyboard.type('tiny');
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    const id = await page.evaluate(async () => (await store.listPages()).find(e => e.title === 'Small text').id);
    expect((await page.evaluate(async i => (await store.getPage(i)).fontSize, id)) === 9, 'fontSize saved');
    await page.goto(`${INDEX}#page/${id}`);
    await page.waitForSelector('.page-view-body');
    expect((await size('.page-view-body')) === '9px', 'page screen uses the size');
    await page.goto(`${INDEX}#diary/${id}`);
    await page.waitForSelector('.book-copy');
    expect((await size('.book-copy')) === '9px', 'book uses the size');
    // back to the default
    await page.goto(`${INDEX}#new/${id}`);
    await page.waitForSelector('#f-size');
    expect((await page.$eval('#f-size', s => s.value)) === '9', 'editing shows the saved size');
    await page.selectOption('#f-size', '');
    await page.click('#save');
    await page.waitForSelector('.page-view');
    expect((await page.evaluate(async i => (await store.getPage(i)).fontSize, id)) === null, '"Default" saves null');
    // Settings → Appearance: font and default size of the pages
    const fam = sel => page.$eval(sel, el => getComputedStyle(el).fontFamily + '|' + getComputedStyle(el).fontStyle);
    await page.goto(`${INDEX}#diary/${id}`);
    await page.waitForSelector('.book-copy');
    const bookDefault = await fam('.book-copy');
    expect(/Georgia/.test(bookDefault) && bookDefault.endsWith('italic'), `"Default" font keeps the book in serif italic, got ${bookDefault}`);
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#set-text-size');
    expect((await page.inputValue('#set-text-size')) === '14' && (await page.$$('#set-text-size option')).length === 14, 'Settings offers sizes 7 to 20, 14 selected');
    expect((await page.$$eval('#set-font option', o => o.map(x => x.value))).join() === 'default,sans,serif,mono' && (await page.inputValue('#set-font')) === 'default', 'font list, Default selected');
    await page.selectOption('#set-font', 'mono');
    await page.selectOption('#set-text-size', '18');
    await page.waitForSelector('.toast');
    await page.goto(`${INDEX}#page/${id}`);
    await page.reload();
    await page.waitForSelector('.page-view-body');
    expect((await size('.page-view-body')) === '18px' && /mono/i.test(await fam('.page-view-body')), 'a page without its own size uses 18px and the typewriter font, also after reloading');
    await page.goto(`${INDEX}#diary/${id}`);
    await page.waitForSelector('.book-copy');
    const bookMono = await fam('.book-copy');
    expect((await size('.book-copy')) === '18px' && /mono/i.test(bookMono) && bookMono.endsWith('normal'), `the book follows the font and size, got ${bookMono}`);
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-size');
    expect((await page.textContent('#f-size option')).includes('18') && (await size('#f-body')) === '18px' && /mono/i.test(await fam('#f-body')), 'the editor shows "Default (18)" and uses the font');
    expect(!/mono/i.test(await fam('#f-title')), 'the title field and the rest of the app keep their font');
    await page.evaluate(async i => { await store.savePage({ id: i, fontSize: 10 }); }, id);
    await page.goto(`${INDEX}#page/${id}`);
    await page.reload();
    await page.waitForSelector('.page-view-body');
    expect((await size('.page-view-body')) === '10px', 'a page with its own size keeps it');
    await page.evaluate(() => { localStorage.removeItem('textSize'); localStorage.removeItem('textFont'); });
    // checklist box stays on the text line at 7 and 16
    for (const n of [7, 20]) {
      await page.evaluate(async ([i, n]) => { await store.savePage({ id: i, fontSize: n, body: '<ul data-type="checklist"><li>item</li></ul>' }); }, [id, n]);
      await page.goto(`${INDEX}#page/${id}`);
      await page.reload();
      await page.waitForSelector('.page-view-body li');
      const off = await page.$eval('.page-view-body li', li => {
        const range = document.createRange(); range.selectNodeContents(li.firstChild);
        const text = range.getClientRects()[0], box = getComputedStyle(li, '::before');
        return Math.abs(li.getBoundingClientRect().top + parseFloat(box.top) + parseFloat(box.height) / 2 - (text.top + text.height / 2));
      });
      expect(off <= 2, `checklist box centered at ${n}px (off by ${off}px)`);
    }
    await context.close();
  }

  // Tags: create, choose in the editor, filtered list, rename, delete.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`tags: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('tags: ' + msg); };
    const texts = sel => page.$$eval(sel, els => els.map(e => e.textContent.trim()));
    await page.goto(`${INDEX}#tags`);
    await page.waitForSelector('#tag-new');
    expect((await texts('.tag-count [aria-hidden]'))[0] === '(1)' && (await texts('.tag-count .visually-hidden'))[0] === '1 page', 'sample tag "Ideas" shows (1), read as "1 page"');
    await page.click('#tag-new');
    await page.fill('#dialog-input', 'Travel');
    await page.click('.dialog [data-answer="yes"]');
    await page.waitForSelector('.tag-name:text-is("Travel")');
    // a duplicate name is refused
    await page.click('#tag-new');
    await page.fill('#dialog-input', 'travel');
    await page.click('.dialog [data-answer="yes"]');
    await page.waitForSelector('.toast');
    expect((await texts('.tag-name')).filter(n => n.toLowerCase() === 'travel').length === 1, 'duplicate tag should be refused');
    // choose it in the editor
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-tags');
    await page.fill('#f-title', 'Trip to the coast');
    await page.fill('#f-body', 'Sea and sun');
    await page.click('#f-tags [data-tag]:text-is("Travel")');
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    const tagId = await page.evaluate(async () => (await store.listTags()).find(x => x.name === 'Travel').id);
    await page.goto(`${INDEX}#tags/${tagId}`);
    await page.waitForSelector('.page');
    expect((await texts('.page-info strong')).join() === 'Trip to the coast', 'tag page should list the page');
    await page.click('.page');
    await page.waitForSelector('.page-tags');
    expect((await texts('.page-tags .chip')).join() === 'Travel', 'page screen should show its tags');
    // rename and delete
    await page.goto(`${INDEX}#tags`);
    await page.waitForSelector(`[data-rename="${tagId}"]`);
    await page.click(`[data-rename="${tagId}"]`);
    await page.fill('#dialog-input', 'Trips');
    await page.click('.dialog [data-answer="yes"]');
    await page.waitForSelector('.tag-name:text-is("Trips")');
    await page.click(`[data-delete="${tagId}"]`);
    await page.click('.dialog [data-answer="yes"]');
    await page.waitForFunction(() => !document.querySelector('.dialog') && ![...document.querySelectorAll('.tag-name')].some(e => e.textContent === 'Trips'));
    expect(!(await page.evaluate(async () => (await store.listPages()).some(e => e.tags.length && e.title === 'Trip to the coast'))), 'deleting a tag should remove it from pages');
    await context.close();
  }

  // Book: opens on the newest page, turns with arrows, keys and swipe.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`book: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('book: ' + msg); };
    const num = () => page.textContent('.page-num');
    await page.goto(`${INDEX}#diary`);
    await page.waitForSelector('.book');
    expect((await num()) === '5 / 5', `book should open on the last of 5 pages, got ${await num()}`);
    expect((await page.textContent('.book-title')) === 'Thoughts on the tech event', 'last page should be the newest page');
    await page.click('[aria-label="Previous page"]');
    await page.waitForFunction(() => document.querySelector('.page-num')?.textContent === '4 / 5');
    expect(true, 'previous arrow');
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => document.querySelector('.page-num')?.textContent === '3 / 5');
    expect(true, 'left key');
    // swipe left (finger moves right → left) turns to the next page
    await page.evaluate(() => {
      const el = document.querySelector('.book');
      const touch = x => [new Touch({ identifier: 1, target: el, clientX: x, clientY: 300 })];
      el.dispatchEvent(new TouchEvent('touchstart', { changedTouches: touch(300), bubbles: true }));
      el.dispatchEvent(new TouchEvent('touchend', { changedTouches: touch(120), bubbles: true }));
    });
    await page.waitForFunction(() => document.querySelector('.page-num')?.textContent === '4 / 5');
    expect(true, 'swipe');
    expect(await page.isDisabled('[aria-label="Next page"]') === false, 'next should be enabled before the last page');
    await page.goto(`${INDEX}#diary/demo-5`);
    await page.reload();
    await page.waitForSelector('.book');
    expect((await num()) === '1 / 5' && await page.isDisabled('[aria-label="Previous page"]'), '#diary/<id> should open that page; first page has no previous');
    await page.click('.book-foot a[href^="#page/"]');
    await page.waitForSelector('.page-view');
    expect(await page.isVisible('.page-view'), 'open page link');
    await context.close();
  }

  // Calendar: month navigation, marked days, pages of a day.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`calendar: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('calendar: ' + msg); };
    await page.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
    await page.goto(`${INDEX}#calendar`);
    await page.waitForSelector('.calendar-grid');
    expect((await page.textContent('.calendar-month')) === 'December 2026', 'should open the current month');
    expect((await page.$$eval('.has-page', els => els.map(e => e.textContent))).join() === '1', 'December should mark day 1');
    await page.click('[aria-label="Previous month"]');
    await page.waitForFunction(() => document.querySelector('.calendar-month')?.textContent === 'November 2026');
    expect((await page.$$eval('.has-page', els => els.map(e => e.textContent))).join() === '19,24,28,30', 'November should mark 19, 24, 28 and 30');
    await page.click('.day:text-is("28")');
    await page.waitForSelector('.calendar-day .page');
    expect((await page.$$eval('.calendar-day .page-info strong', els => els.map(e => e.textContent))).join() === 'Ideas for the project', 'day 28 should list its page');
    await page.click('.day:text-is("27")');
    await page.waitForSelector('.calendar-day .simple-empty');
    expect(true, 'a day without pages shows the empty state');
    await page.click('.calendar-foot a');
    await page.waitForFunction(() => document.querySelector('.calendar-month')?.textContent === 'December 2026');
    expect(true, 'Today goes back to the current month');
    await context.close();
  }

  // Search: by title, text and tag, accent-insensitive, words kept in the address.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`search: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('search: ' + msg); };
    const titles = () => page.$$eval('#search-results .page-info strong', els => els.map(e => e.textContent));
    const search = async q => { await page.fill('#q', q); await page.waitForTimeout(50); };
    await page.goto(`${INDEX}#home`);
    await page.waitForSelector('.page-info');
    const dateLines = await page.$$eval('.page-info > span', els => els.map(e => e.textContent.trim()));
    expect(dateLines.length === 3 && dateLines.every(s => /^\p{L}{3} · \d{4}$/u.test(s)), `card date lines should be "Tue · 2026", got ${JSON.stringify(dateLines)}`);
    await page.goto(`${INDEX}#pages`);                            // the home screen has no search button
    await page.click('.topbar a[href="#search"]');
    await page.waitForSelector('#q');
    expect(await page.evaluate(() => document.activeElement.id === 'q'), 'search field should get the focus');
    await search('tech');
    expect((await titles()).join() === 'Thoughts on the tech event', `title search, got ${await titles()}`);
    await search('innovation');
    expect((await titles()).join() === 'Thoughts on the tech event' && (await page.textContent('.search-snippet mark')) === 'innovation', 'text search with a highlighted snippet');
    await search('personal');
    expect((await titles()).join() === 'Planning the week,Small wins', `tag search, got ${await titles()}`);
    await search('PLANNING week');
    expect((await titles()).join() === 'Planning the week', 'every word must match, case-insensitive');
    await search('zzz');
    expect(await page.isVisible('#search-results .simple-empty'), 'no results shows the empty state');
    expect(await page.evaluate(() => location.hash) === '#search/zzz', 'the address keeps the words');
    // accents, in Portuguese
    await page.evaluate(() => localStorage.setItem('lang', 'pt'));
    await page.goto(`${INDEX}#search/inspiracao`);
    await page.reload();
    await page.waitForSelector('#search-results .page');
    expect((await titles()).join() === 'Uma conversa que me inspirou', `accent-insensitive tag search, got ${await titles()}`);
    await context.close();
  }

  // View: saved mode (grid, timeline; no book/calendar), sorting and tag filter applied in Pages.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`view: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('view: ' + msg); };
    const titles = sel => page.$$eval(sel, els => els.map(e => e.textContent.trim()));
    await page.goto(`${INDEX}#view`);
    await page.waitForSelector('[data-mode="list"][aria-pressed="true"]');
    expect(true, 'list is the default mode');
    await page.click('[data-mode="grid"]');
    await page.waitForSelector('.pages-grid .page-card');
    expect(await page.evaluate(() => location.hash) === '#pages' && (await page.$$('.page-card')).length === 5, 'grid mode shows 5 cards in Pages');
    await page.reload();
    await page.waitForSelector('.topbar');
    expect(await page.isVisible('.pages-grid'), 'the mode is kept after reloading');
    await page.goto(`${INDEX}#view`);
    await page.waitForSelector('[data-mode="timeline"]');
    await page.click('[data-mode="timeline"]');
    await page.waitForSelector('.timeline');
    expect((await page.$$eval('.timeline-month h2', els => els.map(e => e.firstChild.textContent))).join() === 'December 2026,November 2026', 'timeline grouped by month, newest first');
    await page.goto(`${INDEX}#view`);
    await page.waitForSelector('#f-sort');
    await page.selectOption('#f-sort', 'oldest');
    await page.selectOption('#f-tag', 'tag-personal');
    await page.waitForFunction(async () => (await store.getSetting('view')).tag === 'tag-personal');
    await page.goto(`${INDEX}#pages`);
    await page.waitForSelector('.timeline-item');
    expect((await titles('.page-info strong')).join() === 'Small wins,Planning the week', `oldest first, only "Personal", got ${await titles('.page-info strong')}`);
    await page.click('#clear-tag');
    await page.waitForFunction(() => document.querySelectorAll('.timeline-item').length === 5);
    expect(true, 'removing the tag filter shows all pages');
    await page.goto(`${INDEX}#view`);
    await page.waitForSelector('[data-mode="list"]');
    expect((await page.$$eval('[data-mode]', els => els.map(e => e.dataset.mode))).join() === 'list,grid,timeline', 'only list, grid and timeline (book and calendar are in the menu)');
    await page.evaluate(() => store.setSetting('view', { mode: 'book', sort: 'newest', tag: '' }));   // saved by an older version
    await page.reload();
    await page.waitForSelector('[data-mode="list"]');
    expect(await page.getAttribute('[data-mode="list"]', 'aria-pressed') === 'true', 'an old "book" mode shows List selected');
    await page.goto(`${INDEX}#pages`);
    await page.waitForSelector('.topbar');
    expect((await page.$$('.pages-grid, .timeline')).length === 0 && (await page.$$('.page')).length === 5, 'an old "book" mode shows Pages as a list');
    await context.close();
  }

  // Note backgrounds: a preset, an image from the gallery, shown in the page, the book and the grid.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`background: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('background: ' + msg); };
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-bg', { state: 'attached' });
    expect(!(await page.isVisible('#f-bg')) && (await page.textContent('#f-bg-name')) === 'No background', 'the background picker starts folded and shows the current choice');
    await page.click('#f-bg-fold summary');
    expect((await page.$$('#f-bg [data-bg]')).length === 15, '14 presets + no background');
    await page.click('#f-bg [data-bg="mint"]');
    expect(await page.$eval('#f-editor', el => el.classList.contains('nb-mint')), 'the editor shows the chosen background');
    await page.fill('#f-title', 'Mint note');
    await page.click('#f-body');
    await page.keyboard.type('fresh');
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    const id = await page.evaluate(async () => (await store.listPages()).find(e => e.title === 'Mint note').id);
    await page.goto(`${INDEX}#page/${id}`);
    await page.waitForSelector('.page-view-body.nb-mint');
    await page.goto(`${INDEX}#diary/${id}`);
    await page.waitForSelector('.book.nb-mint');
    expect(true, 'preset shown in the page and the book');
    // an image from the gallery
    await page.goto(`${INDEX}#new/${id}`);
    await page.waitForSelector('#pick-bg', { state: 'attached' });
    await page.click('#f-bg-fold summary');
    const png = Buffer.from(await page.evaluate(() => {
      const c = Object.assign(document.createElement('canvas'), { width: 400, height: 300 });
      const g = c.getContext('2d'); g.fillStyle = '#3a7bd5'; g.fillRect(0, 0, 400, 300);
      return c.toDataURL('image/png').split(',')[1];
    }), 'base64');
    await page.setInputFiles('#pick-bg', { name: 'bg.png', mimeType: 'image/png', buffer: png });
    await page.waitForFunction(() => document.getElementById('f-editor').style.getPropertyValue('--nb-img').startsWith('url("data:image/jpeg'));
    expect((await page.getAttribute('#f-bg .nb-image', 'aria-checked')) === 'true', 'the uploaded image becomes the selected background');
    await page.click('#save');
    await page.waitForSelector('.page-view-body.nb-image');
    await page.waitForFunction(() => document.querySelector('.page-view-body').style.getPropertyValue('--nb-img').startsWith('url("data:'));
    expect(true, 'image background shown in the page');
    await page.evaluate(() => store.setSetting('view', { mode: 'grid', sort: 'newest', tag: '' }));
    await page.goto(`${INDEX}#pages`);
    await page.waitForSelector('.page-card.nb-image');
    expect(true, 'grid card shows the background');
    // removing the background deletes the stored image
    const imgId = (await page.evaluate(async id => (await store.getPage(id)).background, id)).slice(4);
    await page.evaluate(id => store.savePage({ id, background: '' }), id);
    expect((await page.evaluate(i => store.getImage(i), imgId)) == null, 'a replaced background image is deleted');
    await context.close();
  }

  // PIN lock: set, unlock (wrong and right), lock after the background, change, remove, forgot.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`lock: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('lock: ' + msg); };
    const type = async pin => { for (const d of pin) await page.click(`.lock-screen [data-key="${d}"]`); await page.click('.lock-screen [data-key="ok"]'); };
    await page.clock.install();
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#pin-set');
    const note = await page.evaluate(() => t('lock.note'));
    expect(!(await page.textContent('#settings-security')).includes(note.slice(0, 20)), 'the PIN note is not shown in the Security section');
    expect(await page.getAttribute('#security-help', 'aria-label') === 'About the PIN', '"?" next to Security has a name');
    await page.click('#security-help');
    await page.waitForSelector('.dialog [data-answer="ok"]');
    expect((await page.textContent('#dialog-msg')) === note, 'the "?" opens the PIN note');
    await page.click('.dialog [data-answer="ok"]');
    expect(!(await page.$('.dialog-backdrop')) && await page.evaluate(() => document.activeElement.id) === 'security-help', 'OK closes it and focus returns to the "?"');
    await page.click('#pin-set');
    await page.waitForSelector('.lock-screen');
    await type('1234');
    await page.waitForSelector('.lock-title:text-is("Enter the PIN again")');
    await type('1299');
    await page.waitForSelector('.lock-error:text-is("The PINs don\'t match. Try again.")');
    await type('1234');
    await page.waitForSelector('.lock-screen', { state: 'detached' });
    await page.waitForSelector('#pin-change');
    const saved = await page.evaluate(() => localStorage.getItem('lock'));
    expect(!saved.includes('1234') && /"hash":"[0-9a-f]{64}"/.test(saved), 'only a hash of the PIN is stored');
    // launch: locked, content hidden
    await page.reload();
    await page.waitForSelector('.lock-screen');
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.app')).visibility === 'hidden'), 'the diary is hidden behind the lock screen');
    await type('0000');
    await page.waitForSelector('.lock-error:text-is("Wrong PIN")');
    // keyboard works too
    await page.keyboard.type('1234');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.lock-screen', { state: 'detached' });
    expect(true, 'right PIN unlocks');
    // coming back after more than 10 s in the background locks again; after the camera it does not
    await page.evaluate(() => window.onAndroidPause());
    await page.clock.fastForward(11000);
    await page.evaluate(() => window.onAndroidResume());
    expect(await page.isVisible('.lock-screen'), 'locks after more than 10 s away');
    await type('1234');
    await page.waitForSelector('.lock-screen', { state: 'detached' });
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#pick-image');
    await page.evaluate(() => { document.querySelector('label[for="pick-image"]').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); window.onAndroidPause(); });
    await page.clock.fastForward(60000);
    await page.evaluate(() => window.onAndroidResume());
    expect(!(await page.isVisible('.lock-screen')), 'coming back from the photo picker does not lock');
    // change, then remove
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#pin-change');
    await page.click('#pin-change');
    await type('1234');
    await page.waitForSelector('.lock-title:text-is("Choose a PIN")');
    await type('567890');
    await page.waitForSelector('.lock-title:text-is("Enter the PIN again")');
    await type('567890');
    await page.waitForSelector('.lock-screen', { state: 'detached' });
    expect(await page.waitForFunction(() => lock.verify('567890'), null, { timeout: 10000 }).then(() => true, () => false), 'PIN changed');
    await page.click('#pin-remove');
    await page.waitForSelector('.lock-screen');
    await type('567890');
    await page.waitForSelector('#pin-set');
    expect(!(await page.evaluate(() => localStorage.getItem('lock'))), 'PIN removed');
    // forgot PIN: erase everything
    await page.evaluate(async () => { await lock.setPin('2468'); await store.savePage({ date: '2026-12-11', title: 'Secret', body: 'x' }); lock.show(); });
    await page.waitForSelector('.lock-forgot');
    await page.click('.lock-forgot');
    await page.click('.dialog [data-answer="yes"]');
    await page.waitForSelector('.lock-screen', { state: 'detached' });
    expect(!(await page.evaluate(async () => (await store.listPages()).some(e => e.title === 'Secret'))) && !(await page.evaluate(() => lock.enabled())), 'forgot PIN erases the diary and the PIN');
    await context.close();
  }

  // Android bridge (simulated): fingerprint/face unlock.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__bio = { answer: 'ok', calls: 0 };
      window.AndroidApp = {
        setTheme() {}, setSecure(on) { window.__secure = on; },
        canUseBiometric: () => true,
        biometric() { window.__bio.calls++; setTimeout(() => window.onAndroidBiometric && window.onAndroidBiometric(window.__bio.answer), 10); },
      };
    });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`biometric: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('biometric: ' + msg); };
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#pin-set');
    await page.evaluate(async () => { await lock.setPin('1234'); render(); });
    await page.waitForSelector('#bio-toggle[aria-pressed="false"]');
    expect(await page.evaluate(() => window.__secure === true), 'with a PIN, the app asks Android to protect the content (FLAG_SECURE)');
    await page.click('#bio-toggle');
    await page.waitForSelector('#bio-toggle[aria-pressed="true"]');
    expect(await page.evaluate(() => window.__bio.calls === 1), 'turning it on asks for the fingerprint first');
    // the lock screen (as on launch) opens the prompt by itself and unlocks
    await page.evaluate(() => lock.show());
    await page.waitForFunction(() => !document.querySelector('.lock-screen') && window.__bio.calls === 2);
    expect(true, 'fingerprint unlocks');
    // cancelled: the lock screen stays, with the fingerprint button, and the PIN still works
    await page.evaluate(() => { window.__bio.answer = 'cancel'; lock.show(); });
    await page.waitForSelector('.lock-screen [data-key="bio"]');
    await page.waitForFunction(() => window.__bio.calls === 3);
    expect(await page.isVisible('.lock-screen'), 'cancelling the prompt keeps the lock screen');
    await page.keyboard.type('1234');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.lock-screen', { state: 'detached' });
    expect(true, 'the PIN still unlocks');
    await page.evaluate(() => lock.remove());
    expect(await page.evaluate(() => window.__secure === false), 'without a PIN, the content protection is turned off');
    await context.close();
  }

  // Daily reminder: Android bridge (simulated) and the browser notice.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__rem = { enabled: false, hour: 20, minute: 0, answer: 'ok' };
      window.AndroidApp = {
        setTheme() {}, setSecure() {},
        getReminder: () => JSON.stringify({ enabled: window.__rem.enabled, hour: window.__rem.hour, minute: window.__rem.minute }),
        setReminder(h, m, title, text, channel) {
          Object.assign(window.__rem, { enabled: window.__rem.answer === 'ok', hour: h, minute: m, title, text, channel });
          setTimeout(() => window.onAndroidReminder && window.onAndroidReminder(window.__rem.answer), 10);
        },
        cancelReminder() { window.__rem.enabled = false; },
      };
    });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`reminder: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('reminder: ' + msg); };
    const rem = () => page.evaluate(() => window.__rem);
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#rem-toggle[aria-pressed="false"]');
    await page.fill('#rem-time', '21:30');
    await page.click('#rem-toggle');
    await page.waitForSelector('#rem-toggle[aria-pressed="true"]');
    let r = await rem();
    expect(r.enabled && r.hour === 21 && r.minute === 30 && r.title === 'A moment for your diary', `turning it on schedules 21:30 in English: ${JSON.stringify(r)}`);
    await page.fill('#rem-time', '07:05');
    await page.dispatchEvent('#rem-time', 'change');
    await page.waitForFunction(() => window.__rem.hour === 7 && window.__rem.minute === 5);
    expect(true, 'changing the time reschedules it');
    expect(!(await page.$('[data-set-lang], [data-set-theme]')), 'settings has no theme or language choice (they are on the home screen)');
    await page.evaluate(() => toggleLang());
    await page.waitForFunction(() => window.__rem.title === 'Um momento para o seu diário');
    expect(true, 'the notification text follows the language');
    await page.click('#rem-toggle');
    await page.waitForSelector('#rem-toggle[aria-pressed="false"]');
    expect(!(await rem()).enabled, 'turning it off cancels it');
    // notifications not allowed: stays off with a message
    await page.evaluate(() => { window.__rem.answer = 'denied'; });
    await page.click('#rem-toggle');
    await page.waitForSelector('.toast:has-text("bloqueadas")');
    await page.waitForSelector('#rem-toggle[aria-pressed="false"]');
    expect(!(await rem()).enabled, 'denied permission keeps it off and explains why');
    await context.close();
    // browser: not available
    const ctx2 = await browser.newContext();
    const p2 = await ctx2.newPage();
    await p2.goto(`${INDEX}#settings`);
    await p2.waitForSelector('#settings-reminder');
    expect((await p2.textContent('#settings-reminder')).includes('Available in the Android app') && !(await p2.$('#rem-toggle')), 'the browser shows "available in the app"');
    await ctx2.close();
  }

  // Automatic backup: Android bridge (simulated) and the browser notice.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__ab = { on: false, name: '', writes: [], answer: 'saved' };
      const reply = r => setTimeout(() => window.onAndroidAutoBackup && window.onAndroidAutoBackup(r), 10);
      window.AndroidApp = {
        setTheme() {}, setSecure() {},
        getAutoBackup: () => JSON.stringify({ on: window.__ab.on, name: window.__ab.name }),
        chooseAutoBackup(name) { Object.assign(window.__ab, { on: true, name }); reply('chosen'); },
        writeAutoBackup(json) {
          window.__ab.writes.push(json);
          if (window.__ab.answer === 'lost') window.__ab.on = false;
          reply(window.__ab.answer);
        },
        stopAutoBackup() { window.__ab.on = false; },
      };
    });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`auto backup: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('auto backup: ' + msg); };
    const writes = () => page.evaluate(() => window.__ab.writes.length);
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#auto-backup-choose');
    await page.click('#auto-backup-choose');
    await page.waitForSelector('#auto-backup-now');
    const first = await page.evaluate(() => JSON.parse(window.__ab.writes[0] || 'null'));
    expect(first && first.app === 'my-diary' && first.data.pages.length === 5, 'choosing a file writes a full backup at once');
    expect((await page.textContent('#settings-data')).includes('Saving to my-diary-backup.json'), 'Settings shows the chosen file');
    // going to the background without changes: no new copy; after a change: a new copy
    await page.evaluate(() => window.onAndroidBackground());
    await page.waitForTimeout(100);
    expect((await writes()) === 1, 'no copy when nothing changed');
    await page.evaluate(() => store.savePage({ date: '2026-12-05', title: 'For the cloud', body: '' }));
    await page.evaluate(() => window.onAndroidBackground());
    await page.waitForFunction(() => window.__ab.writes.length === 2);
    expect((await page.evaluate(() => window.__ab.writes[1])).includes('For the cloud'), 'a change is copied when the app goes to the background');
    await page.click('#auto-backup-now');
    await page.waitForFunction(() => window.__ab.writes.length === 3);
    expect(true, '"Back up now" always copies');
    // file deleted on the other side: the option turns off and explains why
    await page.evaluate(() => { window.__ab.answer = 'lost'; });
    await page.click('#auto-backup-now');
    await page.waitForSelector('#auto-backup-choose');
    expect((await page.textContent('#settings-data')).includes('can no longer be reached'), 'a lost file turns it off with a message');
    await page.evaluate(() => { window.__ab.answer = 'saved'; });
    await page.click('#auto-backup-choose');
    await page.click('#auto-backup-off');
    await page.waitForSelector('#auto-backup-choose');
    expect(!(await page.evaluate(() => window.__ab.on)), '"Turn off" stops it');
    await context.close();
    const ctx2 = await browser.newContext();
    const p2 = await ctx2.newPage();
    await p2.goto(`${INDEX}#settings`);
    await p2.waitForSelector('#settings-data');
    expect((await p2.textContent('#settings-data')).includes('Available in the Android app') && !(await p2.$('#auto-backup-choose')), 'the browser shows "available in the app"');
    await ctx2.close();
  }

  // Highlighter and text color: palette under the toolbar, replace (no nesting), remove, saved by name only.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`colors: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('colors: ' + msg); };
    const select = (a, z) => page.evaluate(([a, z]) => {
      const w = document.createTreeWalker(document.getElementById('f-body'), NodeFilter.SHOW_TEXT);
      const r = document.createRange(); let n, pos = 0, started = false;
      while ((n = w.nextNode())) {
        if (!started && a <= pos + n.length) { r.setStart(n, a - pos); started = true; }
        if (z <= pos + n.length) { r.setEnd(n, z - pos); break; }
        pos += n.length;
      }
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    }, [a, z]);
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#f-body');
    await page.keyboard.type('Buy perfume tomorrow without fail');
    await select(4, 11);
    await page.click('[data-cmd="highlight"]');
    expect((await page.$$('.tool-palette:not([hidden]) .swatch')).length === 6, 'the highlighter opens 5 colors + "none"');
    await page.click('.swatch[data-paint="yellow"]');
    expect(await page.$eval('.tool-palette', p => p.hidden), 'the palette closes after choosing');
    expect((await page.$eval('#f-body [data-hl="yellow"]', s => s.textContent).catch(() => '')) === 'perfume', 'the selection gets the yellow highlighter');
    const bg = await page.$eval('#f-body [data-hl="yellow"]', s => getComputedStyle(s).backgroundColor);
    expect(bg !== 'rgba(0, 0, 0, 0)', `the highlight is visible (${bg})`);
    await select(4, 11);
    await page.click('[data-cmd="highlight"]');
    await page.click('.swatch[data-paint="green"]');
    expect((await page.$$('#f-body [data-hl]')).length === 1 && !!(await page.$('#f-body [data-hl="green"]')), 'a new color replaces the old one');
    await select(21, 33);
    await page.click('[data-cmd="color"]');
    expect((await page.$$('.tool-palette:not([hidden]) .swatch')).length === 7, 'text color opens 6 colors + "default"');
    await page.click('.swatch[data-paint="red"]');
    expect((await page.$eval('#f-body [data-color="red"]', s => s.textContent).catch(() => '')) === 'without fail', 'the selection gets the red color');
    expect(!(await page.$('#f-body [style]')), 'no inline styles stay in the text');
    await select(4, 11);
    await page.click('[data-cmd="highlight"]');
    await page.click('.swatch[data-paint=""]');
    expect(!(await page.$('#f-body [data-hl]')), '"No highlight" removes it');
    await page.click('#save');
    await page.waitForSelector('#f-body', { state: 'detached' });
    const body = await page.evaluate(async () => (await store.listPages())[0].body);
    expect(body.includes('<span data-color="red">without fail</span>'), `the color is saved by name: ${body}`);
    const clean = await page.evaluate(() => sanitizeHtml('<span data-hl="yellow" style="color:red">a</span><span data-color="evil" onclick="x()">b</span><span data-hl="gold">c</span>'));
    expect(clean === '<span data-hl="yellow">a</span>bc', `the sanitizer keeps only known color names: ${clean}`);
    await context.close();
  }

  // Blocks and snippet styles: size/font, clear formatting, indent, quote, highlight box, divider, undo/redo.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`blocks: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('blocks: ' + msg); };
    const select = (a, z) => page.evaluate(([a, z]) => {
      const w = document.createTreeWalker(document.getElementById('f-body'), NodeFilter.SHOW_TEXT);
      const r = document.createRange(); let n, pos = 0, started = false;
      while ((n = w.nextNode())) {
        if (!started && a <= pos + n.length) { r.setStart(n, a - pos); started = true; }
        if (z <= pos + n.length) { r.setEnd(n, z - pos); break; }
        pos += n.length;
      }
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    }, [a, z]);
    const body = () => page.$eval('#f-body', e => e.innerHTML);
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    expect(await page.$$eval('.field-head [data-history]', bs => bs.length === 2 && bs.every(b => b.disabled)), 'undo and redo sit next to the label, off at the start');
    await page.click('#f-body');
    await page.keyboard.type('hello world');
    await select(0, 5);
    await page.click('[data-cmd="text"]');
    expect((await page.$$('.tool-palette:not([hidden]) .swatch')).length === 9, 'the Aa row has 5 sizes and 4 fonts');
    await page.click('.swatch[data-paint="fs:large"]');
    await select(6, 11);
    await page.click('[data-cmd="text"]');
    await page.click('.swatch[data-paint="font:hand"]');
    expect((await body()) === '<span data-fs="large">hello</span> <span data-font="hand">world</span>', `size and font per snippet (${await body()})`);
    expect((await page.getAttribute('[data-cmd="text"]', 'aria-pressed')) === 'true', 'the Aa button shows a styled snippet');
    await select(0, 11);
    await page.click('[data-cmd="bold"]');
    await select(0, 11);
    await page.click('[data-cmd="clear"]');
    expect((await body()) === 'hello world', `clear formatting removes bold, size and font (${await body()})`);
    await page.click('[data-history="undo"]');
    expect((await body()).includes('<b>') && (await body()).includes('data-fs="large"'), 'undo brings the formatting back');
    await page.click('[data-history="undo"]');
    expect(!(await body()).includes('<b>') && (await body()).includes('data-font="hand"'), 'a second undo removes the bold only');
    await page.click('[data-history="redo"]');
    expect((await body()).includes('<b>'), 'redo applies it again');
    await page.keyboard.press('Control+z');
    expect(!(await body()).includes('<b>'), 'Ctrl+Z uses the same history');

    await page.evaluate(() => { document.getElementById('f-body').innerHTML = ''; });
    await page.click('#f-body');
    await page.keyboard.type('one');
    await page.keyboard.press('Enter');
    await page.keyboard.type('two');
    await page.click('[data-cmd="indent"]');
    await page.click('[data-cmd="indent"]');
    await page.click('[data-cmd="outdent"]');
    expect((await body()).includes('<div data-indent="1">two</div>'), `indent outside lists (${await body()})`);
    await page.click('[data-cmd="quote"]');
    expect((await body()).includes('<blockquote>two</blockquote>') && (await page.getAttribute('[data-cmd="quote"]', 'aria-pressed')) === 'true', 'quote');
    await page.click('[data-cmd="quote"]');
    expect(!(await body()).includes('blockquote'), 'quote again removes it');
    await page.click('[data-cmd="box"]');
    expect((await page.$$('.tool-palette:not([hidden]) .swatch')).length === 5, 'the box row has reminder, idea, gratitude, a simple box and none');
    await page.click('.swatch[data-paint="idea"]');
    expect((await body()).includes('data-box="idea"'), 'highlight box');
    const label = await page.$eval('#f-body [data-box="idea"]', e => getComputedStyle(e, '::before').content);
    expect(label === `"Idea"`, `the box shows its title (${label})`);
    const noteLabel = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--box-label-gratitude').trim());
    expect(noteLabel === `"Note"`, `the pink box is titled Note (${noteLabel})`);
    await page.click('[data-cmd="divider"]');
    expect((await body()).includes('<hr>'), 'divider line');
    const clean = await page.evaluate(() => sanitizeHtml('<div data-indent="9" data-box="evil">a</div><p data-indent="2" data-box="gratitude">b</p><blockquote onclick="x()">c</blockquote><hr style="x"><span data-fs="huge" data-font="comic">d</span><span data-fs="xl" data-font="mono">e</span>'));
    expect(clean === '<div>a</div><p data-indent="2" data-box="gratitude">b</p><blockquote>c</blockquote><hr><span>d</span>'.replace('<span>d</span>', 'd') + '<span data-fs="xl" data-font="mono">e</span>', `sanitizer keeps only known blocks and styles (${clean})`);
    await context.close();
  }

  // Editor extras: links (button, paste), sub-items in bullet lists, photo sizes; the sanitizer keeps only safe links.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`editor extras: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('editor extras: ' + msg); };
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#f-body');
    await page.click('[data-cmd="list"]');
    await page.keyboard.type('Shop: https://example.com/item');
    // cursor inside the address → the link button links it
    await page.evaluate(() => { const n = document.querySelector('#f-body li').firstChild; const r = document.createRange(); r.setStart(n, 12); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
    await page.click('[data-cmd="link"]');
    expect((await page.$eval('#f-body li a', a => a.getAttribute('href')).catch(() => '')) === 'https://example.com/item', 'the link button turns the address at the cursor into a link');
    expect((await page.getAttribute('[data-cmd="link"]', 'aria-pressed')) === 'true', 'the link button shows it is on inside a link');
    // tapping it again removes the link, keeping the text
    await page.click('[data-cmd="link"]');
    expect(!(await page.$('#f-body a')) && (await page.textContent('#f-body')).includes('https://example.com/item'), 'tapping again removes the link');
    // bullets: tap again → sub-item; third time → plain text
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await page.click('[data-cmd="list"]');
    await page.keyboard.type('sub');
    const depth = await page.evaluate(() => { let n = 0, x = getSelection().anchorNode; for (; x && x.id !== 'f-body'; x = x.parentNode) if (x.nodeName === 'UL') n++; return n; });
    expect(depth === 2, `tapping the bullet button again makes a sub-item (depth ${depth})`);
    expect(await page.$eval('#f-body ul ul', u => getComputedStyle(u).listStyleType === 'circle').catch(() => false), 'a sub-item has a smaller, hollow bullet');
    await page.click('[data-cmd="list"]');
    expect(!(await page.evaluate(() => getSelection().anchorNode.parentElement.closest('#f-body ul'))), 'a third tap goes back to plain text');
    // paste: addresses become links
    await page.keyboard.press('Enter');
    await page.evaluate(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'see www.example.org now'); document.querySelector('#f-body').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
    expect((await page.$eval('#f-body a[href="https://www.example.org"]', a => a.textContent).catch(() => '')) === 'www.example.org', 'a pasted address becomes a link');
    // photo sizes
    const png = Buffer.from(await page.evaluate(() => { const c = Object.assign(document.createElement('canvas'), { width: 800, height: 600 }); const g = c.getContext('2d'); g.fillStyle = '#c42a70'; g.fillRect(0, 0, 800, 600); return c.toDataURL('image/png').split(',')[1]; }), 'base64');
    await page.setInputFiles('#pick-image', [{ name: 'a.png', mimeType: 'image/png', buffer: png }]);
    await page.waitForSelector('#f-body img[data-img][src]');
    await page.click('#f-body img[data-img]');
    await page.waitForSelector('.img-tools:not([hidden])');
    const full = await page.$eval('#f-body img[data-img]', i => i.getBoundingClientRect().width);
    await page.click('.img-size[data-width="small"]');
    const small = await page.$eval('#f-body img[data-img]', i => i.getBoundingClientRect().width);
    expect(small < full * 0.5, `"Small" makes the photo smaller (${small} < ${full})`);
    await page.click('#f-title');
    expect(await page.$eval('.img-tools', b => b.hidden), 'the size bar closes when tapping elsewhere');
    await page.click('#save');
    await page.waitForSelector('#f-body', { state: 'detached' });
    const saved = await page.evaluate(async () => (await store.listPages())[0].body);
    expect(/<img data-img="[^"]+" data-width="small"/.test(saved) && saved.includes('target="_blank"'), 'the size and the links are saved');
    // sanitizer: only http(s) links, sizes from the list
    const clean = await page.evaluate(() => sanitizeHtml('<a href="javascript:alert(1)">x</a><a href="https://ok.example" onclick="x()">y</a><img data-img="img-a1-b2" data-width="huge">'));
    expect(clean === 'x<a href="https://ok.example" target="_blank" rel="noopener noreferrer">y</a><img data-img="img-a1-b2" alt="">', `the sanitizer drops unsafe links and sizes: ${clean}`);
    await context.close();
  }

  // Photo captions: shown under the photo in the page and the editor, edited from the photo bar, saved as img[data-caption].
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`captions: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('captions: ' + msg); };
    await page.goto(`${INDEX}#page/demo-5`);
    await page.waitForSelector('.rich .rich-fig .rich-cap');
    expect((await page.$eval('.rich .rich-cap', e => e.textContent)) === "Grandma's lemon pasta", 'the sample photo shows its caption');
    await page.goto(`${INDEX}#new/demo-5`);
    await page.waitForSelector('#f-body .rich-fig img[src]');
    await page.click('#f-body .rich-fig img');
    expect((await page.getAttribute('[data-caption-edit]', 'aria-pressed')) === 'true', 'the photo bar shows the photo has a caption');
    await page.click('[data-caption-edit]');
    await page.fill('#dialog-input', 'A new <b>caption</b>');
    await page.click('[data-answer="yes"]');
    expect((await page.$eval('#f-body .rich-cap', e => e.textContent)) === 'A new <b>caption</b>', 'the caption is plain text');
    const saved = await page.evaluate(() => sanitizeHtml(document.getElementById('f-body').innerHTML));
    expect(saved.includes('data-caption="A new &lt;b&gt;caption&lt;/b&gt;"') && !saved.includes('data-fig') && !saved.includes('data-cap='), `saved only as img[data-caption] (${saved.slice(0, 120)})`);
    await page.click('#f-body .rich-fig img');
    await page.click('[data-caption-edit]');
    await page.fill('#dialog-input', '');
    await page.click('[data-answer="yes"]');
    expect((await page.$$('#f-body .rich-fig')).length === 0 && !(await page.evaluate(() => document.getElementById('f-body').innerHTML)).includes('data-caption'), 'an empty caption removes it');
    await context.close();
  }

  // Voice recording (fake microphone), photo alignment with the alignment button, book controls in a fixed place.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`voice: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('voice: ' + msg); };
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#f-body');
    await page.keyboard.type('Listen:');
    await page.click('#voice-rec');
    await page.waitForSelector('#voice-bar:not([hidden])');
    await page.waitForTimeout(1300);
    expect(/Recording… 0:0[1-9]/.test(await page.textContent('#voice-time')), 'the bar shows the recording time');
    await page.click('#voice-stop');
    await page.waitForSelector('#f-body .rich-voice audio[src]');
    const saved = await page.evaluate(() => sanitizeHtml(document.getElementById('f-body').innerHTML));
    expect(/^Listen:<audio data-audio="img-[a-z0-9]+-[a-z0-9]+"><\/audio>$/.test(saved), `saved as audio[data-audio] only (${saved})`);
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    const id = await page.evaluate(async () => (await store.listPages()).find(e => (e.body || '').includes('data-audio')).id);
    await page.goto(`${INDEX}#page/${id}`);
    await page.waitForSelector('.page-view-body audio[controls][src^="data:audio"]');
    expect(true, 'the page shows a player with the recording');
    const backup = await page.evaluate(async () => { const b = await store.exportAll(); return Object.values(b.images).some(v => v.startsWith('data:audio')); });
    expect(backup, 'the recording goes into the backup');
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#voice-rec');
    await page.waitForSelector('#voice-bar:not([hidden])');
    await page.click('#voice-cancel');
    await page.waitForSelector('#voice-bar', { state: 'hidden' });
    expect(!(await page.$('#f-body audio')), 'cancel inserts nothing');

    // alignment button on a selected photo
    await page.goto(`${INDEX}#new/demo-5`);
    await page.waitForSelector('#f-body img[src]');
    await page.click('#f-body img');
    await page.click('[data-cmd="align"]');
    const aligned = await page.$eval('#f-body img', img => getComputedStyle(img.closest('div, p, li')).textAlign);
    expect(aligned === 'center' && !(await page.isHidden('.img-tools')), `the alignment button centers the selected photo and keeps it selected (${aligned})`);
    const inside = await page.evaluate(() => { const b = document.querySelector('.img-tools').getBoundingClientRect(), e = document.getElementById('f-editor').getBoundingClientRect(); return b.right <= e.right + 1; });
    expect(inside, 'the photo bar stays inside the editor');

    // Tab inside a checklist: the sub-item is still a checklist item (a box, not a bullet)
    await page.goto(`${INDEX}#new/demo-2`);
    await page.waitForSelector('#f-body ul[data-type="checklist"]');
    await page.click('#f-body ul[data-type="checklist"] > li >> nth=2');
    await page.keyboard.press('Tab');
    const nested = await page.$$eval('#f-body ul[data-type="checklist"] ul', us => us.map(u => u.dataset.type || 'bullets'));
    expect(nested.length === 1 && nested[0] === 'checklist', `Tab in a checklist makes an indented checklist item (${nested})`);
    // book: the turn buttons stay in the same place from page to page
    const where = async id => { await page.goto(`${INDEX}#diary/${id}`); await page.waitForSelector('.book-controls'); return page.$eval('.book-controls', c => Math.round(c.getBoundingClientRect().top)); };
    const tops = [await where('demo-1'), await where('demo-3'), await where('demo-4')];
    expect(new Set(tops).size === 1 && tops[0] < 844, `‹ › stay in the same place on screen (${tops})`);
    await context.close();
  }

  // Autosave in the editor: after a pause, when leaving the screen, and before the automatic backup.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__ab = { writes: [] };
      window.AndroidApp = {
        setTheme() {}, setSecure() {},
        getAutoBackup: () => JSON.stringify({ on: true, name: 'my-diary-backup.json' }),
        chooseAutoBackup() {}, stopAutoBackup() {},
        writeAutoBackup(json) { window.__ab.writes.push(json); setTimeout(() => window.onAndroidAutoBackup('saved'), 10); },
      };
    });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`autosave: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('autosave: ' + msg); };
    const count = () => page.evaluate(async () => (await store.listPages()).length);
    const before = await (async () => { await page.goto(`${INDEX}#home`); await page.waitForSelector('main'); return count(); })();
    // empty editor, leave: nothing created
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.evaluate(() => { location.hash = '#home'; });
    await page.waitForSelector('.home, main');
    await page.waitForTimeout(200);
    expect((await count()) === before, 'leaving an empty editor creates nothing');
    // typing: saved after the pause, one page only
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#f-body');
    await page.keyboard.type('Autosaved words');
    await page.waitForSelector('#f-autosave:has-text("Saved automatically")', { timeout: 5000 });
    expect((await count()) === before + 1, 'the page is saved after a pause');
    await page.keyboard.type(' and more');
    await page.waitForFunction(async () => (await store.listPages()).some(p => p.body.includes('and more')), null, { timeout: 5000 });
    expect((await count()) === before + 1, 'later saves update the same page');
    // typing and leaving at once: saved
    await page.keyboard.type(' before leaving');
    await page.evaluate(() => { location.hash = '#pages'; });
    await page.waitForSelector('#f-body', { state: 'detached' });
    expect(await page.evaluate(async () => (await store.listPages()).some(p => p.body.includes('before leaving'))), 'leaving the screen saves what was just written');
    // editing a page and emptying it keeps the old content
    await page.goto(`${INDEX}#new/demo-2`);
    await page.waitForSelector('#f-body');
    await page.evaluate(() => { const b = document.getElementById('f-body'); b.innerHTML = ''; b.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.evaluate(() => { location.hash = '#home'; });
    await page.waitForTimeout(300);
    expect(await page.evaluate(async () => !!(await store.getPage('demo-2')).body || !!(await store.getPage('demo-2')).bodyKey), 'emptying a page does not erase it');
    // going to the background: the page is saved before the backup copy
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#f-body');
    await page.keyboard.type('Straight to the cloud');
    await page.evaluate(() => window.onAndroidBackground());
    await page.waitForFunction(() => window.__ab.writes.length > 0);
    expect((await page.evaluate(() => window.__ab.writes.at(-1))).includes('Straight to the cloud'), 'the backup copy includes the page being written');
    await context.close();
  }

  // Name: no fixed name; greeting and avatar follow Settings → Profile.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`name: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('name: ' + msg); };
    await page.goto(`${INDEX}#home`);
    await page.waitForSelector('.welcome h2');
    expect((await page.textContent('.welcome h2')) === 'Hi! How was your day?', 'without a name the greeting has no name');
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#set-name');
    await page.fill('#set-name', 'Ana <b>');
    await page.click('#set-name-ok');
    await page.waitForSelector('.toast:has-text("Name saved")');
    expect(await page.evaluate(async () => store.getSetting('name')) === 'Ana <b>', 'the OK button saves the name');
    await page.goto(`${INDEX}#home`);
    await page.waitForSelector('.welcome h2');
    expect((await page.textContent('.welcome h2')) === 'Hi, Ana <b>. How was your day?' && !(await page.$('.welcome h2 b')), 'the greeting uses the name, as plain text');
    expect((await page.textContent('[data-avatar]')) === 'A', 'the avatar shows the initial');
    await context.close();
  }

  // Zoom (Settings → Appearance): slider, kept after reloading, no horizontal scroll, sidebar fits.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => failures.push(`zoom: JS error: ${e.message}`));
    const expect = (ok, msg) => { checked++; if (!ok) failures.push('zoom: ' + msg); };
    const setZoom = async v => { await page.$eval('#set-zoom', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, v); };
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#set-zoom');
    expect((await page.textContent('#zoom-value')) === '100%' && await page.isHidden('#zoom-reset'), 'starts at 100% without the reset button');
    await setZoom(150);
    expect((await page.evaluate(() => document.documentElement.style.zoom)) === '1.5' && (await page.textContent('#zoom-value')) === '150%', 'slider applies 150%');
    await page.waitForTimeout(500);                          // let Chromium commit localStorage before reloading
    await page.reload();
    await page.waitForSelector('#set-zoom');
    expect((await page.evaluate(() => document.documentElement.style.zoom)) === '1.5' && (await page.inputValue('#set-zoom')) === '150', 'zoom kept after reloading');
    expect(await page.getAttribute('#set-zoom', 'min') === '50', 'zoom goes down to 50%');
    for (const [width, z] of [[390, 150], [390, 50], [1280, 150], [1280, 50]]) {
      await page.setViewportSize({ width, height: 800 });
      await setZoom(z);
      for (const route of ['home', 'new', 'settings']) {
        await page.goto(`${INDEX}#${route}`);
        await page.waitForSelector('.topbar');
        const r = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, side: document.querySelector('.sidebar').getBoundingClientRect().height, h: innerHeight }));
        expect(!r.overflow, `no horizontal scroll at ${width}px ${z}% #${route}`);
        if (width === 1280) expect(r.side <= r.h + 1, `sidebar fits the screen at ${z}% (${r.side} > ${r.h})`);
        if (route === 'settings' && width === 390) {
          const w = await page.evaluate(() => [document.getElementById('set-zoom').getBoundingClientRect().width, document.getElementById('set-zoom').closest('.settings-section').getBoundingClientRect().width]);
          expect(w[0] >= w[1] / 2, `zoom slider not squeezed at ${width}px ${z}% (${Math.round(w[0])} of ${Math.round(w[1])})`);
        }
        await page.goto(`${INDEX}#settings`);
        await page.waitForSelector('#set-zoom');
      }
    }
    await page.click('#zoom-reset');
    expect((await page.evaluate(() => document.documentElement.style.zoom)) === '' && (await page.textContent('#zoom-value')) === '100%', 'reset goes back to 100%');
    await context.close();
  }

  // Compatibility: Portuguese routes and preference keys used up to 1.6.0 still work.
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(INDEX);
    await page.evaluate(() => { localStorage.setItem('idioma', 'pt'); localStorage.setItem('tema', 'light'); });
    for (const [old, nav] of [['calendario', 'calendar'], ['registro/demo-1', 'pages'], ['notes', 'pages'], ['notas', 'pages'], ['entry/demo-1', 'pages'], ['configuracoes', 'home']]) {
      await page.goto(`${INDEX}#${old}`);
      await page.reload();
      await page.waitForSelector('.topbar');
      const r = await page.evaluate(() => ({ lang: document.documentElement.lang, theme: document.documentElement.dataset.theme, nav: document.querySelector('[data-nav].active')?.dataset.nav }));
      checked++;
      if (r.lang !== 'pt-BR' || r.theme !== 'light' || r.nav !== nav) failures.push(`old route #${old}: ${JSON.stringify(r)}`);
    }
    await context.close();
  }

  // Real dates: the calendar and the home screen follow the device's date.
  const DATE_CASES = [
    // [simulated date, language, expected month, month cells, column of the 1st (0 = Monday)]
    ['2026-08-15T10:00:00', 'pt', 'Agosto de 2026', 42, 5],
    ['2027-01-01T09:00:00', 'en', 'January 2027', 35, 4],
    ['2028-02-29T12:00:00', 'pt', 'Fevereiro de 2028', 35, 1],
  ];
  for (const [iso, lang, month, cells, first] of DATE_CASES) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date(iso));
    await page.goto(INDEX);
    await page.evaluate(l => localStorage.setItem('lang', l), lang);
    await page.goto(`${INDEX}#calendar`);
    await page.reload();
    await page.waitForSelector('.calendar-month');
    const cal = await page.evaluate(() => {
      const spans = [...document.querySelectorAll('.calendar-grid > *')].slice(7);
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
    if (JSON.stringify(cal) !== JSON.stringify(expect)) failures.push(`calendar on ${iso.slice(0, 10)}: ${JSON.stringify(cal)} ≠ ${JSON.stringify(expect)}`);
    await context.close();
  }

  await browser.close();
  if (failures.length) {
    console.error(failures.join('\n'));
    console.error(`\n${failures.length} problem(s) in ${checked} checks.`);
    process.exit(1);
  }
  console.log(`OK: ${checked} checks without errors (${ROUTES.length} routes × 2 sizes × 2 languages × 2 themes + page flow + editor + links/sub-items/photo sizes + highlighter/colors + blocks/undo + captions + voice/photo align/book controls + text size + tags + book + calendar + search + view + backgrounds + lock + biometric + reminder + auto backup + autosave + name + zoom + backup + migration + photos + old routes + calendar on 3 dates + accessibility on every route).`);
})().catch(e => { console.error(e); process.exit(1); });
