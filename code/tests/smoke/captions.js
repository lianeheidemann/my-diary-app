/* Photo captions. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Photo captions: shown under the photo in the page and the editor, edited from the photo bar, saved as img[data-caption].
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`captions: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('captions: ' + msg); };
    await page.goto(`${INDEX}#page/demo-5`);
    await page.waitForSelector('.rich .rich-fig .rich-cap');
    expect((await page.$eval('.rich .rich-cap', e => e.textContent)) === "Grandma's lemon pasta", 'the sample photo shows its caption');
    await page.goto(`${INDEX}#new/demo-5`);
    await page.waitForSelector('#f-body .rich-fig img[src]');
    await page.click('#f-body .rich-fig img');
    expect((await page.getAttribute('[data-caption-edit]', 'aria-pressed')) === 'true', 'the photo bar shows the photo has a caption');
    await page.click('[data-caption-edit]');
    await page.fill('#dialog-input', 'A new <b>caption</b>');
    await page.click('[data-answer="yes"]');
    expect((await page.$eval('#f-body .rich-cap', e => e.textContent)) === 'A new <b>caption</b>', 'the caption is plain text');
    const saved = await page.evaluate(() => sanitizeHtml(document.getElementById('f-body').innerHTML));
    expect(saved.includes('data-caption="A new &lt;b&gt;caption&lt;/b&gt;"') && !saved.includes('data-fig') && !saved.includes('data-cap='), `saved only as img[data-caption] (${saved.slice(0, 120)})`);
    await page.click('#f-body .rich-fig img');
    await page.click('[data-caption-edit]');
    await page.fill('#dialog-input', '');
    await page.click('[data-answer="yes"]');
    expect((await page.$$('#f-body .rich-fig')).length === 0 && !(await page.evaluate(() => document.getElementById('f-body').innerHTML)).includes('data-caption'), 'an empty caption removes it');
    await context.close();
  }
};
