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
};
