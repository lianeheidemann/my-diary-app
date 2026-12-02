/* Screen #entry/<id>: view, edit or delete an entry. */
pages.entry = {
  title: 'entry.title',
  sub: '',
  nav: 'pages',
  back: '#pages',
  actions: id => id ? `<a class="icon-btn" href="#new/${encodeURIComponent(id)}" aria-label="${t('entry.edit')}" title="${t('entry.edit')}">${I('pencil')}</a>
    <button class="icon-btn btn-icon-danger" id="delete" type="button" aria-label="${t('entry.delete')}" title="${t('entry.delete')}">${I('trash')}</button>` : '',

  async body(id) {
    const e = id ? await store.getEntry(id) : null;
    if (!e) {
      return `<div class="panel simple-empty"><div class="empty-icon">${I('book')}</div>
        <h2>${t('entry.notFound')}</h2><p>${t('entry.notFoundHint')}</p>
        <a class="btn" href="#pages">${t('nav.pages')}</a></div>`;
    }
    const d = fromIso(e.date);
    const tags = await store.listTags();
    return `<article class="panel card-pad entry-view" data-id="${esc(e.id)}">
      <p class="eyebrow">${cap(fmt(d, { weekday: 'long' }))} · ${dateLong(d)}</p>
      <h2 class="entry-view-title">${esc(entryTitle(e))}</h2>
      ${tagLinks(e.tags, tags)}
      <div${fontSizeAttr(e)} class="entry-view-body rich${e.background ? ' note-surface ' + noteBgClass(e.background) : ''}"${noteBgAttr(e.background)}>${entryHtml(e)}</div>
      ${e.images.length ? `<div class="photo-grid" id="r-photos">${photoGrid(e.images)}</div>` : ''}
      <div class="entry-view-actions">
        <button class="btn" id="fav" type="button" aria-pressed="${!!e.favorite}">${e.favorite ? '★' : '☆'} ${t(e.favorite ? 'entry.unfavorite' : 'action.favorite')}</button>
        <a class="btn" href="#new/${encodeURIComponent(e.id)}">${I('pencil')}${t('entry.edit')}</a>
      </div>
    </article>`;
  },

  mount(id) {
    if (!id) return;
    const photos = document.getElementById('r-photos');
    if (photos) hydratePhotos(photos);
    const body = document.querySelector('.entry-view-body');
    if (body) hydrateRichImages(body);
    document.getElementById('fav')?.addEventListener('click', async () => {
      const e = await store.getEntry(id);
      await store.saveEntry({ id, favorite: !e.favorite });
      render();
    });
    document.getElementById('delete')?.addEventListener('click', async () => {
      const ok = await confirmDialog({ message: t('entry.deleteConfirm'), confirmLabel: t('entry.delete'), danger: true });
      if (!ok) return;
      await store.deleteEntry(id);
      toast(t('entry.deleted'));
      location.hash = '#pages';
    });
  },
};
