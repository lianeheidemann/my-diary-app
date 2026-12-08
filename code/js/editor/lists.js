/* Lists in the editor: tapping a checklist box checks it; Tab / Shift+Tab make or undo a sub-item. */

function richInstallLists(ed) {
  const el = ed.el;
  // Checklist: tapping the box (left of the item) checks or unchecks it.
  el.addEventListener('click', ev => {
    const li = ev.target.closest && ev.target.closest('ul[data-type="checklist"] > li');
    if (!li || ev.clientX - li.getBoundingClientRect().left > parseFloat(getComputedStyle(li).paddingLeft)) return;
    if (li.dataset.checked === 'true') delete li.dataset.checked; else li.dataset.checked = 'true';
    ed.later();
    ed.onInput();
  });
  // Tab / Shift+Tab in a list: sub-item / back.
  el.addEventListener('keydown', ev => {
    if (ev.key !== 'Tab' || !ed.listAtCaret()) return;
    ev.preventDefault();
    ed.exec(ev.shiftKey ? 'outdent' : 'indent');
    ed.changed(true);
  });
}
