/* Photos: resizing a chosen photo, the thumbnail grid, the full-screen view and the photos placed in a page's text. */
/* ---- Photos ---- */
const MAX_PHOTOS = 10;
const PHOTO_MAX_SIDE = 1600;     // px of the longest side after resizing
const PHOTO_QUALITY = 0.85;      // JPEG

/** Shrinks a chosen photo (File) to at most PHOTO_MAX_SIDE and returns a JPEG data URL. */
function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', PHOTO_QUALITY));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('invalid image')); };
    img.src = url;
  });
}

/** Thumbnail grid (images are loaded afterwards by hydratePhotos). */
function photoGrid(ids, { removable = false } = {}) {
  return ids.map(id => `<div class="photo">
    <button class="photo-open" type="button" data-photo="${esc(id)}" aria-label="${t('photo.open')}"><img alt="" data-img="${esc(id)}"></button>
    ${removable ? `<button class="photo-remove" type="button" data-remove="${esc(id)}" aria-label="${t('photo.remove')}">✕</button>` : ''}
  </div>`).join('');
}

/** Loads the photos from the store into the thumbnails and wires up tap-to-enlarge. */
async function hydratePhotos(root) {
  for (const img of root.querySelectorAll('img[data-img]')) {
    const url = await store.getImage(img.dataset.img);
    if (url) img.src = url; else img.closest('.photo')?.classList.add('photo-missing');
  }
  root.querySelectorAll('[data-photo]').forEach(b => b.addEventListener('click', () => openLightbox(b.querySelector('img')?.src)));
}

/** Shows a photo full screen; a tap or Escape closes it. */
function openLightbox(src) {
  if (!src) return;
  const view = document.createElement('div');
  view.className = 'lightbox';
  view.setAttribute('role', 'dialog');
  view.setAttribute('aria-label', t('photo.open'));
  view.innerHTML = `<img alt="" src="${src}"><button class="icon-btn lightbox-close" type="button" aria-label="${t('photo.close')}">✕</button>`;
  const close = () => { view.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = ev => { if (ev.key === 'Escape') close(); };
  view.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  document.body.appendChild(view);
}

/** Loads the photos placed in a page's text (img[data-img] inside `root`) from the store.
    zoom: a tap opens the photo full screen (not in the editor). */
async function hydrateRichImages(root, { zoom = true } = {}) {
  richBoxColors(root);
  for (const img of root.querySelectorAll('img[data-img]')) {
    if (!img.getAttribute('src')) {
      const url = await store.getImage(img.dataset.img);
      if (url) img.src = url; else img.classList.add('rich-img-missing');
    }
    richCaption(img);
    if (zoom && !img.dataset.zoom) { img.dataset.zoom = '1'; img.addEventListener('click', () => openLightbox(img.src)); }
  }
  for (const audio of root.querySelectorAll('audio[data-audio]')) {      // voice recordings: same store as the photos
    if (!audio.getAttribute('src')) {
      const url = await store.getImage(audio.dataset.audio);
      if (url) audio.src = url;
    }
    richVoice(audio);
  }
}

/** Number of photos of a page: attachments plus the ones in the text. */
const pagePhotoCount = e => (e.images ? e.images.length : 0) + (e.body ? (String(e.body).match(/data-img="/g) || []).length : 0);
