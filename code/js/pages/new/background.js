/* #new: the page background picker (a preset, none, or an image from the gallery, resized and stored like a photo).
   Folded in a <details> whose summary shows the current choice. */
Object.assign(pages.new, {
  /** HTML of the folded picker for the background `bg` of the page `e` (null for a new page); its colors: bg-colors.js. */
  bgFieldHtml(bg, e) {
    const swatch = (value, cls, label, content = '') => `<button class="bg-swatch ${cls}" type="button" role="radio" data-bg="${esc(value)}" aria-checked="${value === bg}" aria-label="${t(label)}" title="${t(label)}">${content}</button>`;
    const swatches = swatch('', 'bg-none', 'bg.none', I('close'))
      + NOTE_BACKGROUNDS.map(n => swatch(n, noteBgClass(n), 'bg.' + n)).join('')
      + (bg.startsWith('img:') ? swatch(bg, 'nb nb-image', 'bg.image').replace('<button ', `<button${noteBgAttr(bg)} `) : '');
    return `<details class="field bg-fold" id="f-bg-fold"><summary class="bg-summary"><span class="field-label" id="f-bg-label">${t('bg.label')}</span><button class="help-btn" id="f-bg-help" type="button" aria-label="${t('bg.help')}" title="${t('bg.help')}">${I('help')}</button>
          <span class="bg-current"><span class="bg-swatch bg-dot ${noteBgClass(bg) || 'bg-none'}"${noteBgAttr(bg)} aria-hidden="true"></span><span id="f-bg-name">${esc(bgName(bg))}</span></span>${I('chev')}</summary>
        <div class="bg-picker" id="f-bg" role="radiogroup" aria-labelledby="f-bg-label">${swatches}<label class="bg-swatch bg-upload" for="pick-bg" role="button" aria-label="${t('bg.choose')}" title="${t('bg.choose')}">${I('image')}</label>
          <input id="pick-bg" class="visually-hidden" type="file" accept="image/*"></div>${this.bgColorsHtml(bg, e)}</details>`;
  },

  /** Wires the picker: the choice is shown on the editor (#f-editor, data-bg) and in the summary; `onChange` runs after. */
  mountBg(onChange) {
    const editorBox = document.getElementById('f-editor');
    const bgPicker = document.getElementById('f-bg');
    const setBg = value => {
      editorBox.dataset.bg = value;
      editorBox.className = ('sheet editor ' + noteBgClass(value)).trim();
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
      document.getElementById('f-bg-colors').hidden = !value;           // colors only for a background
      setNoteColors(dot, editorBox.dataset.tone, editorBox.dataset.paper);
      onChange();
    };
    this.mountBgColors(onChange);
    document.getElementById('f-bg-help').addEventListener('click', ev => {   // inside the summary: don't fold or unfold
      ev.preventDefault();
      ev.stopPropagation();
      infoDialog(t('bg.helpIntro'), [1, 2, 3, 4, 5, 6, 7].map(n => t('bg.help' + n)));
    });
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
  },
});
