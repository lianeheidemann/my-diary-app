/* The toolbar buttons: what each one does, and their on/off state at the caret.
   Adds to `ed`: changed, syncState, indentParas, setBox. */

function richInstallCommands(ed) {
  const { el, toolbar } = ed;
  const exec = ed.exec;
  ed.indentParas = step => ed.parasAtSelection().forEach(b => {
    const n = Math.max(0, Math.min(RICH_INDENT_MAX, (+b.dataset.indent || 0) + step));
    if (n) b.dataset.indent = n; else delete b.dataset.indent;
  });
  /** Highlight box on the selected paragraphs; name '' removes it, 'custom' takes a '#rrggbb' color. */
  ed.setBox = (name, color = '') => {
    ed.parasAtSelection().forEach(b => {
      if (name) b.dataset.box = name; else delete b.dataset.box;
      if (name === 'custom') b.dataset.boxColor = color; else delete b.dataset.boxColor;
    });
    ed.changed(true);
  };
  /** After every change; `step`: a toolbar action, kept as its own undo step (typing is grouped). */
  ed.changed = (step = false) => {
    ed.normalizeStyles();
    richBoxColors(el);                        // normalizeStyles removed the box colors (inline)
    el.querySelectorAll('ul[data-type="checklist"] ul:not([data-type])').forEach(u => { u.dataset.type = 'checklist'; });
    if (!el.textContent.trim() && !el.querySelector('li, img, hr, audio')) el.innerHTML = '';   // lets the placeholder show again
    ed.syncState();
    if (step) ed.record(); else ed.later();
    ed.onInput();
  };
  const showAlign = a => {
    const b = toolbar.querySelector('[data-cmd="align"]');
    if (!b || b.dataset.align === a) return;
    b.dataset.align = a;
    b.innerHTML = I(ALIGN_INFO[a].icon);
    b.setAttribute('aria-label', alignLabel(a));
    b.title = alignLabel(a);
  };
  ed.syncState = () => {
    showAlign(ed.alignAtCaret());
    ed.syncClipboard?.();
    const list = ed.listAtCaret();
    const ul = list && list.tagName === 'UL' ? list : null;
    toolbar.querySelectorAll('[data-cmd][aria-pressed]').forEach(b => {
      const c = b.dataset.cmd;
      const on = c === 'list' ? !!ul && ul.dataset.type !== 'checklist'
        : c === 'checklist' ? !!ul && ul.dataset.type === 'checklist'
        : c === 'numbered' ? !!list && list.tagName === 'OL'
        : c === 'align' ? b.dataset.align !== 'left'
        : c === 'link' ? !!ed.linkAtCaret()
        : c === 'highlight' ? !!ed.nodeAtCaret()?.closest('[data-hl]')
        : c === 'color' ? !!ed.nodeAtCaret()?.closest('[data-color]')
        : c === 'text' ? !!ed.nodeAtCaret()?.closest('[data-fs]')
        : c === 'font' ? !!ed.nodeAtCaret()?.closest('[data-font]')
        : c === 'quote' ? !!ed.nodeAtCaret()?.closest('blockquote')
        : c === 'box' ? !!ed.nodeAtCaret()?.closest('[data-box]')
        : document.queryCommandState(c);
      b.setAttribute('aria-pressed', on);
    });
  };

  exec('styleWithCSS', false);              // <b>/<i>… instead of <span style>
  exec('defaultParagraphSeparator', 'div');
  // mousedown would move the focus out of the editor and lose the selection
  toolbar.addEventListener('mousedown', ev => { if (ev.target.closest('[data-cmd]')) ev.preventDefault(); });
  toolbar.addEventListener('click', ev => {
    const b = ev.target.closest('[data-cmd]');
    if (!b) return;
    if (document.activeElement !== el) el.focus();
    if (ed.history.pending) ed.record();
    const cmd = b.dataset.cmd;
    if (RICH_CLIPBOARD_CMDS.includes(cmd)) { ed.clipboard(cmd); return; }
    const photoId = cmd === 'align' && ed.chosen && ed.chosen.isConnected ? ed.chosen.dataset.img : '';
    if (photoId) {                                                  // a photo is selected: align its paragraph
      const r = document.createRange();
      r.selectNode(ed.chosen.closest('[data-fig]') || ed.chosen);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
    }
    const list = ed.listAtCaret();
    const kind = !list ? '' : list.tagName === 'OL' ? 'numbered' : list.dataset.type === 'checklist' ? 'checklist' : 'list';
    if (cmd === 'link') { ed.toggleLink(); return; }
    if (cmd === 'highlight' || cmd === 'color') { ed.openPalette(cmd === 'highlight' ? 'hl' : 'color'); return; }
    if (cmd === 'text' || cmd === 'font' || cmd === 'box') { ed.openPalette(cmd); return; }
    if (cmd === 'clear') { ed.clearFormat(); return; }
    if (cmd === 'list' && kind === 'list') {                                                      // bullets: tap again for a sub-item
      if (ed.listDepth(list) < 2) exec('indent');
      else { exec('outdent'); exec('insertUnorderedList'); }                                      // from a sub-item: back to plain text
    } else if (cmd === 'list' || cmd === 'checklist' || cmd === 'numbered') {
      if (kind === cmd) exec(cmd === 'numbered' ? 'insertOrderedList' : 'insertUnorderedList');   // same kind: remove the list
      else if (list) ed.swapList(list, cmd === 'numbered' ? 'ol' : 'ul', cmd === 'checklist' ? 'checklist' : '');  // switch the whole list
      else {                                                                                      // new list
        exec(cmd === 'numbered' ? 'insertOrderedList' : 'insertUnorderedList');
        const created = ed.listAtCaret();
        if (created && cmd === 'checklist') created.dataset.type = 'checklist';
      }
    } else if (cmd === 'indent' || cmd === 'outdent') {
      if (list) exec(cmd);                                                                        // lists: sub-item / back
      else ed.indentParas(cmd === 'indent' ? 1 : -1);
    } else if (cmd === 'quote') {
      const q = ed.nodeAtCaret()?.closest('blockquote');
      exec('formatBlock', q && el.contains(q) ? 'div' : 'blockquote');
    } else if (cmd === 'divider') {
      exec('insertHorizontalRule');
    } else if (cmd === 'align') {
      const next = ALIGN_CYCLE[(ALIGN_CYCLE.indexOf(ed.alignAtCaret()) + 1) % ALIGN_CYCLE.length];
      exec(ALIGN_INFO[next].cmd);
    } else exec(cmd);
    ed.changed(true);
    if (photoId) ed.reselectPhoto(photoId);                         // the browser may rebuild the paragraph: find the photo again
  });
}
