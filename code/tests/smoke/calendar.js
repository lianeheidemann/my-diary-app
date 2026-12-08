/* Calendar: navigation, marked days, and real dates (the device clock). */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Calendar: month navigation, marked days, pages of a day.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`calendar: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('calendar: ' + msg); };
    await page.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
    await page.goto(`${INDEX}#calendar`);
    await page.waitForSelector('.calendar-grid');
    expect((await page.textContent('.calendar-month')) === 'December 2026', 'should open the current month');
    expect((await page.$$eval('.has-page', els => els.map(e => e.textContent))).join() === '1', 'December should mark day 1');
    await page.click('[aria-label="Previous month"]');
    await page.waitForFunction(() => document.querySelector('.calendar-month')?.textContent === 'November 2026');
    expect((await page.$$eval('.has-page', els => els.map(e => e.textContent))).join() === '19,24,28,30', 'November should mark 19, 24, 28 and 30');
    await page.click('.day:text-is("28")');
    await page.waitForSelector('.calendar-day .page');
    expect((await page.$$eval('.calendar-day .page-info strong', els => els.map(e => e.textContent))).join() === 'Ideas for the project', 'day 28 should list its page');
    await page.click('.day:text-is("27")');
    await page.waitForSelector('.calendar-day .simple-empty');
    expect(true, 'a day without pages shows the empty state');
    await page.click('.calendar-foot a');
    await page.waitForFunction(() => document.querySelector('.calendar-month')?.textContent === 'December 2026');
    expect(true, 'Today goes back to the current month');
    await context.close();
  }

  // Real dates: the calendar and the home screen follow the device's date.
  const DATE_CASES = [
    // [simulated date, language, expected month, month cells, column of the 1st (0 = Monday)]
    ['2026-08-15T10:00:00', 'pt', 'Agosto de 2026', 42, 5],
    ['2027-01-01T09:00:00', 'en', 'January 2027', 35, 4],
    ['2028-02-29T12:00:00', 'pt', 'Fevereiro de 2028', 35, 1],
  ];
  for (const [iso, lang, month, cells, first] of DATE_CASES) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date(iso));
    await page.goto(INDEX);
    await page.evaluate(l => localStorage.setItem('lang', l), lang);
    await page.goto(`${INDEX}#calendar`);
    await page.reload();
    await page.waitForSelector('.calendar-month');
    const cal = await page.evaluate(() => {
      const spans = [...document.querySelectorAll('.calendar-grid > *')].slice(7);
      return {
        month: document.querySelector('.calendar-month').textContent,
        cells: spans.length,
        first: spans.findIndex(x => x.textContent === '1'),
        today: document.querySelector('.calendar-grid .today')?.textContent,
      };
    });
    ctx.checked++;
    const day = String(new Date(iso).getDate());
    const expect = { month, cells, first, today: day };
    if (JSON.stringify(cal) !== JSON.stringify(expect)) ctx.failures.push(`calendar on ${iso.slice(0, 10)}: ${JSON.stringify(cal)} ≠ ${JSON.stringify(expect)}`);
    await context.close();
  }
};
