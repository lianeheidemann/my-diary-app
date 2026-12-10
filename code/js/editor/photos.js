/* Photos in the editor: tap one to choose its size (small, medium, large) or write its caption.
   Adds to `ed`: chosen (the selected photo), unselect, reselectPhoto. */

function richInstallPhotos(ed) {
  const { el, toolbar } = ed;
  const box = el.parentElement;                       // the editor sheet (positioned, scrolls): holds the size bar
  ed.chosen = null;
  const bar = document.createElement('div');
  bar.className = 'img-tools';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', t('img.size'));
  bar.hidden = true;
  bar.innerHTML = ['small', 'medium', 'large'].map(w => `<button class="img-size" type="button" data-width="${w}" aria-pressed="false">${t('img.' + w)}</button>`).join('')
    + `<button class="img-size" type="button" data-caption-edit aria-pressed="false">${t('img.caption')}</button>`;
  box.appendChild(bar);
  const place = () => {
    const chosen = ed.chosen;
    if (!chosen || !chosen.isConnected) { ed.unselect(); return; }
    const a = box.getBoundingClientRect(), r = chosen.getBoundingClientRect();
    bar.style.top = `${r.top - a.top + box.scrollTop}px`;                  // the sheet may be scrolled
    bar.style.left = `${Math.max(0, Math.min(r.left - a.left, a.width - bar.offsetWidth - 2 * parseFloat(getComputedStyle(bar).marginLeft || 0)))}px`;   // never past the right edge
    const w = chosen.dataset.width || 'large';
    bar.querySelectorAll('[data-width]').forEach(b => b.setAttribute('aria-pressed', b.dataset.width === w));
    bar.querySelector('[data-caption-edit]').setAttribute('aria-pressed', !!chosen.dataset.caption);
  };
  const select = img => {
    ed.chosen = img;
    img.classList.add('rich-img-selected');
    bar.hidden = false;
    place();
  };
  ed.unselect = () => {
    if (ed.chosen) ed.chosen.classList.remove('rich-img-selected');
    ed.chosen = null;
    bar.hidden = true;
  };
  /** Selects the photo with this id again (after a command that may have rebuilt its paragraph). */
  ed.reselectPhoto = id => {
    const img = el.querySelector(`img[data-img="${CSS.escape(id)}"]`);
    if (img) { ed.unselect(); select(img); }
  };
  el.addEventListener('click', ev => {
    const img = ev.target.closest && ev.target.closest('img[data-img]');
    if (!img) { ed.unselect(); return; }
    if (ed.chosen !== img) ed.unselect();
    select(img);
  });
  bar.addEventListener('mousedown', ev => ev.preventDefault());   // keep the editor's focus
  bar.addEventListener('click', async ev => {
    const chosen = ed.chosen;
    if (ev.target.closest('[data-caption-edit]') && chosen) {
      const img = chosen;
      if (ed.history.pending) ed.record();
      const text = await promptDialog({ label: t('img.captionAsk'), value: img.dataset.caption || '', confirmLabel: t('action.save'), maxLength: RICH_CAPTION_MAX, allowEmpty: true });
      if (text === null || !img.isConnected) return;
      if (text) img.dataset.caption = text; else delete img.dataset.caption;
      richCaption(img);
      ed.changed(true);
      return;
    }
    const b = ev.target.closest('[data-width]');
    if (!b || !chosen) return;
    if (b.dataset.width === 'large') delete chosen.dataset.width; else chosen.dataset.width = b.dataset.width;
    place();
    ed.later();
    ed.onInput();
  });
  el.addEventListener('input', () => { if (ed.chosen && !ed.chosen.isConnected) ed.unselect(); else if (ed.chosen) place(); });
  // a tap outside the text, the photo bar and the toolbar unselects (composedPath: the tapped icon may be replaced meanwhile)
  document.addEventListener('click', ev => { if (ed.chosen && ![el, bar, toolbar].some(x => ev.composedPath().includes(x))) ed.unselect(); });
  window.addEventListener('resize', () => { if (ed.chosen) place(); });
}
