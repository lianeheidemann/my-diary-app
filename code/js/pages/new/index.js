/* Screen #new (create) and #new/<id> (edit). Saves by itself while you write (autosave) and on Save, then goes back.
   Parts in other files: the date line (date-line.js) and tags (tags-line.js), the background picker (pages/new/background.js) and its colors (bg-colors.js), voice recording (js/voice.js) and
   inserting at the cursor (js/editor/insert.js). */
const AUTOSAVE_MS = 1500;   // wait after the last change before saving
pages.new = {
  title: id => (id ? 'edit.title' : 'new.title'),
  sub: '',
  nav: 'diary',
  back: id => (id ? '#page/' + encodeURIComponent(id) : '#home'),
  actions: () => `<button class="primary" id="save" type="button">${t('action.save')}</button>`,

  async body(id) {
    const e = id ? await store.getPage(id) : null;
    const editing = !!e;
    // When editing a sample, the translated text becomes the user's text.
    const title = e ? (e.title || (e.titleKey ? t(e.titleKey) : '')) : '';
    const body = e ? pageHtml(e) : '';
    const date = e ? e.date : isoDate(today());
    // Gallery and camera photo: a <label> that opens a hidden <input type="file">.
    const photo = (label, content, inputId, capture) => `<label class="attach" for="${inputId}" role="button" aria-label="${t(label)}" title="${t(label)}">${content}</label>
      <input id="${inputId}" class="visually-hidden" type="file" accept="image/*"${capture ? ' capture="environment"' : ' multiple'}>`;
    const images = e ? e.images : [];
    const tags = await store.listTags();
    await richLoadToolOrder();                          // the user's order of the toolbar tools
    const chosen = new Set(e ? e.tags : []);
    const bg = e ? e.background : '';
    const tagsLine = pages.new.tagsLineHtml(tags, chosen);
    // The page is a sheet filling the screen (sheetHtml): the background stays still and the date, title and text
    // scroll over it. The toolbar follows the text and sticks to the bottom of the sheet; the other fields come after it in a card.
    const head = `<div class="sheet-head field-head">
          ${pages.new.dateLineHtml(date)}
          <div class="sheet-head-end">${tagsLine.button}${richHistory()}</div></div>
        ${tagsLine.panel}
        ${editing ? `<p class="muted form-note">${t('edit.note')}</p>` : ''}
        <p class="muted form-note" id="f-autosave" role="status" hidden></p>
        <input id="f-title" class="sheet-title" maxlength="200" value="${esc(title)}" placeholder="${t('new.titlePlaceholderShort')}" aria-label="${t('new.titleLabel')}">
        <span class="visually-hidden" id="f-body-label">${t('new.body')}</span>
        <div id="f-body"${fontSizeAttr(e)} class="rich rich-editor" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="f-body-label" data-placeholder="${t('new.placeholder')}">${body}</div>
        <p class="field-error" id="f-error" role="alert" hidden>${t('new.emptyBody')}</p>
        ${richToolbar()}`;
    const extras = `<div class="sheet-extras form-stack">
        <div class="field"><label for="f-size">${t('new.size')}</label>
          <select id="f-size" class="input size-select"><option value="">${tf('size.default', { n: currentTextSize() })}</option>${FONT_SIZES.map(n => `<option value="${n}"${e && e.fontSize === n ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
        ${pages.new.bgFieldHtml(bg, e)}
        <div class="photo-grid" id="f-photos"></div>
        ${voiceBarHtml()}
        <div class="attach-row">${photo('attach.image', I('image'), 'pick-image', false)}${photo('attach.camera', I('camera'), 'pick-camera', true)}${voiceButtonHtml()}</div></div>`;
    return `<form class="sheet-form" id="page-form" data-id="${editing ? esc(e.id) : ''}" data-images="${esc(JSON.stringify(images))}" novalidate>
      ${sheetHtml({ cls: 'editor ' + noteBgClass(bg), attrs: `${noteBgAttr(bg)}${noteColorAttr(e)} id="f-editor" data-bg="${esc(bg)}"`, inner: head + extras })}
    </form>`;
  },

  mount() {
    const form = document.getElementById('page-form');
    const text = document.getElementById('f-body');
    const error = document.getElementById('f-error');
    mountRichEditor(text, document.querySelector('#page-form .toolbar'), () => { error.hidden = true; schedule(); }, form.querySelector('.tool-history'));

    // Photos placed in the text: loaded from the store; the gallery/camera buttons insert at the cursor.
    hydrateRichImages(text, { zoom: false });
    const inserted = [];                                // photos saved while editing (deleted on save if removed)
    const insertAtCaret = richCaretInserter(text);
    const insertPhoto = (id, url) => {
      const img = document.createElement('img'); img.dataset.img = id; img.src = url; img.alt = '';
      insertAtCaret(img);
    };

    // Older pages may have photos attached below the text (ids in the store); they stay, can be removed.
    let images = JSON.parse(form.dataset.images || '[]');
    const grid = document.getElementById('f-photos');
    const showPhotos = () => {
      grid.innerHTML = photoGrid(images, { removable: true });
      hydratePhotos(grid);
      grid.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
        images = images.filter(x => x !== b.dataset.remove);
        showPhotos();
        schedule();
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
      schedule();
    };
    ['pick-image', 'pick-camera'].forEach(id => {
      const input = document.getElementById(id);
      input.addEventListener('change', () => addFiles(input));
    });
    showPhotos();

    // Voice recording: "Stop and insert" puts the player at the cursor. The audio is stored like a photo
    // (store.saveImage) and referenced by audio[data-audio] in the text.
    const stopVoice = mountVoiceRecorder(async dataUrl => {
      const id = await store.saveImage(dataUrl);
      inserted.push(id);
      const audio = document.createElement('audio'); audio.dataset.audio = id;
      insertAtCaret(audio);
      await hydrateRichImages(text, { zoom: false });
      error.hidden = true;
      schedule();
    });

    // Text size: live preview in the editor.
    const sizeSelect = document.getElementById('f-size');
    sizeSelect.addEventListener('change', () => {
      if (sizeSelect.value) text.dataset.size = sizeSelect.value; else delete text.dataset.size;
    });

    // Background: see pages/new/background.js.
    pages.new.mountBg(schedule);
    pages.new.mountDateLine();
    const editorBox = document.getElementById('f-editor');

    // Tags: in the date line, see pages/new/tags-line.js.
    pages.new.mountTagsLine(schedule);
    const picker = document.getElementById('f-tags');

    /** The page as the form shows it, or null when there is nothing to keep (no text, no photos). */
    const collect = () => {
      const body = richIsEmpty(text) ? '' : sanitizeHtml(text.innerHTML);
      if (!body && !images.length) return null;
      return {
        date: document.getElementById('f-date').value || isoDate(today()),
        title: document.getElementById('f-title').value.trim(),
        body,
        images,
        background: editorBox.dataset.bg || '',
        bgTone: editorBox.dataset.bg ? editorBox.dataset.tone || '' : '', bgPaper: editorBox.dataset.bg ? editorBox.dataset.paper || '' : '',
        fontSize: sizeSelect.value ? Number(sizeSelect.value) : null,
        tags: [...picker.querySelectorAll('[data-tag].selected')].map(b => b.dataset.tag),
        titleKey: undefined,
        bodyKey: undefined,
      };
    };

    // Autosave: AUTOSAVE_MS after the last change, when leaving the screen and when the app goes to the background.
    // A new page is created by the first autosave; later saves update that same page (savedId).
    let savedId = form.dataset.id || '';
    let timer = 0;
    let pending = false;
    let writing = Promise.resolve(null);                // saves run one after the other
    const status = document.getElementById('f-autosave');
    const persist = () => (writing = writing.then(async () => {
      const page = collect();
      if (!page) return null;                           // never creates an empty page nor empties an existing one
      const saved = await store.savePage({ ...(savedId ? { id: savedId } : {}), ...page });
      savedId = saved.id;
      return saved;
    }));
    const flush = async () => {
      clearTimeout(timer);
      if (!pending) return writing;
      pending = false;
      if (collect()) { status.hidden = false; status.textContent = t('new.autosaving'); }
      const saved = await persist();
      if (saved && document.contains(status)) status.textContent = tf('new.autosaved', { time: fmt(new Date(), { hour: 'numeric', minute: '2-digit' }) });
      return saved;
    };
    function schedule() { pending = true; clearTimeout(timer); timer = setTimeout(flush, AUTOSAVE_MS); }
    form.addEventListener('input', schedule);           // text (also formatting and photos in the text), title, date
    form.addEventListener('change', schedule);          // date and text size
    const onHide = () => { if (document.hidden) flush(); };
    document.addEventListener('visibilitychange', onHide);
    window.flushEditor = flush;                         // js/backup.js saves the page before copying the data
    window.leaveEditor = async () => {                  // called by render() before showing another screen
      window.flushEditor = window.leaveEditor = null;
      stopVoice(false);                                 // leaving while recording: the microphone is released, nothing kept
      document.removeEventListener('visibilitychange', onHide);
      await flush();
      await store.discardImages(inserted);              // photos removed from the text
    };

    const save = async () => {
      clearTimeout(timer);
      pending = false;
      const saved = await persist();
      if (!saved) { error.hidden = false; text.focus(); return; }
      await store.discardImages(inserted);              // photos removed from the text before saving
      toast(t('new.saved'));
      location.hash = form.dataset.id ? '#page/' + encodeURIComponent(saved.id) : '#home';
    };
    document.getElementById('save').addEventListener('click', save);
    form.addEventListener('submit', ev => { ev.preventDefault(); save(); });
  },
};
