/* Tags. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Tags: create, choose in the editor, filtered list, rename, delete.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`tags: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('tags: ' + msg); };
    const texts = sel => page.$$eval(sel, els => els.map(e => e.textContent.trim()));
    await page.goto(`${INDEX}#tags`);
    await page.waitForSelector('#tag-new');
    const sizes = await page.evaluate(() => {
      const row = document.querySelector('.tag-item').getBoundingClientRect(), btn = document.querySelector('[data-rename]').getBoundingClientRect();
      const z = parseFloat(document.documentElement.style.zoom) || 1;
      return { row: Math.round(row.height / z), btn: Math.round(btn.height / z), add: Math.round(document.getElementById('tag-new').getBoundingClientRect().height / z) };
    });
    expect(sizes.row <= 52 && sizes.btn === 36 && sizes.add === 36, `slim tag rows with 36px buttons (${JSON.stringify(sizes)})`);
    expect((await texts('.tag-count [aria-hidden]'))[0] === '(1)' && (await texts('.tag-count .visually-hidden'))[0] === '1 page', 'sample tag "Ideas" shows (1), read as "1 page"');
    await page.click('#tag-new');
    await page.fill('#dialog-input', 'Travel');
    await page.click('.dialog [data-answer="yes"]');
    await page.waitForSelector('.tag-name:text-is("Travel")');
    // a duplicate name is refused
    await page.click('#tag-new');
    await page.fill('#dialog-input', 'travel');
    await page.click('.dialog [data-answer="yes"]');
    await page.waitForSelector('.toast');
    expect((await texts('.tag-name')).filter(n => n.toLowerCase() === 'travel').length === 1, 'duplicate tag should be refused');
    // choose it in the editor
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-tags', { state: 'attached' });
    await page.fill('#f-title', 'Trip to the coast');
    await page.fill('#f-body', 'Sea and sun');
    await page.click('#f-tags-btn');
    await page.click('#f-tags [data-tag]:text-is("Travel")');
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    const tagId = await page.evaluate(async () => (await store.listTags()).find(x => x.name === 'Travel').id);
    await page.goto(`${INDEX}#tags/${tagId}`);
    await page.waitForSelector('.page');
    expect((await texts('.page-info strong')).join() === 'Trip to the coast', 'tag page should list the page');
    await page.click('.page');
    await page.waitForSelector('.page-tags');
    expect((await texts('.page-tags .chip')).join() === 'Travel', 'page screen should show its tags');
    // rename and delete
    await page.goto(`${INDEX}#tags`);
    await page.waitForSelector(`[data-rename="${tagId}"]`);
    await page.click(`[data-rename="${tagId}"]`);
    await page.fill('#dialog-input', 'Trips');
    await page.click('.dialog [data-answer="yes"]');
    await page.waitForSelector('.tag-name:text-is("Trips")');
    await page.click(`[data-delete="${tagId}"]`);
    await page.click('.dialog [data-answer="yes"]');
    await page.waitForFunction(() => !document.querySelector('.dialog') && ![...document.querySelectorAll('.tag-name')].some(e => e.textContent === 'Trips'));
    expect(!(await page.evaluate(async () => (await store.listPages()).some(e => e.tags.length && e.title === 'Trip to the coast'))), 'deleting a tag should remove it from pages');
    await context.close();
  }
};
