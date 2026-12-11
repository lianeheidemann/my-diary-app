# Instructions for coding assistants

Project: **My Diary**, a diary app for Android: an HTML/JS interface packaged as an APK in `code/android/`.

Interface structure (`code/`): `index.html` (skeleton, stylesheet and script order) · `styles/tokens.css` (values) · `styles/<area>.css` (styles per area: base, layout, home, lists, calendar, photos, book, page, rich, backgrounds, sheet, editor, settings, lock) · `js/i18n.js` + `js/i18n/en.js`, `pt.js` (text) · `js/icons.js` · `js/dates.js` · `js/store.js` + `js/store/` (data: format, backends, loading/saving, backups) · `js/editor/` (sanitizer, toolbar, and one file per editor feature) · `js/components.js` (`pages` registry, `tf`, `esc`, `toast`) + `js/components/` (dialogs, tags, backgrounds, sheet, photos, page cards) · `js/lock.js` + `js/lock/pad.js` (PIN lock) · `js/backup.js` · `js/voice.js` · `js/pages/<screen>.js` or `js/pages/<screen>/` (one screen per file or folder) · `js/app.js` (router, header, language, theme; loaded last). Tests: `tests/store*.test.js` (data layer) and `tests/smoke.js`, which runs `tests/smoke/<area>.js`. Android: `MainActivity` plus one class per feature (`WebBridge`, `WebViewSetup`, `SystemBars`, `AutoBackup`, `Biometric`, `Reminders`, `PageChromeClient`, `TextFiles`, `PageEvents`, `Clipboard`). Plain scripts, no ES modules (they don't work via `file://` or in the WebView). All code lives in `code/`; documentation, `VERSION` and `CHANGELOG.md` live at the root.

## Modular code (required)
- **One feature per file.** Editor features live in `code/js/editor/<feature>.js` and expose `richInstall<Feature>(ed)`, which adds what the feature offers to the shared `ed` context; `editor.js` only installs them, in order. Screens live in `code/js/pages/<screen>.js` or, when they grow, in a folder whose `index.js` defines the page and whose other files extend it with `Object.assign`. Styles go in the `code/styles/<area>.css` of their area. On Android each feature is its own class; `WebBridge` only passes calls on and `MainActivity` only wires things up.
- **Small files.** Aim for files under about 150 lines. When a file grows past that, or starts doing a second job, split it before adding more. Data files that are one list each stay whole: `js/i18n/en.js`, `js/i18n/pt.js` and `styles/tokens.css`.
- **Say what a file is.** Every file starts with a short comment: what it does and, for editor features, what it adds to `ed` (`Adds to ed: …`).
- **No copies.** When two places need the same logic, extract one helper and call it from both (e.g. `ed.insertPasted`, used by the paste event and the Paste button). Reuse the existing helpers (`t`, `fmt`, `esc`, `toast`, `store`, `I`, the base components) instead of writing new ones.
- **Plain scripts, explicit order.** No ES modules and no build step: each file defines globals, and `code/index.html` loads them in dependency order. A new file is added there (and to `copyWebAssets` in `code/android/app/build.gradle` if it is outside `js/`, `styles/` and `assets/`).
- **Tests per area.** New behavior gets checks in `code/tests/smoke/<area>.js` (a new file is listed in `AREAS` of `code/tests/smoke.js`).
- `CLAUDE.md` only contains `@AGENTS.md`, so these rules apply to every assistant; keep the rules here, not there.

## Branches
- Work on the `develop` branch; `main` receives `develop` when a step or version is ready.
- `assets/` at the root holds reference material (interface images, icon variations). Files used by the app live in `code/assets/`.

## Roadmap
- Roadmap: `docs/code/step-by-step.md`. Implement one step per request, touching only the files listed in it, and mark it [x] when done.

## Visual standard (required)
- Every visual value comes from `code/styles/tokens.css`. Don't write loose `px` values or `#...` colors in `code/index.html`, `code/styles/*.css` (except `tokens.css`) or `code/js/` — use `var(--token)`. If a value is missing, create the token in `code/styles/tokens.css` and document it in `DESIGN.md`.
- Follow `DESIGN.md`: font scale, spacing, radii, base components (`.card`, `.btn`, `.btn-primary`, `.btn-icon`, `.chip`, `.field`) and the new-screen checklist.
- New screens must follow the style of the existing ones and work at 390px and 1280px, in the light and dark themes.
- Languages: English is the default and Portuguese (pt-BR) is the alternative. No hard-coded text in HTML/JS: every new phrase becomes a key in both `code/js/i18n/en.js` and `code/js/i18n/pt.js`, used with `t('key')` or `data-i18n`. Dates via `fmt()`/`Intl`, never written by hand.
- Code, comments, file names and documentation are written in English.

## Component sizes (required)
Every element uses one of these sizes (tokens in `code/styles/tokens.css`, details in `DESIGN.md`). Pick the row that matches the element; don't invent in-between sizes.

| Element | Class | Height / icon | Text |
|---|---|---|---|
| Header buttons (back, theme, search, save) | `.icon-btn`, `.primary` | `--control-h` 44 / `--icon-md` 20 | `--text-base` |
| Main button and field of a form or dialog | `.btn`, `.btn-primary`, `.input` | `--control-h` 44 | `--text-base` |
| Button inside a card or section head (e.g. "+ New tag") | add `.btn-sm` | `--control-h-sm` 36 | `--text-sm` |
| Icon button inside a card or list row (edit, delete, attach) | add `.icon-btn-sm` (`.attach` already is) | `--control-h-sm` 36 / `--icon-sm` 18 | — |
| Editor tools and swatches | `.tool`, `.swatch` | `--control-h-sm` 36 / `--icon-sm` 18 | — |
| One list row (tags, settings rows) | — | at least `--row-min-h` 48, padding `--space-1` `--space-2` | name `--text-base`, count `--text-xs` |
| Card / panel padding | `.card-pad` | `--space-4` 16 phone, `--space-6` 24 desktop; rows `--space-2` apart | — |
| Text roles | — | — | screen title `--text-xl`/`--text-2xl`, section title `--text-md`, body `--text-base`, labels `--text-sm`, captions `--text-xs`, nav labels `--text-2xs` |

- Controls inside a card or a list row use the compact (`-sm`) sizes; the full 44px size is for the header and for a form's main fields and buttons.
- Icon-only buttons are never stretched to fill a row; they keep their square size and line up at the start.

## Versioning
- Semantic version in the `VERSION` file (single source) and in `<meta name="app-version">` in `code/index.html` — the two must match.
- Every visible change gets an entry in `CHANGELOG.md`: fix → PATCH, new screen/component → MINOR, breaking change → MAJOR.
- Android reads `VERSION` for `versionName`/`versionCode`.
- Releases are automatic: when it reaches `main`, CI creates the `vX.Y.Z` release with the APK if it doesn't exist yet. For a new release, bump `VERSION` (and the CHANGELOG section).

## Before finishing
- `node code/scripts/check.js` (tokens + version) with no errors.
- `cd code && npm test` (screen test) with no errors.
- For the APK: `cd code/android && ./gradlew assembleRelease lint` (lint with 0 warnings).
- `code/index.html`, `code/styles/`, `code/js/` and `code/assets/` are copied into the APK by Gradle; new files loaded by the page must be added to the `copyWebAssets` task in `code/android/app/build.gradle`.
