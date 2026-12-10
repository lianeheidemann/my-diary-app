/* Page text helpers built on the sanitizer (js/editor/sanitize.js): a page's safe HTML and plain text, whether the
   editor is empty, and web addresses typed as text. */
/** Plain text of a page HTML (one line per block), for search and short previews. */
function htmlToText(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li|blockquote)>/gi, '\n');
  return tpl.content.textContent.replace(/\n{3,}/g, '\n\n').trim();
}

/** Sanitized HTML of a page (samples: translated HTML from js/i18n/, sanitized like any other). */
const pageHtml = e => sanitizeHtml(e.body || (e.bodyKey ? t(e.bodyKey) : ''));
/** Plain text of a page. */
const pageText = e => htmlToText(pageHtml(e));
/** True when the editor has no text, no list item and no photo. */
const richIsEmpty = el => !el.textContent.trim() && !el.querySelector('li, img[data-img], audio[data-audio], hr');

/** A web address typed as text → its link ('' when it is not one). "www.…" gets https://. */
function linkHref(text) {
  const s = String(text || '').trim().replace(/[.,;:!?)]+$/, '');
  const href = /^www\./i.test(s) ? 'https://' + s : s;
  return RICH_HREF.test(href) ? href : '';
}
/** Web addresses inside plain text. */
const RICH_URLS = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
