/* Highlighter and text color. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Highlighter and text color: palette under the toolbar, replace (no nesting), remove, saved by name only.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`colors: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('colors: ' + msg); };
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
};
