/* Screen #view — choose how Pages shows the entries (list, grid or timeline), the sorting
   and a tag filter. The choices are saved (store setting "view") and used by Pages.
   The book and the calendar have their own menu items (#diary, #calendar). */
pages.view = {
  title: 'view.title',
  sub: 'view.sub',

  async body() {
    const v = await viewSettings();
    const current = VIEW_ROUTES[v.mode] ? v.mode : 'list';   // older saves may say 'book' or 'calendar'
    const tags = await store.listTags();
    const option = (mode, icon) => {
      const sel = current === mode;
      return `<button class="view-option${sel ? ' selected' : ''}" type="button" data-mode="${mode}" aria-pressed="${sel}">
        <span class="check">${I('check')}</span>${I(icon)}<div><strong>${t('view.' + mode)}</strong><br><small>${t('view.' + mode + 'Sub')}</small></div></button>`;
    };
    const opt = (value, label, current) => `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(label)}</option>`;
    return `<div class="view-grid">${option('list', 'list')}${option('grid', 'grid')}${option('timeline', 'timeline')}</div>
      <div class="select-row">
        <div class="field"><label for="f-sort">${I('sort')}${t('view.sort')}</label>
          <select id="f-sort">${opt('newest', t('view.sortNew'), v.sort)}${opt('oldest', t('view.sortOld'), v.sort)}</select></div>
        <div class="field"><label for="f-tag">${I('tag')}${t('view.filter')}</label>
          <select id="f-tag">${opt('', t('view.allTags'), v.tag)}${tags.map(x => opt(x.id, tagName(x), v.tag)).join('')}</select></div>
      </div>`;
  },

  mount() {
    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', async () => {
      await saveViewSettings({ mode: b.dataset.mode });
      location.hash = VIEW_ROUTES[b.dataset.mode];
    }));
    document.getElementById('f-sort').addEventListener('change', async ev => { await saveViewSettings({ sort: ev.target.value }); toast(t('view.saved')); });
    document.getElementById('f-tag').addEventListener('change', async ev => { await saveViewSettings({ tag: ev.target.value }); toast(t('view.saved')); });
  },
};
