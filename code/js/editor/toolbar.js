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
/* Default order of the tools, in groups. The user can reorder them (reorder.js); the order is a setting. */
const RICH_TOOL_GROUPS = [
  { label: 'tool.clipboard', cmds: RICH_CLIPBOARD_CMDS },
  { cmds: ['bold', 'italic', 'underline', 'strikeThrough'] },
  { cmds: ['highlight', 'color', 'text', 'font', 'link', 'clear'] },
  { cmds: ['list', 'numbered', 'checklist', 'align', 'outdent', 'indent'] },
  { cmds: ['quote', 'box', 'divider'] },
  { label: 'tool.page', cmds: ['pageSize', 'pageBg'] },
];
/* Tools that open a panel the screen gives to richToolbar (label, icon); the panel shows under the toolbar (panels.js). */
const RICH_PANEL_TOOLS = { pageSize: ['new.size', 'type'], pageBg: ['bg.label', 'paperBg'] };

/** Button HTML of every tool available here, by command (translate only in the Android app; page tools only with a panel). */
function richToolButtons(panels = {}) {
  const tool = (cmd, label, content) => `<button class="tool" type="button" data-cmd="${cmd}" aria-label="${t(label)}" title="${t(label)}" aria-pressed="false">${content}</button>`;
  /* actions (no on/off state) */
  const act = (cmd, label, content) => `<button class="tool" type="button" data-cmd="${cmd}" aria-label="${t(label)}" title="${t(label)}">${content}</button>`;
  const b = {
    selectAll: act('selectAll', 'tool.selectAll', I('selectAll')), cut: act('cut', 'tool.cut', I('cut')),
    copy: act('copy', 'tool.copy', I('copy')), paste: act('paste', 'tool.paste', I('paste')),
    bold: tool('bold', 'tool.bold', 'B'), italic: tool('italic', 'tool.italic', '<i>I</i>'),
    underline: tool('underline', 'tool.underline', '<u>U</u>'), strikeThrough: tool('strikeThrough', 'tool.strike', '<s>S</s>'),
    highlight: tool('highlight', 'tool.highlight', I('highlighter')), color: tool('color', 'tool.color', I('textColor')),
    text: tool('text', 'tool.text', I('fontSize')), font: tool('font', 'tool.font', I('fontFamily')),
    link: tool('link', 'tool.link', I('link')), clear: act('clear', 'tool.clear', I('clearFormat')),
    list: tool('list', 'attach.list', I('list')), numbered: tool('numbered', 'tool.numbered', I('listOrdered')),
    checklist: tool('checklist', 'attach.checklist', I('checkbox')), align: alignButton('left'),
    outdent: act('outdent', 'tool.outdent', I('outdent')), indent: act('indent', 'tool.indent', I('indent')),
    quote: tool('quote', 'tool.quote', I('quote')), box: tool('box', 'tool.box', I('note')), divider: act('divider', 'tool.divider', I('divider')),
  };
  if (window.AndroidApp && typeof AndroidApp.translate === 'function') b.translate = act('translate', 'tool.translate', I('translate'));
  Object.entries(RICH_PANEL_TOOLS).forEach(([cmd, [label, icon]]) => {
    if (panels[cmd]) b[cmd] = act(cmd, label, I(icon)).replace('<button ', '<button aria-expanded="false" ');
  });
  return b;
}

/** The groups of commands to show: the saved order (richToolOrder, see reorder.js) or the default one. Tools the saved
    order doesn't know go to their default group; unknown or unavailable ones are left out. */
function richToolLayout(buttons, saved = richToolOrder) {
  const placed = new Set();
  const groups = RICH_TOOL_GROUPS.map((g, i) => {
    const from = Array.isArray(saved) && Array.isArray(saved[i]) ? saved[i] : g.cmds;
    return from.filter(c => typeof c === 'string' && buttons[c] && !placed.has(c) && placed.add(c));
  });
  RICH_TOOL_GROUPS.forEach((g, i) => g.cmds.forEach(c => { if (buttons[c] && !placed.has(c)) { placed.add(c); groups[i].push(c); } }));
  return groups;
}

