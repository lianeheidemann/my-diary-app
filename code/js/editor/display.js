/* Display-only wrappers of the editor and the page views: photo captions, voice players and the colors of
   highlight boxes chosen on the wheel (never saved; the sanitizer drops or unwraps them). */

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

/** Colors chosen on the wheel: CSS cannot read them from the attribute, so they go into --box-custom (boxes),
    --hl-custom / --tc-custom (highlighter / text color), inline styles the sanitizer never keeps.
    A box joins the one above it only when both have the same color. */
function richBoxColors(root) {
  root.querySelectorAll('span[data-hl^="#"], span[data-color^="#"]').forEach(s => {   // highlighter / text color from the wheel
    if (RICH_BOX_COLOR.test(s.dataset.hl || '')) s.style.setProperty('--hl-custom', s.dataset.hl);
    if (RICH_BOX_COLOR.test(s.dataset.color || '')) s.style.setProperty('--tc-custom', s.dataset.color);
  });
  root.querySelectorAll('[data-box="custom"]').forEach(b => {
    const c = b.getAttribute('data-box-color') || '';
    if (RICH_BOX_COLOR.test(c)) b.style.setProperty('--box-custom', c);
    const prev = b.previousElementSibling;
    if (prev && prev.getAttribute('data-box') === 'custom' && prev.getAttribute('data-box-color') === c) b.setAttribute('data-box-join', '');
    else b.removeAttribute('data-box-join');
  });
}
