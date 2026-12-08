/* Voice recording, photo alignment and the book controls. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Voice recording (fake microphone), photo alignment with the alignment button, book controls in a fixed place.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`voice: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('voice: ' + msg); };
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#f-body');
    await page.keyboard.type('Listen:');
    await page.click('#voice-rec');
    await page.waitForSelector('#voice-bar:not([hidden])');
    await page.waitForTimeout(1300);
    expect(/Recording… 0:0[1-9]/.test(await page.textContent('#voice-time')), 'the bar shows the recording time');
    await page.click('#voice-stop');
    await page.waitForSelector('#f-body .rich-voice audio[src]');
    const saved = await page.evaluate(() => sanitizeHtml(document.getElementById('f-body').innerHTML));
    expect(/^Listen:<audio data-audio="img-[a-z0-9]+-[a-z0-9]+"><\/audio>$/.test(saved), `saved as audio[data-audio] only (${saved})`);
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    const id = await page.evaluate(async () => (await store.listPages()).find(e => (e.body || '').includes('data-audio')).id);
    await page.goto(`${INDEX}#page/${id}`);
    await page.waitForSelector('.page-view-body audio[controls][src^="data:audio"]');
    expect(true, 'the page shows a player with the recording');
    const backup = await page.evaluate(async () => { const b = await store.exportAll(); return Object.values(b.images).some(v => v.startsWith('data:audio')); });
    expect(backup, 'the recording goes into the backup');
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    await page.click('#voice-rec');
    await page.waitForSelector('#voice-bar:not([hidden])');
    await page.click('#voice-cancel');
    await page.waitForSelector('#voice-bar', { state: 'hidden' });
    expect(!(await page.$('#f-body audio')), 'cancel inserts nothing');

    // alignment button on a selected photo
    await page.goto(`${INDEX}#new/demo-5`);
    await page.waitForSelector('#f-body img[src]');
    await page.click('#f-body img');
    await page.click('[data-cmd="align"]');
    const aligned = await page.$eval('#f-body img', img => getComputedStyle(img.closest('div, p, li')).textAlign);
    expect(aligned === 'center' && !(await page.isHidden('.img-tools')), `the alignment button centers the selected photo and keeps it selected (${aligned})`);
    const inside = await page.evaluate(() => { const b = document.querySelector('.img-tools').getBoundingClientRect(), e = document.getElementById('f-editor').getBoundingClientRect(); return b.right <= e.right + 1; });
    expect(inside, 'the photo bar stays inside the editor');

    // Tab inside a checklist: the sub-item is still a checklist item (a box, not a bullet)
    await page.goto(`${INDEX}#new/demo-2`);
    await page.waitForSelector('#f-body ul[data-type="checklist"]');
    await page.click('#f-body ul[data-type="checklist"] > li >> nth=2');
    await page.keyboard.press('Tab');
    const nested = await page.$$eval('#f-body ul[data-type="checklist"] ul', us => us.map(u => u.dataset.type || 'bullets'));
    expect(nested.length === 1 && nested[0] === 'checklist', `Tab in a checklist makes an indented checklist item (${nested})`);
    // book: the turn buttons stay in the same place from page to page
    const where = async id => { await page.goto(`${INDEX}#diary/${id}`); await page.waitForSelector('.book-controls'); return page.$eval('.book-controls', c => Math.round(c.getBoundingClientRect().top)); };
    const tops = [await where('demo-1'), await where('demo-3'), await where('demo-4')];
    expect(new Set(tops).size === 1 && tops[0] < 844, `‹ › stay in the same place on screen (${tops})`);
    await context.close();
  }
};
