/* PIN lock and fingerprint/face unlock (simulated Android bridge). */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // PIN lock: set, unlock (wrong and right), lock after the background, change, remove, forgot.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`lock: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('lock: ' + msg); };
    const type = async pin => { for (const d of pin) await page.click(`.lock-screen [data-key="${d}"]`); await page.click('.lock-screen [data-key="ok"]'); };
    await page.clock.install();
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#pin-set');
    const note = await page.evaluate(() => t('lock.note'));
    expect(!(await page.textContent('#settings-security')).includes(note.slice(0, 20)), 'the PIN note is not shown in the Security section');
    expect(await page.getAttribute('#security-help', 'aria-label') === 'About the PIN', '"?" next to Security has a name');
    await page.click('#security-help');
    await page.waitForSelector('.dialog [data-answer="ok"]');
    expect((await page.textContent('#dialog-msg')) === note, 'the "?" opens the PIN note');
    await page.click('.dialog [data-answer="ok"]');
    expect(!(await page.$('.dialog-backdrop')) && await page.evaluate(() => document.activeElement.id) === 'security-help', 'OK closes it and focus returns to the "?"');
    await page.click('#pin-set');
    await page.waitForSelector('.lock-screen');
    await type('1234');
    await page.waitForSelector('.lock-title:text-is("Enter the PIN again")');
    await type('1299');
    await page.waitForSelector('.lock-error:text-is("The PINs don\'t match. Try again.")');
    await type('1234');
    await page.waitForSelector('.lock-screen', { state: 'detached' });
    await page.waitForSelector('#pin-change');
    const saved = await page.evaluate(() => localStorage.getItem('lock'));
    expect(!saved.includes('1234') && /"hash":"[0-9a-f]{64}"/.test(saved), 'only a hash of the PIN is stored');
    // launch: locked, content hidden
    await page.reload();
    await page.waitForSelector('.lock-screen');
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.app')).visibility === 'hidden'), 'the diary is hidden behind the lock screen');
    await type('0000');
    await page.waitForSelector('.lock-error:text-is("Wrong PIN")');
    // keyboard works too
    await page.keyboard.type('1234');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.lock-screen', { state: 'detached' });
    expect(true, 'right PIN unlocks');
    // coming back after more than 10 s in the background locks again; after the camera it does not
    await page.evaluate(() => window.onAndroidPause());
    await page.clock.fastForward(11000);
    await page.evaluate(() => window.onAndroidResume());
    expect(await page.isVisible('.lock-screen'), 'locks after more than 10 s away');
    await type('1234');
    await page.waitForSelector('.lock-screen', { state: 'detached' });
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#pick-image');
    await page.evaluate(() => { document.querySelector('label[for="pick-image"]').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); window.onAndroidPause(); });
    await page.clock.fastForward(60000);
    await page.evaluate(() => window.onAndroidResume());
    expect(!(await page.isVisible('.lock-screen')), 'coming back from the photo picker does not lock');
    // change, then remove
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#pin-change');
    await page.click('#pin-change');
    await type('1234');
    await page.waitForSelector('.lock-title:text-is("Choose a PIN")');
    await type('567890');
    await page.waitForSelector('.lock-title:text-is("Enter the PIN again")');
    await type('567890');
    await page.waitForSelector('.lock-screen', { state: 'detached' });
    expect(await page.waitForFunction(() => lock.verify('567890'), null, { timeout: 10000 }).then(() => true, () => false), 'PIN changed');
    await page.click('#pin-remove');
    await page.waitForSelector('.lock-screen');
    await type('567890');
    await page.waitForSelector('#pin-set');
    expect(!(await page.evaluate(() => localStorage.getItem('lock'))), 'PIN removed');
    // forgot PIN: erase everything
    await page.evaluate(async () => { await lock.setPin('2468'); await store.savePage({ date: '2026-12-11', title: 'Secret', body: 'x' }); lock.show(); });
    await page.waitForSelector('.lock-forgot');
    await page.click('.lock-forgot');
    await page.click('.dialog [data-answer="yes"]');
    await page.waitForSelector('.lock-screen', { state: 'detached' });
    expect(!(await page.evaluate(async () => (await store.listPages()).some(e => e.title === 'Secret'))) && !(await page.evaluate(() => lock.enabled())), 'forgot PIN erases the diary and the PIN');
    await context.close();
  }

  // Android bridge (simulated): fingerprint/face unlock.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__bio = { answer: 'ok', calls: 0 };
      window.AndroidApp = {
        setTheme() {}, setSecure(on) { window.__secure = on; },
        canUseBiometric: () => true,
        biometric() { window.__bio.calls++; setTimeout(() => window.onAndroidBiometric && window.onAndroidBiometric(window.__bio.answer), 10); },
      };
    });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`biometric: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('biometric: ' + msg); };
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#pin-set');
    await page.evaluate(async () => { await lock.setPin('1234'); render(); });
    await page.waitForSelector('#bio-toggle[aria-pressed="false"]');
    expect(await page.evaluate(() => window.__secure === true), 'with a PIN, the app asks Android to protect the content (FLAG_SECURE)');
    await page.click('#bio-toggle');
    await page.waitForSelector('#bio-toggle[aria-pressed="true"]');
    expect(await page.evaluate(() => window.__bio.calls === 1), 'turning it on asks for the fingerprint first');
    // the lock screen (as on launch) opens the prompt by itself and unlocks
    await page.evaluate(() => lock.show());
    await page.waitForFunction(() => !document.querySelector('.lock-screen') && window.__bio.calls === 2);
    expect(true, 'fingerprint unlocks');
    // cancelled: the lock screen stays, with the fingerprint button, and the PIN still works
    await page.evaluate(() => { window.__bio.answer = 'cancel'; lock.show(); });
    await page.waitForSelector('.lock-screen [data-key="bio"]');
    await page.waitForFunction(() => window.__bio.calls === 3);
    expect(await page.isVisible('.lock-screen'), 'cancelling the prompt keeps the lock screen');
    await page.keyboard.type('1234');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.lock-screen', { state: 'detached' });
    expect(true, 'the PIN still unlocks');
    await page.evaluate(() => lock.remove());
    expect(await page.evaluate(() => window.__secure === false), 'without a PIN, the content protection is turned off');
    await context.close();
  }
};
