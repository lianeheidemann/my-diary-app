/* Autosave in the editor. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Autosave in the editor: after a pause, when leaving the screen, and before the automatic backup.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__ab = { writes: [] };
      window.AndroidApp = {
        setTheme() {}, setSecure() {},
        getAutoBackup: () => JSON.stringify({ on: true, name: 'my-diary-backup.json' }),
        chooseAutoBackup() {}, stopAutoBackup() {},
        writeAutoBackup(json) { window.__ab.writes.push(json); setTimeout(() => window.onAndroidAutoBackup('saved'), 10); },
      };
    });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`autosave: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('autosave: ' + msg); };
    const count = () => page.evaluate(async () => (await store.listPages()).length);
    const before = await (async () => { await page.goto(`${INDEX}#home`); await page.waitForSelector('main'); return count(); })();
    // empty editor, leave: nothing created
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.evaluate(() => { location.hash = '#home'; });
    await page.waitForSelector('.home, main');
    await page.waitForTimeout(200);
    expect((await count()) === before, 'leaving an empty editor creates nothing');
    // typing: saved after the pause, one page only
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#f-body');
    await page.keyboard.type('Autosaved words');
    await page.waitForSelector('#f-autosave:has-text("Saved automatically")', { timeout: 5000 });
    expect((await count()) === before + 1, 'the page is saved after a pause');
    await page.keyboard.type(' and more');
    await page.waitForFunction(async () => (await store.listPages()).some(p => p.body.includes('and more')), null, { timeout: 5000 });
    expect((await count()) === before + 1, 'later saves update the same page');
    // typing and leaving at once: saved
    await page.keyboard.type(' before leaving');
    await page.evaluate(() => { location.hash = '#pages'; });
    await page.waitForSelector('#f-body', { state: 'detached' });
    expect(await page.evaluate(async () => (await store.listPages()).some(p => p.body.includes('before leaving'))), 'leaving the screen saves what was just written');
    // editing a page and emptying it keeps the old content
    await page.goto(`${INDEX}#new/demo-2`);
    await page.waitForSelector('#f-body');
    await page.evaluate(() => { const b = document.getElementById('f-body'); b.innerHTML = ''; b.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.evaluate(() => { location.hash = '#home'; });
    await page.waitForTimeout(300);
    expect(await page.evaluate(async () => !!(await store.getPage('demo-2')).body || !!(await store.getPage('demo-2')).bodyKey), 'emptying a page does not erase it');
    // going to the background: the page is saved before the backup copy
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#f-body');
    await page.keyboard.type('Straight to the cloud');
    await page.evaluate(() => window.onAndroidBackground());
    await page.waitForFunction(() => window.__ab.writes.length > 0);
    expect((await page.evaluate(() => window.__ab.writes.at(-1))).includes('Straight to the cloud'), 'the backup copy includes the page being written');
    await context.close();
  }
};
