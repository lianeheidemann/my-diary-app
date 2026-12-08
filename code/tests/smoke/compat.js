/* Compatibility with routes and preference keys up to 1.6.0. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // Compatibility: Portuguese routes and preference keys used up to 1.6.0 still work.
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(INDEX);
    await page.evaluate(() => { localStorage.setItem('idioma', 'pt'); localStorage.setItem('tema', 'light'); });
    for (const [old, nav] of [['calendario', 'calendar'], ['registro/demo-1', 'pages'], ['notes', 'pages'], ['notas', 'pages'], ['entry/demo-1', 'pages'], ['configuracoes', 'home']]) {
      await page.goto(`${INDEX}#${old}`);
      await page.reload();
      await page.waitForSelector('.topbar');
      const r = await page.evaluate(() => ({ lang: document.documentElement.lang, theme: document.documentElement.dataset.theme, nav: document.querySelector('[data-nav].active')?.dataset.nav }));
      ctx.checked++;
      if (r.lang !== 'pt-BR' || r.theme !== 'light' || r.nav !== nav) ctx.failures.push(`old route #${old}: ${JSON.stringify(r)}`);
    }
    await context.close();
  }
};
