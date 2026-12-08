/* Editor helpers that read or move the selection: the element, link, list and paragraph at the caret. No listeners.
   Adds to `ed` (the editor context built by mountRichEditor): exec, nodeAtCaret, linkAtCaret, listDepth,
   listAtCaret, swapList, paraOf, parasAtSelection, alignAtCaret. */

/* Paragraphs: indent outside lists and highlight boxes (data-indent / data-box on div, p, blockquote). */
const RICH_PARA_SELECTOR = 'div, p, blockquote';

function richInstallSelection(ed) {
  const el = ed.el;
  ed.exec = (cmd, value) => document.execCommand(cmd, false, value);
  ed.nodeAtCaret = () => {
    const sel = getSelection();
    const node = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
    return node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement);
  };
  ed.linkAtCaret = () => { const a = ed.nodeAtCaret()?.closest('a'); return a && el.contains(a) ? a : null; };
  /** How many lists hold the caret (1 = a normal item, 2 = a sub-item…). */
  ed.listDepth = list => { let n = 0; for (let x = list; x && x !== el; x = x.parentElement) if (x.tagName === 'UL' || x.tagName === 'OL') n++; return n; };
  ed.listAtCaret = () => {
    const sel = getSelection();
    const node = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
    const list = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest('ul, ol');
    return list && el.contains(list) ? list : null;
  };
  /** Changes a whole list to another kind (ul/ol, checklist or not), keeping the caret where it was. */
  ed.swapList = (list, tag, type) => {
    const sel = getSelection();
    const r = sel.rangeCount ? sel.getRangeAt(0) : null;
    const saved = r && [r.startContainer, r.startOffset, r.endContainer, r.endOffset];
    const next = document.createElement(tag);
    if (type) next.dataset.type = type;
    if (list.dataset.align) next.dataset.align = list.dataset.align;
    while (list.firstChild) next.appendChild(list.firstChild);
    if (type !== 'checklist') next.querySelectorAll(':scope > li[data-checked]').forEach(li => delete li.dataset.checked);
    list.replaceWith(next);
    if (saved) {
      const range = document.createRange();
      range.setStart(saved[0], saved[1]);
      range.setEnd(saved[2], saved[3]);
      sel.removeAllRanges();
      sel.addRange(range);
    }
  };
  ed.paraOf = node => {
    const b = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest(RICH_PARA_SELECTOR + ', li');
    return b && b !== el && el.contains(b) && b.tagName !== 'LI' ? b : null;
  };
  /** The paragraphs the selection touches (text typed straight into the editor is wrapped in a div first). */
  ed.parasAtSelection = () => {
    const sel = getSelection();
    if (!sel.rangeCount || !el.contains(sel.getRangeAt(0).startContainer)) return [];
    let r = sel.getRangeAt(0);
    const bare = node => !ed.paraOf(node) && !(node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest('li');
    if (bare(r.startContainer) || bare(r.endContainer)) { ed.exec('formatBlock', 'div'); r = sel.getRangeAt(0); }
    return [...el.querySelectorAll(RICH_PARA_SELECTOR)].filter(b => r.intersectsNode(b) && !b.closest('li') && !b.querySelector(RICH_PARA_SELECTOR + ', ul, ol'));
  };
  /** Alignment of the paragraph at the caret ('left' when none). */
  ed.alignAtCaret = () => {
    const sel = getSelection();
    const node = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
    const block = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest('div, p, li, ul, ol');
    const a = getComputedStyle(block && el.contains(block) && block !== el ? block : el).textAlign;
    return ALIGN_CYCLE.includes(a) ? a : 'left';
  };
}
