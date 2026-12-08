/* Editor extras: links, sub-items, photo sizes. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Editor extras: links (button, paste), sub-items in bullet lists, photo sizes; the sanitizer keeps only safe links.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`editor extras: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('editor extras: ' + msg); };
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
};
