/* Pages in lists: text size attribute, title, the page card, the list (or its empty state) and the favorite star;
   also the star of a header (page view and Diary). */
/* ---- Page text size (page.fontSize: 7–20 px, or null for the default chosen in Settings) ---- */
const FONT_SIZES = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const DEFAULT_FONT_SIZE = 14;   // until the user picks another one in Settings (see currentTextSize in app.js)
/** ` data-size="N"` for a page with a chosen size, '' otherwise. */
const fontSizeAttr = e => (e && FONT_SIZES.includes(e.fontSize) ? ` data-size="${e.fontSize}"` : '');

/* ---- Pages ---- */
/** Displayed title: the one typed by the user or, for samples, the translated text. */
const pageTitle = e => e.title || (e.titleKey ? t(e.titleKey) : '') || t('page.untitled');

/** Card for a store page (Home list, Pages, Favorites…). `extra`: optional HTML line under the date (e.g. a search snippet). */
function pageCard(e, extra = '') {
  const d = fromIso(e.date);
  return `<a class="page" href="#page/${encodeURIComponent(e.id)}" data-id="${esc(e.id)}">
    <div class="date-box">${dayNum(d)}<small>${monShort(d)}</small></div>
    <div class="page-info"><strong>${esc(pageTitle(e))}</strong><span>${wdShort(d)} · ${yearNum(d)}${pagePhotoCount(e) ? `<span class="page-photos" aria-label="${tf('photo.count', { n: pagePhotoCount(e) })}">${I('image')}${pagePhotoCount(e)}</span>` : ''}</span>${extra}</div>
    <button class="star${e.favorite ? ' on' : ''}" type="button" aria-label="${t('action.favorite')}" aria-pressed="${!!e.favorite}">${e.favorite ? '★' : '☆'}</button>
  </a>`;
}

/** Page list, or the empty state (text keys for the title and the hint). */
function pageList(list, empty = { title: 'list.empty', hint: 'list.emptyHint' }) {
  if (!list.length) {
    return `<div class="panel simple-empty"><div class="empty-icon">${I('book')}</div>
      <h2>${t(empty.title)}</h2><p>${t(empty.hint)}</p>
      <a class="btn-primary" href="#new">${I('plus')}${t('home.new')}</a></div>`;
  }
  return `<div class="pages">${list.map(e => pageCard(e)).join('')}</div>`;
}

/** Wires up the cards' star: toggles it and saves to the store. */
function bindPageCards(root) {
  root.querySelectorAll('.page .star').forEach(b => b.addEventListener('click', async ev => {
    ev.preventDefault();
    ev.stopPropagation();
    const on = !b.classList.contains('on');
    b.classList.toggle('on', on);
    b.textContent = on ? '★' : '☆';
    b.setAttribute('aria-pressed', on);
    const id = b.closest('.page')?.dataset.id;
    if (id) await store.savePage({ id, favorite: on });
    if (currentRoute().key === 'favorites') render();   // an unstarred page leaves the favorites list
  }));
}

/** The star of a header (page view, Diary): filled when the page is a favorite. Wire it with bindFavButton. */
function favButtonHtml(on) {
  const label = t(on ? 'page.unfavorite' : 'action.favorite');
  return `<button class="icon-btn fav-btn" id="fav" type="button" aria-pressed="${on}" aria-label="${label}" title="${label}">${I('star')}</button>`;
}

/** Wires the header star (#fav) to the page `id`: a tap toggles the favorite and fills or empties the star. */
function bindFavButton(id) {
  const b = document.getElementById('fav');
  b?.addEventListener('click', async () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.outerHTML = favButtonHtml(on);
    bindFavButton(id);
    await store.savePage({ id, favorite: on });
  });
}
