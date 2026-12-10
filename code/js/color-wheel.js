/* The color wheel: hue = angle, saturation = distance from the center, a brightness slider, a preview, Back and
   Apply. Used by highlight boxes (js/editor/wheel.js) and by the page background colors (js/pages/new/bg-colors.js).
   colorWheelHtml() draws it; mountColorWheel() makes it work. Colors are "#rrggbb". The chosen color is shown
   through --pick-color on .color-picker (knob and preview). */

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/** HTML of the picker. `label`: name of the wheel (screen readers); `preview`: HTML of the preview element;
    `back`: i18n key of the Back button. */
function colorWheelHtml(label, preview, back = 'color.back') {
  return `<div class="color-picker">
    <button class="swatch" type="button" data-wheel="back" aria-label="${t(back)}" title="${t(back)}">${I('backarrow')}</button>
    <div class="color-wheel" role="slider" tabindex="0" aria-label="${label}" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0"><span class="color-knob"></span></div>
    <div class="color-side">
      <label class="color-bright"><span>${t('color.brightness')}</span><input type="range" min="30" max="100" value="100" data-wheel="bright"></label>
      ${preview}
      <button class="btn-primary" type="button" data-wheel="apply">${t('color.apply')}</button>
    </div></div>`;
}

/* Color math: hue 0–360, saturation and value 0–1. */
function hsvToHex(h, s, v) {
  const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return '#' + [f(5), f(3), f(1)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}
function hexToHsv(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: max ? d / max : 0, v: max };
}

/** Makes the picker inside `root` work, starting from `start`. `onInput(hex)` runs while the color changes,
    `onApply(hex)` on Apply, `onBack()` on Back. Call again after the picker is drawn again. */
function mountColorWheel(root, { start, onInput = () => {}, onApply = () => {}, onBack = () => {} }) {
  const picker = root.querySelector('.color-picker'), wheel = root.querySelector('.color-wheel');
  const bright = root.querySelector('[data-wheel="bright"]');
  let pick = HEX_COLOR.test(start || '') ? hexToHsv(start) : { h: 0, s: 0, v: 1 };
  const hex = () => hsvToHex(pick.h, pick.s, pick.v);
  const show = () => {
    const a = pick.h * Math.PI / 180;
    picker.style.setProperty('--pick-color', hex());
    wheel.style.setProperty('--wheel-v', pick.v);
    wheel.style.setProperty('--knob-x', (50 + 50 * pick.s * Math.cos(a)) + '%');
    wheel.style.setProperty('--knob-y', (50 - 50 * pick.s * Math.sin(a)) + '%');
    wheel.setAttribute('aria-valuenow', Math.round(pick.h));
    wheel.setAttribute('aria-valuetext', hex());
    bright.value = Math.round(pick.v * 100);
  };
  const changed = () => { show(); onInput(hex()); };
  const fromPoint = ev => {
    const r = wheel.getBoundingClientRect();
    const dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
    pick.h = (Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360;
    pick.s = Math.min(1, Math.hypot(dx, dy) / (r.width / 2));
    changed();
  };
  wheel.addEventListener('pointerdown', ev => { ev.preventDefault(); wheel.setPointerCapture?.(ev.pointerId); fromPoint(ev); });
  wheel.addEventListener('pointermove', ev => { if (ev.buttons || ev.pointerType === 'touch') fromPoint(ev); });
  wheel.addEventListener('keydown', ev => {
    const step = { ArrowLeft: 10, ArrowDown: 10, ArrowRight: -10, ArrowUp: -10 }[ev.key];
    if (!step) return;
    ev.preventDefault();
    pick.h = (pick.h + step + 360) % 360;
    if (!pick.s) pick.s = 1;
    changed();
  });
  bright.addEventListener('input', () => { pick.v = bright.value / 100; changed(); });
  picker.addEventListener('mousedown', ev => { if (ev.target.closest('button[data-wheel]')) ev.preventDefault(); });   // keep the selection
  picker.addEventListener('click', ev => {
    const w = ev.target.closest('button[data-wheel]');
    if (w) (w.dataset.wheel === 'back' ? onBack() : onApply(hex()));
  });
  show();
}
