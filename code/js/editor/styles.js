/* Inline styles of the editor: highlighter, text color, size and font of a snippet, clear formatting, and the
   palette row that chooses them (also used for highlight boxes; the color wheel at the end of a row is in wheel.js).
   execCommand writes alignment and colors as style="…"; they are kept as data-align / data-hl / data-color / data-fs /
   data-font (the only forms the sanitizer allows; data-hl / data-color also take a "#rrggbb" from the wheel). Spans left without any of them are unwrapped.
   Adds to `ed`: normalizeStyles, toStyles, styled, paint, clearFormat, openPalette. */

function richInstallStyles(ed) {
  const el = ed.el;
  /* Colors chosen on the wheel ("#rrggbb") get stand-ins too: rgb(1, 4|5, i), i = their place in `customs`. */
  const customs = [];
  const customStandIn = (kind, hex) => {
    if (!customs.includes(hex)) customs.push(hex);
    return `rgb(1, ${kind === 'hl' ? 4 : 5}, ${customs.indexOf(hex) % 256})`;
  };
  const fromStandIn = (kind, value) => {
    const list = kind === 'hl' ? RICH_HIGHLIGHTS : RICH_COLORS;
    const m = value.match(/^rgb\(1, ([45]), (\d+)\)$/);
    if (m) return m[1] === (kind === 'hl' ? '4' : '5') ? customs[m[2]] || '' : '';
    return list.find((_, i) => richStandIn(kind, i) === value) || '';
  };
  /* Sizes come back as keywords (RICH_SIZE_READ) and fonts as stand-in family names "rich-<font>". */
  ed.normalizeStyles = () => el.querySelectorAll('[style]').forEach(n => {
    const st = n.style;
    const a = st.textAlign, hl = fromStandIn('hl', st.backgroundColor), color = fromStandIn('color', st.color);
    const fs = RICH_SIZE_READ[st.fontSize] || '', font = (st.fontFamily.replace(/["']/g, '').match(/^rich-([a-z]+)$/) || [])[1] || '';
    n.removeAttribute('style');
    if (RICH_ALIGN.has(a)) n.dataset.align = a; else delete n.dataset.align;
    if (n.tagName !== 'SPAN') {                       // a style put on <b>, <div>…: moved to a span inside it
      if (!hl && !color && !fs && !font) return;
      const span = document.createElement('span');
      span.append(...n.childNodes);
      n.appendChild(span);
      n = span;
    }
    if (hl) n.dataset.hl = hl;
    if (color) n.dataset.color = color;
    if (fs) n.dataset.fs = fs;
    if (RICH_FONTS.includes(font)) n.dataset.font = font;
    if (!n.attributes.length) n.replaceWith(...n.childNodes);
  });
  /** The other way round, just before a style command, so the browser can replace or remove existing styles. */
  ed.toStyles = () => el.querySelectorAll('span[data-hl], span[data-color], span[data-fs], span[data-font]').forEach(n => {
    const h = RICH_HIGHLIGHTS.indexOf(n.dataset.hl), c = RICH_COLORS.indexOf(n.dataset.color);
    if (h >= 0) n.style.backgroundColor = richStandIn('hl', h);
    else if (RICH_BOX_COLOR.test(n.dataset.hl || '')) n.style.backgroundColor = customStandIn('hl', n.dataset.hl);
    if (c >= 0) n.style.color = richStandIn('color', c);
    else if (RICH_BOX_COLOR.test(n.dataset.color || '')) n.style.color = customStandIn('color', n.dataset.color);
    if (RICH_SIZES.includes(n.dataset.fs)) n.style.fontSize = Object.keys(RICH_SIZE_READ).find(k => RICH_SIZE_READ[k] === n.dataset.fs);
    if (RICH_FONTS.includes(n.dataset.font)) n.style.fontFamily = 'rich-' + n.dataset.font;
    ['hl', 'color', 'fs', 'font'].forEach(k => delete n.dataset[k]);
  });
  /** Runs a browser style command in CSS mode, between toStyles and normalizeStyles. */
  ed.styled = (cmd, value) => {
    ed.toStyles();
    ed.exec('styleWithCSS', true);
    ed.exec(cmd, value);
    ed.exec('styleWithCSS', false);
    ed.changed(true);
  };
  /** Highlighter (kind 'hl') or text color (kind 'color') on the selection: a name, a "#rrggbb" from the wheel,
      or '' to remove it. */
  ed.paint = (kind, name) => {
    const list = kind === 'hl' ? RICH_HIGHLIGHTS : RICH_COLORS;
    const i = list.indexOf(name);
    const value = i >= 0 ? richStandIn(kind, i) : RICH_BOX_COLOR.test(name) ? customStandIn(kind, name.toLowerCase()) : '';
    if (kind === 'hl') ed.styled('hiliteColor', value || 'transparent');
    else ed.styled('foreColor', value || 'rgb(1, 3, 0)');   // a stand-in no name uses = default color
  };
  /** Clear formatting: bold, italic…, colors, size and font of the selection (or of the paragraph at the cursor). */
  ed.clearFormat = () => {
    const sel = getSelection();
    if (sel.rangeCount && sel.getRangeAt(0).collapsed) {
      const block = ed.paraOf(sel.getRangeAt(0).startContainer) || ed.nodeAtCaret()?.closest('li');
      const range = document.createRange();
      range.selectNodeContents(block && el.contains(block) ? block : el);
      sel.removeAllRanges();
      sel.addRange(range);
    }
    ed.styled('removeFormat');
  };

  /* The row under the toolbar: colors (highlighter, text color), size and font, or highlight boxes. */
  const palette = ed.toolbar.querySelector('.tool-palette');
  ed.openPalette = kind => {
    if (!palette) return;
    if (!palette.hidden && palette.dataset.kind === kind) { palette.hidden = true; return; }
    palette.dataset.kind = kind;
    palette.setAttribute('aria-label', t(RICH_PALETTE_LABEL[kind]));
    palette.innerHTML = richPaletteHtml(kind);
    palette.hidden = false;
    if (kind === 'wheel') ed.startWheel();
  };

  palette?.addEventListener('click', ev => {
    const b = ev.target.closest('[data-paint]');
    if (!b) return;
    if (document.activeElement !== el) el.focus();
    if (ed.history.pending) ed.record();                // the typing before is its own step
    const kind = palette.dataset.kind, v = b.dataset.paint;
    if (kind === 'text') {
      const [what, name] = v.split(':');
      if (what === 'fs') ed.styled('fontSize', RICH_SIZE_CMD[name] || '3');
      else ed.styled('fontName', 'rich-' + (name || 'none'));
    } else if (v === 'wheel') { ed.wheelFor = kind; ed.openPalette('wheel'); return; }   // box, highlighter or text color
    else if (kind === 'box') ed.setBox(v);
    else ed.paint(kind, v);
    palette.hidden = true;
  });
  palette?.addEventListener('mousedown', ev => { if (!ev.target.closest('input')) ev.preventDefault(); });   // keep the selection (the brightness slider still needs it)
}
