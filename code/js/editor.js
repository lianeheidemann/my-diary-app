/* Rich text: the sanitizer used everywhere a page's HTML is saved or shown, and the editor of #new.

   Page bodies are HTML limited to this allowlist (anything else is dropped, keeping its text):
     div, p, br, b, i, u, s, ul, ol, li
     ul[data-type="checklist"] + li[data-checked="true"]  — the checklist
     data-align="center" | "right" | "justify" on div, p, li, ul, ol  — text alignment (left is the default)
     img[data-img="img-…"]  — a photo placed in the text; only the id of a photo saved in the store
                               (src is never kept: the page loads it from the store, see hydrateRichImages)
     img[data-width="small" | "medium"]  — a smaller photo (large, the default, has no attribute)
     a[href="http(s)://…"]  — a link; always opens outside the app (target="_blank" rel="noopener noreferrer")
     lists inside lists      — sub-items (a smaller bullet, more indented)
     span[data-hl="<name>"] / span[data-color="<name>"]  — highlighter / text color, only names from
                               RICH_HIGHLIGHTS / RICH_COLORS (the colors themselves are tokens in tokens.css)
   No other attribute survives, so scripts, event handlers, javascript: links and outside images can never
   get in, whether the HTML comes from the editor, a paste or an imported backup. */

const RICH_TAGS = { DIV: 'div', P: 'p', BR: 'br', B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', DEL: 's', UL: 'ul', OL: 'ol', LI: 'li' };
const RICH_ALIGN = new Set(['center', 'right', 'justify']);
const RICH_BLOCKS = new Set(['div', 'p', 'li', 'ul', 'ol']);
/** Alignment of an element: data-align, or text-align from the editor (as left by execCommand). */
const richAlign = n => { const a = n.getAttribute('data-align') || (n.style && n.style.textAlign) || ''; return RICH_ALIGN.has(a) ? a : ''; };
/** Id of a photo saved by store.saveImage ("img-<time>-<random>"). */
const RICH_IMG_ID = /^img-[a-z0-9]+-[a-z0-9]+$/;
const RICH_IMG_WIDTHS = ['small', 'medium'];   // + large (no attribute)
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
      if (n.tagName === 'IMG') {                       // only our own photos, by id
        const id = n.getAttribute('data-img') || '';
        if (RICH_IMG_ID.test(id)) {
          const img = document.createElement('img');
          img.setAttribute('data-img', id);
          if (RICH_IMG_WIDTHS.includes(n.getAttribute('data-width'))) img.setAttribute('data-width', n.getAttribute('data-width'));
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
      if (n.tagName === 'SPAN') {                      // highlighter / text color: known names only
        const hl = n.getAttribute('data-hl'), color = n.getAttribute('data-color');
        const span = document.createElement('span');
        if (RICH_HIGHLIGHTS.includes(hl)) span.setAttribute('data-hl', hl);
        if (RICH_COLORS.includes(color)) span.setAttribute('data-color', color);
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
  tpl.innerHTML = String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li)>/gi, '\n');
  return tpl.content.textContent.replace(/\n{3,}/g, '\n\n').trim();
}

/** Sanitized HTML of a page (samples: translated HTML from i18n.js, sanitized like any other). */
const pageHtml = e => sanitizeHtml(e.body || (e.bodyKey ? t(e.bodyKey) : ''));
/** Plain text of a page. */
const pageText = e => htmlToText(pageHtml(e));
/** True when the editor has no text, no list item and no photo. */
const richIsEmpty = el => !el.textContent.trim() && !el.querySelector('li, img[data-img]');

/** A web address typed as text → its link ('' when it is not one). "www.…" gets https://. */
function linkHref(text) {
  const s = String(text || '').trim().replace(/[.,;:!?)]+$/, '');
  const href = /^www\./i.test(s) ? 'https://' + s : s;
  return RICH_HREF.test(href) ? href : '';
}
/** Web addresses inside plain text. */
const RICH_URLS = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;

