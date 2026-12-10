/* The panel under the toolbar while reordering: every tool as a row (grip, icon, full name), in the current order,
   with a line between groups. Drag a row (by its grip on touch screens, anywhere with a mouse) or move it with
   ↑ / ↓; each move is copied to the strip at once, which stays the one source of the order (reorder.js saves it).
   Reset and Done at the bottom. Listens to the toolbar's 'reorder' event. Adds nothing to `ed`. */

function richInstallReorderPanel(ed) {
  const { toolbar } = ed;
  const strip = toolbar.querySelector('.tool-strip');
  if (!strip || !ed.startReorder) return;
  const panel = document.createElement('div');
  panel.className = 'tool-order';
  panel.hidden = true;
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', t('tool.reorderTitle'));
  toolbar.appendChild(panel);
  let drag = null, building = false;

  const rowHtml = b => `<li class="tool-order-row" tabindex="0" data-tool="${esc(b.dataset.cmd)}">`
    + `<span class="tool-order-grip" aria-hidden="true">${I('grip')}</span><span class="tool-order-ico" aria-hidden="true">${b.innerHTML}</span>`
    + `<span class="tool-order-name">${esc(b.getAttribute('aria-label') || '')}</span></li>`;
  /** Draws the rows from the strip. */
  const build = () => {
    const groups = [...strip.querySelectorAll('.tool-group')];
    const rows = groups.map(g => [...g.querySelectorAll('.tool[data-cmd]')].map(rowHtml).join(''));
    panel.innerHTML = `<p class="tool-order-title"><strong>${t('tool.reorderTitle')}</strong><span>${t('tool.reorderHint')}</span></p>`
      + `<ol class="tool-order-list">${rows.join('<li class="tool-order-gap" aria-hidden="true"></li>')}</ol>`
      + `<div class="tool-order-actions"><button class="btn" type="button" data-reorder="reset">${I('undo')}${t('tool.reorderReset')}</button>`
      + `<button class="btn-primary" type="button" data-reorder="done">${I('check')}${t('tool.reorderDone')}</button></div>`;
  };
  /** Copies the panel's order to the strip (a line between rows = the next group). */
  const toStrip = () => {
    const groups = strip.querySelectorAll('.tool-group');
    let g = 0;
    building = true;
    panel.querySelectorAll('.tool-order-list > li').forEach(li => {
      if (li.classList.contains('tool-order-gap')) { g = Math.min(g + 1, groups.length - 1); return; }
      const b = strip.querySelector(`.tool[data-cmd="${li.dataset.tool}"]`);
      if (b) groups[g].appendChild(b);
    });
    building = false;
  };

  toolbar.addEventListener('reorder', ev => {
    if (ev.detail === 'start') { build(); panel.hidden = false; }
    else if (ev.detail === 'stop') { panel.hidden = true; drag = null; }
    else if (!building && !drag) build();                       // the strip changed (drag there, or Reset)
  });

  const list = () => panel.querySelector('.tool-order-list');
  panel.addEventListener('pointerdown', ev => {
    const row = ev.target.closest('.tool-order-row');
    if (!row || (ev.pointerType !== 'mouse' && !ev.target.closest('.tool-order-grip'))) return;
    ev.preventDefault();
    drag = row;
    row.classList.add('dragging');
    panel.setPointerCapture?.(ev.pointerId);
  });
  panel.addEventListener('pointermove', ev => {
    if (!drag) return;
    ev.preventDefault();
    const box = list().getBoundingClientRect(), edge = drag.offsetHeight;
    if (ev.clientY < box.top + edge) list().scrollTop -= edge / 4;            // near an edge: scroll the list
    else if (ev.clientY > box.bottom - edge) list().scrollTop += edge / 4;
    const y = Math.min(Math.max(ev.clientY, box.top + 1), box.bottom - 1);
    const over = document.elementFromPoint(box.left + box.width / 2, y)?.closest('.tool-order-list > li');
    if (!over || over === drag) return;
    const r = over.getBoundingClientRect();
    const before = y < r.top + r.height / 2 ? over : over.nextSibling;
    if (before === drag || before === drag.nextSibling) return;
    list().insertBefore(drag, before);
    toStrip();
  });
  const drop = () => { if (drag) { drag.classList.remove('dragging'); drag = null; } };
  panel.addEventListener('pointerup', drop);
  panel.addEventListener('pointercancel', drop);

  /* ↑ / ↓ move the focused row (past a line = into the next group). */
  panel.addEventListener('keydown', ev => {
    const row = ev.target.closest('.tool-order-row');
    if (!row || (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown')) return;
    ev.preventDefault();
    const other = ev.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling;
    if (!other) return;
    list().insertBefore(row, ev.key === 'ArrowUp' ? other : other.nextSibling);
    row.focus();
    toStrip();
  });
}
