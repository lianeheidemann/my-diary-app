/* The sample pages show the formatting, in both languages. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  // The 5 samples show the formatting (both languages): checklist, numbered list, alignment, backgrounds, text size,
  // highlighter, text color, sub-items and a link.
  for (const lang of ['en', 'pt']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`samples: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push(`samples ${lang}: ` + msg); };
    await page.goto(INDEX);
    await page.evaluate(l => localStorage.setItem('lang', l), lang);
    const look = async id => { await page.goto(`${INDEX}#page/${id}`); await page.reload(); await page.waitForSelector('.page-view-body');
      await page.waitForFunction(() => [...document.querySelectorAll('.page-view-body img[data-img]')].every(i => i.complete));
      return page.$eval('.page-view-body', b => ({ cls: b.closest('.page-view').className, size: b.dataset.size || '', b: b.querySelectorAll('b').length, ul: b.querySelectorAll('ul:not([data-type])').length,
        ol: b.querySelectorAll('ol').length, check: b.querySelectorAll('ul[data-type=checklist] li').length, done: b.querySelectorAll('li[data-checked=true]').length,
        s: b.querySelectorAll('s').length, u: b.querySelectorAll('u').length, center: b.querySelectorAll('[data-align=center]').length, right: b.querySelectorAll('[data-align=right]').length, text: b.textContent.length,
        img: [...b.querySelectorAll('img[data-img]')].filter(i => i.complete && i.naturalWidth > 0).map(i => i.dataset.width || 'large').join(','), hl: b.querySelectorAll('[data-hl]').length, color: b.querySelectorAll('[data-color]').length, sub: b.querySelectorAll('li > ul, ul > ul').length, a: b.querySelectorAll('a[href^="https://"][target=_blank]').length,
        quote: b.querySelectorAll('blockquote').length, hr: b.querySelectorAll('hr').length, box: [...b.querySelectorAll('[data-box]')].map(x => x.dataset.box).join(','),
        fs: b.querySelectorAll('[data-fs]').length, font: b.querySelectorAll('[data-font]').length, indent: b.querySelectorAll('[data-indent]').length })); };
    const d1 = await look('demo-1'); expect(d1.b >= 2 && d1.ul >= 1 && d1.sub === 2 && d1.a === 1 && d1.hl === 1 && d1.color === 1 && d1.text > 100 && d1.cls.includes('nb-ocean'), `demo-1 bold, bullets with sub-items, link, highlighter, color, under-the-sea paper ${JSON.stringify(d1)}`);
    const d2 = await look('demo-2'); expect(d2.check === 5 && d2.done === 2 && d2.u === 1 && d2.cls.includes('nb-lined'), `demo-2 checklist on lined paper ${JSON.stringify(d2)}`);
    const d3 = await look('demo-3'); expect(d3.ol === 1 && d3.s === 1 && d3.cls.includes('nb-lemon'), `demo-3 numbered list ${JSON.stringify(d3)}`);
    const d4 = await look('demo-4'); expect(d4.img === 'medium' && d4.center === 2 && d4.size === '16' && d4.cls.includes('nb-lavender'), `demo-4 centered quote, size 16 ${JSON.stringify(d4)}`);
    for (const id of ['demo-2', 'demo-3', 'demo-4']) { const d = await look(id); expect(d.hl === 1 && d.color >= 1, `${id} uses the highlighter and a color ${JSON.stringify(d)}`); }
    { const d = await look('demo-1'); expect(d.quote === 1 && d.hr === 1 && d.box === 'idea', `demo-1 quote, divider, idea box ${JSON.stringify(d)}`); }
    { const d = await look('demo-2'); expect(d.fs === 1 && d.box === 'reminder', `demo-2 large title, reminder box ${JSON.stringify(d)}`); }
    { const d = await look('demo-3'); expect(d.indent === 1 && d.font === 1 && d.fs === 1, `demo-3 indented small typewriter note ${JSON.stringify(d)}`); }
    { const d = await look('demo-4'); expect(d.quote === 1 && d.font === 1 && d.box === 'gratitude', `demo-4 handwritten quote, gratitude box ${JSON.stringify(d)}`); }
    const d5 = await look('demo-5'); expect(d5.check === 3 && d5.done === 3 && d5.right === 1 && d5.cls.includes('nb-mint') && d5.sub === 1 && d5.hl === 1 && d5.color === 1 && d5.img === 'small' && d5.hr === 1 && d5.font === 1, `demo-5 checklist done, right-aligned ${JSON.stringify(d5)}`);
    await context.close();
  }
};
