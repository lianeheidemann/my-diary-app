#!/usr/bin/env node
/* Screen test: opens every route on phone (390px) and desktop (1280px), in both languages and both themes, and tests
   each feature. Fails on a JavaScript error, a file that did not load, horizontal scrolling or a failed check.
   Each area lives in tests/smoke/<area>.js (an async function of the browser); this file runs them in order.
   Usage (inside code/): npm test   or   node tests/smoke.js */
const { chromium } = require('playwright');
const { ROUTES, ctx } = require('./smoke/helpers');

const AREAS = ['routes', 'flow', 'backup', 'photos', 'samples', 'book', 'editor', 'text-size', 'tags', 'calendar', 'search', 'view', 'backgrounds', 'sheet', 'bg-colors', 'lock', 'android', 'clipboard', 'palettes', 'blocks', 'reorder', 'editor-extras', 'captions', 'voice', 'autosave', 'settings', 'compat'];

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });   // a fake microphone for the voice test
  for (const area of AREAS) await require('./smoke/' + area)(browser);
  await browser.close();
  if (ctx.failures.length) {
    console.error(ctx.failures.join('\n'));
    console.error(`\n${ctx.failures.length} problem(s) in ${ctx.checked} checks.`);
    process.exit(1);
  }
  console.log(`OK: ${ctx.checked} checks without errors (${ROUTES.length} routes × 2 sizes × 2 languages × 2 themes + page flow + editor + links/sub-items/photo sizes + highlighter/colors + blocks/undo + tool reordering + captions + voice/photo align/book controls + text size + tags + book + calendar + search + view + backgrounds + lock + biometric + reminder + auto backup + autosave + name + zoom + backup + migration + photos + old routes + calendar on 3 dates + accessibility on every route).`);
})().catch(e => { console.error(e); process.exit(1); });
