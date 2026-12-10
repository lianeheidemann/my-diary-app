/* Sheet: a page that fills the screen (editor, book, and the page view with a background).
   .sheet-box takes the room left on the screen (fitSheets) and is a size container (backgrounds can be sized in
   cqw / cqh); .sheet inside it carries the background and scrolls its content: a scroll container's own background
   doesn't move, so the picture stays still while date, title and text scroll over it (styles/sheet.css). */
/** HTML of a sheet: `cls` and `attrs` go on .sheet (background classes, id…), `inner` is its content,
    `outside` sits in the box but doesn't scroll (e.g. the book's ribbon). */
const sheetHtml = ({ cls = '', attrs = '', inner, outside = '', boxCls = '' }) =>
  `<div class="sheet-box${boxCls ? ' ' + boxCls : ''}">${outside}<div class="sheet ${cls}"${attrs}>${inner}</div></div>`;
/** Gives each .sheet-box the height left on the screen under its top (above the bottom bar on phones, and above
    --sheet-room set on the box for what must stay visible after it). Runs after each render and on resize. */
function fitSheets() {
  const boxes = document.querySelectorAll('.sheet-box');
  if (!boxes.length) return;
  const root = getComputedStyle(document.documentElement);
  const zoom = parseFloat(root.getPropertyValue('--zoom')) || 1;
  const nav = document.querySelector('.mobile-nav');
  const navTop = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect().top : innerHeight;
  boxes.forEach(box => {
    const room = parseFloat(getComputedStyle(box).getPropertyValue('--sheet-room')) || 0;
    const top = box.getBoundingClientRect().top + scrollY;
    const h = (navTop - top) / zoom - room;
    box.style.setProperty('--sheet-h', Math.max(h, parseFloat(root.getPropertyValue('--sheet-min-h')) || 0) + 'px');
  });
}
addEventListener('resize', () => fitSheets());
