/* Editor basics: bold, checklist and the HTML sanitizer. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Editor: bold, checklist (tap the box), and the HTML sanitizer.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`editor: JS error: ${e.message}`));
    page.on('dialog', d => { ctx.failures.push('editor: unexpected dialog ' + d.message()); d.dismiss(); });
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('editor: ' + msg); };
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#f-body');
    await page.keyboard.type('plain ');
    await page.click('[data-cmd="bold"]');
    expect((await page.getAttribute('[data-cmd="bold"]', 'aria-pressed')) === 'true', 'bold button should show it is on');
    await page.keyboard.type('strong');
    await page.click('[data-cmd="bold"]');
    await page.keyboard.press('Enter');
    await page.click('[data-cmd="checklist"]');
    await page.keyboard.type('buy flowers');
    const box = await page.$eval('#f-body ul[data-type="checklist"] > li', li => { const r = li.getBoundingClientRect(); return { x: r.left + 4, y: r.top + r.height / 2 }; });
    await page.mouse.click(box.x, box.y);
    expect((await page.getAttribute('#f-body li', 'data-checked')) === 'true', 'tapping the box should check the item');
    const offset = await page.$eval('#f-body ul[data-type="checklist"] > li', li => {
      const range = document.createRange(); range.selectNodeContents(li.firstChild);
      const text = range.getClientRects()[0], box = getComputedStyle(li, '::before');
      const z = parseFloat(document.documentElement.style.zoom) || 1;   // CSS values are before the app's zoom, rects after
      return Math.abs(li.getBoundingClientRect().top + (parseFloat(box.top) + parseFloat(box.height) / 2) * z - (text.top + text.height / 2));
    });
    expect(offset <= 2, `checklist box should be centered on the first line of text (off by ${offset}px)`);
    await page.fill('#f-title', 'Formatted');
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    const saved = await page.evaluate(async () => (await store.listPages()).find(e => e.title === 'Formatted').body);
    expect(/<b>strong<\/b>/.test(saved), `bold should be saved as <b>: ${saved}`);
    expect(/<ul data-type="checklist"><li data-checked="true">buy flowers<\/li><\/ul>/.test(saved), `checked checklist item should be saved: ${saved}`);
    // anything outside the allowlist is dropped, on save and on display
    const id = await page.evaluate(async () => (await store.savePage({ date: '2026-12-08', title: 'Unsafe', body: '<img src=x onerror="window.pwned=1"><b onclick="window.pwned=2">ok</b><script>window.pwned=3</script><a href="javascript:alert(1)">link</a>' })).id);
    await page.goto(`${INDEX}#page/${id}`);
    await page.waitForSelector('.page-view-body b');
    await page.goto(`${INDEX}#diary/${id}`);
    await page.waitForSelector('.book-copy b');
    const r = await page.evaluate(() => ({ pwned: window.pwned, html: document.querySelector('.book-copy').innerHTML }));
    expect(r.pwned === undefined && r.html === '<b>ok</b>link', `unsafe HTML should be removed: ${JSON.stringify(r)}`);
    // numbered list and alignment
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#f-body');
    await page.click('[data-cmd="numbered"]');
    await page.keyboard.type('first');
    await page.keyboard.press('Enter');
    await page.keyboard.type('second');
    expect((await page.getAttribute('[data-cmd="numbered"]', 'aria-pressed')) === 'true', 'numbered button shows it is on');
    await page.click('[data-cmd="list"]');                       // numbers → bullets
    expect(await page.$eval('#f-body', el => !!el.querySelector('ul') && !el.querySelector('ol')), 'numbered list converts to bullets');
    await page.click('[data-cmd="numbered"]');                   // and back
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');                          // leave the list
    await page.keyboard.type('Centered title');
    // one alignment button: each tap goes to the next alignment and its icon follows
    const alignState = () => page.$eval('[data-cmd="align"]', b => b.dataset.align + '|' + b.getAttribute('aria-label'));
    const paraAlign = () => page.evaluate(() => { const n = getSelection().anchorNode; const b = (n.nodeType === 1 ? n : n.parentElement).closest('div, p, li'); return b && b.id !== 'f-body' ? (b.dataset.align || 'left') : 'left'; });
    expect((await alignState()) === 'left|Alignment: left', 'alignment button starts at left');
    const seen = [];
    for (let i = 0; i < 4; i++) { await page.click('[data-cmd="align"]'); seen.push((await alignState()).split('|')[0] + '/' + (await paraAlign())); }
    expect(seen.join() === 'center/center,right/right,justify/justify,left/left', `tapping cycles center → right → justify → left: ${seen}`);
    await page.click('[data-cmd="align"]');                      // center
    expect((await page.getAttribute('[data-cmd="align"]', 'aria-pressed')) === 'true' && (await alignState()) === 'center|Alignment: center', 'button shows "center" and is highlighted');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Justified paragraph');
    await page.click('[data-cmd="align"]');                      // the new line was center → right
    expect((await alignState()).startsWith('right'), 'next tap on the new line goes to right');
    await page.click('#f-body div[data-align="center"]');        // caret back in the centered title
    await page.waitForFunction(() => document.querySelector('[data-cmd="align"]').dataset.align === 'center');
    expect(true, 'moving the caret updates the icon to that paragraph');
    await page.fill('#f-title', 'Aligned');
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    const aligned = await page.evaluate(async () => (await store.listPages()).find(e => e.title === 'Aligned').body);
    expect(/<ol><li>first<\/li><li>second<\/li><\/ol>/.test(aligned), `numbered list saved as <ol>: ${aligned}`);
    expect(/<div data-align="center">Centered title<\/div>/.test(aligned) && /<div data-align="right">Justified paragraph<\/div>/.test(aligned) && !/style=/.test(aligned), `alignment saved as data-align, never style: ${aligned}`);
    const shown = await page.evaluate(async () => { const e = (await store.listPages()).find(x => x.title === 'Aligned'); location.hash = '#page/' + e.id; await new Promise(r => setTimeout(r, 300)); return getComputedStyle(document.querySelector('.page-view-body [data-align="center"]')).textAlign; });
    expect(shown === 'center', `alignment shown in the page (${shown})`);
    expect(await page.evaluate(() => sanitizeHtml('<p style="text-align:justify;color:red">a</p><div data-align="evil">b</div>')) === '<p data-align="justify">a</p><div>b</div>', 'sanitizer keeps only known alignments');
    // the old toolbar buttons that did nothing are gone
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('.toolbar');
    expect((await page.$$('.toolbar [data-cmd]')).length === 25 && !(await page.$('[data-cmd="translate"]')) && (await page.$$('.attach')).length === 3, 'toolbar should have select all/cut/copy/paste (no translate outside Android), B/I/U/S, highlighter, color, size, font, link, clear, 3 lists, alignment, 2 indents, quote, box and divider, text size and background; attach row: image, camera and microphone');
    const rows = await page.$$eval('.toolbar [data-cmd]', bs => new Set(bs.map(b => Math.round(b.getBoundingClientRect().top))).size);
    expect(rows === 1, `all tools are in one row on a phone (${rows} rows)`);
    // the row scrolls sideways; the arrow at the end shows the hidden tools and then goes back
    await page.waitForSelector('.tool-more:not([hidden])');
    const align = await page.$('.toolbar [data-cmd="divider"]');
    const inView = async () => page.evaluate(el => { const r = el.getBoundingClientRect(), s = document.querySelector('.tool-strip').getBoundingClientRect(); return r.right <= s.right + 1 && r.left >= s.left - 1; }, align);
    expect(!(await inView()), 'on a phone some tools start hidden to the right');
    // wait for each smooth scroll to stop before the next tap (slow machines, e.g. CI, are still scrolling after 250ms)
    const settled = () => page.waitForFunction(() => new Promise(r => { const s = document.querySelector('.tool-strip'), a = s.scrollLeft; setTimeout(() => r(s.scrollLeft === a), 150); }), null, { polling: 50 });
    for (let i = 0; i < 20 && (await page.getAttribute('.tool-more', 'data-end')) !== 'true'; i++) { await page.click('.tool-more'); await page.waitForTimeout(100); await settled(); }
    await page.waitForFunction(() => document.querySelector('.tool-more').dataset.end === 'true');
    expect(await inView(), '› shows the hidden tools');
    expect((await page.getAttribute('.tool-more', 'aria-label')) === 'Back to the first tools', 'at the end the arrow goes back');
    await page.click('.tool-more');
    await page.waitForFunction(() => document.querySelector('.tool-strip').scrollLeft === 0);
    expect(true, '‹ goes back to the first tools');
    await context.close();
  }
};
