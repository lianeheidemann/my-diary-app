/* Book: bookmark, footer, background only, spiral binding, turning pages (with and without the animation). */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Book: bookmark ribbon. #diary (no id) opens on the bookmarked page; one bookmark; falls back to the latest.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`bookmark: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('bookmark: ' + msg); };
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
    ctx.checked++;
    if (JSON.stringify(links) !== JSON.stringify([['Open page', '#page/demo-1']])) ctx.failures.push('book footer: only "Open page" expected, got ' + JSON.stringify(links));
    await context.close();
  }

  // Book: only the page background, no decoration drawn over the text.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('book: ' + msg); };
    await page.goto(`${INDEX}#diary/demo-3`);
    await page.waitForSelector('.book');
    expect((await page.$$('.book-branch')).length === 0, 'the book has no plant drawing');
    await context.close();
  }

  // Book: opens on the newest page, turns with arrows, keys and swipe.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`book: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('book: ' + msg); };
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

  // Book: spiral rings over the left edge; the text stays clear of them.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('spiral: ' + msg); };
    await page.goto(`${INDEX}#diary/demo-1`);
    await page.waitForSelector('.book');
    const g = await page.evaluate(() => {
      const box = document.querySelector('.book-box'), sheet = box.querySelector('.sheet').getBoundingClientRect();
      const rings = ['::before', '::after'].map(p => { const cs = getComputedStyle(box, p); return { content: cs.content, mask: cs.maskImage || cs.webkitMaskImage, left: parseFloat(cs.left), width: parseFloat(cs.width) }; });
      const z = parseFloat(document.documentElement.style.zoom) || 1, b = box.getBoundingClientRect();
      const ringLeft = b.left + rings[0].left * z, ringRight = ringLeft + rings[0].width * z;
      const text = document.querySelector('.book-copy').getBoundingClientRect();
      return { rings, ringLeft, ringRight, sheetLeft: sheet.left, textLeft: text.left };
    });
    expect(g.rings.every(r => r.content !== 'none' && /url\(/.test(r.mask)), 'two masked ring strips: ' + JSON.stringify(g.rings));
    expect(g.ringLeft < g.sheetLeft && g.ringRight > g.sheetLeft, 'the rings sit over the left edge of the sheet');
    expect(g.textLeft >= g.ringRight, 'the text starts after the rings');
    await context.close();
  }

  // Book: with motion, next lifts the sheet (.turn-out) before changing page; previous lands with .turn-in.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`turn: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('turn: ' + msg); };
    await page.goto(`${INDEX}#diary/demo-3`);
    await page.waitForSelector('.book');
    await page.click('[aria-label="Next page"]');
    expect(await page.evaluate(() => document.querySelector('.sheet.book').classList.contains('turn-out') && location.hash === '#diary/demo-3'), 'next starts the turn on the same page');
    await page.waitForFunction(() => location.hash === '#diary/demo-2' && document.querySelector('.page-num')?.textContent === '4 / 5');
    expect(true, 'then the next page shows');
    await page.click('[aria-label="Previous page"]');
    await page.waitForFunction(() => document.querySelector('.page-num')?.textContent === '3 / 5');
    expect(await page.evaluate(() => document.querySelector('.sheet.book').classList.contains('turn-in')), 'previous page comes down with .turn-in');
    await page.waitForFunction(() => !document.querySelector('.sheet.book').classList.contains('turn-in'));
    const op = await page.evaluate(() => getComputedStyle(document.querySelector('.book-controls')).opacity);
    expect(op === '1', 'the controls are back after the turn, opacity ' + op);
    await context.close();
  }

  // Book: with reduced motion, the page changes at once, with no turning class.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('turn (reduced): ' + msg); };
    await page.goto(`${INDEX}#diary/demo-3`);
    await page.waitForSelector('.book');
    await page.click('[aria-label="Previous page"]');
    await page.waitForFunction(() => document.querySelector('.page-num')?.textContent === '2 / 5');
    expect(await page.evaluate(() => !document.querySelector('.sheet.book').matches('.turn-in, .turn-out')), 'no turning class');
    await context.close();
  }
};
