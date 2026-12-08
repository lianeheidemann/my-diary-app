/* Photos in the text and older pages with photos attached below the text. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Photos in the text: inserted at the cursor (resized to 1600px), kept after saving, enlarge, removed photos are deleted,
  // deleting the page deletes them; only ids of our own photos survive the sanitizer.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`photos: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('photos: ' + msg); };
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

  // Older pages with photos attached below the text still show them (thumbnail, enlarge).
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`old photos: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('old photos: ' + msg); };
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
};
