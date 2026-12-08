/* Every route on phone (390px) and desktop (1280px), in both languages and themes: renders, no horizontal
   scrolling, right theme and language, accessibility audit, header buttons and the active menu item. */
const { ctx, INDEX, ROUTES, VIEWPORTS, LANGS, THEMES, a11yAudit } = require('./helpers');

module.exports = async browser => {
  for (const viewport of VIEWPORTS) for (const lang of LANGS) for (const theme of THEMES) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const label = `${viewport.width}px ${lang} ${theme}`;
    page.on('pageerror', e => ctx.failures.push(`${label}: JS error: ${e.message}`));
    page.on('requestfailed', r => ctx.failures.push(`${label}: failed to load ${r.url()}`));
    await page.goto(INDEX);
    await page.evaluate(([l, th]) => { localStorage.setItem('lang', l); localStorage.setItem('theme', th); }, [lang, theme]);
    for (const route of ROUTES) {
      await page.goto(`${INDEX}#${route}`);
      await page.reload();
      await page.waitForSelector('.topbar');
      const r = await page.evaluate(() => ({
        title: document.querySelector('.page-title')?.textContent.trim() || '',
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        theme: document.documentElement.dataset.theme,
        lang: document.documentElement.lang,
      }));
      ctx.checked++;
      if (!r.title) ctx.failures.push(`${label} #${route}: screen without a title (did not render)`);
      if (r.overflow) ctx.failures.push(`${label} #${route}: horizontal scrolling`);
      if (r.theme !== theme) ctx.failures.push(`${label} #${route}: theme "${r.theme}" instead of "${theme}"`);
      if (!r.lang.startsWith(lang)) ctx.failures.push(`${label} #${route}: language "${r.lang}" instead of "${lang}"`);
      for (const problem of await page.evaluate(a11yAudit)) ctx.failures.push(`${label} #${route}: ${problem}`);
      if (route === 'home' || route === 'pages') {
        ctx.checked++;
        const hasSearch = !!(await page.$('.topbar a[href="#search"]'));
        if (hasSearch !== (route === 'pages')) ctx.failures.push(`${label} #${route}: search button ${hasSearch ? 'should not be' : 'missing'} in the header`);
      }
      ctx.checked++;
      const current = await page.$$eval('[data-nav][aria-current=page]', els => els.length);
      if (route.split('/')[0] in { home: 1, pages: 1, diary: 1, calendar: 1, tags: 1, favorites: 1 } && !current) ctx.failures.push(`${label} #${route}: no menu item marked aria-current`);
    }
    await context.close();
  }
};
