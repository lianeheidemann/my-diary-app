/* Inserting photos and recordings into the editor at the last cursor position (the gallery, camera and microphone
   buttons take the focus away from the text). */

/** Remembers the cursor inside `text`; returns insertAtCaret(node), which puts `node` at the last cursor position
    (or at the end), never replacing selected text. */
function richCaretInserter(text) {
  let caret = null;                                   // last cursor position inside the text
  const keepCaret = () => {
    const sel = document.getSelection();
    if (sel && sel.rangeCount && text.contains(sel.getRangeAt(0).startContainer)) caret = sel.getRangeAt(0).cloneRange();
  };
  ['keyup', 'mouseup', 'touchend', 'input', 'focusout'].forEach(ev => text.addEventListener(ev, keepCaret));
  return node => {
    text.focus();
    const sel = document.getSelection();
    sel.removeAllRanges();
    if (caret && text.contains(caret.startContainer)) { caret.collapse(false); sel.addRange(caret); }
    else { const r = document.createRange(); r.selectNodeContents(text); r.collapse(false); sel.addRange(r); }
    if (!document.execCommand('insertHTML', false, node.outerHTML)) {
      const r = sel.getRangeAt(0); r.deleteContents();
      r.insertNode(node); r.setStartAfter(node); r.collapse(true); sel.removeAllRanges(); sel.addRange(r);
    }
    keepCaret();
  };
}
