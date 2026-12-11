/* Page backgrounds: presets, an image from the gallery, the pictures and dark papers. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Note backgrounds: a preset, an image from the gallery, shown in the page, the book and the grid.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`background: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('background: ' + msg); };
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-bg', { state: 'attached' });
    expect(!(await page.isVisible('#f-bg')) && (await page.textContent('#f-bg-name')) === 'No background', 'the background picker starts closed in the toolbar and shows the current choice');
    await page.click('.toolbar [data-cmd="pageBg"]');
    expect(await page.isVisible('#f-bg'), 'the Background tool opens the picker');
    await page.click('#f-bg-help');
    expect((await page.$$('.dialog-list li')).length === 7, 'the ? next to Background explains background pictures');
    expect(await page.$eval('.dialog', d => d.getBoundingClientRect().bottom <= innerHeight), 'the help fits on the screen (it scrolls if needed)');
    await page.click('.dialog [data-answer="ok"]');
    expect((await page.$$('#f-bg [data-bg]')).length === 32, '31 presets + no background');
    await page.click('#f-bg [data-bg="mint"]');
    expect(await page.$eval('#f-editor', el => el.classList.contains('nb-mint')), 'the editor shows the chosen background');
    await page.fill('#f-title', 'Mint note');
    await page.click('#f-body');
    await page.keyboard.type('fresh');
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    const id = await page.evaluate(async () => (await store.listPages()).find(e => e.title === 'Mint note').id);
    await page.goto(`${INDEX}#page/${id}`);
    await page.waitForSelector('.sheet.page-view.nb-mint');
    await page.goto(`${INDEX}#diary/${id}`);
    await page.waitForSelector('.sheet.book.nb-mint');
    expect(true, 'preset shown in the page and the book');
    // an image from the gallery
    await page.goto(`${INDEX}#new/${id}`);
    await page.waitForSelector('#pick-bg', { state: 'attached' });
    await page.click('.toolbar [data-cmd="pageBg"]');
    const png = Buffer.from(await page.evaluate(() => {
      const c = Object.assign(document.createElement('canvas'), { width: 400, height: 300 });
      const g = c.getContext('2d'); g.fillStyle = '#3a7bd5'; g.fillRect(0, 0, 400, 300);
      return c.toDataURL('image/png').split(',')[1];
    }), 'base64');
    await page.setInputFiles('#pick-bg', { name: 'bg.png', mimeType: 'image/png', buffer: png });
    await page.waitForFunction(() => document.getElementById('f-editor').style.getPropertyValue('--nb-img').startsWith('url("data:image/jpeg'));
    expect((await page.getAttribute('#f-bg .nb-image', 'aria-checked')) === 'true', 'the uploaded image becomes the selected background');
    await page.click('#save');
    await page.waitForSelector('.sheet.page-view.nb-image');
    await page.waitForFunction(() => document.querySelector('.sheet.page-view').style.getPropertyValue('--nb-img').startsWith('url("data:'));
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

  // Pictures and grids: every one loads; dark ones get light text under a veil, "low" ones a sky over the drawing.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const failed = [];
    page.on('requestfailed', r => failed.push(r.url()));
    page.on('pageerror', e => ctx.failures.push(`pictures: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('pictures: ' + msg); };
    await page.goto(`${INDEX}#home`);
    const names = await page.evaluate(() => NOTE_BACKGROUNDS);
    const look = async name => {
      await page.evaluate(n => store.savePage({ id: 'demo-1', background: n }), name);
      await page.goto(`${INDEX}#page/demo-1`);
      await page.reload();
      await page.waitForSelector('.sheet.page-view');
      return page.evaluate(() => { const el = document.querySelector('.sheet.page-view'), cs = getComputedStyle(el);
        return { cls: el.className, bg: cs.backgroundImage, color: cs.color }; });
    };
    const light = c => c.match(/\d+/g).slice(0, 3).reduce((a, b) => a + +b, 0) > 600;
    for (const n of ['grid', 'gridFine', 'indigo', 'bike', 'study', 'cosmos', 'hills', 'clouds', 'moon', 'aurora', 'peaks', 'dusk', 'planets', 'starry', 'seaset', 'lake']) {
      expect(names.includes(n), n + ' is offered');
      const r = await look(n);
      const pic = !['grid', 'gridFine', 'indigo'].includes(n);
      expect(!pic || r.bg.includes(`/backgrounds/${n}.webp`), `${n}: the picture is drawn (${r.bg.slice(0, 80)})`);
      expect(r.cls.includes('nb-dark') === light(r.color), `${n}: light text exactly on dark papers (${r.color})`);
    }
    expect(failed.length === 0, 'no picture failed to load: ' + failed.join(', '));
    expect((await look('aurora')).cls.includes('nb-pic nb-dark') && (await look('bike')).cls.includes('nb-pic-low'), 'classes for a dark picture and a drawing at the bottom');
    expect((await look('grid')).bg.split('rgb(251, 253, 242)').length >= 3, 'the grid draws two sets of lines');
    await page.goto(`${INDEX}#new/demo-1`);
    await page.click('.toolbar [data-cmd="pageBg"]');
    expect(await page.$eval('#f-bg [data-bg="lake"]', b => getComputedStyle(b).backgroundImage.includes('lake.webp')), 'the swatch shows its picture');
    await context.close();
  }
};
