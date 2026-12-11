/* #new: the colors of the chosen background, under its swatches: the drawing (page.bgTone) and the paper
   (page.bgPaper), each "Original" or any color picked on the color wheel (js/color-wheel.js). While the wheel
   moves, the editor shows the color; Apply keeps it, Back puts the previous one back. Hidden without a background. */
Object.assign(pages.new, {
  /** HTML of the two rows and the place of the wheel, for the page `e` (null for a new page). */
  bgColorsHtml(bg, e) {
    const row = (kind, value) => `<div class="bg-color-row"><span class="bg-color-label" id="f-bg-${kind}-label">${t('bg.' + kind)}</span>
      <div class="bg-color-choices" role="radiogroup" aria-labelledby="f-bg-${kind}-label" data-kind="${kind}">
        <button class="chip" type="button" role="radio" data-color="" aria-checked="${!value}">${t('bg.original')}</button>
        <button class="bg-swatch swatch-wheel bg-color-pick" type="button" role="radio" data-color="pick" aria-checked="${!!value}" aria-label="${t('bg.pick.' + kind)}" title="${t('bg.pick.' + kind)}"><span class="bg-color-dot"></span></button>
      </div></div>`;
    return `<div class="bg-colors" id="f-bg-colors"${bg ? '' : ' hidden'}>${row('tone', e && e.bgTone)}${row('paper', e && e.bgPaper)}
      <div class="bg-color-wheel" id="f-bg-wheel" hidden></div></div>`;
  },

  /** Wires the rows: changes go to #f-editor (data-tone / data-paper) and the dot of the first line; `onChange` runs after. */
  mountBgColors(onChange) {
    const box = document.getElementById('f-bg-colors');
    const editorBox = document.getElementById('f-editor');
    const holder = document.getElementById('f-bg-wheel');
    const dot = () => document.querySelector('#f-bg-head .bg-dot');
    const current = () => ({ tone: editorBox.dataset.tone || '', paper: editorBox.dataset.paper || '' });
    /** Shows the colors on the editor, the dot of the first line and the rows. */
    const show = ({ tone, paper }) => {
      setNoteColors(editorBox, tone, paper);
      setNoteColors(dot(), tone, paper);
      box.querySelectorAll('[data-kind]').forEach(g => {
        const v = g.dataset.kind === 'tone' ? tone : paper;
        g.querySelector('[data-color=""]').setAttribute('aria-checked', !v);
        g.querySelector('[data-color="pick"]').setAttribute('aria-checked', !!v);
        g.querySelector('.bg-color-dot').style.setProperty('--bg-color-chosen', v || 'transparent');
      });
    };
    const set = (kind, value) => show({ ...current(), [kind]: value });
    show(current());

    box.addEventListener('click', ev => {
      const b = ev.target.closest('[data-color]');
      if (!b || holder.contains(b)) return;
      const kind = b.closest('[data-kind]').dataset.kind;
      if (b.dataset.color === '') { holder.hidden = true; set(kind, ''); onChange(); return; }
      const before = current()[kind];
      holder.innerHTML = colorWheelHtml(t('bg.pick.' + kind), `<span class="swatch swatch-wide color-preview bg-color-preview">${t('bg.' + kind)}</span>`, 'color.cancel');
      holder.hidden = false;
      holder.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const close = () => { holder.hidden = true; holder.innerHTML = ''; b.focus(); };
      mountColorWheel(holder, {
        start: before || getComputedStyle(document.documentElement).getPropertyValue('--box-custom-default').trim(),
        onInput: hex => set(kind, hex),                                   // live preview on the page
        onBack: () => { set(kind, before); close(); },
        onApply: hex => { set(kind, hex); close(); onChange(); },
      });
    });
  },
});
