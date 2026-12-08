/* Search. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Search: by title, text and tag, accent-insensitive, words kept in the address.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`search: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('search: ' + msg); };
    const titles = () => page.$$eval('#search-results .page-info strong', els => els.map(e => e.textContent));
    const search = async q => { await page.fill('#q', q); await page.waitForTimeout(50); };
    await page.goto(`${INDEX}#home`);
    await page.waitForSelector('.page-info');
    const dateLines = await page.$$eval('.page-info > span', els => els.map(e => e.textContent.trim()));
    expect(dateLines.length === 3 && dateLines.every(s => /^\p{L}{3} · \d{4}$/u.test(s)), `card date lines should be "Tue · 2026", got ${JSON.stringify(dateLines)}`);
    await page.goto(`${INDEX}#pages`);                            // the home screen has no search button
    await page.click('.topbar a[href="#search"]');
    await page.waitForSelector('#q');
    expect(await page.evaluate(() => document.activeElement.id === 'q'), 'search field should get the focus');
    await search('tech');
    expect((await titles()).join() === 'Thoughts on the tech event', `title search, got ${await titles()}`);
    await search('innovation');
    expect((await titles()).join() === 'Thoughts on the tech event' && (await page.textContent('.search-snippet mark')) === 'innovation', 'text search with a highlighted snippet');
    await search('personal');
    expect((await titles()).join() === 'Planning the week,Small wins', `tag search, got ${await titles()}`);
    await search('PLANNING week');
    expect((await titles()).join() === 'Planning the week', 'every word must match, case-insensitive');
    await search('zzz');
    expect(await page.isVisible('#search-results .simple-empty'), 'no results shows the empty state');
    expect(await page.evaluate(() => location.hash) === '#search/zzz', 'the address keeps the words');
    // accents, in Portuguese
    await page.evaluate(() => localStorage.setItem('lang', 'pt'));
    await page.goto(`${INDEX}#search/inspiracao`);
    await page.reload();
    await page.waitForSelector('#search-results .page');
    expect((await titles()).join() === 'Uma conversa que me inspirou', `accent-insensitive tag search, got ${await titles()}`);
    await context.close();
  }
};
