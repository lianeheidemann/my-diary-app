/* #new: the date line at the top of the sheet, as in a notes app: the date as short text with a pencil. A transparent
   date input covers it, so a tap opens the system date picker; the text follows the chosen date. */
Object.assign(pages.new, {
  /** The date as the line shows it (e.g. "Dec 10, 2026"). */
  dateLineText: iso => dateMed(fromIso(iso)),

  /** HTML of the date line for the ISO date `date`. */
  dateLineHtml(date) {
    return `<label class="sheet-date" title="${t('new.changeDate')}"><span id="f-date-text">${esc(pages.new.dateLineText(date))}</span>${I('pencil')}<input id="f-date" class="sheet-date-input" type="date" value="${date}" required aria-label="${t('new.date')}"></label>`;
  },

  /** Keeps the text in step with the input. */
  mountDateLine() {
    const input = document.getElementById('f-date');
    const text = document.getElementById('f-date-text');
    const show = () => { if (input.value) text.textContent = pages.new.dateLineText(input.value); };
    input.addEventListener('input', show);
    input.addEventListener('change', show);
  },
});
