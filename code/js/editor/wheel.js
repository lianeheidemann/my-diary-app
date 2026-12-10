/* The color wheel of highlight boxes: a box in any color (data-box="custom" + data-box-color). The box row's last
   swatch turns the palette row into the picker: the wheel (hue = angle, saturation = distance from the center),
   brightness, a preview, Back and Apply. Adds to `ed`: startWheel (called by openPalette('wheel')). */

/** The color picker of highlight boxes: a wheel (hue = angle, saturation = distance from the center),
    brightness, a preview, Back and Apply (made to work by richInstallWheel). */
function richWheelHtml() {
  return `<div class="color-picker">
    <button class="swatch" type="button" data-wheel="back" aria-label="${t('color.back')}" title="${t('color.back')}">${I('backarrow')}</button>
    <div class="color-wheel" role="slider" tabindex="0" aria-label="${t('box.pick')}" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0"><span class="color-knob"></span></div>
    <div class="color-side">
      <label class="color-bright"><span>${t('color.brightness')}</span><input type="range" min="30" max="100" value="100" data-wheel="bright"></label>
      <span class="swatch swatch-wide color-preview" data-box="custom">${t('box.custom')}</span>
      <button class="btn-primary" type="button" data-wheel="apply">${t('color.apply')}</button>
    </div></div>`;
}
/* Color math of the picker: hue 0–360, saturation and value 0–1, colors as "#rrggbb". */
function richHsvToHex(h, s, v) {
  const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return '#' + [f(5), f(3), f(1)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}
function richHexToHsv(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: max ? d / max : 0, v: max };
}

function richInstallWheel(ed) {
  const el = ed.el;
  const palette = ed.toolbar.querySelector('.tool-palette');
  if (!palette) { ed.startWheel = () => {}; return; }
  let pick = { h: 0, s: 0, v: 1 };
  const showPick = () => {
    const wheel = palette.querySelector('.color-wheel');
    if (!wheel) return;
    const hex = richHsvToHex(pick.h, pick.s, pick.v), a = pick.h * Math.PI / 180;
    palette.querySelector('.color-picker').style.setProperty('--box-custom', hex);
    wheel.style.setProperty('--wheel-v', pick.v);
    wheel.style.setProperty('--knob-x', (50 + 50 * pick.s * Math.cos(a)) + '%');
    wheel.style.setProperty('--knob-y', (50 - 50 * pick.s * Math.sin(a)) + '%');
    wheel.setAttribute('aria-valuenow', Math.round(pick.h));
    wheel.setAttribute('aria-valuetext', hex);
    palette.querySelector('[data-wheel="bright"]').value = Math.round(pick.v * 100);
  };
  ed.startWheel = () => {
    const current = ed.nodeAtCaret()?.closest('[data-box="custom"]');
    const color = current && el.contains(current) ? current.dataset.boxColor : '';
    const start = RICH_BOX_COLOR.test(color || '') ? color : getComputedStyle(document.documentElement).getPropertyValue('--box-custom-default').trim();
    pick = RICH_BOX_COLOR.test(start) ? richHexToHsv(start) : { h: 0, s: 0, v: 1 };
    showPick();
    const wheel = palette.querySelector('.color-wheel');
    const fromPoint = ev => {
      const r = wheel.getBoundingClientRect();
      const dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
      pick.h = (Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360;
      pick.s = Math.min(1, Math.hypot(dx, dy) / (r.width / 2));
      showPick();
    };
    wheel.addEventListener('pointerdown', ev => { ev.preventDefault(); wheel.setPointerCapture?.(ev.pointerId); fromPoint(ev); });
    wheel.addEventListener('pointermove', ev => { if (ev.buttons || ev.pointerType === 'touch') fromPoint(ev); });
    wheel.addEventListener('keydown', ev => {
      const step = { ArrowLeft: 10, ArrowDown: 10, ArrowRight: -10, ArrowUp: -10 }[ev.key];
      if (!step) return;
      ev.preventDefault();
      pick.h = (pick.h + step + 360) % 360;
      if (!pick.s) pick.s = 1;
      showPick();
    });
    palette.querySelector('[data-wheel="bright"]').addEventListener('input', ev => { pick.v = ev.target.value / 100; showPick(); });
  };
  palette.addEventListener('click', ev => {
    const w = ev.target.closest('button[data-wheel]');
    if (!w) return;
    if (w.dataset.wheel === 'back') { ed.openPalette('box'); return; }
    if (document.activeElement !== el) el.focus();
    if (ed.history.pending) ed.record();
    ed.setBox('custom', richHsvToHex(pick.h, pick.s, pick.v));
    palette.hidden = true;
  });
}
