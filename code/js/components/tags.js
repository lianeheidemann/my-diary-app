/* Tags (names, counts, chips, creating one) and the view preferences of the page lists (#view). */
/* ---- Tags ---- */
/** Displayed tag name: the one typed by the user or, for samples, the translated text. */
const tagName = tag => tag.name || (tag.nameKey ? t(tag.nameKey) : '');
/** "1 page" / "3 pages". */
const pageCount = n => (n === 1 ? t('tags.countOne') : tf('tags.countMany', { n }));
/** Tag chips linking to each tag's list (ids not found among `tags` are skipped). */
function tagLinks(ids, tags) {
  const byId = Object.fromEntries(tags.map(x => [x.id, x]));
  const chips = ids.filter(id => byId[id]).map(id => `<a class="chip" href="#tags/${encodeURIComponent(id)}">${I('tag')}${esc(tagName(byId[id]))}</a>`);
  return chips.length ? `<div class="tag-row page-tags">${chips.join('')}</div>` : '';
}
/** Asks for a tag name and creates it. Returns the new tag, or null (cancelled or name already used). */
async function createTagFlow() {
  const name = await promptDialog({ label: t('tags.name'), confirmLabel: t('tags.create') });
  if (!name) return null;
  const tags = await store.listTags();
  if (tags.some(x => tagName(x).toLocaleLowerCase() === name.toLocaleLowerCase())) { toast(t('tags.exists')); return null; }
  const tag = await store.saveTag({ name });
  toast(t('tags.created'));
  return tag;
}

/* ---- View preferences (#view) ---- */
/** mode: 'list' | 'grid' | 'timeline' (older saves may hold 'book'/'calendar': treated as list); sort: 'newest' | 'oldest'; tag: tag id or '' (all). */
const VIEW_DEFAULT = { mode: 'list', sort: 'newest', tag: '' };
const VIEW_ROUTES = { list: '#pages', grid: '#pages', timeline: '#pages' };
async function viewSettings() { return { ...VIEW_DEFAULT, ...(await store.getSetting('view', {})) }; }
async function saveViewSettings(changes) { await store.setSetting('view', { ...(await viewSettings()), ...changes }); }
