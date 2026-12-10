/* Reordering the toolbar: hold a tool and the tools wiggle; drag one to a new place, Done saves the order
   (kept after a reload), Reset brings back the default; a short tap still runs the tool. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', e => ctx.failures.push(`reorder: JS error: ${e.message}`));
  const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('reorder: ' + msg); };
  const order = () => page.$$eval('.tool-strip [data-cmd]', bs => bs.map(b => b.dataset.cmd));
  const centre = async sel => { const r = await (await page.$(sel)).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; };
  const hold = async sel => { const c = await centre(sel); await page.mouse.move(c.x, c.y); await page.mouse.down(); await page.waitForTimeout(1700); await page.mouse.up(); };

  await page.goto(`${INDEX}#new`);
  await page.waitForSelector('#f-body');
  const start = await order();
  expect(start[0] === 'selectAll' && start.includes('bold'), `default order (${start.slice(0, 6)})`);
  expect(!(await page.isVisible('.tool-reorder')), 'Done and Reset are hidden at first');
  // a short tap still runs the tool
  await page.click('#f-body');
  await page.keyboard.type('hello');
  await page.click('[data-cmd="selectAll"]');
  await page.click('[data-cmd="bold"]');
  expect((await page.$eval('#f-body', e => e.innerHTML)).includes('<b>hello</b>'), 'a short tap runs the tool');
  // a long press starts the wiggle and does not run the tool
  await hold('[data-cmd="italic"]');
  expect(await page.$eval('.toolbar', e => e.classList.contains('reordering')), 'holding a tool starts reordering');
  expect(!(await page.$eval('#f-body', e => e.innerHTML)).includes('<i>'), 'the held tool did not run');
  expect(await page.isVisible('[data-reorder="done"]') && !(await page.isVisible('.tool-more')), 'Done replaces the › arrow');
  await page.click('[data-cmd="underline"]');
  expect(!(await page.$eval('#f-body', e => e.innerHTML)).includes('<u>'), 'tapping a tool while reordering does nothing');
  // drag "bold" in front of "selectAll"
  await page.$eval('.tool-strip', s => { s.scrollLeft = 0; });
  const from = await centre('[data-cmd="bold"]'), to = await centre('[data-cmd="selectAll"]');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(from.x + (to.x - to.w / 3 - from.x) * i / 8, from.y);
  await page.mouse.up();
  const moved = await order();
  expect(moved[0] === 'bold' && moved[1] === 'selectAll', `dragging moves the tool (${moved.slice(0, 6)})`);
  // keyboard: → moves the focused tool
  await page.focus('[data-cmd="bold"]');
  await page.keyboard.press('ArrowRight');
  expect((await order())[1] === 'bold', 'the arrow keys move the focused tool');
  await page.keyboard.press('ArrowLeft');
  await page.click('[data-reorder="done"]');
  expect(!(await page.$eval('.toolbar', e => e.classList.contains('reordering'))), 'Done ends reordering');
  await page.waitForFunction(async () => (await store.getSetting('toolOrder', null))?.[0]?.[0] === 'bold');
  // the order is kept
  await page.reload();
  await page.waitForSelector('#f-body');
  expect((await order())[0] === 'bold', 'the order is kept after a reload');
  // Reset, then tapping outside saves the default order
  await hold('[data-cmd="italic"]');
  await page.click('[data-reorder="reset"]');
  expect(JSON.stringify(await order()) === JSON.stringify(start), 'Reset brings back the default order');
  await page.mouse.click(5, 5);
  expect(!(await page.$eval('.toolbar', e => e.classList.contains('reordering'))), 'tapping outside ends reordering');
  await page.waitForFunction(async () => (await store.getSetting('toolOrder', null))?.[0]?.[0] === 'selectAll');   // saved before reloading
  await page.reload();
  await page.waitForSelector('#f-body');
  expect(JSON.stringify(await order()) === JSON.stringify(start), 'the default order is kept');
  // a saved order with unknown or missing tools: unknown ones dropped, missing ones back in their group
  const layout = await page.evaluate(() => richToolLayout(richToolButtons(), [['nope', 'bold'], [], ['link']]));
  expect(layout[0][0] === 'bold' && !layout.flat().includes('nope') && layout.flat().length === new Set(layout.flat()).size && layout[1].includes('italic'), `saved order is checked (${JSON.stringify(layout)})`);
  await context.close();
};
