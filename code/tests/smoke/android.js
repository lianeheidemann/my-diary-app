/* Android-only features through the simulated bridge: daily reminder, automatic backup and the editor's clipboard buttons. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Daily reminder: Android bridge (simulated) and the browser notice.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__rem = { enabled: false, hour: 20, minute: 0, answer: 'ok' };
      window.AndroidApp = {
        setTheme() {}, setSecure() {},
        getReminder: () => JSON.stringify({ enabled: window.__rem.enabled, hour: window.__rem.hour, minute: window.__rem.minute }),
        setReminder(h, m, title, text, channel) {
          Object.assign(window.__rem, { enabled: window.__rem.answer === 'ok', hour: h, minute: m, title, text, channel });
          setTimeout(() => window.onAndroidReminder && window.onAndroidReminder(window.__rem.answer), 10);
        },
        cancelReminder() { window.__rem.enabled = false; },
      };
    });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`reminder: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('reminder: ' + msg); };
    const rem = () => page.evaluate(() => window.__rem);
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#rem-toggle[aria-pressed="false"]');
    await page.fill('#rem-time', '21:30');
    await page.click('#rem-toggle');
    await page.waitForSelector('#rem-toggle[aria-pressed="true"]');
    let r = await rem();
    expect(r.enabled && r.hour === 21 && r.minute === 30 && r.title === 'A moment for your diary', `turning it on schedules 21:30 in English: ${JSON.stringify(r)}`);
    await page.fill('#rem-time', '07:05');
    await page.dispatchEvent('#rem-time', 'change');
    await page.waitForFunction(() => window.__rem.hour === 7 && window.__rem.minute === 5);
    expect(true, 'changing the time reschedules it');
    expect(!(await page.$('[data-set-lang], [data-set-theme]')), 'settings has no theme or language choice (they are on the home screen)');
    await page.evaluate(() => toggleLang());
    await page.waitForFunction(() => window.__rem.title === 'Um momento para o seu diário');
    expect(true, 'the notification text follows the language');
    await page.click('#rem-toggle');
    await page.waitForSelector('#rem-toggle[aria-pressed="false"]');
    expect(!(await rem()).enabled, 'turning it off cancels it');
    // notifications not allowed: stays off with a message
    await page.evaluate(() => { window.__rem.answer = 'denied'; });
    await page.click('#rem-toggle');
    await page.waitForSelector('.toast:has-text("bloqueadas")');
    await page.waitForSelector('#rem-toggle[aria-pressed="false"]');
    expect(!(await rem()).enabled, 'denied permission keeps it off and explains why');
    await context.close();
    // browser: not available
    const ctx2 = await browser.newContext();
    const p2 = await ctx2.newPage();
    await p2.goto(`${INDEX}#settings`);
    await p2.waitForSelector('#settings-reminder');
    expect((await p2.textContent('#settings-reminder')).includes('Available in the Android app') && !(await p2.$('#rem-toggle')), 'the browser shows "available in the app"');
    await ctx2.close();
  }

  // Automatic backup: Android bridge (simulated) and the browser notice.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__ab = { on: false, name: '', writes: [], answer: 'saved' };
      const reply = r => setTimeout(() => window.onAndroidAutoBackup && window.onAndroidAutoBackup(r), 10);
      window.AndroidApp = {
        setTheme() {}, setSecure() {},
        getAutoBackup: () => JSON.stringify({ on: window.__ab.on, name: window.__ab.name }),
        chooseAutoBackup(name) { Object.assign(window.__ab, { on: true, name }); reply('chosen'); },
        writeAutoBackup(json) {
          window.__ab.writes.push(json);
          if (window.__ab.answer === 'lost') window.__ab.on = false;
          reply(window.__ab.answer);
        },
        stopAutoBackup() { window.__ab.on = false; },
      };
    });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`auto backup: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('auto backup: ' + msg); };
    const writes = () => page.evaluate(() => window.__ab.writes.length);
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#auto-backup-choose');
    await page.click('#auto-backup-choose');
    await page.waitForSelector('#auto-backup-now');
    const first = await page.evaluate(() => JSON.parse(window.__ab.writes[0] || 'null'));
    expect(first && first.app === 'my-diary' && first.data.pages.length === 5, 'choosing a file writes a full backup at once');
    expect((await page.textContent('#settings-data')).includes('Saving to my-diary-backup.json'), 'Settings shows the chosen file');
    // going to the background without changes: no new copy; after a change: a new copy
    await page.evaluate(() => window.onAndroidBackground());
    await page.waitForTimeout(100);
    expect((await writes()) === 1, 'no copy when nothing changed');
    await page.evaluate(() => store.savePage({ date: '2026-12-05', title: 'For the cloud', body: '' }));
    await page.evaluate(() => window.onAndroidBackground());
    await page.waitForFunction(() => window.__ab.writes.length === 2);
    expect((await page.evaluate(() => window.__ab.writes[1])).includes('For the cloud'), 'a change is copied when the app goes to the background');
    await page.click('#auto-backup-now');
    await page.waitForFunction(() => window.__ab.writes.length === 3);
    expect(true, '"Back up now" always copies');
    // file deleted on the other side: the option turns off and explains why
    await page.evaluate(() => { window.__ab.answer = 'lost'; });
    await page.click('#auto-backup-now');
    await page.waitForSelector('#auto-backup-choose');
    expect((await page.textContent('#settings-data')).includes('can no longer be reached'), 'a lost file turns it off with a message');
    await page.evaluate(() => { window.__ab.answer = 'saved'; });
    await page.click('#auto-backup-choose');
    await page.click('#auto-backup-off');
    await page.waitForSelector('#auto-backup-choose');
    expect(!(await page.evaluate(() => window.__ab.on)), '"Turn off" stops it');
    await context.close();
    const ctx2 = await browser.newContext();
    const p2 = await ctx2.newPage();
    await p2.goto(`${INDEX}#settings`);
    await p2.waitForSelector('#settings-data');
    expect((await p2.textContent('#settings-data')).includes('Available in the Android app') && !(await p2.$('#auto-backup-choose')), 'the browser shows "available in the app"');
    await ctx2.close();
  }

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
