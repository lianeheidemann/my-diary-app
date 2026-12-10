/* Rich text: the sanitizer used everywhere a page's HTML is saved or shown (the editor of #new lives in js/editor/).

   Page bodies are HTML limited to this allowlist (anything else is dropped, keeping its text):
     div, p, br, b, i, u, s, ul, ol, li
     ul[data-type="checklist"] + li[data-checked="true"]  — the checklist
     data-align="center" | "right" | "justify" on div, p, li, ul, ol  — text alignment (left is the default)
     img[data-img="img-…"]  — a photo placed in the text; only the id of a photo saved in the store
                               (src is never kept: the page loads it from the store, see hydrateRichImages)
     img[data-width="small" | "medium"]  — a smaller photo (large, the default, has no attribute)
     audio[data-audio="img-…"]  — a voice recording placed in the text; only its id in the store (no src, no controls:
                               hydrateRichImages loads it and richVoice shows the player in a span[data-voice] never saved)
     img[data-caption="…"]   — caption under the photo (plain text, up to RICH_CAPTION_MAX characters; shown by
                               richCaption in a span[data-fig] wrapper that is never saved)
     a[href="http(s)://…"]  — a link; always opens outside the app (target="_blank" rel="noopener noreferrer")
     lists inside lists      — sub-items (a smaller bullet, more indented)
     span[data-hl="<name>"] / span[data-color="<name>"]  — highlighter / text color, only names from
                               RICH_HIGHLIGHTS / RICH_COLORS (the colors themselves are tokens in tokens.css),
                               or "#rrggbb" chosen on the wheel (richBoxColors shows it)
     span[data-fs="<size>"] / span[data-font="<font>"]  — size / font of a snippet (RICH_SIZES / RICH_FONTS)
     blockquote, hr          — quote and divider line
     data-indent="1"…"4" on div, p, blockquote  — indent outside lists
     data-box="<name>" on div, p, blockquote  — highlight box (RICH_BOXES: reminder, idea, gratitude, plain)
     data-box="custom" + data-box-color="#rrggbb"  — highlight box in a color chosen on the wheel (no title;
                               richBoxColors shows the color)
   No other attribute survives, so scripts, event handlers, javascript: links and outside images can never
   get in, whether the HTML comes from the editor, a paste or an imported backup. */

