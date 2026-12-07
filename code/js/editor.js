/* Rich text: the sanitizer used everywhere a page's HTML is saved or shown, and the editor of #new.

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
                               RICH_HIGHLIGHTS / RICH_COLORS (the colors themselves are tokens in tokens.css)
     span[data-fs="<size>"] / span[data-font="<font>"]  — size / font of a snippet (RICH_SIZES / RICH_FONTS)
     blockquote, hr          — quote and divider line
     data-indent="1"…"4" on div, p, blockquote  — indent outside lists
     data-box="<name>" on div, p, blockquote  — highlight box (RICH_BOXES: reminder, idea, gratitude, plain)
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
      if (n.tagName === 'SPAN') {                      // highlighter / text color: known names only
        const hl = n.getAttribute('data-hl'), color = n.getAttribute('data-color');
        const fs = n.getAttribute('data-fs'), font = n.getAttribute('data-font');
        const span = document.createElement('span');
        if (RICH_HIGHLIGHTS.includes(hl)) span.setAttribute('data-hl', hl);
        if (RICH_COLORS.includes(color)) span.setAttribute('data-color', color);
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
      }
      walk(n, el);
      dst.appendChild(el);
    }
  };
  walk(tpl.content, out);
  return out.innerHTML;
}

/** Shows (or removes) the caption of a photo: the photo and a span[data-cap] go inside a span[data-fig]
    that cannot be edited as text. Both are display only: the sanitizer keeps just img[data-caption]. */
function richCaption(img) {
  const text = img.getAttribute('data-caption') || '';
  let fig = img.parentElement && img.parentElement.hasAttribute('data-fig') ? img.parentElement : null;
  if (!text) { if (fig) fig.replaceWith(img); return; }
  if (!fig) {
    fig = document.createElement('span');
    fig.setAttribute('data-fig', '');
    fig.className = 'rich-fig';
    fig.contentEditable = 'false';
    img.replaceWith(fig);
    fig.appendChild(img);
  }
  let cap = fig.querySelector('[data-cap]');
  if (!cap) {
    cap = document.createElement('span');
    cap.setAttribute('data-cap', '');
    cap.className = 'rich-cap';
    fig.appendChild(cap);
  }
  cap.textContent = text;
}

/** Shows the player of a voice recording (audio[data-audio] with its src loaded), in a span[data-voice] that cannot
    be edited as text and is never saved. */
function richVoice(audio) {
  audio.controls = true;
  audio.preload = 'metadata';
  audio.setAttribute('aria-label', t('voice.label'));
  if (!audio.dataset.dur) {                         // recordings come without a length: seek to the end once to learn it
    audio.dataset.dur = '1';
    audio.addEventListener('loadedmetadata', () => {
      if (audio.duration !== Infinity) return;
      audio.addEventListener('timeupdate', () => { audio.currentTime = 0; }, { once: true });
      audio.currentTime = 1e101;
    });
  }
  if (audio.parentElement && audio.parentElement.hasAttribute('data-voice')) return;
  const box = document.createElement('span');
  box.setAttribute('data-voice', '');
  box.className = 'rich-voice';
  box.contentEditable = 'false';
  audio.replaceWith(box);
  box.appendChild(audio);
}

/** Plain text of a page HTML (one line per block), for search and short previews. */
function htmlToText(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li|blockquote)>/gi, '\n');
  return tpl.content.textContent.replace(/\n{3,}/g, '\n\n').trim();
}

/** Sanitized HTML of a page (samples: translated HTML from i18n.js, sanitized like any other). */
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

/** Toolbar HTML for the editor: text style, colors, lists, alignment, indent and blocks. */
/* Alignment: one button that cycles left → center → right → justify; its icon shows the current one. */
const ALIGN_CYCLE = ['left', 'center', 'right', 'justify'];
const ALIGN_INFO = {
  left: { cmd: 'justifyLeft', icon: 'alignLeft', name: 'tool.alignLeft' },
  center: { cmd: 'justifyCenter', icon: 'alignCenter', name: 'tool.alignCenter' },
  right: { cmd: 'justifyRight', icon: 'alignRight', name: 'tool.alignRight' },
  justify: { cmd: 'justifyFull', icon: 'alignJustify', name: 'tool.justify' },
};
const alignLabel = a => tf('tool.align', { name: t(ALIGN_INFO[a].name) });
const alignButton = a => `<button class="tool" type="button" data-cmd="align" data-align="${a}" aria-label="${alignLabel(a)}" title="${alignLabel(a)}" aria-pressed="${a !== 'left'}">${I(ALIGN_INFO[a].icon)}</button>`;

