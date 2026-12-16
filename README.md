<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/my-diary-logo-dark-v2.webp">
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/my-diary-logo-dark-v2.webp">
    <img width="150" alt="My Diary logo: quill over an open book" src="assets/readme/my-diary-logo-dark-v2.webp">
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
  <a href="https://github.com/lianeheidemann/my-diary-app/releases/latest"><img alt="Latest APK release" src="https://img.shields.io/github/v/release/lianeheidemann/my-diary-app?style=for-the-badge&label=APK&color=D63384&logo=android&logoColor=white"></a>
  <img alt="Android with WebView" src="https://img.shields.io/badge/Android-WebView-3DDC84?style=for-the-badge&logo=android&logoColor=white">
  <img alt="English and Portuguese" src="https://img.shields.io/badge/EN-English%20%7C%20PT--BR-7C3AED?style=for-the-badge">
</p>

Interface in English and dark mode by default, with buttons on the home screen to switch to Portuguese (EN/PT) and to the light theme.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/screens-dark-v5.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/images/screens-light-v5.png">
  <img alt="Phone screens: home, editing a page, book and calendar" src="docs/images/screens-light-v5.png">
</picture>

<details>
<summary>Alternative theme</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/screens-light-v5.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/images/screens-dark-v5.png">
  <img alt="Phone screens in alternative theme" src="docs/images/screens-dark-v5.png">
</picture>

</details>

Diary app for Android (APK), inspired by the light and dark mode visual references. It works offline, with no account: everything stays on the phone.

## How to install

How the code is organized: [`code/README.md`](code/README.md).

Download `MyDiary-vX.Y.Z.apk` from the repository's **Releases** tab on the phone and open it to install (allow installing from this source when Android asks). New versions install over the old one and keep your pages. There is no web version.

While developing, `code/index.html` can be opened in a browser to preview the screens; features that need the phone (automatic backup, reminder, fingerprint) show "Available in the Android app" there.

Tests (inside `code/`, needs Node and `npm ci` once): `node scripts/check.js` checks tokens, texts and version; `npm test` runs the data layer test and the screen test (every route at 390px and 1280px, both languages and themes, plus accessibility: names, alt text and WCAG AA contrast).

## Visual standard

Font sizes, spacing, borders, colors and shadows live in `code/styles/tokens.css`. The usage guide is in `DESIGN.md`. New screens use only these tokens, and `node code/scripts/check.js` flags loose values.

## Android app (APK)

The `code/android/` folder contains a minimal native app (WebView) that packages `code/index.html` — there is no copy of the interface to keep in sync.

- Download the ready-made APK from the repository's **Releases** tab.
- To build locally (JDK 17+ and Android SDK 35): `cd code/android && ./gradlew assembleRelease`. The APK is written to `code/android/app/build/outputs/apk/release/app-release.apk`.
- The `.github/workflows/android.yml` workflow runs `code/scripts/check.js`, builds the APK and runs lint on every push; on `main`, it publishes the version's release with the APK.
- Signing: by default it uses the fixed debug keystore at `code/android/app/debug.keystore` (public password `android`), so new versions install over old ones. To publish on the Play Store, set `KEYSTORE_PATH`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` and `KEY_PASSWORD` with your own key.

## Branches

- `develop`: day-to-day development.
- `main`: receives `develop` when a step or version is ready.


## Screens

- Home and recent pages, with the buttons for theme (dark/light) and language (EN/PT)
- New and edit page: formatted text (bold, italic, underline, strikethrough, bullet and numbered lists, checklist, alignment), text size, background (14 presets, 4 of them illustrated, or a photo), tags, photos in the middle of the text (small, medium or large), highlighter, text colors, links, sub-items, size and font of a snippet, clear formatting, indent, quotes, highlight boxes (Reminder, Idea, Note), divider lines, photo captions, voice recordings and undo/redo; saves by itself while you write
- View page
- Book to page through (arrows, swipe or keys)
- Pages as a list, grid or timeline, with sorting and a tag filter
- Calendar with marked days and the pages of each day
- Tags (create, rename, delete, filter)
- Favorites
- Search by title, text and tag
- View preferences
- Settings: profile (your name), appearance (zoom, font of the pages, default text size), backup (manual, and automatic to a file on Google Drive in the Android app), PIN lock with fingerprint/face, daily reminder (Android)

Everything works with real pages stored on the phone (IndexedDB inside the app), with no account and no internet. Roadmap and history: `docs/code/step-by-step.md`.

## Some Background Options

<img width="4400" height="2079" alt="1000470894" src="https://github.com/user-attachments/assets/0fafcef3-112a-42aa-a68f-a35d395af95e" />

## Videos

<img width="260" src="assets/interface/video-v1.webp">

<img width="100%" src="assets/interface/video-v2.webp">
