/* Select all, cut, copy, paste and translate from the toolbar (the app hides the phone's floating selection menu).
   Paste puts an image in as a photo (paste-images.js), else the text.
   On Android the clipboard goes through the bridge (AndroidApp.copyText / readClipboard / translate);
   elsewhere through navigator.clipboard. Adds to `ed`: clipboard, syncClipboard. */

const richAndroid = name => !!(window.AndroidApp && typeof AndroidApp[name] === 'function');

function richInstallClipboard(ed) {
  const { el, toolbar } = ed;
  /** The selection inside the editor, or null. */
  const range = () => {
    const sel = getSelection();
    const r = sel.rangeCount ? sel.getRangeAt(0) : null;
    return r && el.contains(r.commonAncestorContainer) ? r : null;
  };
  const selected = () => { const r = range(); return r && !r.collapsed ? r : null; };

  /** The selected text with its line breaks (Range.toString() would join the paragraphs). */
  const textOf = r => { const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); return sel.toString(); };
  const copy = async r => {
    const plain = textOf(r);
    if (richAndroid('copyText')) { AndroidApp.copyText(plain, ''); return true; }
    try { await navigator.clipboard.writeText(plain); return true; } catch (e) { return ed.exec('copy'); }
  };
  const readText = async () => {
    if (richAndroid('readClipboard')) return AndroidApp.readClipboard() || '';
    try { return await navigator.clipboard.readText(); } catch (e) { return ''; }
  };

  ed.clipboard = async cmd => {
    if (cmd === 'selectAll') {
      const r = document.createRange();
      r.selectNodeContents(el);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      ed.syncState();
      return;
    }
    if (cmd === 'paste') {
      const r = range();
      const image = await ed.readClipboardImage();
      if (image) { ed.pasteImages([image]); return; }
      const text = await readText();
      if (!text) { toast(t('tool.pasteEmpty')); return; }
      if (r) { getSelection().removeAllRanges(); getSelection().addRange(r); }   // the clipboard read may have moved it
      ed.insertPasted(text);
      ed.changed(true);
      return;
    }
    const r = selected();
    if (!r) return;
    if (cmd === 'translate') { if (richAndroid('translate')) AndroidApp.translate(textOf(r)); return; }
    await copy(r);
    if (cmd === 'cut') {
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      ed.exec('delete');
      ed.changed(true);
    }
  };

  /** Cut, copy and translate need selected text. */
  ed.syncClipboard = () => {
    const on = !!selected();
    toolbar.querySelectorAll('[data-cmd="cut"], [data-cmd="copy"], [data-cmd="translate"]').forEach(b => { b.disabled = !on; });
  };
  ed.syncClipboard();
}
