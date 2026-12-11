/* Screen #diary — the book: browse the pages in chronological order.
   #diary/<id> opens the page of that page; without an id it opens the most recent one.
   Turn pages with the arrows, by swiping or with the ← → keys; the page swings on its spiral (styles/book-spiral.css). */
pages.diary = {
  title: 'book.title',
  sub: 'book.sub',

  async body(id) {
    const list = await store.listPages({ sort: 'oldest' });
    if (!list.length) return pageList([]);
    // Without an id the book opens on the bookmarked page (if it still exists), else on the latest one.
    const mark = await store.getSetting('bookmark', '');
    let i = list.findIndex(e => e.id === (id || mark));
    if (i < 0) i = list.length - 1;
    const e = list[i];
    const prev = list[i - 1];
    const next = list[i + 1];
    const title = e.title || (e.titleKey ? t(e.titleKey) : '');
    const turn = (to, label, icon) => to
      ? `<button class="icon-btn" type="button" data-go="${esc(to.id)}" data-dir="${label === 'book.next' ? 1 : -1}" aria-label="${t(label)}">${I(icon)}</button>`
      : `<button class="icon-btn" type="button" disabled aria-label="${t(label)}">${I(icon)}</button>`;
    // The page is a sheet of the same size as the editor's: the background stays still and the page scrolls over it.
    // The ribbon stays put; ‹ 1/5 › and "Open page" stick to the bottom of the sheet, in the same place on every page.
    const ribbon = `<button class="book-ribbon" id="book-mark" type="button" data-id="${esc(e.id)}">${I('bookmark')}</button>`;
    const content = `<div class="book-date">${dateLong(fromIso(e.date))}</div>
        <div class="book-rule"></div>
        ${title ? `<h2 class="book-title">${esc(title)}</h2>` : ''}
        <div class="book-copy rich"${fontSizeAttr(e)}>${pageHtml(e)}</div>
        ${e.images.length ? `<div class="photo-grid book-photos" id="book-photos">${photoGrid(e.images)}</div>` : ''}`;
    const bar = `<div class="book-controls">${turn(prev, 'book.prev', 'backarrow')}
        <div class="book-mid"><span class="page-num" aria-label="${tf('book.page', { n: i + 1, total: list.length })}">${i + 1} / ${list.length}</span>
          <div class="book-foot"><a class="text-link" href="#page/${encodeURIComponent(e.id)}">${t('book.open')}</a></div></div>
        ${turn(next, 'book.next', 'next')}</div>`;
    return `<div class="book-wrap" id="book" data-prev="${prev ? esc(prev.id) : ''}" data-next="${next ? esc(next.id) : ''}">
      ${sheetHtml({ cls: 'book ' + noteBgClass(e.background), attrs: `${noteBgAttr(e.background)}${noteColorAttr(e)} aria-live="polite"`, inner: `<div class="book-page">${content}</div>${bar}`, outside: ribbon, boxCls: 'book-box' })}</div>`;
  },

  /** Shows the bookmark ribbon as on (this page is the bookmarked one) or off. */
  setRibbon(btn, on) {
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on);
    btn.setAttribute('aria-label', t(on ? 'book.unmark' : 'book.mark'));
    btn.title = t(on ? 'book.unmark' : 'book.mark');
  },

  /** Goes to the previous (-1) or next (+1) page, replacing the history page (Back leaves the book).
      Next: this sheet lifts off to the left, then the next page shows under it. Previous: the earlier page
      comes back down on top (mount plays .turn-in). With reduced motion the page just changes. */
  turn(dir) {
    const book = document.getElementById('book');
    const id = book && book.dataset[dir < 0 ? 'prev' : 'next'];
    if (!id || pages.diary.turning) return;
    const go = () => { pages.diary.turning = false; location.replace('#diary/' + encodeURIComponent(id)); };
    const sheet = book.querySelector('.sheet.book');
    if (!sheet || matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
    if (dir < 0) { pages.diary.turnIn = true; return go(); }
    pages.diary.turning = true;
    const ms = parseFloat(getComputedStyle(sheet).getPropertyValue('--book-turn-ms')) || 0;
    let done = false;
    const end = () => { if (!done) { done = true; go(); } };
    sheet.addEventListener('animationend', end, { once: true });
    setTimeout(end, ms + 150);
    sheet.classList.add('turn-out');
  },

  mount() {
    const book = document.getElementById('book');
    if (!book) return;
    if (pages.diary.turnIn) {
      pages.diary.turnIn = false;
      const sheet = book.querySelector('.sheet.book');
      sheet.classList.add('turn-in');
      sheet.addEventListener('animationend', ev => { if (ev.target === sheet) sheet.classList.remove('turn-in'); });
    }
    const photos = document.getElementById('book-photos');
    if (photos) hydratePhotos(photos);
    hydrateRichImages(book);
    // Bookmark ribbon: one bookmark for the whole book; #diary (no id) opens on it.
    const ribbon = document.getElementById('book-mark');
    store.getSetting('bookmark', '').then(mark => pages.diary.setRibbon(ribbon, mark === ribbon.dataset.id));
    ribbon.addEventListener('click', async () => {
      const on = ribbon.getAttribute('aria-pressed') !== 'true';
      pages.diary.setRibbon(ribbon, on);
      await store.setSetting('bookmark', on ? ribbon.dataset.id : '');
      toast(t(on ? 'book.marked' : 'book.unmarked'));
    });
    book.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => pages.diary.turn(+b.dataset.dir)));
    // Swipe: a mostly horizontal move of at least 50 CSS pixels turns the page.
    let start = null;
    book.addEventListener('touchstart', ev => { const p = ev.changedTouches[0]; start = { x: p.clientX, y: p.clientY }; }, { passive: true });
    book.addEventListener('touchend', ev => {
      if (!start) return;
      const p = ev.changedTouches[0];
      const dx = p.clientX - start.x, dy = p.clientY - start.y;
      start = null;
      if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5) pages.diary.turn(dx < 0 ? 1 : -1);
    });
    // Keys: registered once, only active while the book is on screen.
    if (!pages.diary.keysBound) {
      pages.diary.keysBound = true;
      document.addEventListener('keydown', ev => {
        if (currentRoute().key !== 'diary' || ev.target.closest('input, textarea, [contenteditable]')) return;
        if (ev.key === 'ArrowLeft') pages.diary.turn(-1);
        if (ev.key === 'ArrowRight') pages.diary.turn(1);
      });
    }
  },
};
