/* Screen registry (each js/pages/<screen>.js adds its own) and the basic helpers: tf, esc, toast.
   Shared components live in js/components/ (dialogs, tags, backgrounds, sheet, photos, page cards). */
const pages = {};

/** i18n text with values: tf('backup.summary', {pages: 3}) replaces {pages} with 3. */
function tf(key, vars = {}) {
  return t(key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}

/** Escapes text typed by the user before putting it into HTML. */
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Quick notice at the bottom ("Saved", "Deleted"…). */
function toast(message) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
