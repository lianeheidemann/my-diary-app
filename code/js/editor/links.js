/* Links in the editor: pasted text stays plain (web addresses become links), and the Link button.
   Adds to `ed`: insertPasted (also used by the Paste button), toggleLink. */

function richInstallLinks(ed) {
  const el = ed.el;
  // Paste as plain text: no foreign styles or markup; web addresses become links.
  ed.insertPasted = text => {
    if (!text.match(RICH_URLS)) { ed.exec('insertText', text); return; }
    const html = esc(text).replace(RICH_URLS, m => { const href = linkHref(m); return href ? `<a href="${esc(href)}">${m}</a>` : m; }).replace(/\n/g, '<br>');
    ed.exec('insertHTML', html);
  };
  el.addEventListener('paste', ev => {
    ev.preventDefault();
    ed.insertPasted((ev.clipboardData || window.clipboardData).getData('text/plain'));
  });

  /* Inside a link the button removes it; on a selection or on a web address at the cursor it adds one
     (a selection that is not an address asks for it). */
  ed.toggleLink = async () => {
    const sel = getSelection();
    const current = ed.linkAtCaret();
    if (current) { current.replaceWith(...current.childNodes); ed.changed(true); return; }
    if (!sel.rangeCount) return;
    let range = sel.getRangeAt(0).cloneRange();
    if (range.collapsed) {                            // the word at the cursor
      const node = range.startContainer;
      if (node.nodeType !== Node.TEXT_NODE) { toast(t('tool.linkHint')); return; }
      const s = node.nodeValue;
      let start = range.startOffset, end = range.startOffset;
      while (start > 0 && !/\s/.test(s[start - 1])) start--;
      while (end < s.length && !/\s/.test(s[end])) end++;
      const word = s.slice(start, end).replace(/[.,;:!?)]+$/, '');
      if (!linkHref(word)) { toast(t('tool.linkHint')); return; }
      range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, start + word.length);
    }
    let href = linkHref(range.toString());
    if (!href) {
      const typed = await promptDialog({ label: t('tool.linkAsk'), value: 'https://', confirmLabel: t('tool.linkAdd'), maxLength: 2000 });
      if (!typed) return;
      href = linkHref(typed);
      if (!href) { toast(t('tool.linkInvalid')); return; }
      el.focus();
    }
    sel.removeAllRanges();
    sel.addRange(range);
    ed.exec('createLink', href);
    sel.collapseToEnd();
    ed.changed(true);
  };
}
