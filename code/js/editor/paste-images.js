/* Pasting photos: an image from the keyboard's clipboard (Android: window.onAndroidPastedImage), a paste event that
   carries image files (Ctrl+V) or the Paste button. The editor doesn't store photos: it fires `rich-paste-images`
   on the text with the images (Blobs) and the screen adds them like gallery photos.
   Adds to `ed`: pasteImages, readClipboardImage. */

const richImageFiles = list => [...(list || [])].filter(f => f && /^image\//.test(f.type));
const richDataUrlBlob = async url => (url ? (await fetch(url)).blob() : null);

function richInstallPasteImages(ed) {
  const { el } = ed;

  ed.pasteImages = blobs => {
    if (blobs.length) el.dispatchEvent(new CustomEvent('rich-paste-images', { detail: blobs }));
  };

  /** The clipboard's image as a Blob, or null (Android bridge, else the browser's clipboard). */
  ed.readClipboardImage = async () => {
    if (richAndroid('readClipboardImage')) return richDataUrlBlob(AndroidApp.readClipboardImage());
    try {
      for (const item of await navigator.clipboard.read()) {
        const type = item.types.find(x => x.startsWith('image/'));
        if (type) return await item.getType(type);
      }
    } catch (e) { /* no permission or no image */ }
    return null;
  };

  // Installed before links.js: a paste with images doesn't also paste text.
  el.addEventListener('paste', ev => {
    const files = richImageFiles((ev.clipboardData || {}).files);
    if (!files.length) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    ed.pasteImages(files);
  });

  window.onAndroidPastedImage = async () => {
    if (!el.isConnected || !richAndroid('takePastedImage')) return;
    const blob = await richDataUrlBlob(AndroidApp.takePastedImage());
    if (blob) ed.pasteImages([blob]);
  };
}
