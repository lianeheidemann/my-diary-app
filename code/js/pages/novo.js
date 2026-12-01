/* Tela #novo (criar) e #novo/<id> (editar). Salva no store e volta. */
pages.novo = {
  title: id => (id ? 'edit.title' : 'new.title'),
  sub: '',
  nav: 'diario',
  back: id => (id ? '#registro/' + encodeURIComponent(id) : '#inicio'),
  actions: () => `<button class="primary" id="save" type="button">${t('action.save')}</button>`,

  async body(id) {
    const e = id ? await store.getEntry(id) : null;
    const editing = !!e;
    // Ao editar um exemplo, o texto traduzido vira o texto da pessoa.
    const title = e ? (e.title || (e.titleKey ? t(e.titleKey) : '')) : '';
    const body = e ? entryBody(e) : '';
    const date = e ? e.date : isoDate(today());
    const tool = (label, content, cls = '') => `<button class="tool ${cls}" type="button" aria-label="${t(label)}">${content}</button>`;
    const attach = (label, content) => `<button class="attach" type="button" aria-label="${t(label)}">${content}</button>`;
    // Foto da galeria e da câmera: <label> que abre um <input type="file"> escondido.
    const photo = (label, content, inputId, capture) => `<label class="attach" for="${inputId}" role="button" aria-label="${t(label)}" title="${t(label)}">${content}</label>
      <input id="${inputId}" class="visually-hidden" type="file" accept="image/*"${capture ? ' capture="environment"' : ' multiple'}>`;
    const images = e ? e.images : [];
    return `<div class="panel card-pad"><form class="form-stack" id="entry-form" data-id="${editing ? esc(e.id) : ''}" data-images="${esc(JSON.stringify(images))}" novalidate>
      ${editing ? `<p class="muted form-note">${t('edit.note')}</p>` : ''}
      <div class="field"><label for="f-data">${t('new.date')}</label>
        <div class="field-ico">${I('calendar')}<input id="f-data" class="input" type="date" value="${date}" required></div></div>
      <div class="field"><label for="f-titulo">${t('new.titleLabel')} <span class="muted">${t('new.optional')}</span></label>
        <input id="f-titulo" class="input" maxlength="200" value="${esc(title)}" placeholder="${t('new.titlePlaceholder')}"></div>
      <div class="field"><label for="f-texto">${t('new.body')}</label>
        <div class="toolbar">${tool('tool.bold', 'B')}${tool('tool.italic', '<i>I</i>')}${tool('tool.underline', '<u>U</u>')}${tool('tool.strike', '<s>S</s>')}${tool('tool.color', 'A', 'tool-a')}${tool('tool.highlight', I('marker'))}${tool('tool.formula', 'π')}${tool('action.more', I('dots'))}</div>
        <div class="editor"><textarea id="f-texto" placeholder="${t('new.placeholder')}">${esc(body)}</textarea></div>
        <p class="field-error" id="f-erro" role="alert" hidden>${t('new.emptyBody')}</p></div>
      <div class="photo-grid" id="f-fotos"></div>
      <div class="attach-row">${photo('attach.image', I('image'), 'pick-image', false)}${photo('attach.camera', I('camera'), 'pick-camera', true)}${attach('attach.checklist', I('checkbox'))}${attach('attach.list', I('list'))}${attach('attach.size', 'Aa')}${attach('attach.link', I('link'))}${attach('attach.audio', I('mic'))}</div>
    </form></div>`;
  },

  mount() {
    const form = document.getElementById('entry-form');
    const text = document.getElementById('f-texto');
    const error = document.getElementById('f-erro');
    text.addEventListener('input', () => { error.hidden = true; });

    // Fotos do registro (ids no store). Novas fotos são reduzidas e guardadas na hora.
    let images = JSON.parse(form.dataset.images || '[]');
    const grid = document.getElementById('f-fotos');
    const showPhotos = () => {
      grid.innerHTML = photoGrid(images, { removable: true });
      hydratePhotos(grid);
      grid.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
        images = images.filter(x => x !== b.dataset.remove);
        showPhotos();
      }));
    };
    const addFiles = async input => {
      const files = [...(input.files || [])];
      input.value = '';
      for (const file of files) {
        if (images.length >= MAX_PHOTOS) { toast(tf('photo.limit', { max: MAX_PHOTOS })); break; }
        try {
          images.push(await store.saveImage(await resizeImage(file)));
          error.hidden = true;
        } catch (err) {
          toast(t('photo.failed'));
        }
      }
      showPhotos();
    };
    ['pick-image', 'pick-camera'].forEach(id => {
      const input = document.getElementById(id);
      input.addEventListener('change', () => addFiles(input));
    });
    showPhotos();

    const save = async () => {
      const body = text.value.trim();
      if (!body && !images.length) { error.hidden = false; text.focus(); return; }
      const saved = await store.saveEntry({
        ...(form.dataset.id ? { id: form.dataset.id } : {}),
        date: document.getElementById('f-data').value || isoDate(today()),
        title: document.getElementById('f-titulo').value.trim(),
        body,
        images,
        titleKey: undefined,
        bodyKey: undefined,
      });
      toast(t('new.saved'));
      location.hash = form.dataset.id ? '#registro/' + encodeURIComponent(saved.id) : '#inicio';
    };
    document.getElementById('save').addEventListener('click', save);
    form.addEventListener('submit', ev => { ev.preventDefault(); save(); });
  },
};
