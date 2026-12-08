/* Shared by the screen test modules: the app's address, the routes, sizes, languages and themes, the accessibility
   audit, and ctx (the problems found and the number of checks, summed up by tests/smoke.js). */
const path = require('path');

const INDEX = 'file://' + path.join(__dirname, '..', '..', 'index.html');
const ROUTES = ['home', 'settings', 'new', 'new/demo-1', 'page/demo-1', 'page/does-not-exist', 'diary', 'diary/demo-3', 'view', 'pages', 'calendar', 'calendar/2026-11-28', 'tags', 'tags/tag-ideas', 'favorites', 'search', 'search/ideas'];
const VIEWPORTS = [{ width: 390, height: 844 }, { width: 1280, height: 800 }];
const LANGS = ['en', 'pt'];
const THEMES = ['dark', 'light'];

/* Accessibility checks run in the page on every route: every visible control has
   an accessible name, images have alt, and text reaches WCAG AA contrast (4.5:1,
   3:1 for large text) on solid backgrounds; primary buttons are checked against
   both ends of their gradient. Returns a list of problems. */
function a11yAudit() {
  const out = [];
  const vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !el.closest('[hidden],[aria-hidden=true]'); };
  const desc = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '');
  const name = el => (el.getAttribute('aria-label') || (el.getAttribute('aria-labelledby') || '').split(' ').map(i => document.getElementById(i)?.textContent || '').join('')
    || el.textContent || el.title || (el.labels ? [...el.labels].map(l => l.textContent).join('') : '') || el.placeholder || '').trim();
  for (const el of document.querySelectorAll('button,a[href],[role=button],[role=switch],[role=radio],input,select,textarea,[contenteditable=true]'))
    if (vis(el) && el.type !== 'hidden' && el.type !== 'file' && !name(el)) out.push('control without an accessible name: ' + desc(el));
  for (const el of document.querySelectorAll('img')) if (vis(el) && !el.hasAttribute('alt')) out.push('image without alt: ' + desc(el));
  const rgba = c => { const m = c.match(/[\d.]+/g).map(Number); return c.startsWith('color(') ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; const [r, g, b] = rgba(c); return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; if (rgba(s.backgroundColor)[3] > .9) return s.backgroundColor; } return getComputedStyle(document.body).backgroundColor; };
  const seen = new Set(), walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    if (!walker.currentNode.textContent.trim() || !el || seen.has(el) || !vis(el)) continue;
    seen.add(el);
    const s = getComputedStyle(el), bg = bgOf(el);
    if (!bg || +s.opacity < 1 || rgba(s.color)[3] < .9) continue;
    const size = parseFloat(s.fontSize), need = (size >= 24 || (+s.fontWeight >= 700 && size >= 18.66)) ? 3 : 4.5, r = ratio(s.color, bg);
    if (r < need) out.push(`contrast ${r.toFixed(2)} < ${need}: ${desc(el)} "${walker.currentNode.textContent.trim().slice(0, 20)}"`);
  }
  const probe = document.body.appendChild(document.createElement('i'));
  for (const el of document.querySelectorAll('.primary,.btn-primary,.new-banner')) {
    if (!vis(el)) continue;
    for (const c of ['var(--accent)', 'color-mix(in srgb, var(--accent) 75%, var(--accent-2))']) {
      probe.style.color = c;
      const r = ratio(getComputedStyle(el).color, getComputedStyle(probe).color);
      if (r < 4.5) out.push(`primary button contrast ${r.toFixed(2)} < 4.5: ${desc(el)}`);
    }
  }
  probe.remove();
  return out;
}

const ctx = { failures: [], checked: 0 };

module.exports = { path, INDEX, ROUTES, VIEWPORTS, LANGS, THEMES, a11yAudit, ctx };
