/* #new: the tags in the date line, like a notes app's categories: a small "Tags ▾" button that shows the chosen
   tags and opens the chips under the line; "+ New tag" creates one and selects it. */
Object.assign(pages.new, {
  /** HTML of the button (for the date line) and of the folded chips (under it); `chosen` is a Set of tag ids. */
  tagsLineHtml(tags, chosen) {
    const chip = tag => `<button class="chip${chosen.has(tag.id) ? ' selected' : ''}" type="button" data-tag="${esc(tag.id)}" aria-pressed="${chosen.has(tag.id)}">${esc(tagName(tag))}</button>`;
    return {
      button: `<button class="sheet-tags-btn" id="f-tags-btn" type="button" aria-expanded="false" aria-controls="f-tags-panel" title="${t('new.tags')}">${I('tag')}<span id="f-tags-name"></span>${I('chev')}</button>`,
      panel: `<div class="sheet-tags-panel" id="f-tags-panel" hidden><span class="visually-hidden" id="f-tags-label">${t('new.tags')}</span>
          <div class="tag-picker" id="f-tags" role="group" aria-labelledby="f-tags-label">${tags.map(chip).join('')}<button class="chip chip-add" id="tag-add" type="button">${t('tags.new')}</button></div></div>`,
    };
  },

  /** Wires the button and the chips; `onChange` runs when the choice changes. */
  mountTagsLine(onChange) {
    const btn = document.getElementById('f-tags-btn');
    const panel = document.getElementById('f-tags-panel');
    const picker = document.getElementById('f-tags');
    const name = document.getElementById('f-tags-name');
    const showName = () => {
      const on = [...picker.querySelectorAll('[data-tag].selected')].map(b => b.textContent);
      name.textContent = on.length ? on.join(', ') : t('new.tags');
    };
    btn.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      btn.setAttribute('aria-expanded', !panel.hidden);
    });
    const toggle = b => { const on = !b.classList.contains('selected'); b.classList.toggle('selected', on); b.setAttribute('aria-pressed', on); };
    picker.addEventListener('click', ev => { const b = ev.target.closest('[data-tag]'); if (b) { toggle(b); showName(); onChange(); } });
    document.getElementById('tag-add').addEventListener('click', async () => {
      const tag = await createTagFlow();
      if (!tag) return;
      document.getElementById('tag-add').insertAdjacentHTML('beforebegin',
        `<button class="chip selected" type="button" data-tag="${esc(tag.id)}" aria-pressed="true">${esc(tagName(tag))}</button>`);
      showName();
      onChange();
    });
    showName();
  },
});
