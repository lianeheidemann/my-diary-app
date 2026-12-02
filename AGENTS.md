# Instructions for coding assistants

Project: **My Diary**, a diary interface prototype, packaged as an Android app in `code/android/`.

Interface structure (`code/`): `index.html` (skeleton and script order) · `styles/tokens.css` (values) · `styles/app.css` (styles) · `js/i18n.js` (text) · `js/icons.js` · `js/dates.js` · `js/store.js` (data) · `js/editor.js` (rich text + sanitizer) · `js/components.js` (`pages` registry and components) · `js/lock.js` (PIN lock) · `js/pages/<screen>.js` (one screen per file) · `js/app.js` (router, header, language, theme; loaded last). Plain scripts, no ES modules (they don't work via `file://` or in the WebView). All code lives in `code/`; documentation, `VERSION` and `CHANGELOG.md` live at the root.

## Branches
- Work on the `develop` branch; `main` receives `develop` when a step or version is ready.
- `assets/` at the root holds reference material (interface images, icon variations). Files used by the app live in `code/assets/`.

## Roadmap
- Roadmap: `docs/code/step-by-step.md`. Implement one step per request, touching only the files listed in it, and mark it [x] when done.

## Visual standard (required)
- Every visual value comes from `code/styles/tokens.css`. Don't write loose `px` values or `#...` colors in `code/index.html`, `code/styles/app.css` or `code/js/` — use `var(--token)`. If a value is missing, create the token in `code/styles/tokens.css` and document it in `DESIGN.md`.
- Follow `DESIGN.md`: font scale, spacing, radii, base components (`.card`, `.btn`, `.btn-primary`, `.btn-icon`, `.chip`, `.field`) and the new-screen checklist.
- New screens must follow the style of the existing ones and work at 390px and 1280px, in the light and dark themes.
- Languages: English is the default and Portuguese (pt-BR) is the alternative. No hard-coded text in HTML/JS: every new phrase becomes a key in `code/js/i18n.js`, in both languages (`en` and `pt`), used with `t('key')` or `data-i18n`. Dates via `fmt()`/`Intl`, never written by hand.
- Code, comments, file names and documentation are written in English.

## Versioning
- Semantic version in the `VERSION` file (single source) and in `<meta name="app-version">` in `code/index.html` — the two must match.
- Every visible change gets an entry in `CHANGELOG.md`: fix → PATCH, new screen/component → MINOR, breaking change → MAJOR.
- Android reads `VERSION` for `versionName`/`versionCode`.
- Releases are automatic: when it reaches `main`, CI creates the `vX.Y.Z` release with the APK if it doesn't exist yet. For a new release, bump `VERSION` (and the CHANGELOG section).

## Before finishing
- `node code/scripts/check.js` (tokens + version) with no errors.
- `cd code && npm test` (screen test) with no errors.
- For the APK: `cd code/android && ./gradlew assembleRelease lint` (lint with 0 warnings).
- `code/index.html`, `code/styles/`, `code/js/`, `code/assets/` and `code/manifest.webmanifest` are copied into the APK by Gradle; new files loaded by the page must be added to the `copyWebAssets` task in `code/android/app/build.gradle`.