function richToolbar() {
  const tool = (cmd, label, content) => `<button class="tool" type="button" data-cmd="${cmd}" aria-label="${t(label)}" title="${t(label)}" aria-pressed="false">${content}</button>`;
  /* actions (no on/off state) */
  const act = (cmd, label, content) => `<button class="tool" type="button" data-cmd="${cmd}" aria-label="${t(label)}" title="${t(label)}">${content}</button>`;
  return `<div class="toolbar" role="toolbar" aria-label="${t('tool.format')}"><div class="tool-strip">
    <span class="tool-group">${tool('bold', 'tool.bold', 'B')}${tool('italic', 'tool.italic', '<i>I</i>')}${tool('underline', 'tool.underline', '<u>U</u>')}${tool('strikeThrough', 'tool.strike', '<s>S</s>')}</span>
    <span class="tool-group">${tool('highlight', 'tool.highlight', I('highlighter'))}${tool('color', 'tool.color', I('textColor'))}${tool('text', 'tool.text', I('fontSize'))}${tool('link', 'tool.link', I('link'))}${act('clear', 'tool.clear', I('clearFormat'))}</span>
    <span class="tool-group">${tool('list', 'attach.list', I('list'))}${tool('numbered', 'tool.numbered', I('listOrdered'))}${tool('checklist', 'attach.checklist', I('checkbox'))}${alignButton('left')}${act('outdent', 'tool.outdent', I('outdent'))}${act('indent', 'tool.indent', I('indent'))}</span>
    <span class="tool-group">${tool('quote', 'tool.quote', I('quote'))}${tool('box', 'tool.box', I('note'))}${act('divider', 'tool.divider', I('divider'))}</span></div>
    <button class="tool tool-more" type="button" aria-label="${t('tool.more')}" title="${t('tool.more')}" hidden>${I('next')}</button>
    <div class="tool-palette" role="group" hidden></div></div>`;
}

/** Undo / redo buttons, shown next to the editor's label; pass their element to mountRichEditor. */
function richHistory() {
  const b = (cmd, label, icon) => `<button class="tool" type="button" data-history="${cmd}" aria-label="${t(label)}" title="${t(label)}" disabled>${I(icon)}</button>`;
  return `<span class="tool-history" role="group" aria-label="${t('tool.history')}">${b('undo', 'tool.undo', 'undo')}${b('redo', 'tool.redo', 'redo')}</span>`;
}

/* The editor on screen; one selectionchange listener serves it (screens are rebuilt on every render). */
let richActive = null;
document.addEventListener('selectionchange', () => {
  if (richActive && richActive.el.isConnected && richActive.el.contains(getSelection().anchorNode)) richActive.sync();
});

/** Wires up the toolbar and a contenteditable element. `onInput` runs on every change.
    `historyBar`: optional element from richHistory() (undo / redo). */
