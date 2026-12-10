/* The color wheel at the end of a palette row (js/color-wheel.js): a highlight box in any color
   (data-box="custom" + data-box-color), or a highlighter / text color in any color (data-hl / data-color="#rrggbb").
   ed.wheelFor says which ('box', 'hl' or 'color'). The selection is kept while the wheel is in use.
   Adds to `ed`: wheelFor, startWheel (called by openPalette('wheel')). */

const RICH_WHEEL = {
  box: { label: 'box.pick', back: 'color.back', preview: () => `<span class="swatch swatch-wide color-preview" data-box="custom">${t('box.custom')}</span>` },
  hl: { label: 'color.pickHl', back: 'color.backColors', preview: () => `<span class="swatch swatch-wide color-preview color-preview-hl">${t('color.sample')}</span>` },
  color: { label: 'color.pickText', back: 'color.backColors', preview: () => `<span class="swatch swatch-wide color-preview color-preview-text">${t('color.sample')}</span>` },
};

function richInstallWheel(ed) {
  const el = ed.el;
  const palette = ed.toolbar.querySelector('.tool-palette');
  ed.wheelFor = 'box';
  if (!palette) { ed.startWheel = () => {}; return; }
  /** The color already there: of the box at the cursor, or of the highlighter / text color at the cursor. */
  const currentColor = what => {
    const node = ed.nodeAtCaret();
    const at = what === 'box' ? node?.closest('[data-box="custom"]') : node?.closest(`span[data-${what}^="#"]`);
    if (!at || !el.contains(at)) return '';
    return what === 'box' ? at.dataset.boxColor : at.dataset[what === 'hl' ? 'hl' : 'color'];
  };
  ed.startWheel = () => {
    const what = RICH_WHEEL[ed.wheelFor] ? ed.wheelFor : 'box', w = RICH_WHEEL[what];
    const sel = getSelection(), range = sel.rangeCount && el.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
    const color = currentColor(what);
    palette.innerHTML = colorWheelHtml(t(w.label), w.preview(), w.back);
    mountColorWheel(palette, {
      start: RICH_BOX_COLOR.test(color || '') ? color : getComputedStyle(document.documentElement).getPropertyValue('--box-custom-default').trim(),
      onBack: () => ed.openPalette(what),
      onApply: hex => {
        if (document.activeElement !== el) el.focus();
        if (range) { sel.removeAllRanges(); sel.addRange(range); }      // the brightness slider may have taken it
        if (ed.history.pending) ed.record();
        if (what === 'box') ed.setBox('custom', hex); else ed.paint(what, hex);
        palette.hidden = true;
      },
    });
  };
}
