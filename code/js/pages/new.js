/* Screen #new (create) and #new/<id> (edit). Saves to the store and goes back. */
pages.new = {
  title: id => (id ? 'edit.title' : 'new.title'),
  sub: '',
  nav: 'diary',
  back: id => (id ? '#entry/' + encodeURIComponent(id) : '#home'),
  actions: () => `<button class="primary" id="save" type="button">${t('action.save')}</button>`,

  async body(id) {
    const e = id ? await store.getEntry(id) : null;
    const editing = !!e;
    // When editing a sample, the translated text becomes the user's text.
    const title = e ? (e.title || (e.titleKey ? t(e.titleKey) : '')) : '';
    const body = e ? entryBody(e) : '';
    const date = e ? e.date : isoDate(today());
    const tool = (label, content, cls = '') => `<button class="tool ${cls}" type="button" aria-label="${t(label)}">${content}</button>`;
    const attach = (label, content) => `<button class="attach" type="button" aria-label="${t(label)}">${content}</button>`;
    // Gallery and camera photo: a <label> that opens a hidden <input type="file">.
    const photo = (label, content, inputId, capture) => `<label class="attach" for="${inputId}" role="button" aria-label="${t(label)}" title="${t(label)}">${content}</label>
      <input id="${inputId}" class="visually-hidden" type="file" accept="image/*"${capture ? ' capture="environment"' : ' multiple'}>`;
    const images = e ? e.images : [];
    const tags = await store.listTags();
    const chosen = new Set(e ? e.tags : []);
    const tagChip = tag => `<button class="chip${chosen.has(tag.id) ? ' selected' : ''}" type="button" data-tag="${esc(tag.id)}" aria-pressed="${chosen.has(tag.id)}">${esc(tagName(tag))}</button>`;
    return `<div class="panel card-pad"><form class="form-stack" id="entry-form" data-id="${editing ? esc(e.id) : ''}" data-images="${esc(JSON.stringify(images))}" novalidate>
      ${editing ? `<p class="muted form-note">${t('edit.note')}</p>` : ''}
      <div class="field"><label for="f-date">${t('new.date')}</label>
        <div class="field-ico">${I('calendar')}<input id="f-date" class="input" type="date" value="${date}" required></div></div>
      <div class="field"><label for="f-title">${t('new.titleLabel')} <span class="muted">${t('new.optional')}</span></label>
        <input id="f-title" class="input" maxlength="200" value="${esc(title)}" placeholder="${t('new.titlePlaceholder')}"></div>
      <div class="field"><label for="f-body">${t('new.body')}</label>
        <div class="toolbar">${tool('tool.bold', 'B')}${tool('tool.italic', '<i>I</i>')}${tool('tool.underline', '<u>U</u>')}${tool('tool.strike', '<s>S</s>')}${tool('tool.color', 'A', 'tool-a')}${tool('tool.highlight', I('marker'))}${tool('tool.formula', 'π')}${tool('action.more', I('dots'))}</div>
        <div class="editor"><textarea id="f-body" placeholder="${t('new.placeholder')}">${esc(body)}</textarea></div>
        <p class="field-error" id="f-error" role="alert" hidden>${t('new.emptyBody')}</p></div>
      <div class="field"><span class="field-label" id="f-tags-label">${t('new.tags')}</span>
        <div class="tag-picker" id="f-tags" role="group" aria-labelledby="f-tags-label">${tags.map(tagChip).join('')}<button class="chip chip-add" id="tag-add" type="button">${t('tags.new')}</button></div></div>
      <div class="photo-grid" id="f-photos"></div>
      <div class="attach-row">${photo('attach.image', I('image'), 'pick-image', false)}${photo('attach.camera', I('camera'), 'pick-camera', true)}${attach('attach.checklist', I('checkbox'))}${attach('attach.list', I('list'))}${attach('attach.size', 'Aa')}${attach('attach.link', I('link'))}${attach('attach.audio', I('mic'))}</div>
    </form></div>`;
  },

  mount() {
    const form = document.getElementById('entry-form');
    const text = document.getElementById('f-body');
    const error = document.getElementById('f-error');
    text.addEventListener('input', () => { error.hidden = true; });

    // The entry's photos (ids in the store). New photos are resized and saved right away.
    let images = JSON.parse(form.dataset.images || '[]');
    const grid = document.getElementById('f-photos');
    const showPhotos = () => {
      grid.innerHTML = photoGrid(images, { removable: true });
      hydratePhotos(grid);
      grid.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
        images = images.filter(x => x !== b.dataset.remove);
        showPhotos();
      }));
    };
    const addFiles = async input => {
      const files = [...(input.files || [])];
      input.value = '';
      for (const file of files) {
        if (images.length >= MAX_PHOTOS) { toast(tf('photo.limit', { max: MAX_PHOTOS })); break; }
        try {
          images.push(await store.saveImage(await resizeImage(file)));
          error.hidden = true;
        } catch (err) {
          toast(t('photo.failed'));
        }
      }
      showPhotos();
    };
    ['pick-image', 'pick-camera'].forEach(id => {
      const input = document.getElementById(id);
      input.addEventListener('change', () => addFiles(input));
    });
    showPhotos();

    // Tags: chips toggle; "+ New tag" creates one and selects it.
    const picker = document.getElementById('f-tags');
    const toggle = b => { const on = !b.classList.contains('selected'); b.classList.toggle('selected', on); b.setAttribute('aria-pressed', on); };
    picker.addEventListener('click', ev => { const b = ev.target.closest('[data-tag]'); if (b) toggle(b); });
    document.getElementById('tag-add').addEventListener('click', async () => {
      const tag = await createTagFlow();
      if (!tag) return;
      document.getElementById('tag-add').insertAdjacentHTML('beforebegin',
        `<button class="chip selected" type="button" data-tag="${esc(tag.id)}" aria-pressed="true">${esc(tagName(tag))}</button>`);
    });

    const save = async () => {
      const body = text.value.trim();
      if (!body && !images.length) { error.hidden = false; text.focus(); return; }
      const saved = await store.saveEntry({
        ...(form.dataset.id ? { id: form.dataset.id } : {}),
        date: document.getElementById('f-date').value || isoDate(today()),
        title: document.getElementById('f-title').value.trim(),
        body,
        images,
        tags: [...picker.querySelectorAll('[data-tag].selected')].map(b => b.dataset.tag),
        titleKey: undefined,
        bodyKey: undefined,
      });
      toast(t('new.saved'));
      location.hash = form.dataset.id ? '#entry/' + encodeURIComponent(saved.id) : '#home';
    };
    document.getElementById('save').addEventListener('click', save);
    form.addEventListener('submit', ev => { ev.preventDefault(); save(); });
  },
};
