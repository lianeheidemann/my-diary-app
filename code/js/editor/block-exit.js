/* Leaving a highlight box or a quote: Enter on an empty line of a box (data-box) or a quote turns that line into a
   normal paragraph, so you can keep writing below a box at the end of the page (like an empty list item).
   Adds nothing to `ed`. */

function richInstallBlockExit(ed) {
  const { el } = ed;
  const isEmpty = b => !b.textContent.trim() && !b.querySelector('img, audio, hr');
  el.addEventListener('beforeinput', ev => {
    if (ev.inputType !== 'insertParagraph') return;
    const sel = getSelection();
    if (!sel.rangeCount || !sel.isCollapsed) return;
    const b = ed.paraOf(ed.nodeAtCaret());
    if (!b || !(b.dataset.box || b.tagName === 'BLOCKQUOTE') || !isEmpty(b)) return;
    ev.preventDefault();
    let line = b;
    if (b.tagName === 'BLOCKQUOTE') {
      line = document.createElement('div');
      if (b.dataset.align) line.dataset.align = b.dataset.align;
      while (b.firstChild) line.appendChild(b.firstChild);
      b.replaceWith(line);
    }
    ['box', 'boxColor', 'boxJoin'].forEach(k => delete line.dataset[k]);
    line.removeAttribute('style');
    if (!line.firstChild) line.appendChild(document.createElement('br'));
    const r = document.createRange();
    r.setStart(line, 0);
    r.collapse(true);
    sel.removeAllRanges();
    sel.addRange(r);
    ed.changed(true);
  });
}