/** `panels`: HTML of the screen's panels by command ({ pageSize, pageBg }); each opens from its tool. */
function richToolbar(panels = {}) {
  const buttons = richToolButtons(panels);
  const groups = richToolLayout(buttons).map((cmds, i) => {
    const label = RICH_TOOL_GROUPS[i].label;
    return `<span class="tool-group"${label ? ` role="group" aria-label="${t(label)}"` : ''}>${cmds.map(c => buttons[c]).join('')}</span>`;
  }).join('');
  const edit = (what, label, icon) => `<button class="tool" type="button" data-reorder="${what}" aria-label="${t(label)}" title="${t(label)}">${I(icon)}</button>`;
  return `<div class="toolbar" role="toolbar" aria-label="${t('tool.format')}"><div class="tool-strip">${groups}</div>
    <button class="tool tool-more" type="button" aria-label="${t('tool.more')}" title="${t('tool.more')}" hidden>${I('next')}</button>
    <span class="tool-reorder">${edit('reset', 'tool.reorderReset', 'undo')}${edit('done', 'tool.reorderDone', 'check')}</span>
    <div class="tool-palette" role="group" hidden></div>${Object.keys(RICH_PANEL_TOOLS).filter(c => panels[c]).map(c =>
      `<div class="tool-panel" data-panel="${c}" role="group" aria-label="${t(RICH_PANEL_TOOLS[c][0])}" hidden>${panels[c]}</div>`).join('')}</div>`;
}

/** Undo / redo buttons, shown next to the editor's label; pass their element to mountRichEditor. */
function richHistory() {
  const b = (cmd, label, icon) => `<button class="tool" type="button" data-history="${cmd}" aria-label="${t(label)}" title="${t(label)}" disabled>${I(icon)}</button>`;
  return `<span class="tool-history" role="group" aria-label="${t('tool.history')}">${b('undo', 'tool.undo', 'undo')}${b('redo', 'tool.redo', 'redo')}</span>`;
}

/* The row under the toolbar: colors (highlighter, text color), size, font, or highlight boxes. */
const RICH_PALETTE_LABEL = { hl: 'tool.highlight', color: 'tool.color', text: 'tool.text', font: 'tool.font', box: 'tool.box', wheel: 'color.wheel' };
const richSwatch = (value, attr, label, content, cls = '') => `<button class="swatch${cls}" type="button" data-paint="${value}" ${attr} aria-label="${t(label)}" title="${t(label)}">${content}</button>`;
/** Swatches of one palette: 'hl', 'color', 'text' (size), 'font' or 'box'. */
function richPaletteHtml(kind) {
  if (kind === 'hl' || kind === 'color') {
    const list = kind === 'hl' ? RICH_HIGHLIGHTS : RICH_COLORS;
    return richSwatch('', '', kind === 'hl' ? 'color.none' : 'color.default', I('close'))
      + list.map(n => richSwatch(n, `data-${kind}="${n}"`, 'color.' + n, kind === 'color' ? 'A' : '')).join('')
      + richSwatch('wheel', '', kind === 'hl' ? 'color.pickHl' : 'color.pickText', '', ' swatch-wheel');
  }
  if (kind === 'text') return ['tiny', 'small', '', 'large', 'xl'].map(n => richSwatch('fs:' + n, n ? `data-fs="${n}"` : '', 'fs.' + (n || 'normal'), 'A')).join('');
  if (kind === 'font') return ['', ...RICH_FONTS].map(n => richSwatch('font:' + n, n ? `data-font="${n}"` : '', 'font.' + (n || 'default'), 'Aa')).join('');
  if (kind === 'wheel') return '';                       // drawn by ed.startWheel (wheel.js)
  return richSwatch('', '', 'box.none', I('close'))
    + RICH_BOXES.map(n => richSwatch(n, `data-box="${n}"`, 'box.' + n, esc(t('box.' + n)), ' swatch-wide')).join('')
    + richSwatch('wheel', '', 'box.pick', '', ' swatch-wheel');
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
