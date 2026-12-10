/* Page backgrounds. */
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
    expect(!(await page.isVisible('#f-bg')) && (await page.textContent('#f-bg-name')) === 'No background', 'the background picker starts folded and shows the current choice');
    await page.click('#f-bg-help');
    expect((await page.$$('.dialog-list li')).length === 7 && !(await page.$eval('#f-bg-fold', d => d.open)), 'the ? next to Background explains background pictures without unfolding');
    expect(await page.$eval('.dialog', d => d.getBoundingClientRect().bottom <= innerHeight), 'the help fits on the screen (it scrolls if needed)');
    await page.click('.dialog [data-answer="ok"]');
    await page.click('#f-bg-label');
    expect((await page.$$('#f-bg [data-bg]')).length === 16, '15 presets + no background');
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
    await page.click('#f-bg-label');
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
};