/** Toolbar HTML for the editor: B/I/U/S, bulleted list and checklist. */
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
  return `<div class="toolbar" role="toolbar" aria-label="${t('tool.format')}"><div class="tool-strip">
    <span class="tool-group">${tool('bold', 'tool.bold', 'B')}${tool('italic', 'tool.italic', '<i>I</i>')}${tool('underline', 'tool.underline', '<u>U</u>')}${tool('strikeThrough', 'tool.strike', '<s>S</s>')}</span>
    <span class="tool-group">${tool('highlight', 'tool.highlight', I('highlighter'))}${tool('color', 'tool.color', I('textColor'))}${tool('link', 'tool.link', I('link'))}</span>
    <span class="tool-group">${tool('list', 'attach.list', I('list'))}${tool('numbered', 'tool.numbered', I('listOrdered'))}${tool('checklist', 'attach.checklist', I('checkbox'))}${alignButton('left')}</span></div>
    <button class="tool tool-more" type="button" aria-label="${t('tool.more')}" title="${t('tool.more')}" hidden>${I('next')}</button>
    <div class="tool-palette" role="group" hidden></div></div>`;
}

/* The editor on screen; one selectionchange listener serves it (screens are rebuilt on every render). */
let richActive = null;
document.addEventListener('selectionchange', () => {
  if (richActive && richActive.el.isConnected && richActive.el.contains(getSelection().anchorNode)) richActive.sync();
});

