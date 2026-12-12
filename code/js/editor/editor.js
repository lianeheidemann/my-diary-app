/* The editor of #new: a contenteditable element with the toolbar from richToolbar().
   Each feature lives in its own file of js/editor/ and adds what it offers to `ed`, the editor context:
     selection.js (caret helpers) · styles.js (colors, size, font, palettes) · wheel.js (a box in any color) · toolbar.js (strip) ·
     history.js (undo/redo) · commands.js (toolbar buttons, changed) · block-exit.js (Enter leaves a box) · lists.js · paste-images.js · links.js · clipboard.js · reorder.js (hold and drag the tools) · reorder-panel.js (the list shown meanwhile) ·
     panels.js (the screen's panels opened from the toolbar) · photos.js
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
  richInstallWheel(ed);
  richInstallStrip(ed);
  richInstallHistory(ed);
  richInstallReorder(ed);                             // before commands: its click guard comes first
  richInstallReorderPanel(ed);                        // the list of tools shown while reordering
  richInstallPanels(ed);                              // before commands: its tools only open a panel
  richInstallCommands(ed);
  richInstallBlockExit(ed);                           // Enter on an empty box or quote line leaves it
  richInstallLists(ed);
  richInstallPasteImages(ed);                         // before links: a paste with images skips the text paste
  richInstallLinks(ed);
  richInstallClipboard(ed);
  richInstallPhotos(ed);
  el.addEventListener('input', () => ed.changed());
  ed.record();                                        // the starting point of undo
  richActive = { el, sync: ed.syncState };
}
