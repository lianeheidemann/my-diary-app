/* Colors of a page background: the drawing (data-tone, blend "hue") and the paper (data-paper, "multiply"),
   chosen on the color wheel with a live preview, Back undoes, Original clears; saved and shown in the page and book. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', e => ctx.failures.push(`bg-colors: JS error: ${e.message}`));
  const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('bg-colors: ' + msg); };
  const editor = () => page.$eval('#f-editor', e => ({ tone: e.dataset.tone || '', paper: e.dataset.paper || '', blend: getComputedStyle(e).backgroundBlendMode }));
  /** Opens the wheel of a row and taps it at (fx, fy) of its size. */
  const pickAt = async (kind, fx, fy) => {
    await page.click(`[data-kind="${kind}"] [data-color="pick"]`);
    const wheel = await page.$('#f-bg-wheel .color-wheel');
    await wheel.evaluate(w => w.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(400);
    const r = await wheel.boundingBox();
    await page.mouse.click(r.x + r.width * fx, r.y + r.height * fy);
  };

  await page.goto(`${INDEX}#new`);
  await page.waitForSelector('#f-body');
  await page.click('.toolbar [data-cmd="pageBg"]');
  expect(!(await page.isVisible('#f-bg-colors')), 'no color rows without a background');
  await page.click('#f-bg [data-bg="ocean"]');
  expect(await page.isVisible('#f-bg-colors'), 'the color rows show once a background is chosen');
  expect((await editor()).blend.startsWith('multiply, hue'), 'the background is drawn in layers');
  // drawing color: live preview, Back puts it back, Apply keeps it
  await pickAt('tone', 0.5, 0.95);                                   // bottom of the wheel: blue-violet
  expect((await editor()).tone !== '', 'the drawing color shows while picking');
  await page.click('#f-bg-wheel [data-wheel="back"]');
  expect((await editor()).tone === '' && !(await page.isVisible('#f-bg-wheel')), 'Back puts the original back');
  await pickAt('tone', 0.95, 0.5);                                   // right of the wheel: red
  await page.click('#f-bg-wheel [data-wheel="apply"]');
  const tone = (await editor()).tone;
  expect(/^#[0-9a-f]{6}$/.test(tone) && parseInt(tone.slice(1, 3), 16) > 150, `Apply keeps the drawing color (${tone})`);
  expect(await page.$eval('[data-kind="tone"] [data-color="pick"]', b => b.getAttribute('aria-checked') === 'true'), 'the wheel is marked as chosen');
  // paper color
  await pickAt('paper', 0.5, 0.05);
  await page.click('#f-bg-wheel [data-wheel="apply"]');
  const paper = (await editor()).paper;
  expect(/^#[0-9a-f]{6}$/.test(paper), `Apply keeps the paper color (${paper})`);
  expect(await page.$eval('#f-bg-head .bg-dot', d => d.dataset.tone && d.dataset.paper), 'the dot of the first line shows the colors');
  // Original clears one
  await page.click('[data-kind="paper"] [data-color=""]');
  expect((await editor()).paper === '', 'Original clears the paper color');
  await pickAt('paper', 0.5, 0.05);
  await page.click('#f-bg-wheel [data-wheel="apply"]');
  // saved and shown elsewhere
  await page.fill('#f-title', 'Colored sea');
  await page.click('#f-body');
  await page.keyboard.type('waves');
  await page.click('#save');
  await page.waitForFunction(() => location.hash === '#home');
  const saved = await page.evaluate(async () => (await store.listPages()).find(e => e.title === 'Colored sea'));
  expect(saved.bgTone === tone && saved.bgPaper === paper, `the colors are saved (${saved.bgTone} ${saved.bgPaper})`);
  await page.goto(`${INDEX}#page/${saved.id}`);
  await page.waitForSelector('.sheet.page-view.nb-ocean');
  expect(await page.$eval('.sheet.page-view', (e, s) => e.dataset.tone === s.bgTone && getComputedStyle(e).getPropertyValue('--nb-paper').trim() === s.bgPaper, saved), 'the page view shows the colors');
  await page.goto(`${INDEX}#diary/${saved.id}`);
  await page.waitForSelector('.sheet.book.nb-ocean');
  expect(await page.$eval('.book', (e, tone) => e.dataset.tone === tone, saved.bgTone), 'the book shows the colors');
  // no background: the colors are not kept
  await page.goto(`${INDEX}#new/${saved.id}`);
  await page.waitForSelector('#f-body');
  await page.click('.toolbar [data-cmd="pageBg"]');
  await page.click('#f-bg [data-bg=""]');
  await page.click('#save');
  await page.waitForFunction(h => location.hash !== h, `#new/${saved.id}`);
  const plain = await page.evaluate(async id => store.getPage(id), saved.id);
  expect(!plain.background && !plain.bgTone && !plain.bgPaper, 'without a background the colors are dropped');
  await context.close();
};
