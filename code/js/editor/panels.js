/* Panels of the screen under the toolbar (text size and background of the page, see richToolbar): the tool with the
   same command opens its panel and closes it again; only one panel or palette row is open at a time.
   Adds to `ed`: openPanel. */

function richInstallPanels(ed) {
  const { toolbar } = ed;
  const panels = [...toolbar.querySelectorAll('.tool-panel')];
  if (!panels.length) return;
  const palette = toolbar.querySelector('.tool-palette');
  /** Opens the panel of `cmd` (closes it when it is open); '' closes every panel. */
  ed.openPanel = cmd => {
    panels.forEach(p => {
      const open = p.dataset.panel === cmd && p.hidden;
      p.hidden = !open;
      toolbar.querySelector(`.tool[data-cmd="${p.dataset.panel}"]`)?.setAttribute('aria-expanded', open);
    });
    if (cmd && palette) palette.hidden = true;
  };
  const openPalette = ed.openPalette;
  ed.openPalette = kind => { ed.openPanel(''); openPalette(kind); };
  // before commands.js: these tools only open their panel (no focus on the text, so the keyboard stays closed)
  toolbar.addEventListener('click', ev => {
    const b = ev.target.closest('.tool[data-cmd]');
    if (!b || !panels.some(p => p.dataset.panel === b.dataset.cmd)) return;
    ev.stopImmediatePropagation();
    ed.openPanel(b.dataset.cmd);
  });
}
