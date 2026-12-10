/* The editor's clipboard buttons through the simulated Android bridge (the app hides the phone's floating selection
   menu): select all, cut, copy, paste, translate. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Editor clipboard buttons (the app hides the phone's floating selection menu): select all, cut, copy, paste, translate.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__clip = { text: '', translated: '' };
      window.AndroidApp = {
        setTheme() {}, setSecure() {},
        copyText(plain) { window.__clip.text = plain; },
        readClipboard: () => window.__clip.text,
        translate(text) { window.__clip.translated = text; },
      };
    });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`clipboard: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('clipboard: ' + msg); };
    const clip = () => page.evaluate(() => window.__clip);
    const text = () => page.$eval('#f-body', e => e.innerText.trim());
    const off = cmd => page.$eval(`[data-cmd="${cmd}"]`, b => b.disabled);
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    const order = await page.$$eval('.tool-strip .tool-group:first-child [data-cmd]', bs => bs.map(b => b.dataset.cmd).join(','));
    expect(order === 'selectAll,cut,copy,paste,translate', `the clipboard group comes first (${order})`);
    await page.click('#f-body');
    await page.keyboard.type('Market');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Bananas');
    expect((await off('cut')) && (await off('copy')) && (await off('translate')) && !(await off('paste')), 'cut, copy and translate are off without selected text');
    await page.click('[data-cmd="selectAll"]');
    expect(!(await off('copy')), 'select all selects the page text and turns copy on');
    await page.click('[data-cmd="copy"]');
    expect((await clip()).text.replace(/\n+/g, '|') === 'Market|Bananas', `copy keeps the line breaks (${JSON.stringify((await clip()).text)})`);
    await page.click('[data-cmd="translate"]');
    expect((await clip()).translated.includes('Bananas'), 'translate sends the selected text');
    await page.click('[data-cmd="cut"]');
    expect((await text()) === '', `cut removes the text (${await text()})`);
    await page.click('[data-cmd="paste"]');
    await page.waitForFunction(() => document.getElementById('f-body').innerText.includes('Bananas'));
    expect(true, 'paste puts the text back');
    await page.click('[data-history="undo"]');
    expect(!(await text()).includes('Bananas'), 'paste is one undo step');
    await page.evaluate(() => { window.__clip.text = ''; });
    await page.click('[data-cmd="paste"]');
    await page.waitForSelector('.toast:has-text("Nothing to paste")');
    expect(true, 'an empty clipboard says so');
    await context.close();
  }
};
