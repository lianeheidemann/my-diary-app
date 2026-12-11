/* Full page flow: create, view, edit, favorite, delete. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Full page flow: create, view, edit, favorite, delete.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`flow: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('flow: ' + msg); };
    const texts = sel => page.$$eval(sel, els => els.map(e => e.textContent.trim()));
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#save');
    // saving empty shows an error and stays on the screen
    await page.click('#save');
    expect(await page.isVisible('#f-error'), 'saving without text should show an error');
    await page.fill('#f-title', 'Test <b>no HTML</b>');
    await page.click('#f-body');
    await page.keyboard.type('First line');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Second line');
    await page.fill('#f-date', '2026-12-02');
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    await page.waitForSelector('.page');
    expect((await texts('.page-info strong'))[0] === 'Test <b>no HTML</b>', 'new page should appear first on Home, as text (not HTML)');
    expect(await page.isVisible('.toast'), 'should show the "saved" notice');
    // view
    await page.click('.page >> nth=0');
    await page.waitForSelector('.page-view');
    expect((await page.innerText('.page-view-body')) === 'First line\nSecond line', 'page text should appear in full, line by line');
    // edit
    await page.click('a[href^="#new/"] >> nth=0');
    await page.waitForSelector('#page-form[data-id]');
    await page.fill('#f-title', 'Edited title');
    await page.click('#save');
    await page.waitForSelector('.page-view');
    expect((await texts('.page-view-title'))[0] === 'Edited title', 'the edit should appear on the page screen');
    // favorite: a star in the header (no buttons under the text); filled once tapped
    expect((await page.$$('.page-view-actions')).length === 0 && (await page.getAttribute('.top-actions > :first-child', 'id')) === 'fav', 'the star is the first header button, nothing under the text');
    expect((await page.getAttribute('#fav', 'aria-label')) === 'Favorite' && (await page.getAttribute('#fav', 'aria-pressed')) === 'false', 'star off, with a name');
    await page.click('#fav');
    await page.waitForSelector('#fav[aria-pressed="true"]');
    expect((await page.getAttribute('#fav', 'aria-label')) === 'Remove from favorites' && await page.$eval('#fav .ico', i => getComputedStyle(i).fill !== 'none'), 'star filled after tapping');
    await page.goto(`${INDEX}#favorites`);
    await page.waitForSelector('.page');
    expect((await texts('.page-info strong')).includes('Edited title'), 'favorited page should appear in Favorites');
    // delete (cancel, then confirm)
    await page.click('.page:has-text("Edited title")');
    await page.waitForSelector('#delete');
    await page.click('#delete');
    await page.click('[data-answer="no"]');
    expect(await page.isVisible('.page-view'), 'cancelling should not delete');
    await page.click('#delete');
    await page.click('[data-answer="yes"]');
    await page.waitForFunction(() => location.hash === '#pages');
    await page.waitForSelector('.pages');
    expect(!(await texts('.page-info strong')).includes('Edited title'), 'deleted page should not appear in Pages');
    // empty state
    await page.evaluate(async () => { for (const e of await store.listPages()) await store.deletePage(e.id); });
    await page.goto(`${INDEX}#home`);
    await page.reload();
    await page.waitForSelector('.topbar');
    expect(await page.isVisible('.simple-empty'), 'no pages should show the empty state');
    await context.close();
  }
};
