/* Reordering the toolbar: hold a tool (RICH_REORDER_HOLD) and the tools wiggle; drag them to a new place, then
   Done (or tap outside / Escape) saves the order as the setting 'toolOrder' (groups of commands, see
   richToolLayout in toolbar.js). Reset brings back the default order. While wiggling, tools don't run.
   Tells reorder-panel.js through a 'reorder' event on the toolbar (detail: 'start' | 'change' | 'stop').
   Adds to `ed`: startReorder, stopReorder, resetToolOrder. */

const RICH_REORDER_HOLD = 1500;     // ms of pressing a tool before the tools wiggle
let richToolOrder = null;           // saved order, read before the editor screen is built

/** Reads the saved order (call before richToolbar()). */
async function richLoadToolOrder() {
  try { richToolOrder = await store.getSetting('toolOrder', null); } catch (e) { richToolOrder = null; }
}

function richInstallReorder(ed) {
  const { toolbar } = ed;
  const strip = toolbar.querySelector('.tool-strip');
  if (!strip) return;
  const tools = () => [...strip.querySelectorAll('.tool[data-cmd]')];
  const on = () => toolbar.classList.contains('reordering');
  let hold = null, swallow = false, drag = null;

  const save = async order => {
    richToolOrder = order;
    try { await store.setSetting('toolOrder', order); } catch (e) {}
  };
  const currentOrder = () => [...strip.querySelectorAll('.tool-group')].map(g => [...g.querySelectorAll('[data-cmd]')].map(b => b.dataset.cmd));
  const outside = ev => { if (!toolbar.contains(ev.target)) ed.stopReorder(); };
  const escape = ev => { if (ev.key === 'Escape') ed.stopReorder(); };
  const tell = what => toolbar.dispatchEvent(new CustomEvent('reorder', { detail: what }));

  ed.startReorder = () => {
    if (on()) return;
    toolbar.classList.add('reordering');
    const palette = toolbar.querySelector('.tool-palette');
    if (palette) palette.hidden = true;
    try { navigator.vibrate?.(30); } catch (e) {}
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', escape);
    tell('start');
  };
  ed.stopReorder = async () => {
    if (!on()) return;
    toolbar.classList.remove('reordering');
    tools().forEach(b => b.classList.remove('dragging'));
    drag = null;
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', escape);
    tell('stop');
    await save(currentOrder());
    toast(t('tool.reorderSaved'));
    strip.dispatchEvent(new Event('scroll'));          // the › arrow may need to show or hide
  };
  /** Puts the tools back in their default groups and order. */
  const reset = ed.resetToolOrder = () => {
    const byCmd = Object.fromEntries(tools().map(b => [b.dataset.cmd, b]));
    const groups = strip.querySelectorAll('.tool-group');
    RICH_TOOL_GROUPS.forEach((g, i) => g.cmds.forEach(c => { if (byCmd[c] && groups[i]) groups[i].appendChild(byCmd[c]); }));
    tell('change');
  };

  /* Holding a tool starts the wiggle; moving the finger first (scrolling the strip) cancels it. */
  const cancelHold = () => { if (hold) clearTimeout(hold.timer); hold = null; };
  strip.addEventListener('pointerdown', ev => {
    swallow = false;
    const b = ev.target.closest('.tool[data-cmd]');
    if (!b) return;
    if (on()) {                                          // pick the tool up
      ev.preventDefault();
      drag = b;
      b.classList.add('dragging');
      strip.setPointerCapture?.(ev.pointerId);
      return;
    }
    cancelHold();
    hold = { x: ev.clientX, y: ev.clientY, timer: setTimeout(() => { hold = null; swallow = true; ed.startReorder(); }, RICH_REORDER_HOLD) };
  });
  strip.addEventListener('pointermove', ev => {
    if (hold && Math.hypot(ev.clientX - hold.x, ev.clientY - hold.y) > strip.querySelector('.tool').offsetWidth / 4) cancelHold();
    if (!drag) return;
    ev.preventDefault();
    const r = strip.getBoundingClientRect(), edge = drag.offsetWidth;
    if (ev.clientX < r.left + edge) strip.scrollLeft -= edge / 4;            // near an edge: scroll the strip
    else if (ev.clientX > r.right - edge) strip.scrollLeft += edge / 4;
    const y = Math.min(Math.max(ev.clientY, r.top + 1), r.bottom - 1);
    const under = document.elementFromPoint(ev.clientX, y);
    const target = under?.closest('.tool[data-cmd]');
    if (target && target !== drag && strip.contains(target)) {
      const tr = target.getBoundingClientRect();
      const before = ev.clientX < tr.left + tr.width / 2 ? target : target.nextSibling;
      if (before !== drag && before !== drag.nextSibling) { target.parentElement.insertBefore(drag, before); tell('change'); }
    } else {
      const group = under?.closest('.tool-group');
      if (group && strip.contains(group) && !group.contains(drag)) { group.appendChild(drag); tell('change'); }
    }
  });
  const drop = () => { cancelHold(); if (drag) { drag.classList.remove('dragging'); drag = null; } };
  strip.addEventListener('pointerup', drop);
  strip.addEventListener('pointercancel', drop);
  strip.addEventListener('contextmenu', ev => { if (ev.target.closest('.tool')) ev.preventDefault(); });

  /* While wiggling (or right after the hold that started it) a tap doesn't run the tool. Capture phase: before
     commands.js. Done and Reset live outside the strip. */
  toolbar.addEventListener('click', ev => {
    const r = ev.target.closest('[data-reorder]');
    if (r) { if (r.dataset.reorder === 'done') ed.stopReorder(); else reset(); return; }
    if ((on() || swallow) && ev.target.closest('.tool-strip')) { ev.stopImmediatePropagation(); ev.preventDefault(); swallow = false; }
  }, true);
  toolbar.addEventListener('mousedown', ev => { if (ev.target.closest('[data-reorder]')) ev.preventDefault(); });   // keep the selection

  /* Keyboard: ← / → move the focused tool while wiggling. */
  strip.addEventListener('keydown', ev => {
    if (!on() || (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight')) return;
    const b = ev.target.closest('.tool[data-cmd]');
    if (!b) return;
    ev.preventDefault();
    const list = tools(), i = list.indexOf(b), other = list[i + (ev.key === 'ArrowLeft' ? -1 : 1)];
    if (!other) return;
    other.parentElement.insertBefore(b, ev.key === 'ArrowLeft' ? other : other.nextSibling);
    b.focus();
    tell('change');
  });
}
