/* The editor of #new: a contenteditable element with the toolbar from richToolbar().
   Each feature lives in its own file of js/editor/ and adds what it offers to `ed`, the editor context:
     selection.js (caret helpers) · styles.js (colors, size, font, palettes) · toolbar.js (strip) ·
     history.js (undo/redo) · commands.js (toolbar buttons, changed) · lists.js · links.js · clipboard.js · photos.js
   They are installed in a fixed order: listeners on the same element run in the order they were added. */

/* The editor on screen; one selectionchange listener serves it (screens are rebuilt on every render). */
let richActive = null;
document.addEventListener('selectionchange', () => {
  if (richActive && richActive.el.isConnected && richActive.el.contains(getSelection().anchorNode)) richActive.sync();
});

/** Wires up the toolbar and a contenteditable element. `onInput` runs on every change.
    `historyBar`: optional element from richHistory() (undo / redo). */
function mountRichEditor(el, toolbar, onInput = () => {}, historyBar = null) {
  const ed = { el, toolbar, onInput, historyBar };
  richInstallSelection(ed);
  richInstallStyles(ed);
  richInstallStrip(ed);
  richInstallHistory(ed);
  richInstallCommands(ed);
  richInstallLists(ed);
  richInstallLinks(ed);
  richInstallClipboard(ed);
  richInstallPhotos(ed);
  el.addEventListener('input', () => ed.changed());
  ed.record();                                        // the starting point of undo
  richActive = { el, sync: ed.syncState };
}
