/* View preferences. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // View: saved mode (grid, timeline; no book/calendar), sorting and tag filter applied in Pages.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`view: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('view: ' + msg); };
    const titles = sel => page.$$eval(sel, els => els.map(e => e.textContent.trim()));
    await page.goto(`${INDEX}#view`);
    await page.waitForSelector('[data-mode="list"][aria-pressed="true"]');
    expect(true, 'list is the default mode');
    await page.click('[data-mode="grid"]');
    await page.waitForSelector('.pages-grid .page-card');
    expect(await page.evaluate(() => location.hash) === '#pages' && (await page.$$('.page-card')).length === 5, 'grid mode shows 5 cards in Pages');
    await page.reload();
    await page.waitForSelector('.topbar');
    expect(await page.isVisible('.pages-grid'), 'the mode is kept after reloading');
    await page.goto(`${INDEX}#view`);
    await page.waitForSelector('[data-mode="timeline"]');
    await page.click('[data-mode="timeline"]');
    await page.waitForSelector('.timeline');
    expect((await page.$$eval('.timeline-month h2', els => els.map(e => e.firstChild.textContent))).join() === 'December 2026,November 2026', 'timeline grouped by month, newest first');
    await page.goto(`${INDEX}#view`);
    await page.waitForSelector('#f-sort');
    await page.selectOption('#f-sort', 'oldest');
    await page.selectOption('#f-tag', 'tag-personal');
    await page.waitForFunction(async () => (await store.getSetting('view')).tag === 'tag-personal');
    await page.goto(`${INDEX}#pages`);
    await page.waitForSelector('.timeline-item');
    expect((await titles('.page-info strong')).join() === 'Small wins,Planning the week', `oldest first, only "Personal", got ${await titles('.page-info strong')}`);
    await page.click('#clear-tag');
    await page.waitForFunction(() => document.querySelectorAll('.timeline-item').length === 5);
    expect(true, 'removing the tag filter shows all pages');
    await page.goto(`${INDEX}#view`);
    await page.waitForSelector('[data-mode="list"]');
    expect((await page.$$eval('[data-mode]', els => els.map(e => e.dataset.mode))).join() === 'list,grid,timeline', 'only list, grid and timeline (book and calendar are in the menu)');
    await page.evaluate(() => store.setSetting('view', { mode: 'book', sort: 'newest', tag: '' }));   // saved by an older version
    await page.reload();
    await page.waitForSelector('[data-mode="list"]');
    expect(await page.getAttribute('[data-mode="list"]', 'aria-pressed') === 'true', 'an old "book" mode shows List selected');
    await page.goto(`${INDEX}#pages`);
    await page.waitForSelector('.topbar');
    expect((await page.$$('.pages-grid, .timeline')).length === 0 && (await page.$$('.page')).length === 5, 'an old "book" mode shows Pages as a list');
    await context.close();
  }
};
