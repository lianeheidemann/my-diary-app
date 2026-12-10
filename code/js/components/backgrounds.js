/* Page backgrounds (page.background: '' | preset | 'img:<imageId>'): names, CSS classes, the chosen colors and
   image backgrounds loaded from the store. */
const NOTE_BACKGROUNDS = ['rose', 'peach', 'lemon', 'mint', 'sky', 'lavender', 'lined', 'dots', 'sunset', 'night', 'ocean', 'petals', 'roses', 'garden', 'coffee'];
/** Name of a background, as shown to the user. */
const bgName = bg => t(!bg ? 'bg.none' : bg.startsWith('img:') ? 'bg.image' : NOTE_BACKGROUNDS.includes(bg) ? 'bg.' + bg : 'bg.none');
/** CSS classes for a background ('' for none). */
const noteBgClass = bg => (!bg ? '' : bg.startsWith('img:') ? 'nb nb-image' : NOTE_BACKGROUNDS.includes(bg) ? 'nb nb-' + bg : '');

/** Extra attribute marking an image background, loaded afterwards by hydrateNoteBackgrounds. */
const noteBgAttr = bg => (bg && bg.startsWith('img:') ? ` data-bg-img="${esc(bg.slice(4))}"` : '');
/** Attributes for the colors chosen for a page's background (bgTone: the drawing, bgPaper: the paper):
    data-tone / data-paper plus the CSS variables they use (styles/backgrounds.css). '' without a background. */
function noteColorAttr(e) {
  if (!e || !e.background) return '';
  const tone = HEX_COLOR.test(e.bgTone || '') ? e.bgTone : '', paper = HEX_COLOR.test(e.bgPaper || '') ? e.bgPaper : '';
  const vars = [tone && `--nb-tone:${tone}`, paper && `--nb-paper:${paper}`].filter(Boolean).join(';');
  return (tone ? ` data-tone="${tone}"` : '') + (paper ? ` data-paper="${paper}"` : '') + (vars ? ` style="${vars}"` : '');
}
/** The same on an element already on screen ('' removes a color). */
function setNoteColors(el, tone, paper) {
  [['tone', tone], ['paper', paper]].forEach(([k, v]) => {
    if (HEX_COLOR.test(v || '')) { el.dataset[k] = v; el.style.setProperty('--nb-' + k, v); }
    else { delete el.dataset[k]; el.style.removeProperty('--nb-' + k); }
  });
}
/** Puts the stored images into the elements that use an image background. */
async function hydrateNoteBackgrounds(root) {
  for (const el of root.querySelectorAll('[data-bg-img]')) {
    const url = await store.getImage(el.dataset.bgImg);
    if (url) el.style.setProperty('--nb-img', `url("${url}")`);
  }
}
