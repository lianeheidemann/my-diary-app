/* Blocks, snippet styles and undo/redo. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Blocks and snippet styles: size/font, clear formatting, indent, quote, highlight box, divider, undo/redo.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`blocks: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('blocks: ' + msg); };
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
    await page.click('[data-cmd="font"]');
    expect((await page.$$eval('.tool-palette:not([hidden]) .swatch', s => s.map(x => x.dataset.paint.split(':')[0]).join())) === 'font,font,font,font', 'the font tool has its own row of 4 fonts');
    await page.click('[data-cmd="text"]');
    expect((await page.$$eval('.tool-palette:not([hidden]) .swatch', s => s.map(x => x.dataset.paint.split(':')[0]).join())) === 'fs,fs,fs,fs,fs', 'the size tool has its own row of 5 sizes');
    await page.click('.swatch[data-paint="fs:large"]');
    await select(6, 11);
    await page.click('[data-cmd="font"]');
    await page.click('.swatch[data-paint="font:hand"]');
    expect((await body()) === '<span data-fs="large">hello</span> <span data-font="hand">world</span>', `size and font per snippet (${await body()})`);
    expect((await page.getAttribute('[data-cmd="font"]', 'aria-pressed')) === 'true' && (await page.getAttribute('[data-cmd="text"]', 'aria-pressed')) === 'false', 'the font tool shows a snippet with a font, the size tool does not');
    await select(1, 2);
    await page.waitForTimeout(50);
    expect((await page.getAttribute('[data-cmd="text"]', 'aria-pressed')) === 'true' && (await page.getAttribute('[data-cmd="font"]', 'aria-pressed')) === 'false', 'the size tool shows a snippet with a size');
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
    expect((await page.$$('.tool-palette:not([hidden]) .swatch')).length === 6, 'the box row has reminder, idea, gratitude, a simple box, none and the color wheel');
    await page.click('.swatch[data-paint="idea"]');
    expect((await body()).includes('data-box="idea"'), 'highlight box');
    const label = await page.$eval('#f-body [data-box="idea"]', e => getComputedStyle(e, '::before').content);
    expect(label === `"Idea"`, `the box shows its title (${label})`);
    const noteLabel = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--box-label-gratitude').trim());
    expect(noteLabel === `"Note"`, `the pink box is titled Note (${noteLabel})`);
    // a box in any color: the wheel, brightness and Apply
    await page.click('[data-cmd="box"]');
    await page.click('.swatch[data-paint="wheel"]');
    await page.waitForSelector('.tool-palette:not([hidden]) .color-wheel');
    const wb = await (await page.$('.color-wheel')).boundingBox();
    await page.mouse.click(wb.x + wb.width - 4, wb.y + wb.height / 2);          // right edge: red, full saturation
    await page.click('[data-wheel="apply"]');
    const custom = await page.$eval('#f-body [data-box]', e => ({ box: e.dataset.box, color: e.dataset.boxColor, bg: getComputedStyle(e).backgroundColor, before: getComputedStyle(e, '::before').content }));
    expect(custom.box === 'custom' && (c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return /^#[0-9a-f]{6}$/.test(c) && r > 150 && g < 40 && b < 40; })(custom.color || '') && custom.bg !== 'rgba(0, 0, 0, 0)' && custom.before === 'none', `a box in a chosen color (${JSON.stringify(custom)})`);
    expect((await page.$('.tool-palette[hidden]')) !== null, 'Apply closes the picker');
    await page.click('[data-cmd="box"]');
    await page.click('.swatch[data-paint="wheel"]');
    const startHex = await page.$eval('.color-wheel', w => w.getAttribute('aria-valuetext'));
    expect(startHex === custom.color, `the wheel starts from the box's color (${startHex})`);
    await page.click('[data-wheel="back"]');
    expect((await page.$$('.tool-palette:not([hidden]) .swatch')).length === 6, 'Back returns to the boxes');
    await page.click('.swatch[data-paint="idea"]');
    expect(await page.$eval('#f-body [data-box]', e => e.dataset.box === 'idea' && !e.dataset.boxColor), 'a named box drops the chosen color');
    const boxSafe = await page.evaluate(() => sanitizeHtml('<div data-box="custom" data-box-color="#A1B2C3" style="--box-custom:#a1b2c3">a</div><div data-box="custom" data-box-color="red;x">b</div><div data-box="custom">c</div><div data-box="idea" data-box-color="#a1b2c3">d</div>'));
    expect(boxSafe === '<div data-box="custom" data-box-color="#a1b2c3">a</div><div>b</div><div>c</div><div data-box="idea">d</div>', `sanitizer keeps only valid chosen colors (${boxSafe})`);
    await page.click('[data-cmd="divider"]');
    expect((await body()).includes('<hr>'), 'divider line');
    const clean = await page.evaluate(() => sanitizeHtml('<div data-indent="9" data-box="evil">a</div><p data-indent="2" data-box="gratitude">b</p><blockquote onclick="x()">c</blockquote><hr style="x"><span data-fs="huge" data-font="comic">d</span><span data-fs="xl" data-font="mono">e</span>'));
    expect(clean === '<div>a</div><p data-indent="2" data-box="gratitude">b</p><blockquote>c</blockquote><hr><span>d</span>'.replace('<span>d</span>', 'd') + '<span data-fs="xl" data-font="mono">e</span>', `sanitizer keeps only known blocks and styles (${clean})`);

    // Enter on an empty line of a box or a quote leaves it (a box at the end of the page isn't a trap).
    for (const [cmd, swatch, sel] of [['box', '.swatch[data-paint="idea"]', '[data-box]'], ['quote', null, 'blockquote']]) {
      await page.evaluate(() => { document.getElementById('f-body').innerHTML = ''; });
      await page.click('#f-body');
      await page.keyboard.type('a');
      await page.click(`[data-cmd="${cmd}"]`);
      if (swatch) await page.click(swatch);
      await page.click('#f-body');
      await page.keyboard.press('End');
      await page.keyboard.press('Enter');
      expect((await page.$$(`#f-body ${sel}`)).length === 2, `${cmd}: Enter after text continues it (${await body()})`);
      await page.keyboard.press('Enter');
      await page.keyboard.type('b');
      const boxes = await page.$$eval(`#f-body ${sel}`, l => l.map(x => x.textContent).join());
      const all = await page.$eval('#f-body', e => e.textContent);
      expect(boxes === 'a' && all === 'ab', `${cmd}: Enter on an empty line leaves it (${await body()})`);
    }
    await context.close();
  }
};
