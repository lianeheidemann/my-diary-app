/* #new: photos and voice recordings in the page. The gallery and camera buttons and pasted images (rich-paste-images)
   insert a photo at the cursor; older pages may have photos attached below the text, which stay and can be removed;
   "Stop and insert" puts a voice recording at the cursor (stored like a photo, referenced by audio[data-audio]). */
Object.assign(pages.new, {
  /** Wires the photo and voice buttons; `schedule` asks for an autosave. Returns what autosave and leaving need:
      the attached photos, the ids saved while editing (deleted on save if removed) and the voice recorder's stop. */
  mountMedia({ text, error, schedule }) {
    const form = document.getElementById('page-form');
    hydrateRichImages(text, { zoom: false });
    const inserted = [];                                // photos saved while editing (deleted on save if removed)
    const insertAtCaret = richCaretInserter(text);
    const insertPhoto = (id, url) => {
      const img = document.createElement('img'); img.dataset.img = id; img.src = url; img.alt = '';
      insertAtCaret(img);
    };

    // Older pages may have photos attached below the text (ids in the store); they stay, can be removed.
    let images = JSON.parse(form.dataset.images || '[]');
    const grid = document.getElementById('f-photos');
    const showPhotos = () => {
      grid.innerHTML = photoGrid(images, { removable: true });
      hydratePhotos(grid);
      grid.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
        images = images.filter(x => x !== b.dataset.remove);
        showPhotos();
        schedule();
      }));
    };
    /** Resizes, stores and inserts photos (Files or Blobs) at the cursor: the gallery, the camera and pasted images. */
    const addPhotos = async files => {
      for (const file of files) {
        if (images.length + text.querySelectorAll('img[data-img]').length >= MAX_PHOTOS) { toast(tf('photo.limit', { max: MAX_PHOTOS })); break; }
        try {
          const url = await resizeImage(file);
          const id = await store.saveImage(url);
          inserted.push(id);
          insertPhoto(id, url);
          error.hidden = true;
        } catch (err) {
          toast(t('photo.failed'));
        }
      }
      showPhotos();
      schedule();
    };
    ['pick-image', 'pick-camera'].forEach(id => {
      const input = document.getElementById(id);
      input.addEventListener('change', () => { const files = [...(input.files || [])]; input.value = ''; addPhotos(files); });
    });
    text.addEventListener('rich-paste-images', ev => addPhotos(ev.detail));
    showPhotos();

    // Voice recording: "Stop and insert" puts the player at the cursor. The audio is stored like a photo
    // (store.saveImage) and referenced by audio[data-audio] in the text.
    const stopVoice = mountVoiceRecorder(async dataUrl => {
      const id = await store.saveImage(dataUrl);
      inserted.push(id);
      const audio = document.createElement('audio'); audio.dataset.audio = id;
      insertAtCaret(audio);
      await hydrateRichImages(text, { zoom: false });
      error.hidden = true;
      schedule();
    });

    return { images: () => images, inserted, stopVoice };
  },
});
