/* Text size per page. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Text size per page: editor preview, page screen, book, default, checklist alignment.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`size: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('size: ' + msg); };
    const size = sel => page.$eval(sel, el => getComputedStyle(el).fontSize);
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-size', { state: 'attached' });
    expect(!(await page.isVisible('#f-size')), 'Text size starts closed in the toolbar');
    await page.click('.toolbar [data-cmd="pageSize"]');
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
    await page.waitForSelector('#f-size', { state: 'attached' });
    await page.click('.toolbar [data-cmd="pageSize"]');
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
    await page.waitForSelector('#f-size', { state: 'attached' });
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
        const z = parseFloat(document.documentElement.style.zoom) || 1;   // CSS values are before the app's zoom, rects after
        return Math.abs(li.getBoundingClientRect().top + (parseFloat(box.top) + parseFloat(box.height) / 2) * z - (text.top + text.height / 2));
      });
      expect(off <= 2, `checklist box centered at ${n}px (off by ${off}px)`);
    }
    await context.close();
  }
};
