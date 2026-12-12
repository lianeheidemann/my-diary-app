/* The editor's clipboard buttons through the simulated Android bridge (the app hides the phone's floating selection
   menu): select all, cut, copy, paste, translate; pasting photos. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Editor clipboard buttons (the app hides the phone's floating selection menu): select all, cut, copy, paste, translate.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__clip = { text: '', translated: '', image: '', sent: '' };
      window.AndroidApp = {
        setTheme() {}, setSecure() {},
        copyText(plain) { window.__clip.text = plain; },
        readClipboard: () => window.__clip.text,
        readClipboardImage: () => window.__clip.image,
        takePastedImage: () => { const u = window.__clip.sent; window.__clip.sent = ''; return u; },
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

    // Pasting photos: the Paste button, the keyboard's clipboard (Android) and a paste event with an image file.
    const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const photos = () => page.$$eval('#f-body img[data-img]', l => l.length);
    await page.evaluate(png => { window.__clip.image = png; window.__clip.text = 'not this'; }, PNG);
    await page.click('[data-cmd="paste"]');
    await page.waitForFunction(() => document.querySelectorAll('#f-body img[data-img]').length === 1);
    expect(!(await text()).includes('not this'), 'the Paste button puts the clipboard image in as a photo, not the text');
    await page.evaluate(png => { window.__clip.image = ''; window.__clip.sent = png; window.onAndroidPastedImage(); }, PNG);
    await page.waitForFunction(() => document.querySelectorAll('#f-body img[data-img]').length === 2);
    expect((await clip()).sent === '', 'an image sent by the keyboard is taken once and inserted');
    await page.evaluate(async png => {
      const blob = await (await fetch(png)).blob();
      const dt = new DataTransfer();
      dt.items.add(new File([blob], 'p.png', { type: 'image/png' }));
      dt.setData('text/plain', 'not this either');
      document.getElementById('f-body').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    }, PNG);
    await page.waitForFunction(() => document.querySelectorAll('#f-body img[data-img]').length === 3);
    expect(!(await text()).includes('not this either'), `a pasted image file becomes a photo without its text (${await photos()} photos)`);
    await context.close();
  }
};
