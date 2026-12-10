/* Inline styles of the editor: highlighter, text color, size and font of a snippet, clear formatting, and the
   palette row that chooses them (also used for highlight boxes, with the color wheel for a box in any color).
   execCommand writes alignment and colors as style="…"; they are kept as data-align / data-hl / data-color / data-fs /
   data-font (the only forms the sanitizer allows). Spans left without any of them are unwrapped.
   Adds to `ed`: normalizeStyles, toStyles, styled, paint, clearFormat, openPalette. */

function richInstallStyles(ed) {
  const el = ed.el;
  const fromStandIn = (kind, value) => {
    const list = kind === 'hl' ? RICH_HIGHLIGHTS : RICH_COLORS;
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
    if (c >= 0) n.style.color = richStandIn('color', c);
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
  /** Highlighter (kind 'hl') or text color (kind 'color') on the selection; name '' removes it. */
  ed.paint = (kind, name) => {
    const list = kind === 'hl' ? RICH_HIGHLIGHTS : RICH_COLORS;
    const i = list.indexOf(name);
    if (kind === 'hl') ed.styled('hiliteColor', i >= 0 ? richStandIn('hl', i) : 'transparent');
    else ed.styled('foreColor', i >= 0 ? richStandIn('color', i) : 'rgb(1, 3, 0)');   // a stand-in no name uses = default color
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
    if (kind === 'wheel') startWheel();
  };

  /* The color wheel of highlight boxes. */
  let pick = { h: 0, s: 0, v: 1 };
  const showPick = () => {
    const wheel = palette.querySelector('.color-wheel');
    if (!wheel) return;
    const hex = richHsvToHex(pick.h, pick.s, pick.v), a = pick.h * Math.PI / 180;
    palette.querySelector('.color-picker').style.setProperty('--box-custom', hex);
    wheel.style.setProperty('--wheel-v', pick.v);
    wheel.style.setProperty('--knob-x', (50 + 50 * pick.s * Math.cos(a)) + '%');
    wheel.style.setProperty('--knob-y', (50 - 50 * pick.s * Math.sin(a)) + '%');
    wheel.setAttribute('aria-valuenow', Math.round(pick.h));
    wheel.setAttribute('aria-valuetext', hex);
    palette.querySelector('[data-wheel="bright"]').value = Math.round(pick.v * 100);
  };
  const startWheel = () => {
    const current = ed.nodeAtCaret()?.closest('[data-box="custom"]');
    const color = current && el.contains(current) ? current.dataset.boxColor : '';
    const start = RICH_BOX_COLOR.test(color || '') ? color : getComputedStyle(document.documentElement).getPropertyValue('--box-custom-default').trim();
    pick = RICH_BOX_COLOR.test(start) ? richHexToHsv(start) : { h: 0, s: 0, v: 1 };
    showPick();
    const wheel = palette.querySelector('.color-wheel');
    const fromPoint = ev => {
      const r = wheel.getBoundingClientRect();
      const dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
      pick.h = (Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360;
      pick.s = Math.min(1, Math.hypot(dx, dy) / (r.width / 2));
      showPick();
    };
    wheel.addEventListener('pointerdown', ev => { ev.preventDefault(); wheel.setPointerCapture?.(ev.pointerId); fromPoint(ev); });
    wheel.addEventListener('pointermove', ev => { if (ev.buttons || ev.pointerType === 'touch') fromPoint(ev); });
    wheel.addEventListener('keydown', ev => {
      const step = { ArrowLeft: 10, ArrowDown: 10, ArrowRight: -10, ArrowUp: -10 }[ev.key];
      if (!step) return;
      ev.preventDefault();
      pick.h = (pick.h + step + 360) % 360;
      if (!pick.s) pick.s = 1;
      showPick();
    });
    palette.querySelector('[data-wheel="bright"]').addEventListener('input', ev => { pick.v = ev.target.value / 100; showPick(); });
  };
  palette?.addEventListener('click', ev => {
    const w = ev.target.closest('button[data-wheel]');
    if (!w) return;
    if (w.dataset.wheel === 'back') { ed.openPalette('box'); return; }
    if (document.activeElement !== el) el.focus();
    if (ed.history.pending) ed.record();
    ed.setBox('custom', richHsvToHex(pick.h, pick.s, pick.v));
    palette.hidden = true;
  });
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
    } else if (kind === 'box' && v === 'wheel') { ed.openPalette('wheel'); return; }
    else if (kind === 'box') ed.setBox(v);
    else ed.paint(kind, v);
    palette.hidden = true;
  });
  palette?.addEventListener('mousedown', ev => { if (!ev.target.closest('input')) ev.preventDefault(); });   // keep the selection (the brightness slider still needs it)
}