/** Wires up the toolbar and a contenteditable element. `onInput` runs on every change. */
function mountRichEditor(el, toolbar, onInput = () => {}) {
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
  const normalizeStyles = () => el.querySelectorAll('[style]').forEach(n => {
    const a = n.style.textAlign, hl = fromStandIn('hl', n.style.backgroundColor), color = fromStandIn('color', n.style.color);
    n.removeAttribute('style');
    if (RICH_ALIGN.has(a)) n.dataset.align = a; else delete n.dataset.align;
    if (n.tagName !== 'SPAN') return;
    if (hl) n.dataset.hl = hl; else delete n.dataset.hl;
    if (color) n.dataset.color = color; else delete n.dataset.color;
    if (!n.attributes.length) n.replaceWith(...n.childNodes);
  });
  /** The other way round, just before a color command, so the browser can replace or remove existing colors. */
  const toStyles = () => el.querySelectorAll('span[data-hl], span[data-color]').forEach(n => {
    const h = RICH_HIGHLIGHTS.indexOf(n.dataset.hl), c = RICH_COLORS.indexOf(n.dataset.color);
    if (h >= 0) n.style.backgroundColor = richStandIn('hl', h);
    if (c >= 0) n.style.color = richStandIn('color', c);
    delete n.dataset.hl;
    delete n.dataset.color;
  });
  /** Highlighter (kind 'hl') or text color (kind 'color') on the selection; name '' removes it. */
  const paint = (kind, name) => {
    const list = kind === 'hl' ? RICH_HIGHLIGHTS : RICH_COLORS;
    const i = list.indexOf(name);
    toStyles();
    exec('styleWithCSS', true);
    if (kind === 'hl') exec('hiliteColor', i >= 0 ? richStandIn('hl', i) : 'transparent');
    else exec('foreColor', i >= 0 ? richStandIn('color', i) : 'rgb(1, 3, 0)');   // a stand-in no name uses = default color
    exec('styleWithCSS', false);
    changed();
  };
  /* The color row under the toolbar: opened by the highlighter or the text color button. */
  const palette = toolbar.querySelector('.tool-palette');
  const openPalette = kind => {
    if (!palette) return;
    if (!palette.hidden && palette.dataset.kind === kind) { palette.hidden = true; return; }
    const list = kind === 'hl' ? RICH_HIGHLIGHTS : RICH_COLORS;
    const swatch = name => `<button class="swatch" type="button" data-paint="${name}" ${name ? `data-${kind}="${name}"` : ''} aria-label="${t('color.' + (name || (kind === 'hl' ? 'none' : 'default')))}" title="${t('color.' + (name || (kind === 'hl' ? 'none' : 'default')))}">${name ? (kind === 'color' ? 'A' : '') : I('close')}</button>`;
    palette.dataset.kind = kind;
    palette.setAttribute('aria-label', t(kind === 'hl' ? 'tool.highlight' : 'tool.color'));
    palette.innerHTML = swatch('') + list.map(swatch).join('');
    palette.hidden = false;
  };
  palette?.addEventListener('click', ev => {
    const b = ev.target.closest('[data-paint]');
    if (!b) return;
    if (document.activeElement !== el) el.focus();
    paint(palette.dataset.kind, b.dataset.paint);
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
  const changed = () => {
    normalizeStyles();
    if (!el.textContent.trim() && !el.querySelector('li')) el.innerHTML = '';   // lets the placeholder show again
    syncState();
    onInput();
  };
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
    toolbar.querySelectorAll('[data-cmd]').forEach(b => {
      const c = b.dataset.cmd;
      const on = c === 'list' ? !!ul && ul.dataset.type !== 'checklist'
        : c === 'checklist' ? !!ul && ul.dataset.type === 'checklist'
        : c === 'numbered' ? !!list && list.tagName === 'OL'
        : c === 'align' ? b.dataset.align !== 'left'
        : c === 'link' ? !!linkAtCaret()
        : c === 'highlight' ? !!nodeAtCaret()?.closest('[data-hl]')
        : c === 'color' ? !!nodeAtCaret()?.closest('[data-color]')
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
    const cmd = b.dataset.cmd;
    const list = listAtCaret();
    const kind = !list ? '' : list.tagName === 'OL' ? 'numbered' : list.dataset.type === 'checklist' ? 'checklist' : 'list';
    if (cmd === 'link') { toggleLink(); return; }
    if (cmd === 'highlight' || cmd === 'color') { openPalette(cmd === 'highlight' ? 'hl' : 'color'); return; }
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
    } else if (cmd === 'align') {
      const next = ALIGN_CYCLE[(ALIGN_CYCLE.indexOf(alignAtCaret()) + 1) % ALIGN_CYCLE.length];
      exec(ALIGN_INFO[next].cmd);
    } else exec(cmd);
    changed();
  });
  // Checklist: tapping the box (left of the item) checks or unchecks it.
  el.addEventListener('click', ev => {
    const li = ev.target.closest && ev.target.closest('ul[data-type="checklist"] > li');
    if (!li || ev.clientX - li.getBoundingClientRect().left > parseFloat(getComputedStyle(li).paddingLeft)) return;
    if (li.dataset.checked === 'true') delete li.dataset.checked; else li.dataset.checked = 'true';
    onInput();
  });
  // Tab / Shift+Tab in a list: sub-item / back.
  el.addEventListener('keydown', ev => {
    if (ev.key !== 'Tab' || !listAtCaret()) return;
    ev.preventDefault();
    exec(ev.shiftKey ? 'outdent' : 'indent');
    changed();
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
    if (current) { current.replaceWith(...current.childNodes); changed(); return; }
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
    changed();
  }

  /* Photos in the text: tap one to choose its size (small, medium, large). */
  const box = el.parentElement;                       // .editor (positioned): holds the size bar
  let chosen = null;
  const bar = document.createElement('div');
  bar.className = 'img-tools';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', t('img.size'));
  bar.hidden = true;
  bar.innerHTML = ['small', 'medium', 'large'].map(w => `<button class="img-size" type="button" data-width="${w}" aria-pressed="false">${t('img.' + w)}</button>`).join('');
  box.appendChild(bar);
  const place = () => {
    if (!chosen || !chosen.isConnected) { unselect(); return; }
    const a = box.getBoundingClientRect(), r = chosen.getBoundingClientRect();
    bar.style.top = `${r.top - a.top}px`;
    bar.style.left = `${r.left - a.left}px`;
    const w = chosen.dataset.width || 'large';
    bar.querySelectorAll('[data-width]').forEach(b => b.setAttribute('aria-pressed', b.dataset.width === w));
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
  bar.addEventListener('click', ev => {
    const b = ev.target.closest('[data-width]');
    if (!b || !chosen) return;
    if (b.dataset.width === 'large') delete chosen.dataset.width; else chosen.dataset.width = b.dataset.width;
    place();
    onInput();
  });
  el.addEventListener('input', () => { if (chosen && !chosen.isConnected) unselect(); else if (chosen) place(); });
  document.addEventListener('click', ev => { if (chosen && !el.contains(ev.target) && !bar.contains(ev.target)) unselect(); });
  window.addEventListener('resize', () => { if (chosen) place(); });

  el.addEventListener('input', changed);
  richActive = { el, sync: syncState };
}
