/* Toolbar HTML of the editor (clipboard, text style, colors, lists, alignment, indent and blocks), the undo/redo buttons,
   the palette rows and the sideways-scrolling tool strip. */

/* Alignment: one button that cycles left → center → right → justify; its icon shows the current one. */
const ALIGN_CYCLE = ['left', 'center', 'right', 'justify'];
const ALIGN_INFO = {
  left: { cmd: 'justifyLeft', icon: 'alignLeft', name: 'tool.alignLeft' },
  center: { cmd: 'justifyCenter', icon: 'alignCenter', name: 'tool.alignCenter' },
  right: { cmd: 'justifyRight', icon: 'alignRight', name: 'tool.alignRight' },
  justify: { cmd: 'justifyFull', icon: 'alignJustify', name: 'tool.justify' },
};
const alignLabel = a => tf('tool.align', { name: t(ALIGN_INFO[a].name) });
const alignButton = a => `<button class="tool" type="button" data-cmd="align" data-align="${a}" aria-label="${alignLabel(a)}" title="${alignLabel(a)}" aria-pressed="${a !== 'left'}">${I(ALIGN_INFO[a].icon)}</button>`;

/* Clipboard group (first in the strip): the phone's floating selection menu is hidden by the app. */
const RICH_CLIPBOARD_CMDS = ['selectAll', 'cut', 'copy', 'paste', 'translate'];

function richToolbar() {
  const tool = (cmd, label, content) => `<button class="tool" type="button" data-cmd="${cmd}" aria-label="${t(label)}" title="${t(label)}" aria-pressed="false">${content}</button>`;
  /* actions (no on/off state) */
  const act = (cmd, label, content) => `<button class="tool" type="button" data-cmd="${cmd}" aria-label="${t(label)}" title="${t(label)}">${content}</button>`;
  const translate = window.AndroidApp && typeof AndroidApp.translate === 'function' ? act('translate', 'tool.translate', I('translate')) : '';
  return `<div class="toolbar" role="toolbar" aria-label="${t('tool.format')}"><div class="tool-strip">
    <span class="tool-group" role="group" aria-label="${t('tool.clipboard')}">${act('selectAll', 'tool.selectAll', I('selectAll'))}${act('cut', 'tool.cut', I('cut'))}${act('copy', 'tool.copy', I('copy'))}${act('paste', 'tool.paste', I('paste'))}${translate}</span>
    <span class="tool-group">${tool('bold', 'tool.bold', 'B')}${tool('italic', 'tool.italic', '<i>I</i>')}${tool('underline', 'tool.underline', '<u>U</u>')}${tool('strikeThrough', 'tool.strike', '<s>S</s>')}</span>
    <span class="tool-group">${tool('highlight', 'tool.highlight', I('highlighter'))}${tool('color', 'tool.color', I('textColor'))}${tool('text', 'tool.text', I('fontSize'))}${tool('link', 'tool.link', I('link'))}${act('clear', 'tool.clear', I('clearFormat'))}</span>
    <span class="tool-group">${tool('list', 'attach.list', I('list'))}${tool('numbered', 'tool.numbered', I('listOrdered'))}${tool('checklist', 'attach.checklist', I('checkbox'))}${alignButton('left')}${act('outdent', 'tool.outdent', I('outdent'))}${act('indent', 'tool.indent', I('indent'))}</span>
    <span class="tool-group">${tool('quote', 'tool.quote', I('quote'))}${tool('box', 'tool.box', I('note'))}${act('divider', 'tool.divider', I('divider'))}</span></div>
    <button class="tool tool-more" type="button" aria-label="${t('tool.more')}" title="${t('tool.more')}" hidden>${I('next')}</button>
    <div class="tool-palette" role="group" hidden></div></div>`;
}

/** Undo / redo buttons, shown next to the editor's label; pass their element to mountRichEditor. */
function richHistory() {
  const b = (cmd, label, icon) => `<button class="tool" type="button" data-history="${cmd}" aria-label="${t(label)}" title="${t(label)}" disabled>${I(icon)}</button>`;
  return `<span class="tool-history" role="group" aria-label="${t('tool.history')}">${b('undo', 'tool.undo', 'undo')}${b('redo', 'tool.redo', 'redo')}</span>`;
}

