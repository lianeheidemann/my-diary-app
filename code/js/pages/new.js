/* Screen #new (create) and #new/<id> (edit). Saves by itself while you write (autosave) and on Save, then goes back. */
const AUTOSAVE_MS = 1500;   // wait after the last change before saving
const VOICE_MAX_MS = 5 * 60 * 1000;   // longest voice recording (5 minutes)
const VOICE_BITRATE = 32000;           // speech quality, about 240 KB a minute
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
    const chosen = new Set(e ? e.tags : []);
    const bg = e ? e.background : '';
    const swatch = (value, cls, label, content = '') => `<button class="bg-swatch ${cls}" type="button" role="radio" data-bg="${esc(value)}" aria-checked="${value === bg}" aria-label="${t(label)}" title="${t(label)}">${content}</button>`;
    const swatches = swatch('', 'bg-none', 'bg.none', I('close'))
      + NOTE_BACKGROUNDS.map(n => swatch(n, noteBgClass(n), 'bg.' + n)).join('')
      + (bg.startsWith('img:') ? swatch(bg, 'nb nb-image', 'bg.image').replace('<button ', `<button${noteBgAttr(bg)} `) : '');
    const tagChip = tag => `<button class="chip${chosen.has(tag.id) ? ' selected' : ''}" type="button" data-tag="${esc(tag.id)}" aria-pressed="${chosen.has(tag.id)}">${esc(tagName(tag))}</button>`;
    return `<div class="panel card-pad"><form class="form-stack" id="page-form" data-id="${editing ? esc(e.id) : ''}" data-images="${esc(JSON.stringify(images))}" novalidate>
      ${editing ? `<p class="muted form-note">${t('edit.note')}</p>` : ''}
      <p class="muted form-note" id="f-autosave" role="status" hidden></p>
      <div class="field"><label for="f-date">${t('new.date')}</label>
        <div class="field-ico">${I('calendar')}<input id="f-date" class="input" type="date" value="${date}" required></div></div>
      <div class="field"><label for="f-title">${t('new.titleLabel')} <span class="muted">${t('new.optional')}</span></label>
        <input id="f-title" class="input" maxlength="200" value="${esc(title)}" placeholder="${t('new.titlePlaceholder')}"></div>
      <div class="field"><div class="field-head"><span class="field-label" id="f-body-label">${t('new.body')}</span>${richHistory()}</div>
        ${richToolbar()}
        <div class="editor ${noteBgClass(bg)}"${noteBgAttr(bg)} id="f-editor" data-bg="${esc(bg)}"><div id="f-body"${fontSizeAttr(e)} class="rich rich-editor" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="f-body-label" data-placeholder="${t('new.placeholder')}">${body}</div></div>
        <p class="field-error" id="f-error" role="alert" hidden>${t('new.emptyBody')}</p></div>
      <div class="field"><label for="f-size">${t('new.size')}</label>
        <select id="f-size" class="input size-select"><option value="">${tf('size.default', { n: currentTextSize() })}</option>${FONT_SIZES.map(n => `<option value="${n}"${e && e.fontSize === n ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
      <details class="field bg-fold" id="f-bg-fold"><summary class="bg-summary"><span class="field-label" id="f-bg-label">${t('bg.label')}</span>
          <span class="bg-current"><span class="bg-swatch bg-dot ${noteBgClass(bg) || 'bg-none'}"${noteBgAttr(bg)} aria-hidden="true"></span><span id="f-bg-name">${esc(bgName(bg))}</span></span>${I('chev')}</summary>
        <div class="bg-picker" id="f-bg" role="radiogroup" aria-labelledby="f-bg-label">${swatches}<label class="bg-swatch bg-upload" for="pick-bg" role="button" aria-label="${t('bg.choose')}" title="${t('bg.choose')}">${I('image')}</label>
          <input id="pick-bg" class="visually-hidden" type="file" accept="image/*"></div></details>
      <div class="field"><span class="field-label" id="f-tags-label">${t('new.tags')}</span>
        <div class="tag-picker" id="f-tags" role="group" aria-labelledby="f-tags-label">${tags.map(tagChip).join('')}<button class="chip chip-add" id="tag-add" type="button">${t('tags.new')}</button></div></div>
      <div class="photo-grid" id="f-photos"></div>
      <div class="voice-bar" id="voice-bar" hidden><span class="voice-dot" aria-hidden="true"></span><span class="voice-time" id="voice-time" role="status"></span>
        <button class="btn" type="button" id="voice-cancel">${t('action.cancel')}</button><button class="btn-primary" type="button" id="voice-stop">${t('voice.stop')}</button></div>
      <div class="attach-row">${photo('attach.image', I('image'), 'pick-image', false)}${photo('attach.camera', I('camera'), 'pick-camera', true)}<button class="attach" type="button" id="voice-rec" aria-label="${t('voice.record')}" title="${t('voice.record')}">${I('mic')}</button></div>
    </form></div>`;
  },

  mount() {
    const form = document.getElementById('page-form');
    const text = document.getElementById('f-body');
    const error = document.getElementById('f-error');
    mountRichEditor(text, document.querySelector('#page-form .toolbar'), () => { error.hidden = true; schedule(); }, form.querySelector('.tool-history'));

    // Photos placed in the text: loaded from the store; the gallery/camera buttons insert at the cursor.
    hydrateRichImages(text, { zoom: false });
    let caret = null;                                   // last cursor position inside the text
    const inserted = [];                                // photos saved while editing (deleted on save if removed)
    const keepCaret = () => {
      const sel = document.getSelection();
      if (sel && sel.rangeCount && text.contains(sel.getRangeAt(0).startContainer)) caret = sel.getRangeAt(0).cloneRange();
    };
    ['keyup', 'mouseup', 'touchend', 'input', 'focusout'].forEach(ev => text.addEventListener(ev, keepCaret));
    /** Puts `node` at the last cursor position (or at the end), never replacing selected text. */
    const insertAtCaret = node => {
      text.focus();
      const sel = document.getSelection();
      sel.removeAllRanges();
      if (caret && text.contains(caret.startContainer)) { caret.collapse(false); sel.addRange(caret); }
      else { const r = document.createRange(); r.selectNodeContents(text); r.collapse(false); sel.addRange(r); }
      if (!document.execCommand('insertHTML', false, node.outerHTML)) {
        const r = sel.getRangeAt(0); r.deleteContents();
        r.insertNode(node); r.setStartAfter(node); r.collapse(true); sel.removeAllRanges(); sel.addRange(r);
      }
      keepCaret();
    };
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

    // Voice recording: the microphone records up to VOICE_MAX_MS; "Stop and insert" puts the player at the cursor.
    // The audio is stored like a photo (store.saveImage) and referenced by audio[data-audio] in the text.
    const voiceBtn = document.getElementById('voice-rec');
    const voiceBar = document.getElementById('voice-bar');
    const voiceTime = document.getElementById('voice-time');
    let rec = null;
    const showTime = () => {
      const s = Math.floor((Date.now() - rec.start) / 1000);
      voiceTime.textContent = tf('voice.recording', { time: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` });
    };
    const stopVoice = keep => { if (rec && rec.recorder.state !== 'inactive') { rec.keep = keep; rec.recorder.stop(); } };
    const toDataUrl = blob => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(blob); });
    voiceBtn.addEventListener('click', async () => {
      if (rec) return;
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast(t('voice.unsupported')); return; }
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (err) { toast(t('voice.denied')); return; }
      const chunks = [];
      const recorder = new MediaRecorder(stream, { audioBitsPerSecond: VOICE_BITRATE });
      rec = { recorder, start: Date.now(), keep: false };
      rec.tick = setInterval(showTime, 500);
      rec.limit = setTimeout(() => stopVoice(true), VOICE_MAX_MS);
      recorder.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        clearInterval(rec.tick);
        clearTimeout(rec.limit);
        const keep = rec.keep;
        rec = null;
        voiceBar.hidden = true;
        voiceBtn.disabled = false;
        if (!keep || !chunks.length || !document.contains(text)) return;
        try {
          const id = await store.saveImage(await toDataUrl(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })));
          inserted.push(id);
          const audio = document.createElement('audio'); audio.dataset.audio = id;
          insertAtCaret(audio);
          await hydrateRichImages(text, { zoom: false });
          error.hidden = true;
          schedule();
        } catch (err) {
          toast(t('voice.failed'));
        }
      };
      recorder.start(1000);
      showTime();
      voiceBar.hidden = false;
      voiceBtn.disabled = true;
    });
    document.getElementById('voice-stop').addEventListener('click', () => stopVoice(true));
    document.getElementById('voice-cancel').addEventListener('click', () => stopVoice(false));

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
      // the folded picker shows the current choice
      const dot = document.querySelector('#f-bg-fold .bg-dot');
      dot.className = 'bg-swatch bg-dot ' + (noteBgClass(value) || 'bg-none');
      dot.style.removeProperty('--nb-img');
      if (value.startsWith('img:')) { dot.dataset.bgImg = value.slice(4); hydrateNoteBackgrounds(dot.parentElement); } else delete dot.dataset.bgImg;
      document.getElementById('f-bg-name').textContent = bgName(value);
      schedule();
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
    picker.addEventListener('click', ev => { const b = ev.target.closest('[data-tag]'); if (b) { toggle(b); schedule(); } });
    document.getElementById('tag-add').addEventListener('click', async () => {
      const tag = await createTagFlow();
      if (!tag) return;
      document.getElementById('tag-add').insertAdjacentHTML('beforebegin',
        `<button class="chip selected" type="button" data-tag="${esc(tag.id)}" aria-pressed="true">${esc(tagName(tag))}</button>`);
      schedule();
    });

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
