/* The sheet: the page fills the screen (with the date line and tags on top), the background stays still while date, title and text scroll over it,
   the toolbar sticks to the bottom of the sheet and ends above the other fields; in the editor, page and book. */
const { ctx, INDEX } = require('./helpers');

module.exports = async browser => {
  for (const zoom of [50, 100, 150]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`sheet: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push(`sheet (${zoom}%): ` + msg); };
    // Size, scrolling and stillness of the sheet `sel`: scrolls it halfway and compares before and after.
    const sheet = (sel, room = 60) => page.$eval(sel, async (s, room) => {
      const r0 = s.getBoundingClientRect(), nav = document.querySelector('.mobile-nav').getBoundingClientRect();
      const bg0 = getComputedStyle(s).backgroundPosition;
      s.scrollTop = (s.scrollHeight - s.clientHeight) / 2;
      await new Promise(requestAnimationFrame);
      const r1 = s.getBoundingClientRect();
      return { fills: r0.bottom <= nav.top && nav.top - r0.bottom < room, scrolls: s.scrollHeight > s.clientHeight + 1,
        still: r0.top === r1.top && r0.bottom === r1.bottom && getComputedStyle(s).backgroundPosition === bg0 && s.scrollTop > 0,
        coffee: /coffee-top.*coffee-bottom/.test(getComputedStyle(s).backgroundImage) };
    }, room);
    const ok = (f, where) => expect(f.fills && f.scrolls && f.still && f.coffee, `${where}: fills the screen, scrolls over a still background (${JSON.stringify(f)})`);
    await page.goto(`${INDEX}#home`);
    await page.evaluate(z => localStorage.setItem('zoom', z), String(zoom));
    await page.reload();
    const lit = () => page.$eval('[data-nav][aria-current=page]', a => a.dataset.nav);
    await page.goto(`${INDEX}#new/demo-1`);
    await page.waitForSelector('#f-body');
    expect((await lit()) === 'pages', 'editing a page lights Pages in the bottom bar');
    await page.goto(`${INDEX}#new`);
    await page.waitForSelector('#f-body');
    expect((await lit()) === 'diary', 'a new page lights Diary in the bottom bar');
    // the date line: short text with a pencil, following the date input
    await page.fill('#f-date', '2026-01-05');
    expect((await page.textContent('#f-date-text')) === 'Jan 5, 2026', 'the date line shows the chosen date as text');
    expect((await page.getAttribute('#f-title', 'placeholder')) === 'Title', 'the title is a big "Title" field');
    // the tags in the date line: "Tags ▾" opens the chips and then shows the chosen ones
    expect((await page.textContent('#f-tags-name')) === 'Tags' && !(await page.isVisible('#f-tags')), 'the date line shows "Tags", folded');
    await page.click('#f-tags-btn');
    await page.click('#f-tags [data-tag]');
    const chosenTag = await page.textContent('#f-tags [data-tag].selected');
    expect((await page.textContent('#f-tags-name')) === chosenTag, 'the date line shows the chosen tag');
    await page.click('#f-tags-btn');
    await page.click('#f-body');
    await page.keyboard.type(Array.from({ length: 60 }, (_, i) => 'Line ' + i).join('\n'));
    await page.click('.toolbar [data-cmd="pageBg"]');
    await page.click('#f-bg [data-bg="coffee"]');
    const geo = await page.$eval('#f-editor', s => {
      const body = document.getElementById('f-body'), cs = getComputedStyle(s);
      return { full: Math.abs(body.offsetWidth - (s.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))) < 2,
        order: !!document.querySelector('#f-body ~ .toolbar ~ .sheet-extras') };
    });
    expect(geo.full && geo.order, `the text uses the full width; the toolbar comes after it, before the other fields (${JSON.stringify(geo)})`);
    const attach = await page.$$eval('.attach-row .attach', bs => { const z = parseFloat(document.documentElement.style.zoom) || 1; return bs.map(b => [Math.round(b.getBoundingClientRect().width / z), Math.round(b.getBoundingClientRect().height / z)]); });
    expect(attach.length === 3 && attach.every(([w, h]) => w === 36 && h === 36), `the attach buttons are 36px squares, not stretched (${JSON.stringify(attach)})`);
    ok(await sheet('#f-editor'), 'editor');
    const bar = await page.$eval('#f-editor', s => {
      const r = s.getBoundingClientRect();
      s.scrollTop = 0;
      const tb0 = s.querySelector('.toolbar').getBoundingClientRect();
      const pinned = tb0.bottom <= r.bottom && r.bottom - tb0.bottom < 30;
      s.scrollTop = s.scrollHeight;
      const tb2 = s.querySelector('.toolbar').getBoundingClientRect(), ex = s.querySelector('.sheet-extras').getBoundingClientRect();
      return { pinned, above: tb2.bottom <= ex.top + 1 };
    });
    expect(bar.pinned && bar.above, `the toolbar sticks to the bottom of the sheet and rests above Text size (${JSON.stringify(bar)})`);
    await page.fill('#f-title', 'Sheet ' + zoom);
    await page.click('#save');
    await page.waitForFunction(() => location.hash === '#home');
    const id = await page.evaluate(async t => (await store.listPages()).find(e => e.title === t).id, 'Sheet ' + zoom);
    await page.goto(`${INDEX}#page/${id}`);
    await page.waitForSelector('.sheet.page-view.nb-coffee');
    ok(await sheet('.sheet.page-view'), 'page');
    await page.goto(`${INDEX}#diary/${id}`);
    await page.waitForSelector('.sheet.book.nb-coffee');
    ok(await sheet('.sheet.book'), 'book');
    await context.close();
  }
};
