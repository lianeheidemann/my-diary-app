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
    const body = e ? entryHtml(e) : '';
    const date = e ? e.date : isoDate(today());
    // Gallery and camera photo: a <label> that opens a hidden <input type="file">.
    const photo = (label, content, inputId, capture) => `<label class="attach" for="${inputId}" role="button" aria-label="${t(label)}" title="${t(label)}">${content}</label>
      <input id="${inputId}" class="visually-hidden" type="file" accept="image/*"${capture ? ' capture="environment"' : ' multiple'}>`;
    const images = e ? e.images : [];
    const tags = await store.listTags();
    const chosen = new Set(e ? e.tags : []);
    const bg = e ? e.background : '';
    const swatch = (value, cls, label, content = '') => `<button class="bg-swatch ${cls}" type="button" role="radio" data-bg="${esc(value)}" aria-checked="${value === bg}" aria-label="${t(label)}" title="${t(label)}">${content}</button>`;
    const swatches = swatch('', 'bg-none', 'bg.none', I('close'))
      + NOTE_BACKGROUNDS.map(n => swatch(n, noteBgClass(n), 'bg.' + n)).join('')
      + (bg.startsWith('img:') ? swatch(bg, 'nb nb-image', 'bg.image').replace('<button ', `<button${noteBgAttr(bg)} `) : '');
    const tagChip = tag => `<button class="chip${chosen.has(tag.id) ? ' selected' : ''}" type="button" data-tag="${esc(tag.id)}" aria-pressed="${chosen.has(tag.id)}">${esc(tagName(tag))}</button>`;
    return `<div class="panel card-pad"><form class="form-stack" id="entry-form" data-id="${editing ? esc(e.id) : ''}" data-images="${esc(JSON.stringify(images))}" novalidate>
      ${editing ? `<p class="muted form-note">${t('edit.note')}</p>` : ''}
      <div class="field"><label for="f-date">${t('new.date')}</label>
        <div class="field-ico">${I('calendar')}<input id="f-date" class="input" type="date" value="${date}" required></div></div>
      <div class="field"><label for="f-title">${t('new.titleLabel')} <span class="muted">${t('new.optional')}</span></label>
        <input id="f-title" class="input" maxlength="200" value="${esc(title)}" placeholder="${t('new.titlePlaceholder')}"></div>
      <div class="field"><span class="field-label" id="f-body-label">${t('new.body')}</span>
        ${richToolbar()}
        <div class="editor ${noteBgClass(bg)}"${noteBgAttr(bg)} id="f-editor" data-bg="${esc(bg)}"><div id="f-body"${fontSizeAttr(e)} class="rich rich-editor" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="f-body-label" data-placeholder="${t('new.placeholder')}">${body}</div></div>
        <p class="field-error" id="f-error" role="alert" hidden>${t('new.emptyBody')}</p></div>
      <div class="field"><label for="f-size">${t('new.size')}</label>
        <select id="f-size" class="input size-select"><option value="">${tf('size.default', { n: DEFAULT_FONT_SIZE })}</option>${FONT_SIZES.map(n => `<option value="${n}"${e && e.fontSize === n ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="field"><span class="field-label" id="f-bg-label">${t('bg.label')}</span>
        <div class="bg-picker" id="f-bg" role="radiogroup" aria-labelledby="f-bg-label">${swatches}<label class="bg-swatch bg-upload" for="pick-bg" role="button" aria-label="${t('bg.choose')}" title="${t('bg.choose')}">${I('image')}</label>
          <input id="pick-bg" class="visually-hidden" type="file" accept="image/*"></div></div>
      <div class="field"><span class="field-label" id="f-tags-label">${t('new.tags')}</span>
        <div class="tag-picker" id="f-tags" role="group" aria-labelledby="f-tags-label">${tags.map(tagChip).join('')}<button class="chip chip-add" id="tag-add" type="button">${t('tags.new')}</button></div></div>
      <div class="photo-grid" id="f-photos"></div>
      <div class="attach-row">${photo('attach.image', I('image'), 'pick-image', false)}${photo('attach.camera', I('camera'), 'pick-camera', true)}</div>
    </form></div>`;
  },

  mount() {
    const form = document.getElementById('entry-form');
    const text = document.getElementById('f-body');
    const error = document.getElementById('f-error');
    mountRichEditor(text, document.querySelector('#entry-form .toolbar'), () => { error.hidden = true; });

    // Photos placed in the text: loaded from the store; the gallery/camera buttons insert at the cursor.
    hydrateRichImages(text, { zoom: false });
    let caret = null;                                   // last cursor position inside the text
    const inserted = [];                                // photos saved while editing (deleted on save if removed)
    const keepCaret = () => {
      const sel = document.getSelection();
      if (sel && sel.rangeCount && text.contains(sel.getRangeAt(0).startContainer)) caret = sel.getRangeAt(0).cloneRange();
    };
    ['keyup', 'mouseup', 'touchend', 'input', 'focusout'].forEach(ev => text.addEventListener(ev, keepCaret));
    const insertPhoto = (id, url) => {
      text.focus();
      const sel = document.getSelection();
      sel.removeAllRanges();
      if (caret && text.contains(caret.startContainer)) sel.addRange(caret);
      else { const r = document.createRange(); r.selectNodeContents(text); r.collapse(false); sel.addRange(r); }
      const html = `<img data-img="${esc(id)}" src="${url}" alt="">`;
      if (!document.execCommand('insertHTML', false, html)) {
        const r = sel.getRangeAt(0); r.deleteContents();
        const img = document.createElement('img'); img.dataset.img = id; img.src = url; img.alt = '';
        r.insertNode(img); r.setStartAfter(img); r.collapse(true); sel.removeAllRanges(); sel.addRange(r);
      }
      keepCaret();
    };

    // Older entries may have photos attached below the text (ids in the store); they stay, can be removed.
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
        if (images.length + text.querySelectorAll('img[data-img]').length >= MAX_PHOTOS) { toast(tf('photo.limit', { max: MAX_PHOTOS })); break; }
        try {
          const url = await resizeImage(file);
          const id = await store.saveImage(url);
          inserted.push(id);
          insertPhoto(id, url);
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

    // Text size: live preview in the editor.
    const sizeSelect = document.getElementById('f-size');
    sizeSelect.addEventListener('change', () => {
      if (sizeSelect.value) text.dataset.size = sizeSelect.value; else delete text.dataset.size;
    });

    // Background: a preset, none, or an image from the gallery (resized and stored like a photo).
    const editorBox = document.getElementById('f-editor');
    const bgPicker = document.getElementById('f-bg');
    const setBg = value => {
      editorBox.dataset.bg = value;
      editorBox.className = ('editor ' + noteBgClass(value)).trim();
      editorBox.style.removeProperty('--nb-img');
      if (value.startsWith('img:')) { editorBox.dataset.bgImg = value.slice(4); hydrateNoteBackgrounds(editorBox.parentElement); }
      else delete editorBox.dataset.bgImg;
      bgPicker.querySelectorAll('[data-bg]').forEach(b => b.setAttribute('aria-checked', b.dataset.bg === value));
    };
    bgPicker.addEventListener('click', ev => { const b = ev.target.closest('[data-bg]'); if (b) setBg(b.dataset.bg); });
    const bgInput = document.getElementById('pick-bg');
    bgInput.addEventListener('change', async () => {
      const file = bgInput.files && bgInput.files[0];
      bgInput.value = '';
      if (!file) return;
      try {
        const value = 'img:' + await store.saveImage(await resizeImage(file));
        bgPicker.querySelector('.nb-image')?.remove();
        bgPicker.querySelector('.bg-upload').insertAdjacentHTML('beforebegin',
          `<button class="bg-swatch nb nb-image" type="button" role="radio" data-bg="${esc(value)}"${noteBgAttr(value)} aria-checked="false" aria-label="${t('bg.image')}" title="${t('bg.image')}"></button>`);
        hydrateNoteBackgrounds(bgPicker);
        setBg(value);
      } catch (err) {
        toast(t('photo.failed'));
      }
    });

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
      const body = richIsEmpty(text) ? '' : sanitizeHtml(text.innerHTML);
      if (!body && !images.length) { error.hidden = false; text.focus(); return; }
      const saved = await store.saveEntry({
        ...(form.dataset.id ? { id: form.dataset.id } : {}),
        date: document.getElementById('f-date').value || isoDate(today()),
        title: document.getElementById('f-title').value.trim(),
        body,
        images,
        background: editorBox.dataset.bg || '',
        fontSize: sizeSelect.value ? Number(sizeSelect.value) : null,
        tags: [...picker.querySelectorAll('[data-tag].selected')].map(b => b.dataset.tag),
        titleKey: undefined,
        bodyKey: undefined,
      });
      await store.discardImages(inserted);              // photos removed from the text before saving
      toast(t('new.saved'));
      location.hash = form.dataset.id ? '#entry/' + encodeURIComponent(saved.id) : '#home';
    };
    document.getElementById('save').addEventListener('click', save);
    form.addEventListener('submit', ev => { ev.preventDefault(); save(); });
  },
};
