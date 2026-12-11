/* Screen #diary — the book: browse the pages in chronological order.
   #diary/<id> opens the page of that page; without an id it opens the most recent one.
   Turn pages with the arrows, by swiping or with the ← → keys. The spiral on the left: styles/book-spiral.css.
   The star in the header marks the page on screen as a favorite; the pencil edits it. */
pages.diary = {
  title: 'book.title',
  sub: 'book.sub',
  // body() runs before the header is built, so the star and the pencil know which page is open.
  actions: () => (pages.diary.shownId ? favButtonHtml(pages.diary.shownFav) + headerButtons.edit(pages.diary.shownId) : '') + headerButtons.theme() + headerButtons.search(),

  async body(id) {
    const list = await store.listPages({ sort: 'oldest' });
    pages.diary.shownId = '';
    if (!list.length) return pageList([]);
    // Without an id the book opens on the bookmarked page (if it still exists), else on the latest one.
    const mark = await store.getSetting('bookmark', '');
    let i = list.findIndex(e => e.id === (id || mark));
    if (i < 0) i = list.length - 1;
    const e = list[i];
    pages.diary.shownId = e.id;
    pages.diary.shownFav = !!e.favorite;
    const prev = list[i - 1];
    const next = list[i + 1];
    const title = e.title || (e.titleKey ? t(e.titleKey) : '');
    const turn = (to, label, icon) => to
      ? `<button class="icon-btn" type="button" data-go="${esc(to.id)}" aria-label="${t(label)}">${I(icon)}</button>`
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

  /** Goes to the previous (-1) or next (+1) page, replacing the history page (Back leaves the book). */
  turn(dir) {
    const book = document.getElementById('book');
    const id = book && book.dataset[dir < 0 ? 'prev' : 'next'];
    if (id) location.replace('#diary/' + encodeURIComponent(id));
  },

  mount() {
    const book = document.getElementById('book');
    if (!book) return;
    const photos = document.getElementById('book-photos');
    if (photos) hydratePhotos(photos);
    hydrateRichImages(book);
    bindFavButton(book.querySelector('#book-mark').dataset.id);   // the star in the header
    // Bookmark ribbon: one bookmark for the whole book; #diary (no id) opens on it.
    const ribbon = document.getElementById('book-mark');
    store.getSetting('bookmark', '').then(mark => pages.diary.setRibbon(ribbon, mark === ribbon.dataset.id));
    ribbon.addEventListener('click', async () => {
      const on = ribbon.getAttribute('aria-pressed') !== 'true';
      pages.diary.setRibbon(ribbon, on);
      await store.setSetting('bookmark', on ? ribbon.dataset.id : '');
      toast(t(on ? 'book.marked' : 'book.unmarked'));
    });
    document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => location.replace('#diary/' + encodeURIComponent(b.dataset.go))));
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
