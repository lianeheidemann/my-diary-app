/* Screen #page/<id>: view a page; the header has its star (favorite), pencil (edit) and trash (delete). */
pages.page = {
  title: 'page.title',
  sub: '',
  nav: 'pages',
  back: '#pages',
  // body() runs before the header is built and keeps whether the page is a favorite (null: no page).
  actions: id => pages.page.fav === null ? '' : `${pages.page.favButton(pages.page.fav)}${headerButtons.edit(id)}
    <button class="icon-btn btn-icon-danger" id="delete" type="button" aria-label="${t('page.delete')}" title="${t('page.delete')}">${I('trash')}</button>`,

  async body(id) {
    const e = id ? await store.getPage(id) : null;
    pages.page.fav = e ? !!e.favorite : null;
    if (!e) {
      return `<div class="panel simple-empty"><div class="empty-icon">${I('book')}</div>
        <h2>${t('page.notFound')}</h2><p>${t('page.notFoundHint')}</p>
        <a class="btn" href="#pages">${t('nav.pages')}</a></div>`;
    }
    const d = fromIso(e.date);
    const tags = await store.listTags();
    const content = `<p class="eyebrow">${cap(fmt(d, { weekday: 'long' }))} · ${dateLong(d)}</p>
      <h2 class="page-view-title">${esc(pageTitle(e))}</h2>
      ${tagLinks(e.tags, tags)}
      <div${fontSizeAttr(e)} class="page-view-body rich">${pageHtml(e)}</div>
      ${e.images.length ? `<div class="photo-grid" id="r-photos">${photoGrid(e.images)}</div>` : ''}`;
    // With a background the page is a sheet: the background stays still and everything scrolls over it.
    if (e.background) return sheetHtml({ cls: 'page-view ' + noteBgClass(e.background), attrs: ` data-id="${esc(e.id)}"${noteBgAttr(e.background)}${noteColorAttr(e)}`, inner: content });
    return `<article class="panel card-pad page-view" data-id="${esc(e.id)}">${content}</article>`;
  },

  /** The star in the header: filled when the page is a favorite. */
  favButton(on) {
    const label = t(on ? 'page.unfavorite' : 'action.favorite');
    return `<button class="icon-btn fav-btn" id="fav" type="button" aria-pressed="${on}" aria-label="${label}" title="${label}">${I('star')}</button>`;
  },

  mount(id) {
    if (!id) return;
    const photos = document.getElementById('r-photos');
    if (photos) hydratePhotos(photos);
    const body = document.querySelector('.page-view-body');
    if (body) hydrateRichImages(body);
    document.getElementById('fav')?.addEventListener('click', async () => {
      const e = await store.getPage(id);
      await store.savePage({ id, favorite: !e.favorite });
      render();
    });
    document.getElementById('delete')?.addEventListener('click', async () => {
      const ok = await confirmDialog({ message: t('page.deleteConfirm'), confirmLabel: t('page.delete'), danger: true });
      if (!ok) return;
      await store.deletePage(id);
      toast(t('page.deleted'));
      location.hash = '#pages';
    });
  },
};