/* The row under the toolbar: colors (highlighter, text color), size and font, or highlight boxes. */
const RICH_PALETTE_LABEL = { hl: 'tool.highlight', color: 'tool.color', text: 'tool.text', box: 'tool.box', wheel: 'box.pick' };
const richSwatch = (value, attr, label, content, cls = '') => `<button class="swatch${cls}" type="button" data-paint="${value}" ${attr} aria-label="${t(label)}" title="${t(label)}">${content}</button>`;
/** Swatches of one palette: 'hl', 'color', 'text' (size and font) or 'box'. */
function richPaletteHtml(kind) {
  if (kind === 'hl' || kind === 'color') {
    const list = kind === 'hl' ? RICH_HIGHLIGHTS : RICH_COLORS;
    return richSwatch('', '', kind === 'hl' ? 'color.none' : 'color.default', I('close'))
      + list.map(n => richSwatch(n, `data-${kind}="${n}"`, 'color.' + n, kind === 'color' ? 'A' : '')).join('');
  }
  if (kind === 'text') {
    return ['tiny', 'small', '', 'large', 'xl'].map(n => richSwatch('fs:' + n, n ? `data-fs="${n}"` : '', 'fs.' + (n || 'normal'), 'A')).join('')
      + '<span class="palette-gap" aria-hidden="true"></span>'
      + ['', ...RICH_FONTS].map(n => richSwatch('font:' + n, n ? `data-font="${n}"` : '', 'font.' + (n || 'default'), 'Aa')).join('');
  }
  if (kind === 'wheel') return richWheelHtml();
  return richSwatch('', '', 'box.none', I('close'))
    + RICH_BOXES.map(n => richSwatch(n, `data-box="${n}"`, 'box.' + n, esc(t('box.' + n)), ' swatch-wide')).join('')
    + richSwatch('wheel', '', 'box.pick', '', ' swatch-wheel');
}

/** The color picker of highlight boxes: a wheel (hue = angle, saturation = distance from the center),
    brightness, a preview, Back and Apply. richInstallStyles makes it work. */
function richWheelHtml() {
  return `<div class="color-picker">
    <button class="swatch" type="button" data-wheel="back" aria-label="${t('color.back')}" title="${t('color.back')}">${I('backarrow')}</button>
    <div class="color-wheel" role="slider" tabindex="0" aria-label="${t('box.pick')}" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0"><span class="color-knob"></span></div>
    <div class="color-side">
      <label class="color-bright"><span>${t('color.brightness')}</span><input type="range" min="30" max="100" value="100" data-wheel="bright"></label>
      <span class="swatch swatch-wide color-preview" data-box="custom">${t('box.custom')}</span>
      <button class="btn-primary" type="button" data-wheel="apply">${t('color.apply')}</button>
    </div></div>`;
}
/* Color math of the picker: hue 0–360, saturation and value 0–1, colors as "#rrggbb". */
function richHsvToHex(h, s, v) {
  const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return '#' + [f(5), f(3), f(1)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}
function richHexToHsv(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: max ? d / max : 0, v: max };
}

/* One row of tools; when they don't fit, the strip scrolls sideways and the arrow at the end shows the rest
   (› goes forward; at the end it becomes ‹ and goes back to the start). */
function richInstallStrip(ed) {
  const strip = ed.toolbar.querySelector('.tool-strip');
  const more = ed.toolbar.querySelector('.tool-more');
  const showMore = () => {
    if (!strip || !more || !strip.isConnected) return;
    const hidden = strip.scrollWidth - strip.clientWidth;
    more.hidden = hidden <= 1;
    const atEnd = strip.scrollLeft >= hidden - 1;
    if (more.dataset.end !== String(atEnd)) {
      more.dataset.end = atEnd;
      more.innerHTML = I(atEnd ? 'backarrow' : 'next');
      more.setAttribute('aria-label', t(atEnd ? 'tool.start' : 'tool.more'));
      more.title = t(atEnd ? 'tool.start' : 'tool.more');
    }
  };
  more?.addEventListener('mousedown', ev => ev.preventDefault());       // keep the selection
  more?.addEventListener('click', () => {
    const atEnd = more.dataset.end === 'true';
    strip.scrollBy({ left: atEnd ? -strip.scrollWidth : strip.clientWidth * 0.8, behavior: 'smooth' });
  });
  strip?.addEventListener('scroll', showMore, { passive: true });
  window.addEventListener('resize', showMore);
  requestAnimationFrame(showMore);
}
