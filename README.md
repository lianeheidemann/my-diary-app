<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/pink-ligth-v1-2.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/pink-ligth-v1.png">
    <img width="150" alt="My Diary logo: quill over an open book" src="assets/readme/pink-ligth-v1.png">
  </picture>
</p>

<h1 align="center">My Diary</h1>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/badge/badge_completed-dark-v2.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/badge/badge-completed-light-v2.svg">
    <img width="260" src="assets/badge/badge-completed-light-v2.svg" alt="Completed">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/lianeheidemann/my-diary-app/actions/workflows/android.yml?query=branch%3Adevelop"><img alt="Android build — develop" src="https://img.shields.io/github/actions/workflow/status/lianeheidemann/my-diary-app/android.yml?branch=develop&style=for-the-badge&logo=githubactions&logoColor=white&label=Build%20develop"></a>
  <a href="https://github.com/lianeheidemann/my-diary-app/actions/workflows/android.yml?query=branch%3Amain"><img alt="Android build — main" src="https://img.shields.io/github/actions/workflow/status/lianeheidemann/my-diary-app/android.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=Build%20main"><br></a>
  <a href="https://github.com/lianeheidemann/my-diary-app/blob/develop/VERSION"><img alt="Current app version" src="https://img.shields.io/badge/version-2.5.0-D63384?style=for-the-badge&logo=semver&logoColor=white"></a>
  <img alt="Android with WebView" src="https://img.shields.io/badge/Android-WebView-3DDC84?style=for-the-badge&logo=android&logoColor=white">
  <img alt="English and Portuguese" src="https://img.shields.io/badge/EN-English%20%7C%20PT--BR-7C3AED?style=for-the-badge">
  <img alt="Interface prototype" src="https://img.shields.io/badge/status-prototype-64748B?style=for-the-badge">
</p>

Interface in English and dark mode by default, with buttons on the home screen to switch to Portuguese (EN/PT) and to the light theme.

![Phone screens, dark mode: home, new page, book and view](docs/images/screens-dark.png)

<details>
<summary>Light mode and desktop version</summary>

![Phone screens, light mode: home, new page, book and view](docs/images/screens-light.png)

![Home screen on desktop, dark mode](docs/images/desktop-dark.png)

</details>

Responsive interface prototype for a diary app, inspired by the light and dark mode visual references.

## How to view

How the code is organized: [`code/README.md`](code/README.md).

Open `code/index.html` in a browser. The prototype needs no installation or dependencies.

Tests (inside `code/`, needs Node and `npm ci` once): `node scripts/check.js` checks tokens, texts and version; `npm test` runs the data layer test and the screen test (every route at 390px and 1280px, both languages and themes, plus accessibility: names, alt text and WCAG AA contrast).

## Visual standard

Font sizes, spacing, borders, colors and shadows live in `code/styles/tokens.css`. The usage guide is in `DESIGN.md`. New screens use only these tokens, and `node code/scripts/check.js` flags loose values.

## Web version (GitHub Pages)

The `.github/workflows/pages.yml` workflow publishes the interface from `code/` to GitHub Pages on every push to `main` (only the files the page loads). It requires, once: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Android app (APK)

The `code/android/` folder contains a minimal native app (WebView) that packages `code/index.html` — there is no copy of the interface to keep in sync.

- Download the ready-made APK from the repository's **Releases** tab.
- To build locally (JDK 17+ and Android SDK 35): `cd code/android && ./gradlew assembleRelease`. The APK is written to `code/android/app/build/outputs/apk/release/app-release.apk`.
- The `.github/workflows/android.yml` workflow runs `code/scripts/check.js`, builds the APK and runs lint on every push; on `main`, it publishes the version's release with the APK.
- Signing: by default it uses the fixed debug keystore at `code/android/app/debug.keystore` (public password `android`), so new versions install over old ones. To publish on the Play Store, set `KEYSTORE_PATH`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` and `KEY_PASSWORD` with your own key.

## Branches

- `develop`: day-to-day development.
- `main`: receives `develop` when a step or version is ready.

## How to release a version

1. Update the number in `VERSION` and in `<meta name="app-version">` in `code/index.html` (X.Y.Z: fix → Z, new screen → Y, big change → X).
2. Move the content of `## [Unreleased]` in `CHANGELOG.md` to `## [X.Y.Z] - date`.
3. Run `node code/scripts/check.js`, commit and push to `develop`.
4. Bring `develop` into `main`. The workflow creates the `vX.Y.Z` release on its own, with the `MyDiary-vX.Y.Z.apk` APK and the CHANGELOG text (**Releases** tab).

If the version's release already exists, nothing is overwritten. To replace the APK of an existing release, use **Actions → Android APK → Run workflow** on `main` and check "replace_apk".

## Screens

- Home and recent pages
- New and edit page: formatted text (bold, italic, underline, strikethrough, bullet and numbered lists, checklist, alignment), text size, background (10 presets or a photo), tags, and photos in the middle of the text
- View page
- Book to page through (arrows, swipe or keys)
- Pages as a list, grid or timeline, with sorting and a tag filter
- Calendar with marked days and the pages of each day
- Tags (create, rename, delete, filter)
- Favorites
- Search by title, text and tag
- View preferences
- Settings: profile (your name), appearance (theme, language, zoom), backup, PIN lock with fingerprint/face, daily reminder (Android)

Everything works with real pages stored on the device (IndexedDB), with no account and no internet. Roadmap and history: `docs/code/step-by-step.md`.
