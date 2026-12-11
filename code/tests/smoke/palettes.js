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
    expect((await page.$$('.tool-palette:not([hidden]) .swatch')).length === 7, 'the highlighter opens 5 colors + "none" + the color wheel');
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
    expect((await page.$$('.tool-palette:not([hidden]) .swatch')).length === 8, 'text color opens 6 colors + "default" + the color wheel');
    await page.click('.swatch[data-paint="red"]');
    expect((await page.$eval('#f-body [data-color="red"]', s => s.textContent).catch(() => '')) === 'without fail', 'the selection gets the red color');
    expect(!(await page.$('#f-body [style]')), 'no inline styles stay in the text');
    await select(4, 11);
    await page.click('[data-cmd="highlight"]');
    await page.click('.swatch[data-paint=""]');
    expect(!(await page.$('#f-body [data-hl]')), '"No highlight" removes it');
    // any color on the wheel: highlighter on "Buy", text color on "tomorrow"
    const wheelPick = async (cmd, fx, fy) => {
      await page.click(`[data-cmd="${cmd}"]`);
      await page.click('.swatch[data-paint="wheel"]');
      const r = await (await page.$('.tool-palette .color-wheel')).boundingBox();
      await page.mouse.click(r.x + r.width * fx, r.y + r.height * fy);
      await page.click('.tool-palette [data-wheel="apply"]');
    };
    await select(0, 3);
    await wheelPick('highlight', 0.95, 0.5);                          // red side of the wheel
    const hl = await page.$eval('#f-body [data-hl^="#"]', s => [s.textContent, s.dataset.hl, getComputedStyle(s).backgroundColor]).catch(() => []);
    expect(hl[0] === 'Buy' && /^#[0-9a-f]{6}$/.test(hl[1]) && hl[2] !== 'rgba(0, 0, 0, 0)', `the wheel highlights in any color (${hl})`);
    await select(12, 20);
    await wheelPick('color', 0.5, 0.95);                              // blue side of the wheel
    const tc = await page.$eval('#f-body [data-color^="#"]', s => [s.textContent, s.dataset.color, getComputedStyle(s).color]).catch(() => []);
    expect(tc[0] === 'tomorrow' && /^#[0-9a-f]{6}$/.test(tc[1]) && /rgb\(\d+, \d+, (1[5-9]\d|2\d\d)\)/.test(tc[2]), `the wheel colors the text in any color (${tc})`);
    await select(0, 3);
    await page.click('[data-cmd="highlight"]');
    await page.click('.swatch[data-paint="wheel"]');
    expect((await page.$eval('.tool-palette .color-wheel', w => w.getAttribute('aria-valuetext'))) === hl[1], 'the wheel starts from the color at the cursor');
    await page.click('.tool-palette [data-wheel="back"]');
    expect((await page.$$('.tool-palette:not([hidden]) .swatch[data-hl]')).length === 5, 'Back returns to the highlighter colors');
    await page.click('.swatch[data-paint="yellow"]');
    expect((await page.$$('#f-body [data-hl]')).length === 1 && !!(await page.$('#f-body [data-hl="yellow"]')), 'a named color replaces a wheel color');
    await page.click('[data-history="undo"]');
    expect(!!(await page.$('#f-body [data-hl^="#"]')), 'undo brings the wheel color back');
    await page.click('#save');
    await page.waitForSelector('#f-body', { state: 'detached' });
    const body = await page.evaluate(async () => (await store.listPages())[0].body);
    expect(body.includes('<span data-color="red">without fail</span>'), `the color is saved by name: ${body}`);
    expect(body.includes(`<span data-hl="${hl[1]}">Buy</span>`) && body.includes(`<span data-color="${tc[1]}">tomorrow</span>`) && !body.includes('style'), `wheel colors are saved as #rrggbb: ${body}`);
    const hex = await page.evaluate(() => sanitizeHtml('<span data-hl="#ABCDEF">a</span><span data-color="#12345">b</span><span data-color="#00ff00" style="x">c</span>'));
    expect(hex === '<span data-hl="#abcdef">a</span>b<span data-color="#00ff00">c</span>', `the sanitizer keeps only #rrggbb: ${hex}`);
    const clean = await page.evaluate(() => sanitizeHtml('<span data-hl="yellow" style="color:red">a</span><span data-color="evil" onclick="x()">b</span><span data-hl="gold">c</span>'));
    expect(clean === '<span data-hl="yellow">a</span>bc', `the sanitizer keeps only known color names: ${clean}`);
    await context.close();
  }

  // Text size and Background: tools of the toolbar (Page group) that open their panel; one panel or palette at a time.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`panels: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('panels: ' + msg); };
    const open = () => page.$$eval('.toolbar .tool-panel:not([hidden]), .toolbar .tool-palette:not([hidden])', p => p.map(x => x.dataset.panel || 'palette'));
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('.toolbar [data-cmd="pageSize"]');
    expect(await page.$$eval('.tool-strip .tool-group:last-child [data-cmd]', b => b.map(x => x.dataset.cmd).join()) === 'pageSize,pageBg', 'the Page group holds Text size and Background');
    expect(!(await page.$('.sheet-extras #f-size')) && !(await page.$('.sheet-extras #f-bg')), 'the card under the text no longer has them');
    expect((await open()).length === 0, 'every panel starts closed');
    await page.click('.toolbar [data-cmd="pageSize"]');
    expect((await open()).join() === 'pageSize' && await page.getAttribute('[data-cmd="pageSize"]', 'aria-expanded') === 'true', 'Text size opens its panel');
    expect(!(await page.evaluate(() => document.activeElement === document.getElementById('f-body'))), 'opening a panel does not focus the text (no keyboard)');
    await page.click('.toolbar [data-cmd="pageBg"]');
    expect((await open()).join() === 'pageBg' && await page.getAttribute('[data-cmd="pageSize"]', 'aria-expanded') === 'false', 'Background replaces it');
    await page.click('#f-body');
    await page.keyboard.type('hello');
    await page.click('.toolbar [data-cmd="highlight"]');
    expect((await open()).join() === 'palette', 'a palette closes the panel');
    await page.click('.toolbar [data-cmd="pageBg"]');
    expect((await open()).join() === 'pageBg', 'a panel closes the palette');
    await page.click('.toolbar [data-cmd="pageBg"]');
    expect((await open()).length === 0, 'tapping the tool again closes it');
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    expect(fits, 'no sideways scroll at 390px');
    await context.close();
  }
};
