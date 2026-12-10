/* Screen #page/<id>: view, edit or delete a page. */
pages.page = {
  title: 'page.title',
  sub: '',
  nav: 'pages',
  back: '#pages',
  actions: id => id ? `<a class="icon-btn" href="#new/${encodeURIComponent(id)}" aria-label="${t('page.edit')}" title="${t('page.edit')}">${I('pencil')}</a>
    <button class="icon-btn btn-icon-danger" id="delete" type="button" aria-label="${t('page.delete')}" title="${t('page.delete')}">${I('trash')}</button>` : '',

  async body(id) {
    const e = id ? await store.getPage(id) : null;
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
      ${e.images.length ? `<div class="photo-grid" id="r-photos">${photoGrid(e.images)}</div>` : ''}
      <div class="page-view-actions">
        <button class="btn" id="fav" type="button" aria-pressed="${!!e.favorite}">${e.favorite ? '★' : '☆'} ${t(e.favorite ? 'page.unfavorite' : 'action.favorite')}</button>
        <a class="btn" href="#new/${encodeURIComponent(e.id)}">${I('pencil')}${t('page.edit')}</a>
      </div>`;
    // With a background the page is a sheet: the background stays still and everything scrolls over it.
    if (e.background) return sheetHtml({ cls: 'page-view ' + noteBgClass(e.background), attrs: ` data-id="${esc(e.id)}"${noteBgAttr(e.background)}${noteColorAttr(e)}`, inner: content });
    return `<article class="panel card-pad page-view" data-id="${esc(e.id)}">${content}</article>`;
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