function mountRichEditor(el, toolbar, onInput = () => {}, historyBar = null) {
  const exec = (cmd, value) => document.execCommand(cmd, false, value);
  const nodeAtCaret = () => {
    const sel = getSelection();
    const node = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
    return node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement);
  };
  const linkAtCaret = () => { const a = nodeAtCaret()?.closest('a'); return a && el.contains(a) ? a : null; };
  /** How many lists hold the caret (1 = a normal item, 2 = a sub-item…). */
  const listDepth = list => { let n = 0; for (let x = list; x && x !== el; x = x.parentElement) if (x.tagName === 'UL' || x.tagName === 'OL') n++; return n; };
  const listAtCaret = () => {
    const sel = getSelection();
    const node = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
    const list = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest('ul, ol');
    return list && el.contains(list) ? list : null;
  };
  /** Changes a whole list to another kind (ul/ol, checklist or not), keeping the caret where it was. */
  const swapList = (list, tag, type) => {
    const sel = getSelection();
    const r = sel.rangeCount ? sel.getRangeAt(0) : null;
    const saved = r && [r.startContainer, r.startOffset, r.endContainer, r.endOffset];
    const next = document.createElement(tag);
    if (type) next.dataset.type = type;
    if (list.dataset.align) next.dataset.align = list.dataset.align;
    while (list.firstChild) next.appendChild(list.firstChild);
    if (type !== 'checklist') next.querySelectorAll(':scope > li[data-checked]').forEach(li => delete li.dataset.checked);
    list.replaceWith(next);
    if (saved) {
      const range = document.createRange();
      range.setStart(saved[0], saved[1]);
      range.setEnd(saved[2], saved[3]);
      sel.removeAllRanges();
      sel.addRange(range);
    }
  };
  /* execCommand writes alignment and colors as style="…"; keep them as data-align / data-hl / data-color
     (the only forms the sanitizer allows). Spans left without any of them are unwrapped. */
  const fromStandIn = (kind, value) => {
    const list = kind === 'hl' ? RICH_HIGHLIGHTS : RICH_COLORS;
    return list.find((_, i) => richStandIn(kind, i) === value) || '';
  };
  /* Sizes come back as keywords (RICH_SIZE_READ) and fonts as stand-in family names "rich-<font>". */
  const normalizeStyles = () => el.querySelectorAll('[style]').forEach(n => {
    const st = n.style;
    const a = st.textAlign, hl = fromStandIn('hl', st.backgroundColor), color = fromStandIn('color', st.color);
    const fs = RICH_SIZE_READ[st.fontSize] || '', font = (st.fontFamily.replace(/["']/g, '').match(/^rich-([a-z]+)$/) || [])[1] || '';
    n.removeAttribute('style');
    if (RICH_ALIGN.has(a)) n.dataset.align = a; else delete n.dataset.align;
    if (n.tagName !== 'SPAN') {                       // a style put on <b>, <div>…: moved to a span inside it
      if (!hl && !color && !fs && !font) return;
      const span = document.createElement('span');
      span.append(...n.childNodes);
      n.appendChild(span);
      n = span;
    }
    if (hl) n.dataset.hl = hl;
    if (color) n.dataset.color = color;
    if (fs) n.dataset.fs = fs;
    if (RICH_FONTS.includes(font)) n.dataset.font = font;
    if (!n.attributes.length) n.replaceWith(...n.childNodes);
  });
  /** The other way round, just before a style command, so the browser can replace or remove existing styles. */
  const toStyles = () => el.querySelectorAll('span[data-hl], span[data-color], span[data-fs], span[data-font]').forEach(n => {
    const h = RICH_HIGHLIGHTS.indexOf(n.dataset.hl), c = RICH_COLORS.indexOf(n.dataset.color);
    if (h >= 0) n.style.backgroundColor = richStandIn('hl', h);
    if (c >= 0) n.style.color = richStandIn('color', c);
    if (RICH_SIZES.includes(n.dataset.fs)) n.style.fontSize = Object.keys(RICH_SIZE_READ).find(k => RICH_SIZE_READ[k] === n.dataset.fs);
    if (RICH_FONTS.includes(n.dataset.font)) n.style.fontFamily = 'rich-' + n.dataset.font;
    ['hl', 'color', 'fs', 'font'].forEach(k => delete n.dataset[k]);
  });
  /** Runs a browser style command in CSS mode, between toStyles and normalizeStyles. */
  const styled = (cmd, value) => {
    toStyles();
    exec('styleWithCSS', true);
    exec(cmd, value);
    exec('styleWithCSS', false);
    changed(true);
  };
  /** Highlighter (kind 'hl') or text color (kind 'color') on the selection; name '' removes it. */
  const paint = (kind, name) => {
    const list = kind === 'hl' ? RICH_HIGHLIGHTS : RICH_COLORS;
    const i = list.indexOf(name);
    if (kind === 'hl') styled('hiliteColor', i >= 0 ? richStandIn('hl', i) : 'transparent');
    else styled('foreColor', i >= 0 ? richStandIn('color', i) : 'rgb(1, 3, 0)');   // a stand-in no name uses = default color
  };
  /** Clear formatting: bold, italic…, colors, size and font of the selection (or of the paragraph at the cursor). */
  const clearFormat = () => {
    const sel = getSelection();
    if (sel.rangeCount && sel.getRangeAt(0).collapsed) {
      const block = paraOf(sel.getRangeAt(0).startContainer) || nodeAtCaret()?.closest('li');
      const range = document.createRange();
      range.selectNodeContents(block && el.contains(block) ? block : el);
      sel.removeAllRanges();
      sel.addRange(range);
    }
    styled('removeFormat');
  };

  /* Paragraphs: indent outside lists and highlight boxes (data-indent / data-box on div, p, blockquote). */
  const PARA_SELECTOR = 'div, p, blockquote';
  const paraOf = node => {
    const b = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest(PARA_SELECTOR + ', li');
    return b && b !== el && el.contains(b) && b.tagName !== 'LI' ? b : null;
  };
  /** The paragraphs the selection touches (text typed straight into the editor is wrapped in a div first). */
  const parasAtSelection = () => {
    const sel = getSelection();
    if (!sel.rangeCount || !el.contains(sel.getRangeAt(0).startContainer)) return [];
    let r = sel.getRangeAt(0);
    const bare = node => !paraOf(node) && !(node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest('li');
    if (bare(r.startContainer) || bare(r.endContainer)) { exec('formatBlock', 'div'); r = sel.getRangeAt(0); }
    return [...el.querySelectorAll(PARA_SELECTOR)].filter(b => r.intersectsNode(b) && !b.closest('li') && !b.querySelector(PARA_SELECTOR + ', ul, ol'));
  };
  const indentParas = step => parasAtSelection().forEach(b => {
    const n = Math.max(0, Math.min(RICH_INDENT_MAX, (+b.dataset.indent || 0) + step));
    if (n) b.dataset.indent = n; else delete b.dataset.indent;
  });
  const setBox = name => {
    parasAtSelection().forEach(b => { if (name) b.dataset.box = name; else delete b.dataset.box; });
    changed(true);
  };

  /* The row under the toolbar: colors (highlighter, text color), size and font, or highlight boxes. */
  const palette = toolbar.querySelector('.tool-palette');
  const PALETTE_LABEL = { hl: 'tool.highlight', color: 'tool.color', text: 'tool.text', box: 'tool.box' };
  const swatch = (value, attr, label, content, cls = '') => `<button class="swatch${cls}" type="button" data-paint="${value}" ${attr} aria-label="${t(label)}" title="${t(label)}">${content}</button>`;
  const paletteHtml = kind => {
    if (kind === 'hl' || kind === 'color') {
      const list = kind === 'hl' ? RICH_HIGHLIGHTS : RICH_COLORS;
      return swatch('', '', kind === 'hl' ? 'color.none' : 'color.default', I('close'))
        + list.map(n => swatch(n, `data-${kind}="${n}"`, 'color.' + n, kind === 'color' ? 'A' : '')).join('');
    }
    if (kind === 'text') {
      return ['tiny', 'small', '', 'large', 'xl'].map(n => swatch('fs:' + n, n ? `data-fs="${n}"` : '', 'fs.' + (n || 'normal'), 'A')).join('')
        + '<span class="palette-gap" aria-hidden="true"></span>'
        + ['', ...RICH_FONTS].map(n => swatch('font:' + n, n ? `data-font="${n}"` : '', 'font.' + (n || 'default'), 'Aa')).join('');
    }
    return swatch('', '', 'box.none', I('close'))
      + RICH_BOXES.map(n => swatch(n, `data-box="${n}"`, 'box.' + n, esc(t('box.' + n)), ' swatch-wide')).join('');
  };
  const openPalette = kind => {
    if (!palette) return;
    if (!palette.hidden && palette.dataset.kind === kind) { palette.hidden = true; return; }
    palette.dataset.kind = kind;
    palette.setAttribute('aria-label', t(PALETTE_LABEL[kind]));
    palette.innerHTML = paletteHtml(kind);
    palette.hidden = false;
  };
  palette?.addEventListener('click', ev => {
    const b = ev.target.closest('[data-paint]');
    if (!b) return;
    if (document.activeElement !== el) el.focus();
    if (history.pending) record();                    // the typing before is its own step
    const kind = palette.dataset.kind, v = b.dataset.paint;
    if (kind === 'text') {
      const [what, name] = v.split(':');
      if (what === 'fs') styled('fontSize', RICH_SIZE_CMD[name] || '3');
      else styled('fontName', 'rich-' + (name || 'none'));
    } else if (kind === 'box') setBox(v);
    else paint(kind, v);
    palette.hidden = true;
  });
  palette?.addEventListener('mousedown', ev => ev.preventDefault());   // keep the selection

  /* One row of tools; when they don't fit, the strip scrolls sideways and the arrow at the end shows the rest
     (› goes forward; at the end it becomes ‹ and goes back to the start). */
  const strip = toolbar.querySelector('.tool-strip');
  const more = toolbar.querySelector('.tool-more');
  const showMore = () => {
    if (!strip || !more || !strip.isConnected) return;
    const hidden = strip.scrollWidth - strip.clientWidth;
    more.hidden = hidden <= 1;
    const atEnd = strip.scrollLeft >= hidden - 1;
    if (more.dataset.end !== String(atEnd)) {
      more.dataset.end = atEnd;
      more.innerHTML = I(atEnd ? 'backarrow' : 'next');
      more.setAttribute('aria-label', t(atEnd ? 'tool.start' : 'tool.more'));
      more.title = t(atEnd ? 'tool.start' : 'tool.more');
    }
  };
  more?.addEventListener('mousedown', ev => ev.preventDefault());       // keep the selection
  more?.addEventListener('click', () => {
    const atEnd = more.dataset.end === 'true';
    strip.scrollBy({ left: atEnd ? -strip.scrollWidth : strip.clientWidth * 0.8, behavior: 'smooth' });
  });
  strip?.addEventListener('scroll', showMore, { passive: true });
  window.addEventListener('resize', showMore);
  requestAnimationFrame(showMore);
  /** After every change; `step`: a toolbar action, kept as its own undo step (typing is grouped). */
  const changed = (step = false) => {
    normalizeStyles();
    el.querySelectorAll('ul[data-type="checklist"] ul:not([data-type])').forEach(u => { u.dataset.type = 'checklist'; });
    if (!el.textContent.trim() && !el.querySelector('li, img, hr, audio')) el.innerHTML = '';   // lets the placeholder show again
    syncState();
    if (step) record(); else later();
    onInput();
  };

  /* Undo / redo: snapshots of the text (photos without their loaded src), taken when typing pauses
     and before each undo. Works the same for typing, toolbar changes and photos. */
  const history = { list: [], at: -1, timer: 0, pending: false };
  const caretOffset = () => {
    const sel = getSelection();
    if (!sel.rangeCount || !el.contains(sel.getRangeAt(0).endContainer)) return -1;
    const r = document.createRange();
    r.selectNodeContents(el);
    r.setEnd(sel.getRangeAt(0).endContainer, sel.getRangeAt(0).endOffset);
    return r.toString().length;
  };
  const putCaret = offset => {
    const sel = getSelection();
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(false);
    if (offset >= 0) {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let left = offset;
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (left <= n.nodeValue.length) { r.setStart(n, left); r.collapse(true); break; }
        left -= n.nodeValue.length;
      }
    }
    sel.removeAllRanges();
    sel.addRange(r);
  };
  const snapshot = () => ({ html: el.innerHTML.replace(/ src="[^"]*"/g, '').replace(/ class="rich-img-selected"/g, ''), caret: caretOffset() });
  const showHistory = () => {
    if (!historyBar) return;
    historyBar.querySelector('[data-history="undo"]').disabled = !(history.pending || history.at > 0);
    historyBar.querySelector('[data-history="redo"]').disabled = history.pending || history.at >= history.list.length - 1;
  };
  const record = () => {
    clearTimeout(history.timer);
    history.pending = false;
    const s = snapshot();
    const top = history.list[history.at];
    if (top && top.html === s.html) top.caret = s.caret;
    else {
      history.list.splice(history.at + 1);
      history.list.push(s);
      if (history.list.length > 60) history.list.shift();
      history.at = history.list.length - 1;
    }
    showHistory();
  };
  function later() {
    clearTimeout(history.timer);
    history.pending = true;
    history.timer = setTimeout(record, 500);
    showHistory();
  }
  const restore = s => {
    unselect();
    el.innerHTML = s.html;
    if (typeof hydrateRichImages === 'function') hydrateRichImages(el, { zoom: false });
    if (document.activeElement !== el) el.focus();
    putCaret(s.caret);
    syncState();
    showHistory();
    onInput();
  };
  const undo = () => {
    if (history.pending) record();
    if (history.at <= 0) return;
    history.at--;
    restore(history.list[history.at]);
  };
  const redo = () => {
    if (history.pending) record();
    if (history.at >= history.list.length - 1) return;
    history.at++;
    restore(history.list[history.at]);
  };
  historyBar?.addEventListener('mousedown', ev => ev.preventDefault());   // keep the cursor in the text
  historyBar?.addEventListener('click', ev => {
    const b = ev.target.closest('[data-history]');
    if (b) (b.dataset.history === 'undo' ? undo : redo)();
  });
  // Ctrl+Z / Ctrl+Y (and the keyboard's own undo) use the same history.
  el.addEventListener('keydown', ev => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
    const k = ev.key.toLowerCase();
    if (k === 'z' && !ev.shiftKey) { ev.preventDefault(); undo(); }
    else if (k === 'y' || (k === 'z' && ev.shiftKey)) { ev.preventDefault(); redo(); }
  });
  el.addEventListener('beforeinput', ev => {
    if (ev.inputType === 'historyUndo') { ev.preventDefault(); undo(); }
    else if (ev.inputType === 'historyRedo') { ev.preventDefault(); redo(); }
  });
  /** Alignment of the paragraph at the caret ('left' when none). */
  const alignAtCaret = () => {
    const sel = getSelection();
    const node = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
    const block = node && (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest('div, p, li, ul, ol');
    const a = getComputedStyle(block && el.contains(block) && block !== el ? block : el).textAlign;
    return ALIGN_CYCLE.includes(a) ? a : 'left';
  };
  const showAlign = a => {
    const b = toolbar.querySelector('[data-cmd="align"]');
    if (!b || b.dataset.align === a) return;
    b.dataset.align = a;
    b.innerHTML = I(ALIGN_INFO[a].icon);
    b.setAttribute('aria-label', alignLabel(a));
    b.title = alignLabel(a);
  };
  const syncState = () => {
    showAlign(alignAtCaret());
    const list = listAtCaret();
    const ul = list && list.tagName === 'UL' ? list : null;
    toolbar.querySelectorAll('[data-cmd][aria-pressed]').forEach(b => {
      const c = b.dataset.cmd;
      const on = c === 'list' ? !!ul && ul.dataset.type !== 'checklist'
        : c === 'checklist' ? !!ul && ul.dataset.type === 'checklist'
        : c === 'numbered' ? !!list && list.tagName === 'OL'
        : c === 'align' ? b.dataset.align !== 'left'
        : c === 'link' ? !!linkAtCaret()
        : c === 'highlight' ? !!nodeAtCaret()?.closest('[data-hl]')
        : c === 'color' ? !!nodeAtCaret()?.closest('[data-color]')
        : c === 'text' ? !!nodeAtCaret()?.closest('[data-fs], [data-font]')
        : c === 'quote' ? !!nodeAtCaret()?.closest('blockquote')
        : c === 'box' ? !!nodeAtCaret()?.closest('[data-box]')
        : document.queryCommandState(c);
      b.setAttribute('aria-pressed', on);
    });
  };

  exec('styleWithCSS', false);              // <b>/<i>… instead of <span style>
  exec('defaultParagraphSeparator', 'div');
  // mousedown would move the focus out of the editor and lose the selection
  toolbar.addEventListener('mousedown', ev => { if (ev.target.closest('[data-cmd]')) ev.preventDefault(); });
  toolbar.addEventListener('click', ev => {
    const b = ev.target.closest('[data-cmd]');
    if (!b) return;
    if (document.activeElement !== el) el.focus();
    if (history.pending) record();
    const cmd = b.dataset.cmd;
    const photoId = cmd === 'align' && chosen && chosen.isConnected ? chosen.dataset.img : '';
    if (photoId) {                                                  // a photo is selected: align its paragraph
      const r = document.createRange();
      r.selectNode(chosen.closest('[data-fig]') || chosen);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
    }
    const list = listAtCaret();
    const kind = !list ? '' : list.tagName === 'OL' ? 'numbered' : list.dataset.type === 'checklist' ? 'checklist' : 'list';
    if (cmd === 'link') { toggleLink(); return; }
    if (cmd === 'highlight' || cmd === 'color') { openPalette(cmd === 'highlight' ? 'hl' : 'color'); return; }
    if (cmd === 'text' || cmd === 'box') { openPalette(cmd); return; }
    if (cmd === 'clear') { clearFormat(); return; }
    if (cmd === 'list' && kind === 'list') {                                                      // bullets: tap again for a sub-item
      if (listDepth(list) < 2) exec('indent');
      else { exec('outdent'); exec('insertUnorderedList'); }                                      // from a sub-item: back to plain text
    } else if (cmd === 'list' || cmd === 'checklist' || cmd === 'numbered') {
      if (kind === cmd) exec(cmd === 'numbered' ? 'insertOrderedList' : 'insertUnorderedList');   // same kind: remove the list
      else if (list) swapList(list, cmd === 'numbered' ? 'ol' : 'ul', cmd === 'checklist' ? 'checklist' : '');  // switch the whole list
      else {                                                                                      // new list
        exec(cmd === 'numbered' ? 'insertOrderedList' : 'insertUnorderedList');
        const created = listAtCaret();
        if (created && cmd === 'checklist') created.dataset.type = 'checklist';
      }
    } else if (cmd === 'indent' || cmd === 'outdent') {
      if (list) exec(cmd);                                                                        // lists: sub-item / back
      else indentParas(cmd === 'indent' ? 1 : -1);
    } else if (cmd === 'quote') {
      const q = nodeAtCaret()?.closest('blockquote');
      exec('formatBlock', q && el.contains(q) ? 'div' : 'blockquote');
    } else if (cmd === 'divider') {
      exec('insertHorizontalRule');
    } else if (cmd === 'align') {
      const next = ALIGN_CYCLE[(ALIGN_CYCLE.indexOf(alignAtCaret()) + 1) % ALIGN_CYCLE.length];
      exec(ALIGN_INFO[next].cmd);
    } else exec(cmd);
    changed(true);
    if (photoId) {                                                  // the browser may rebuild the paragraph: find the photo again
      const img = el.querySelector(`img[data-img="${CSS.escape(photoId)}"]`);
      if (img) { unselect(); chosen = img; img.classList.add('rich-img-selected'); bar.hidden = false; place(); }
    }
  });
  // Checklist: tapping the box (left of the item) checks or unchecks it.
  el.addEventListener('click', ev => {
    const li = ev.target.closest && ev.target.closest('ul[data-type="checklist"] > li');
    if (!li || ev.clientX - li.getBoundingClientRect().left > parseFloat(getComputedStyle(li).paddingLeft)) return;
    if (li.dataset.checked === 'true') delete li.dataset.checked; else li.dataset.checked = 'true';
    later();
    onInput();
  });
  // Tab / Shift+Tab in a list: sub-item / back.
  el.addEventListener('keydown', ev => {
    if (ev.key !== 'Tab' || !listAtCaret()) return;
    ev.preventDefault();
    exec(ev.shiftKey ? 'outdent' : 'indent');
    changed(true);
  });
  // Paste as plain text: no foreign styles or markup; web addresses become links.
  el.addEventListener('paste', ev => {
    ev.preventDefault();
    const text = (ev.clipboardData || window.clipboardData).getData('text/plain');
    if (!text.match(RICH_URLS)) { exec('insertText', text); return; }
    const html = esc(text).replace(RICH_URLS, m => { const href = linkHref(m); return href ? `<a href="${esc(href)}">${m}</a>` : m; }).replace(/\n/g, '<br>');
    exec('insertHTML', html);
  });

  /* Links: inside a link the button removes it; on a selection or on a web address at the cursor it adds one
     (a selection that is not an address asks for it). */
  async function toggleLink() {
    const sel = getSelection();
    const current = linkAtCaret();
    if (current) { current.replaceWith(...current.childNodes); changed(true); return; }
    if (!sel.rangeCount) return;
    let range = sel.getRangeAt(0).cloneRange();
    if (range.collapsed) {                            // the word at the cursor
      const node = range.startContainer;
      if (node.nodeType !== Node.TEXT_NODE) { toast(t('tool.linkHint')); return; }
      const s = node.nodeValue;
      let start = range.startOffset, end = range.startOffset;
      while (start > 0 && !/\s/.test(s[start - 1])) start--;
      while (end < s.length && !/\s/.test(s[end])) end++;
      const word = s.slice(start, end).replace(/[.,;:!?)]+$/, '');
      if (!linkHref(word)) { toast(t('tool.linkHint')); return; }
      range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, start + word.length);
    }
    let href = linkHref(range.toString());
    if (!href) {
      const typed = await promptDialog({ label: t('tool.linkAsk'), value: 'https://', confirmLabel: t('tool.linkAdd'), maxLength: 2000 });
      if (!typed) return;
      href = linkHref(typed);
      if (!href) { toast(t('tool.linkInvalid')); return; }
      el.focus();
    }
    sel.removeAllRanges();
    sel.addRange(range);
    exec('createLink', href);
    sel.collapseToEnd();
    changed(true);
  }

  /* Photos in the text: tap one to choose its size (small, medium, large). */
  const box = el.parentElement;                       // .editor (positioned): holds the size bar
  let chosen = null;
  const bar = document.createElement('div');
  bar.className = 'img-tools';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', t('img.size'));
  bar.hidden = true;
  bar.innerHTML = ['small', 'medium', 'large'].map(w => `<button class="img-size" type="button" data-width="${w}" aria-pressed="false">${t('img.' + w)}</button>`).join('')
    + `<button class="img-size" type="button" data-caption-edit aria-pressed="false">${t('img.caption')}</button>`;
  box.appendChild(bar);
  const place = () => {
    if (!chosen || !chosen.isConnected) { unselect(); return; }
    const a = box.getBoundingClientRect(), r = chosen.getBoundingClientRect();
    bar.style.top = `${r.top - a.top}px`;
    bar.style.left = `${Math.max(0, Math.min(r.left - a.left, a.width - bar.offsetWidth - 2 * parseFloat(getComputedStyle(bar).marginLeft || 0)))}px`;   // never past the right edge
    const w = chosen.dataset.width || 'large';
    bar.querySelectorAll('[data-width]').forEach(b => b.setAttribute('aria-pressed', b.dataset.width === w));
    bar.querySelector('[data-caption-edit]').setAttribute('aria-pressed', !!chosen.dataset.caption);
  };
  function unselect() {
    if (chosen) chosen.classList.remove('rich-img-selected');
    chosen = null;
    bar.hidden = true;
  }
  el.addEventListener('click', ev => {
    const img = ev.target.closest && ev.target.closest('img[data-img]');
    if (!img) { unselect(); return; }
    if (chosen !== img) unselect();
    chosen = img;
    img.classList.add('rich-img-selected');
    bar.hidden = false;
    place();
  });
  bar.addEventListener('mousedown', ev => ev.preventDefault());   // keep the editor's focus
  bar.addEventListener('click', async ev => {
    if (ev.target.closest('[data-caption-edit]') && chosen) {
      const img = chosen;
      if (history.pending) record();
      const text = await promptDialog({ label: t('img.captionAsk'), value: img.dataset.caption || '', confirmLabel: t('action.save'), maxLength: RICH_CAPTION_MAX, allowEmpty: true });
      if (text === null || !img.isConnected) return;
      if (text) img.dataset.caption = text; else delete img.dataset.caption;
      richCaption(img);
      changed(true);
      return;
    }
    const b = ev.target.closest('[data-width]');
    if (!b || !chosen) return;
    if (b.dataset.width === 'large') delete chosen.dataset.width; else chosen.dataset.width = b.dataset.width;
    place();
    later();
    onInput();
  });
  el.addEventListener('input', () => { if (chosen && !chosen.isConnected) unselect(); else if (chosen) place(); });
  // a tap outside the text, the photo bar and the toolbar unselects (composedPath: the tapped icon may be replaced meanwhile)
  document.addEventListener('click', ev => { if (chosen && ![el, bar, toolbar].some(x => ev.composedPath().includes(x))) unselect(); });
  window.addEventListener('resize', () => { if (chosen) place(); });

  el.addEventListener('input', () => changed());
  record();                                           // the starting point of undo
  richActive = { el, sync: syncState };
}
