/* The color wheel of highlight boxes: a box in any color (data-box="custom" + data-box-color). The box row's last
   swatch turns the palette row into the picker of js/color-wheel.js, starting from the box's color.
   Adds to `ed`: startWheel (called by openPalette('wheel')). */

/** The picker of highlight boxes, with a box as its preview. */
function richWheelHtml() {
  return colorWheelHtml(t('box.pick'), `<span class="swatch swatch-wide color-preview" data-box="custom">${t('box.custom')}</span>`);
}

function richInstallWheel(ed) {
  const el = ed.el;
  const palette = ed.toolbar.querySelector('.tool-palette');
  if (!palette) { ed.startWheel = () => {}; return; }
  ed.startWheel = () => {
    const current = ed.nodeAtCaret()?.closest('[data-box="custom"]');
    const color = current && el.contains(current) ? current.dataset.boxColor : '';
    const start = RICH_BOX_COLOR.test(color || '') ? color : getComputedStyle(document.documentElement).getPropertyValue('--box-custom-default').trim();
    mountColorWheel(palette, {
      start,
      onBack: () => ed.openPalette('box'),
      onApply: hex => {
        if (document.activeElement !== el) el.focus();
        if (ed.history.pending) ed.record();
        ed.setBox('custom', hex);
        palette.hidden = true;
      },
    });
  };
}
