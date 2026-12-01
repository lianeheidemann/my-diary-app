/* Screen #search — results by title, text and tag while typing.
   #search/<words> opens with those words (the address follows what is typed). */
pages.search = {
  title: 'search.title',
  sub: 'search.sub',
  actions: () => headerButtons.theme(),

  body: q => `<div class="search-box field-ico">${I('search')}
      <input id="q" class="input" type="search" enterkeyhint="search" autocomplete="off" value="${esc(q || '')}" placeholder="${t('search.placeholder')}" aria-label="${t('search.title')}">
    </div>
    <div id="search-results" aria-live="polite"></div>`,

  /** Lowercase without accents: "Inspiração" matches "inspiracao". */
  fold: s => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase(),

  /** Entries that contain every word, newest first, each with a snippet of where it matched. */
  find(query, entries, tags) {
    const fold = pages.search.fold;
    const words = fold(query).split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    const names = Object.fromEntries(tags.map(x => [x.id, tagName(x)]));
    return entries.map(e => {
      const text = entryText(e).replace(/\s+/g, ' ');
      const hay = fold([entryTitle(e), text, ...e.tags.map(id => names[id] || '')].join(' \n '));
      if (!words.every(w => hay.includes(w))) return null;
      // snippet: the text around the first word found in it (folding keeps the length for these scripts)
      const at = fold(text).indexOf(words[0]);
      let snippet = '';
      if (at >= 0) {
        const from = Math.max(0, at - 12);
        snippet = (from ? '…' : '') + esc(text.slice(from, at)) + '<mark>' + esc(text.slice(at, at + words[0].length)) + '</mark>' + esc(text.slice(at + words[0].length, at + 120));
      }
      if (!snippet) {   // matched only by tag (or title): show the tags that matched
        const hits = e.tags.map(id => names[id]).filter(n => n && words.some(w => fold(n).includes(w)));
        if (hits.length) snippet = hits.map(n => `<mark>${esc(n)}</mark>`).join(' ');
      }
      return { e, snippet };
    }).filter(Boolean);
  },

  async mount() {
    const input = document.getElementById('q');
    const out = document.getElementById('search-results');
    const [entries, tags] = await Promise.all([store.listEntries(), store.listTags()]);
    const run = () => {
      const q = input.value;
      // keep the words in the address without a new render (replaceState does not fire hashchange)
      history.replaceState(null, '', q.trim() ? '#search/' + encodeURIComponent(q.trim()) : '#search');
      const found = pages.search.find(q, entries, tags);
      if (!found) { out.innerHTML = `<p class="muted">${t('search.hint')}</p>`; return; }
      if (!found.length) {
        out.innerHTML = `<div class="panel simple-empty"><div class="empty-icon">${I('search')}</div><h2>${t('search.none')}</h2><p>${t('search.noneHint')}</p></div>`;
        return;
      }
      out.innerHTML = `<p class="search-count">${found.length === 1 ? t('search.countOne') : tf('search.countMany', { n: found.length })}</p>
        <div class="entries">${found.map(({ e, snippet }) => entryCard(e, snippet ? `<span class="search-snippet">${snippet}</span>` : '')).join('')}</div>`;
      bindEntryCards(out);
    };
    input.addEventListener('input', run);
    input.addEventListener('keydown', ev => { if (ev.key === 'Enter') input.blur(); });   // closes the phone keyboard
    run();
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  },
};
