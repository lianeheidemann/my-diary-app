/* Undo / redo: snapshots of the text (photos without their loaded src), taken when typing pauses and before each
   undo. Works the same for typing, toolbar changes and photos. The undo/redo buttons come from richHistory().
   Adds to `ed`: history, record, later, undo, redo. */

const RICH_HISTORY_MAX = 60;       // states kept
const RICH_HISTORY_PAUSE = 500;    // ms of no typing that close one undo step

function richInstallHistory(ed) {
  const el = ed.el, historyBar = ed.historyBar;
  const history = ed.history = { list: [], at: -1, timer: 0, pending: false };
  const caretOffset = () => {
    const sel = getSelection();
    if (!sel.rangeCount || !el.contains(sel.getRangeAt(0).endContainer)) return -1;
    const r = document.createRange();
    r.selectNodeContents(el);
    r.setEnd(sel.getRangeAt(0).endContainer, sel.getRangeAt(0).endOffset);
    return r.toString().length;
  };
  const putCaret = offset => {
    const sel = getSelection();
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(false);
    if (offset >= 0) {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let left = offset;
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (left <= n.nodeValue.length) { r.setStart(n, left); r.collapse(true); break; }
        left -= n.nodeValue.length;
      }
    }
    sel.removeAllRanges();
    sel.addRange(r);
  };
  const snapshot = () => ({ html: el.innerHTML.replace(/ src="[^"]*"/g, '').replace(/ class="rich-img-selected"/g, ''), caret: caretOffset() });
  const showHistory = () => {
    if (!historyBar) return;
    historyBar.querySelector('[data-history="undo"]').disabled = !(history.pending || history.at > 0);
    historyBar.querySelector('[data-history="redo"]').disabled = history.pending || history.at >= history.list.length - 1;
  };
  ed.record = () => {
    clearTimeout(history.timer);
    history.pending = false;
    const s = snapshot();
    const top = history.list[history.at];
    if (top && top.html === s.html) top.caret = s.caret;
    else {
      history.list.splice(history.at + 1);
      history.list.push(s);
      if (history.list.length > RICH_HISTORY_MAX) history.list.shift();
      history.at = history.list.length - 1;
    }
    showHistory();
  };
  ed.later = () => {
    clearTimeout(history.timer);
    history.pending = true;
    history.timer = setTimeout(ed.record, RICH_HISTORY_PAUSE);
    showHistory();
  };
  const restore = s => {
    ed.unselect();
    el.innerHTML = s.html;
    if (typeof hydrateRichImages === 'function') hydrateRichImages(el, { zoom: false });
    if (document.activeElement !== el) el.focus();
    putCaret(s.caret);
    ed.syncState();
    showHistory();
    ed.onInput();
  };
  ed.undo = () => {
    if (history.pending) ed.record();
    if (history.at <= 0) return;
    history.at--;
    restore(history.list[history.at]);
  };
  ed.redo = () => {
    if (history.pending) ed.record();
    if (history.at >= history.list.length - 1) return;
    history.at++;
    restore(history.list[history.at]);
  };
  historyBar?.addEventListener('mousedown', ev => ev.preventDefault());   // keep the cursor in the text
  historyBar?.addEventListener('click', ev => {
    const b = ev.target.closest('[data-history]');
    if (b) (b.dataset.history === 'undo' ? ed.undo : ed.redo)();
  });
  // Ctrl+Z / Ctrl+Y (and the keyboard's own undo) use the same history.
  el.addEventListener('keydown', ev => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
    const k = ev.key.toLowerCase();
    if (k === 'z' && !ev.shiftKey) { ev.preventDefault(); ed.undo(); }
    else if (k === 'y' || (k === 'z' && ev.shiftKey)) { ev.preventDefault(); ed.redo(); }
  });
  el.addEventListener('beforeinput', ev => {
    if (ev.inputType === 'historyUndo') { ev.preventDefault(); ed.undo(); }
    else if (ev.inputType === 'historyRedo') { ev.preventDefault(); ed.redo(); }
  });
}
