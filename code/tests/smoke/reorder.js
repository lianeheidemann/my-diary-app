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
  // the panel under the toolbar lists every tool by name, in the strip's order
  expect(await page.isVisible('.tool-order'), 'the order panel opens');
  const rows = () => page.$$eval('.tool-order-row', rs => rs.map(r => r.dataset.tool));
  const names = await page.$$eval('.tool-order-name', ns => ns.map(n => n.textContent.trim()));
  expect(JSON.stringify(await rows()) === JSON.stringify(start) && names.every(Boolean) && names.includes('Bold'), `the panel lists every tool by name (${names.length})`);
  // ↓ in the panel moves the tool in the strip too
  await page.focus('.tool-order-row[data-tool="selectAll"]');
  await page.keyboard.press('ArrowDown');
  expect((await order())[1] === 'selectAll' && (await rows())[1] === 'selectAll', '↓ in the panel moves the tool');
  await page.keyboard.press('ArrowUp');
  expect((await order())[0] === 'selectAll', '↑ in the panel moves it back');
  // dragging a row (by its grip) moves the tool
  const g = await centre('.tool-order-row[data-tool="bold"] .tool-order-grip'), top = await centre('.tool-order-row[data-tool="selectAll"]');
  await page.mouse.move(g.x, g.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(g.x, g.y + (top.y - 10 - g.y) * i / 8);
  await page.mouse.up();
  const dragged = await order();
  expect(dragged[0] === 'bold' && (await rows())[0] === 'bold', `dragging a row moves the tool (${dragged.slice(0, 4)})`);
  await page.click('.tool-order [data-reorder="reset"]');
  expect(JSON.stringify(await order()) === JSON.stringify(start) && (await rows())[0] === 'selectAll', 'Reset in the panel brings back the default order');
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
  expect(!(await page.isVisible('.tool-order')), 'Done closes the panel');
  await page.waitForSelector('.toast:has-text("Order saved")');      // shown once the order is written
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
  await page.waitForSelector('.toast:has-text("Order saved")');      // shown once the order is written
  await page.reload();
  await page.waitForSelector('#f-body');
  expect(JSON.stringify(await order()) === JSON.stringify(start), 'the default order is kept');
  // a saved order with unknown or missing tools: unknown ones dropped, missing ones back in their group
  const layout = await page.evaluate(() => richToolLayout(richToolButtons(), [['nope', 'bold'], [], ['link']]));
  expect(layout[0][0] === 'bold' && !layout.flat().includes('nope') && layout.flat().length === new Set(layout.flat()).size && layout[1].includes('italic'), `saved order is checked (${JSON.stringify(layout)})`);
  // the Page tools (Text size, Background) move like the others and still open their panel; an order saved before them gets them back
  await hold('[data-cmd="italic"]');
  await page.focus('.tool-order-row[data-tool="pageBg"]');
  for (let i = 0; i < start.length + 6; i++) await page.keyboard.press('ArrowUp');
  await page.click('.tool-order [data-reorder="done"]');
  await page.waitForSelector('.toast:has-text("Order saved")');
  await page.reload();
  await page.waitForSelector('#f-body');
  expect((await order())[0] === 'pageBg', `Background can be moved to the front (${(await order()).slice(0, 3)})`);
  await page.click('[data-cmd="pageBg"]');
  expect(await page.isVisible('#f-bg'), 'moved, it still opens its panel');
  const old = await page.evaluate(() => richToolLayout(richToolButtons({ pageSize: 'x', pageBg: 'x' }), [['selectAll'], ['bold'], [], [], []]));
  expect(old[5].join() === 'pageSize,pageBg', `an order saved before the Page tools adds them at the end (${JSON.stringify(old[5])})`);
  const noFont = await page.evaluate(() => richToolLayout(richToolButtons(), [[], [], ['link', 'text', 'color', 'highlight', 'clear']]));
  expect(noFont[2].includes('font') && noFont.flat().filter(c => c === 'font').length === 1, `an order saved before the font tool gets it back in its group (${JSON.stringify(noFont[2])})`);
  await context.close();
};
