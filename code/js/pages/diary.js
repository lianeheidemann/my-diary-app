/* Screen #diary — the book: page through the entries in chronological order.
   #diary/<id> opens the page of that entry; without an id it opens the most recent one.
   Turn pages with the arrows, by swiping or with the ← → keys. */
pages.diary = {
  title: 'book.title',
  sub: 'book.sub',

  async body(id) {
    const list = await store.listEntries({ sort: 'oldest' });
    if (!list.length) return entryList([]);
    let i = list.findIndex(e => e.id === id);
    if (i < 0) i = list.length - 1;
    const e = list[i];
    const look = await bookLook();
    const prev = list[i - 1];
    const next = list[i + 1];
    const title = e.title || (e.titleKey ? t(e.titleKey) : '');
    const turn = (to, label, icon) => to
      ? `<button class="icon-btn" type="button" data-go="${esc(to.id)}" aria-label="${t(label)}">${I(icon)}</button>`
      : `<button class="icon-btn" type="button" disabled aria-label="${t(label)}">${I(icon)}</button>`;
    return `<div class="panel book-wrap" id="book" data-prev="${prev ? esc(prev.id) : ''}" data-next="${next ? esc(next.id) : ''}">
      <article class="book ${noteBgClass(e.background)}"${noteBgAttr(e.background)}${bookLookAttrs(look)} aria-live="polite">
        <div class="book-date">${dateLong(fromIso(e.date))}</div>
        <div class="book-rule"></div>
        ${title ? `<h2 class="book-title">${esc(title)}</h2>` : ''}
        <div class="book-copy rich"${fontSizeAttr(e)}>${entryHtml(e)}</div>
        ${e.images.length ? `<div class="photo-grid book-photos" id="book-photos">${photoGrid(e.images)}</div>` : ''}
        <svg class="book-branch" viewBox="0 0 110 130" fill="currentColor" aria-hidden="true"><path d="M30 128C45 95 62 62 98 8" stroke="currentColor" stroke-width="2" fill="none"/><ellipse cx="88" cy="22" rx="6" ry="16" transform="rotate(35 88 22)"/><ellipse cx="72" cy="38" rx="6" ry="16" transform="rotate(-30 72 38)"/><ellipse cx="80" cy="54" rx="6" ry="17" transform="rotate(60 80 54)"/><ellipse cx="56" cy="62" rx="6" ry="17" transform="rotate(-40 56 62)"/><ellipse cx="66" cy="82" rx="6" ry="18" transform="rotate(70 66 82)"/><ellipse cx="40" cy="92" rx="6" ry="17" transform="rotate(-50 40 92)"/><ellipse cx="50" cy="108" rx="5" ry="15" transform="rotate(75 50 108)"/></svg>
      </article></div>
      <div class="book-controls">${turn(prev, 'book.prev', 'backarrow')}<span class="page-num" aria-label="${tf('book.page', { n: i + 1, total: list.length })}">${i + 1} / ${list.length}</span>${turn(next, 'book.next', 'next')}</div>
      <div class="book-foot"><a class="text-link" href="#entry/${encodeURIComponent(e.id)}">${t('book.open')}</a><a class="text-link" href="#view">${t('book.changeView')}</a><button class="icon-btn book-look-btn" id="book-look" type="button" aria-label="${t('book.look')}" title="${t('book.look')}">${I('palette')}</button></div>`;
  },

  /** Goes to the previous (-1) or next (+1) page, replacing the history entry (Back leaves the book). */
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
    const article = book.querySelector('.book');
    document.getElementById('book-look').addEventListener('click', () => bookLookDialog(look => {
      article.dataset.paper = look.paper; article.dataset.font = look.font; article.dataset.branch = look.branch ? 'on' : 'off';
    }));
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
