/* Settings: name and zoom. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Name: no fixed name; greeting and avatar follow Settings → Profile.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`name: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('name: ' + msg); };
    await page.goto(`${INDEX}#home`);
    await page.waitForSelector('.welcome h2');
    expect((await page.textContent('.welcome h2')) === 'Hi! How was your day?', 'without a name the greeting has no name');
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#set-name');
    await page.fill('#set-name', 'Ana <b>');
    await page.click('#set-name-ok');
    await page.waitForSelector('.toast:has-text("Name saved")');
    expect(await page.evaluate(async () => store.getSetting('name')) === 'Ana <b>', 'the OK button saves the name');
    await page.goto(`${INDEX}#home`);
    await page.waitForSelector('.welcome h2');
    expect((await page.textContent('.welcome h2')) === 'Hi, Ana <b>. How was your day?' && !(await page.$('.welcome h2 b')), 'the greeting uses the name, as plain text');
    expect((await page.textContent('[data-avatar]')) === 'A', 'the avatar shows the initial');
    await context.close();
  }

  // Zoom (Settings → Appearance): slider, kept after reloading, no horizontal scroll, sidebar fits.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`zoom: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('zoom: ' + msg); };
    const setZoom = async v => { await page.$eval('#set-zoom', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, v); };
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#set-zoom');
    expect((await page.textContent('#zoom-value')) === '100%' && await page.isHidden('#zoom-reset'), 'starts at 100% without the reset button');
    await setZoom(150);
    expect((await page.evaluate(() => document.documentElement.style.zoom)) === '1.5' && (await page.textContent('#zoom-value')) === '150%', 'slider applies 150%');
    await page.waitForTimeout(500);                          // let Chromium commit localStorage before reloading
    await page.reload();
    await page.waitForSelector('#set-zoom');
    expect((await page.evaluate(() => document.documentElement.style.zoom)) === '1.5' && (await page.inputValue('#set-zoom')) === '150', 'zoom kept after reloading');
    expect(await page.getAttribute('#set-zoom', 'min') === '50', 'zoom goes down to 50%');
    for (const [width, z] of [[390, 150], [390, 50], [1280, 150], [1280, 50]]) {
      await page.setViewportSize({ width, height: 800 });
      await setZoom(z);
      for (const route of ['home', 'new', 'settings']) {
        await page.goto(`${INDEX}#${route}`);
        await page.waitForSelector('.topbar');
        const r = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, side: document.querySelector('.sidebar').getBoundingClientRect().height, h: innerHeight }));
        expect(!r.overflow, `no horizontal scroll at ${width}px ${z}% #${route}`);
        if (width === 1280) expect(r.side <= r.h + 1, `sidebar fits the screen at ${z}% (${r.side} > ${r.h})`);
        if (route === 'settings' && width === 390) {
          const w = await page.evaluate(() => [document.getElementById('set-zoom').getBoundingClientRect().width, document.getElementById('set-zoom').closest('.settings-section').getBoundingClientRect().width]);
          expect(w[0] >= w[1] / 2, `zoom slider not squeezed at ${width}px ${z}% (${Math.round(w[0])} of ${Math.round(w[1])})`);
        }
        await page.goto(`${INDEX}#settings`);
        await page.waitForSelector('#set-zoom');
      }
    }
    await page.click('#zoom-reset');
    expect((await page.evaluate(() => document.documentElement.style.zoom)) === '' && (await page.textContent('#zoom-value')) === '100%', 'reset goes back to 100%');
    await context.close();
  }
};