const RICH_TAGS = { DIV: 'div', P: 'p', BR: 'br', B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', DEL: 's', UL: 'ul', OL: 'ol', LI: 'li', BLOCKQUOTE: 'blockquote', HR: 'hr' };
const RICH_ALIGN = new Set(['center', 'right', 'justify']);
const RICH_BLOCKS = new Set(['div', 'p', 'li', 'ul', 'ol', 'blockquote']);
/* Paragraphs that take an indent or a highlight box (list items use the list's own indent). */
const RICH_PARAS = new Set(['div', 'p', 'blockquote']);
const RICH_INDENT_MAX = 4;
const RICH_BOXES = ['reminder', 'idea', 'gratitude', 'plain'];   // plain: no title (write one yourself if you want)
/* Size and font of a snippet: names only (CSS: .rich [data-fs=…] / [data-font=…]). */
const RICH_SIZES = ['tiny', 'small', 'large', 'xl'];
const RICH_FONTS = ['hand', 'serif', 'mono'];
/* execCommand('fontSize') values and the keywords the browser writes back for them (3 = normal size). */
const RICH_SIZE_CMD = { tiny: '1', small: '2', large: '4', xl: '5' };
const RICH_SIZE_READ = { 'x-small': 'tiny', small: 'small', large: 'large', 'x-large': 'xl' };
/** Alignment of an element: data-align, or text-align from the editor (as left by execCommand). */
const richAlign = n => { const a = n.getAttribute('data-align') || (n.style && n.style.textAlign) || ''; return RICH_ALIGN.has(a) ? a : ''; };
/** Id of a photo saved by store.saveImage ("img-<time>-<random>"). */
const RICH_IMG_ID = /^img-[a-z0-9]+-[a-z0-9]+$/;
const RICH_IMG_WIDTHS = ['small', 'medium'];   // + large (no attribute)
const RICH_CAPTION_MAX = 200;
/** Color of a highlight box chosen on the wheel. */
const RICH_BOX_COLOR = /^#[0-9a-f]{6}$/i;
/* Highlighter and text colors: names only (CSS: .rich [data-hl=…] / [data-color=…], tokens --hl-… / --tc-…). */
const RICH_HIGHLIGHTS = ['yellow', 'green', 'pink', 'blue', 'orange'];
const RICH_COLORS = ['red', 'orange', 'green', 'blue', 'purple', 'pink'];
/* While editing, execCommand works with inline colors; each name gets a unique stand-in color that is turned back
   into data-hl / data-color right after (see normalizeStyles). Never shown: the swap happens in the same step. */
const richStandIn = (kind, i) => `rgb(1, ${kind === 'hl' ? 2 : 3}, ${i + 1})`;
/** Only plain web addresses become links. */
const RICH_HREF = /^https?:\/\/[^\s<>"'`]+$/i;
const RICH_DROP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH', 'HEAD', 'TITLE', 'NOSCRIPT']);

/** Returns a safe copy of `html` that only uses the allowlist above. */
function sanitizeHtml(html) {
  const tpl = document.createElement('template');   // inert: nothing in it runs or loads
  tpl.innerHTML = String(html || '');
  const out = document.createElement('div');
  const walk = (src, dst) => {
    for (const n of src.childNodes) {
      if (n.nodeType === Node.TEXT_NODE) { dst.appendChild(document.createTextNode(n.nodeValue)); continue; }
      if (n.nodeType !== Node.ELEMENT_NODE || RICH_DROP.has(n.tagName)) continue;
      if (n.tagName === 'AUDIO') {                     // only our own recordings, by id
        const id = n.getAttribute('data-audio') || '';
        if (RICH_IMG_ID.test(id)) { const a = document.createElement('audio'); a.setAttribute('data-audio', id); dst.appendChild(a); }
        continue;
      }
      if (n.tagName === 'IMG') {                       // only our own photos, by id
        const id = n.getAttribute('data-img') || '';
        if (RICH_IMG_ID.test(id)) {
          const img = document.createElement('img');
          img.setAttribute('data-img', id);
          if (RICH_IMG_WIDTHS.includes(n.getAttribute('data-width'))) img.setAttribute('data-width', n.getAttribute('data-width'));
          const caption = (n.getAttribute('data-caption') || '').replace(/\s+/g, ' ').trim().slice(0, RICH_CAPTION_MAX);
          if (caption) img.setAttribute('data-caption', caption);
          img.setAttribute('alt', '');
          dst.appendChild(img);
        }
        continue;
      }
      if (n.tagName === 'A') {                         // links: web addresses only, opened outside the app
        const href = (n.getAttribute('href') || '').trim();
        if (!RICH_HREF.test(href)) { walk(n, dst); continue; }
        const a = document.createElement('a');
        a.setAttribute('href', href);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
        walk(n, a);
        dst.appendChild(a);
        continue;
      }
      if (n.tagName === 'SPAN' && n.hasAttribute('data-cap')) continue;          // caption on screen: kept in img[data-caption]
      if (n.tagName === 'SPAN' && (n.hasAttribute('data-fig') || n.hasAttribute('data-voice'))) { walk(n, dst); continue; }
      if (n.tagName === 'SPAN') {                      // highlighter / text color: known names or "#rrggbb" 
        const hl = n.getAttribute('data-hl'), color = n.getAttribute('data-color');
        const fs = n.getAttribute('data-fs'), font = n.getAttribute('data-font');
        const span = document.createElement('span');
        if (RICH_HIGHLIGHTS.includes(hl) || RICH_BOX_COLOR.test(hl)) span.setAttribute('data-hl', hl.toLowerCase());
        if (RICH_COLORS.includes(color) || RICH_BOX_COLOR.test(color)) span.setAttribute('data-color', color.toLowerCase());
        if (RICH_SIZES.includes(fs)) span.setAttribute('data-fs', fs);
        if (RICH_FONTS.includes(font)) span.setAttribute('data-font', font);
        if (!span.attributes.length) { walk(n, dst); continue; }
        walk(n, span);
        dst.appendChild(span);
        continue;
      }
      const name = RICH_TAGS[n.tagName];
      if (!name) { walk(n, dst); continue; }          // unknown element: keep only its content
      const el = document.createElement(name);
      if (name === 'ul' && n.getAttribute('data-type') === 'checklist') el.setAttribute('data-type', 'checklist');
      if (name === 'li' && n.getAttribute('data-checked') === 'true') el.setAttribute('data-checked', 'true');
      if (RICH_BLOCKS.has(name) && richAlign(n)) el.setAttribute('data-align', richAlign(n));
      if (RICH_PARAS.has(name)) {
        const indent = n.getAttribute('data-indent'), box = n.getAttribute('data-box');
        if (/^[1-9]$/.test(indent || '') && +indent <= RICH_INDENT_MAX) el.setAttribute('data-indent', indent);
        if (RICH_BOXES.includes(box)) el.setAttribute('data-box', box);
        const boxColor = n.getAttribute('data-box-color') || '';
        if (box === 'custom' && RICH_BOX_COLOR.test(boxColor)) { el.setAttribute('data-box', 'custom'); el.setAttribute('data-box-color', boxColor.toLowerCase()); }
      }
      walk(n, el);
      dst.appendChild(el);
    }
  };
  walk(tpl.content, out);
  return out.innerHTML;
}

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
