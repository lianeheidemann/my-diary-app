/* Tela #calendario — mês atual (navegação entre meses: etapa 11). */
pages.calendario = {
  title: 'cal.title',
  sub: 'cal.sub',
  body: () => {
    const now = today();
    const month = firstOfMonth(now);
    const offset = mondayOffset(month);
    const days = daysInMonth(month);
    const cells = Math.ceil((offset + days) / 7) * 7;   // 5 ou 6 semanas
    const heads = weekdayHeads().map(w => `<span>${w}</span>`).join('');
    const grid = Array.from({ length: cells }, (_, i) => {
      const n = i - offset + 1;
      if (n < 1 || n > days) return '<span></span>';
      return `<span class="${n === now.getDate() ? 'today' : ''}">${n}</span>`;
    }).join('');
    return `<div class="panel">
      <div class="calendar-head">
        <button class="icon-btn" type="button" aria-label="${t('cal.prev')}">${I('backarrow')}</button>
        <div class="calendar-month">${monthTitle(month)}</div>
        <button class="icon-btn" type="button" aria-label="${t('cal.next')}">${I('next')}</button>
      </div>
      <div class="calendar-grid">${heads}${grid}</div>
    </div>`;
  },
};
