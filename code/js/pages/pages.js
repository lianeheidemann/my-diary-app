/* Screen #pages — all pages, shown as chosen in #view: list, grid (cards with a preview)
   or timeline (grouped by month), with the saved sorting and tag filter. */
pages.pages = {
  title: 'pages.title',
  sub: 'pages.sub',

  async body() {
    const v = await viewSettings();
    const tags = await store.listTags();
    const tag = tags.find(x => x.id === v.tag);              // a deleted tag filter is ignored
    const list = await store.listPages({ sort: v.sort, tag: tag ? tag.id : undefined });
    const mode = ['grid', 'timeline'].includes(v.mode) ? v.mode : 'list';
    const icons = { list: 'list', grid: 'grid', timeline: 'timeline' };
    const bar = `<div class="pages-bar">
        <a class="chip" href="#view">${I(icons[mode])}${t('view.' + mode)} · ${t(v.sort === 'oldest' ? 'view.sortOldShort' : 'view.sortNewShort')}</a>
        ${tag ? `<span class="chip selected">${I('tag')}${esc(tagName(tag))}<button class="chip-clear" id="clear-tag" type="button" aria-label="${t('view.clearFilter')}" title="${t('view.clearFilter')}">✕</button></span>` : ''}
      </div>`;
    if (!list.length) {
      return bar + pageList([], tag ? { title: 'tags.emptyList', hint: 'tags.emptyListHint' } : undefined);
    }
    if (mode === 'grid') return bar + `<div class="pages pages-grid">${list.map(e => pages.pages.gridCard(e)).join('')}</div>`;
    if (mode === 'timeline') return bar + pages.pages.timeline(list);
    return bar + pageList(list);
  },

  /** Card with date, title and the start of the text. */
  gridCard(e) {
    const text = pageText(e);
    return `<a class="page page-card ${noteBgClass(e.background)}"${noteBgAttr(e.background)}${noteColorAttr(e)} href="#page/${encodeURIComponent(e.id)}" data-id="${esc(e.id)}">
      <div class="page-card-top"><span class="page-card-date">${dateMed(fromIso(e.date))}</span>
        <button class="star${e.favorite ? ' on' : ''}" type="button" aria-label="${t('action.favorite')}" aria-pressed="${!!e.favorite}">${e.favorite ? '★' : '☆'}</button></div>
      <strong>${esc(pageTitle(e))}</strong>
      ${text ? `<p class="page-card-text">${esc(text)}</p>` : ''}
      ${pagePhotoCount(e) ? `<span class="page-photos">${I('image')}${pagePhotoCount(e)}</span>` : ''}
    </a>`;
  },

  /** Pages grouped by month on a vertical line. */
  timeline(list) {
    const groups = [];
    list.forEach(e => {
      const key = e.date.slice(0, 7);
      if (!groups.length || groups[groups.length - 1].key !== key) groups.push({ key, items: [] });
      groups[groups.length - 1].items.push(e);
    });
    return `<div class="timeline">${groups.map(g => `<section class="timeline-month">
      <h2>${monthTitle(fromIso(g.key + '-01'))}<span class="muted"> · ${pageCount(g.items.length)}</span></h2>
      <div class="timeline-items">${g.items.map(e => `<div class="timeline-item">${pageCard(e)}</div>`).join('')}</div>
    </section>`).join('')}</div>`;
  },

  mount() {
    document.getElementById('clear-tag')?.addEventListener('click', async () => {
      await saveViewSettings({ tag: '' });
      render();
    });
  },
};
