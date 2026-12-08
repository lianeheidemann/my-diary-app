/* #settings → Appearance: zoom, font of the pages and default text size. */
Object.assign(pages.settings, {
  /** Zoom of the whole app: a slider from 80% to 150%. */
  zoomRow() {
    const z = currentZoom();
    return `<div class="settings-row zoom-row"><div><label for="set-zoom"><strong>${t('settings.zoom')}</strong></label></div>
      <div class="settings-control zoom-control">
        <input class="zoom-range" id="set-zoom" type="range" min="${ZOOM_MIN}" max="${ZOOM_MAX}" step="${ZOOM_STEP}" value="${z}" aria-valuetext="${pages.settings.zoomText(z)}">
        <output class="zoom-value" id="zoom-value" for="set-zoom">${pages.settings.zoomText(z)}</output>
        <button class="btn zoom-reset" id="zoom-reset" type="button"${z === ZOOM_DEFAULT ? ' hidden' : ''}>${t('settings.zoomReset')}</button>
      </div></div>`;
  },
  zoomText: pct => fmtNum(pct / 100, { style: 'percent' }),

  /** Font and default size of the pages' text (pages can still choose their own size). */
  textRows(choice) {
    const f = currentTextFont(), n = currentTextSize();
    const names = { default: 'settings.fontDefault', sans: 'settings.fontSans', serif: 'settings.fontSerif', mono: 'settings.fontMono' };
    return `<div class="settings-row"><div><label for="set-font"><strong>${t('settings.textFont')}</strong></label></div>
      <div class="settings-control"><select class="input size-select" id="set-font">${TEXT_FONTS.map(v => `<option value="${v}"${v === f ? ' selected' : ''}>${t(names[v])}</option>`).join('')}</select></div></div>
      <div class="settings-row"><div><label for="set-text-size"><strong>${t('settings.textSize')}</strong></label></div>
      <div class="settings-control"><select class="input size-select" id="set-text-size">${FONT_SIZES.map(v => `<option value="${v}"${v === n ? ' selected' : ''}>${v}</option>`).join('')}</select></div></div>`;
  },

  mountZoom() {
    const range = document.getElementById('set-zoom');
    const label = document.getElementById('zoom-value');
    const reset = document.getElementById('zoom-reset');
    const show = pct => {
      label.textContent = pages.settings.zoomText(pct);
      range.setAttribute('aria-valuetext', label.textContent);
      reset.hidden = pct === ZOOM_DEFAULT;
    };
    range.addEventListener('input', () => { applyZoom(Number(range.value)); show(Number(range.value)); });
    range.addEventListener('change', () => saveZoom(Number(range.value)));
    reset.addEventListener('click', () => { range.value = ZOOM_DEFAULT; applyZoom(ZOOM_DEFAULT); saveZoom(ZOOM_DEFAULT); show(ZOOM_DEFAULT); });
  },
});
