/* Screen #new (create) and #new/<id> (edit). Saves by itself while you write (autosave) and on Save, then goes back.
   Parts in other files (pages/new/): the date line (date-line.js), tags (tags-line.js), photos and voice (media.js),
   autosave and Save (autosave.js), the background picker (background.js) and its colors (bg-colors.js); voice
   recording itself is js/voice.js and inserting at the cursor js/editor/insert.js. */
pages.new = {
  title: id => (id ? 'edit.title' : 'new.title'),
  sub: '',
  nav: id => (id ? 'pages' : 'diary'),   // editing a page belongs to Pages; a new page to the Diary
  back: id => (id ? '#page/' + encodeURIComponent(id) : '#home'),
  actions: () => `<button class="primary" id="save" type="button">${t('action.save')}</button>`,

  async body(id) {
    const e = id ? await store.getPage(id) : null;
    const editing = !!e;
    // When editing a sample, the translated text becomes the user's text.
    const title = e ? (e.title || (e.titleKey ? t(e.titleKey) : '')) : '';
    const body = e ? pageHtml(e) : '';
    const date = e ? e.date : isoDate(today());
    // Gallery and camera photo: a <label> that opens a hidden <input type="file">.
    const photo = (label, content, inputId, capture) => `<label class="attach" for="${inputId}" role="button" aria-label="${t(label)}" title="${t(label)}">${content}</label>
      <input id="${inputId}" class="visually-hidden" type="file" accept="image/*"${capture ? ' capture="environment"' : ' multiple'}>`;
    const images = e ? e.images : [];
    const tags = await store.listTags();
    await richLoadToolOrder();                          // the user's order of the toolbar tools
    const chosen = new Set(e ? e.tags : []);
    const bg = e ? e.background : '';
    const tagsLine = pages.new.tagsLineHtml(tags, chosen);
    // The page is a sheet filling the screen (sheetHtml): the background stays still and the date, title and text
    // scroll over it. The toolbar follows the text and sticks to the bottom of the sheet; its Text size and Background
    // tools open their panels under it (editor/panels.js). Photos and voice come after it in a card.
    const sizeField = `<div class="field"><label for="f-size">${t('new.size')}</label>
          <select id="f-size" class="input size-select"><option value="">${tf('size.default', { n: currentTextSize() })}</option>${FONT_SIZES.map(n => `<option value="${n}"${e && e.fontSize === n ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`;
    const head = `<div class="sheet-head field-head">
          ${pages.new.dateLineHtml(date)}
          <div class="sheet-head-end">${tagsLine.button}${richHistory()}</div></div>
        ${tagsLine.panel}
        <p class="visually-hidden" id="f-autosave" role="status"></p>
        <input id="f-title" class="sheet-title" maxlength="200" value="${esc(title)}" placeholder="${t('new.titlePlaceholderShort')}" aria-label="${t('new.titleLabel')}">
        <span class="visually-hidden" id="f-body-label">${t('new.body')}</span>
        <div id="f-body"${fontSizeAttr(e)} class="rich rich-editor" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="f-body-label" data-placeholder="${t('new.placeholder')}">${body}</div>
        <p class="field-error" id="f-error" role="alert" hidden>${t('new.emptyBody')}</p>
        ${richToolbar({ pageSize: sizeField, pageBg: pages.new.bgFieldHtml(bg, e) })}`;
    const extras = `<div class="sheet-extras form-stack">
        <div class="photo-grid" id="f-photos"></div>
        ${voiceBarHtml()}
        <div class="attach-row">${photo('attach.image', I('image'), 'pick-image', false)}${photo('attach.camera', I('camera'), 'pick-camera', true)}${voiceButtonHtml()}</div></div>`;
    return `<form class="sheet-form" id="page-form" data-id="${editing ? esc(e.id) : ''}" data-images="${esc(JSON.stringify(images))}" novalidate>
      ${sheetHtml({ cls: 'editor ' + noteBgClass(bg), attrs: `${noteBgAttr(bg)}${noteColorAttr(e)} id="f-editor" data-bg="${esc(bg)}"`, inner: head + extras })}
    </form>`;
  },

  mount() {
    const form = document.getElementById('page-form');
    const text = document.getElementById('f-body');
    const error = document.getElementById('f-error');
    // Autosave (pages/new/autosave.js) is wired last; `changed` asks it for a save.
    let schedule = () => {};
    const changed = () => schedule();
    mountRichEditor(text, document.querySelector('#page-form .toolbar'), () => { error.hidden = true; changed(); }, form.querySelector('.tool-history'));
    // Photos and voice recordings: see pages/new/media.js.
    const media = pages.new.mountMedia({ text, error, schedule: changed });

    // Text size: live preview in the editor.
    const sizeSelect = document.getElementById('f-size');
    sizeSelect.addEventListener('change', () => {
      if (sizeSelect.value) text.dataset.size = sizeSelect.value; else delete text.dataset.size;
    });

    // Background: see pages/new/background.js.
    pages.new.mountBg(changed);
    pages.new.mountDateLine();

    // Tags: in the date line, see pages/new/tags-line.js.
    pages.new.mountTagsLine(changed);

    schedule = pages.new.mountAutosave({ form, text, error, media });
  },
};
