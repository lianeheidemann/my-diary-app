/* Screen #calendar — a month with the days that have entries marked.
   #calendar/YYYY-MM opens a month; #calendar/YYYY-MM-DD also lists the entries of that day.
   Without a parameter it opens the current month. */
pages.calendar = {
  title: 'cal.title',
  sub: 'cal.sub',

  /** Parses the route parameter: { month: Date (1st of the month), day: Date | null }. */
  parse(param) {
    const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(param || '');
    if (m && +m[2] >= 1 && +m[2] <= 12) {
      const month = D(+m[1], +m[2], 1);
      const day = m[3] && +m[3] >= 1 && +m[3] <= daysInMonth(month) ? D(+m[1], +m[2], +m[3]) : null;
      return { month, day };
    }
    return { month: firstOfMonth(today()), day: null };
  },

  async body(param) {
    const { month, day } = pages.calendar.parse(param);
    const now = today();
    const entries = await store.listEntries();
    const byDate = {};
    entries.forEach(e => { (byDate[e.date] = byDate[e.date] || []).push(e); });
    const ym = d => isoDate(d).slice(0, 7);
    const offset = mondayOffset(month);
    const days = daysInMonth(month);
    const cells = Math.ceil((offset + days) / 7) * 7;   // 5 or 6 weeks
    const heads = weekdayHeads().map(w => `<span class="wd">${w}</span>`).join('');
    const grid = Array.from({ length: cells }, (_, i) => {
      const n = i - offset + 1;
      if (n < 1 || n > days) return '<span class="blank"></span>';
      const d = D(month.getFullYear(), month.getMonth() + 1, n);
      const count = (byDate[isoDate(d)] || []).length;
      const cls = ['day', sameDay(d, now) && 'today', count && 'has-entry', day && sameDay(d, day) && 'selected'].filter(Boolean).join(' ');
      const label = dateLong(d) + (count ? ' · ' + entryCount(count) : '');
      return `<a class="${cls}" href="#calendar/${isoDate(d)}" aria-label="${label}"${day && sameDay(d, day) ? ' aria-current="date"' : ''}>${n}</a>`;
    }).join('');
    const monthCount = entries.filter(e => e.date.startsWith(ym(month))).length;
    const isCurrent = ym(month) === ym(now);
    const list = day
      ? `<section class="calendar-day"><div class="section-head"><h2>${cap(fmt(day, { weekday: 'long' }))} · ${dateLong(day)}</h2></div>
          ${entryList(byDate[isoDate(day)] || [], { title: 'cal.noEntries', hint: 'cal.noEntriesHint' })}</section>`
      : `<p class="muted calendar-hint">${t('cal.pickDay')}</p>`;
    return `<div class="panel">
      <div class="calendar-head">
        <a class="icon-btn" href="#calendar/${ym(addMonths(month, -1))}" data-replace aria-label="${t('cal.prev')}">${I('backarrow')}</a>
        <div class="calendar-title"><div class="calendar-month">${monthTitle(month)}</div><div class="calendar-count">${entryCount(monthCount)}</div></div>
        <a class="icon-btn" href="#calendar/${ym(addMonths(month, 1))}" data-replace aria-label="${t('cal.next')}">${I('next')}</a>
      </div>
      <div class="calendar-grid">${heads}${grid}</div>
      ${isCurrent ? '' : `<div class="calendar-foot"><a class="chip" href="#calendar" data-replace>${t('cal.today')}</a></div>`}
    </div>${list}`;
  },

  mount() {
    // Month and day changes replace the history entry, so Back leaves the calendar.
    document.querySelectorAll('.calendar-grid .day, [data-replace]').forEach(a => a.addEventListener('click', ev => {
      ev.preventDefault();
      location.replace(a.getAttribute('href'));
    }));
  },
};
