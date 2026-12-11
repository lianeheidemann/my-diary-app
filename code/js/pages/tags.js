/* Screen #tags — your tags with page counts (create, rename, delete).
   #tags/<id> — the pages with that tag. */
pages.tags = {
  title: 'tags.title',
  sub: 'tags.sub',
  back: id => (id ? '#tags' : '#home'),

  async body(id) {
    const tags = await store.listTags();
    if (id) {
      const tag = tags.find(x => x.id === id);
      if (!tag) {
        return `<div class="panel simple-empty"><div class="empty-icon">${I('tag')}</div>
          <h2>${t('tags.notFound')}</h2><a class="btn" href="#tags">${t('tags.title')}</a></div>`;
      }
      return `<div class="section-head tag-head"><h2>${I('tag')}${esc(tagName(tag))}</h2><span class="muted">${pageCount(tag.count)}</span></div>
        ${pageList(await store.listPages({ tag: id }), { title: 'tags.emptyList', hint: 'tags.emptyListHint' })}`;
    }
    const rows = tags.map(tag => `<div class="tag-item">
        <a class="tag-link" href="#tags/${encodeURIComponent(tag.id)}">${I('tag')}<span class="tag-name">${esc(tagName(tag))}</span><span class="tag-count"><span aria-hidden="true">(${fmtNum(tag.count)})</span><span class="visually-hidden">${pageCount(tag.count)}</span></span></a>
        <button class="icon-btn icon-btn-sm" type="button" data-rename="${esc(tag.id)}" aria-label="${t('tags.rename')}" title="${t('tags.rename')}">${I('pencil')}</button>
        <button class="icon-btn icon-btn-sm btn-icon-danger" type="button" data-delete="${esc(tag.id)}" aria-label="${t('tags.delete')}" title="${t('tags.delete')}">${I('trash')}</button>
      </div>`).join('');
    return `<div class="panel card-pad"><div class="section-head"><h2>${t('tags.yours')}</h2><button class="primary btn-sm" id="tag-new" type="button">${t('tags.new')}</button></div>
      ${tags.length ? `<div class="tag-list">${rows}</div>` : `<p class="muted">${t('tags.emptyHint')}</p>`}</div>`;
  },

  mount(id) {
    if (id) return;
    document.getElementById('tag-new').addEventListener('click', async () => {
      if (await createTagFlow()) render();
    });
    document.querySelectorAll('[data-rename]').forEach(b => b.addEventListener('click', async () => {
      const tags = await store.listTags();
      const tag = tags.find(x => x.id === b.dataset.rename);
      const name = await promptDialog({ label: t('tags.name'), value: tagName(tag), confirmLabel: t('tags.rename') });
      if (!name || name === tagName(tag)) return;
      if (tags.some(x => x.id !== tag.id && tagName(x).toLocaleLowerCase() === name.toLocaleLowerCase())) { toast(t('tags.exists')); return; }
      await store.saveTag({ id: tag.id, name });
      toast(t('tags.renamed'));
      render();
    }));
    document.querySelectorAll('[data-delete]').forEach(b => b.addEventListener('click', async () => {
      const tag = (await store.listTags()).find(x => x.id === b.dataset.delete);
      const ok = await confirmDialog({ message: tf('tags.deleteConfirm', { name: tagName(tag) }), confirmLabel: t('tags.delete'), danger: true });
      if (!ok) return;
      await store.deleteTag(tag.id);
      toast(t('tags.deleted'));
      render();
    }));
  },
};
