/* #new: autosave. Saves AUTOSAVE_MS after the last change, when leaving the screen and when the app goes to the
   background; a new page is created by the first autosave and later saves update that same page. Save saves at once
   and goes back. The status line (#f-autosave) is read by screen readers only. */
const AUTOSAVE_MS = 1500;   // wait after the last change before saving
Object.assign(pages.new, {
  /** The page as the form shows it (with the attached `images`), or null when there is nothing to keep. */
  collect(text, images) {
    const body = richIsEmpty(text) ? '' : sanitizeHtml(text.innerHTML);
    if (!body && !images.length) return null;
    const editorBox = document.getElementById('f-editor');
    const size = document.getElementById('f-size').value;
    return {
      date: document.getElementById('f-date').value || isoDate(today()),
      title: document.getElementById('f-title').value.trim(),
      body,
      images,
      background: editorBox.dataset.bg || '',
      bgTone: editorBox.dataset.bg ? editorBox.dataset.tone || '' : '', bgPaper: editorBox.dataset.bg ? editorBox.dataset.paper || '' : '',
      fontSize: size ? Number(size) : null,
      tags: [...document.querySelectorAll('#f-tags [data-tag].selected')].map(b => b.dataset.tag),
      titleKey: undefined,
      bodyKey: undefined,
    };
  },

  /** Wires autosave and Save; `media` is what mountMedia returned. Returns `schedule` (ask for an autosave). */
  mountAutosave({ form, text, error, media }) {
    const collect = () => pages.new.collect(text, media.images());
    const inserted = media.inserted;
    const stopVoice = media.stopVoice;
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
      if (collect()) status.textContent = t('new.autosaving');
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
    return schedule;
  },
});
