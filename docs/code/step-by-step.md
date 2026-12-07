# Step-by-step implementation

File paths below are relative to the `code/` folder (except CHANGELOG.md, which lives at the root).

Ask for **one step at a time**: "Implement step N of docs/code/step-by-step.md".
Rules for every step: follow AGENTS.md/DESIGN.md · new text in `js/i18n.js` (en + pt) · touch only the listed files · `node code/scripts/check.js` and the screen test passing · page in `CHANGELOG.md` (Unreleased section) · a single commit · mark [x] here.

## Already done (before the roadmap)
- [x] Initial interface fixes and alignment with the reference images (1.0.0).
- [x] Android app (WebView) and CI that builds the APK and runs lint (1.0.0).
- [x] Visual standard `styles/tokens.css`, `DESIGN.md`, `AGENTS.md`/`CLAUDE.md` and versioning with `VERSION` + `CHANGELOG.md` (1.1.0).
- [x] App content no longer overlaps the Android 15 bars (1.1.0).
- [x] Code moved to `code/`; `develop` and `main` branches (1.1.1).
- [x] Interface in English by default, with an EN/PT button and text in `js/i18n.js` (1.2.0).
- [x] Light logo in dark mode (1.2.1).
- [x] Dark mode as default and screen images in the README (1.3.0).
- [x] APK and artifact named `MyDiary`; CI actions updated (1.3.2).
- [x] Web version published to GitHub Pages by `.github/workflows/pages.yml` (unreleased).
- [x] README logo that follows the light/dark theme (`assets/readme/`) (unreleased).

## Phase 0 — Foundation (no visual change)
- [x] 1. **Split files.** Move CSS to `styles/app.css` and JS to `js/icons.js`, `js/app.js` (router/topbar) and `js/pages/<screen>.js` (one per screen). Gradle copies `js/`; check.js reads `styles/app.css`. Files: index.html, styles/, js/, build.gradle, scripts/check.js.
- [x] 2. **Screen test.** `tests/smoke.js` (Playwright): opens each route at 390px and 1280px, fails on a JS error or horizontal scrolling. Run it in CI. Files: tests/, workflow, package.json.
- [x] 3. **Data layer.** `js/store.js` with an asynchronous API: pages, tags and settings in localStorage, with `schemaVersion`. On first launch, saves the current sample pages. No screen uses it yet. Files: js/store.js, index.html.
- [x] 4. **Dates.** `js/dates.js` (today, en/pt formats, days of the month). Replace the fixed dates ("December 1") with the real date. Files: js/dates.js, js/pages/*.

## Phase 1 — Real pages
- [x] 5. **Save page.** New page saves title, text and date and goes back to Home with a "Saved" notice. Files: js/pages/new.js.
- [x] 6. **Real lists.** Home (recent) and Pages read from the store, with an empty state. Files: js/pages/home.js, pages.js, js/components.js (page card).
- [x] 7. **View, edit and delete.** Route `#page/<id>`; reuse the editor for editing; delete with confirmation. Files: js/pages/page.js, new.js, app.js.
- [x] 8. **Favorites.** The star saves to the store; the Favorites screen filters. Files: components.js, favorites.js.
- [x] 9. **Tags.** Create, rename and delete tags; choose tags in the editor; the Tags screen shows counts and opens the filtered list. Files: tags.js, new.js.
- [x] 10. **Book.** Page through the real pages (arrows and swipe), "n / total" indicator, open a page's page. Files: diary.js.
- [x] 11. **Calendar.** Real month, navigation between months, days with pages marked; tapping a day lists its pages. Files: calendar.js.
- [x] 12. **View.** Save the choice (book/list/grid/timeline/calendar), the sorting and the tag filter; create the grid and timeline modes. Files: view.js, pages.js.
- [x] 13. **Rich text editor.** Replace the textarea with a `contenteditable` editor with clean (sanitized) HTML; B/I/U/S, list and checklist buttons. Hide the buttons that do nothing (π, link, microphone). Files: js/editor.js, new.js.
- [x] 14. **Search.** The search button opens `#search` with results by title, text and tag while typing. Files: search.js, app.js.

## Phase 2 — Settings and data
- [x] 15. **Settings screen.** `#settings` (gear button) with the sections Appearance (theme), Data, Security, Reminder and About (version). For now only the theme section works. Files: settings.js, app.js. _Theme, language and data (backup) work; Security and Reminder show "coming soon" until steps 21–25._
- [x] 16. **Backup (web).** Export and import JSON in Settings → Data, with confirmation before replacing. Files: settings.js, store.js.
- [x] 17. **Backup (Android).** `AndroidApp.saveFile` bridge (system "Save as"); import uses the picker from step 19 (no `openFile`). Files: MainActivity.java, settings.js.
- [x] 18. **Image storage.** Move the store to IndexedDB, migrating localStorage data automatically. The API doesn't change. Files: store.js.
- [x] 19. **Image picker on Android.** `WebChromeClient.onShowFileChooser` for gallery and camera. Files: MainActivity.java, AndroidManifest.xml, CameraPhotoProvider.java (custom provider instead of AndroidX's FileProvider).
- [x] 20. **Images in pages.** The image and camera buttons attach a resized photo (max. 1600px) and show thumbnails in the page. Files: new.js, page.js, components.js, store.js. _Photos are attachments below the text (the step 13 editor doesn't exist yet); thumbnails in the Book come in step 10._

## Phase 3 — Security and reminder
- [x] 21. **PIN lock.** In Settings → Security: create, change and remove the PIN (salted SHA-256 hash). The lock screen appears on launch and when returning from the background. Files: js/lock.js, settings.js, app.js.
- [x] 22. **Fingerprint/face.** `AndroidApp.biometric()` bridge with `BiometricPrompt` (Android 9+). On/off option, only available with an active PIN; the PIN stays as the alternative. Files: MainActivity.java, lock.js, settings.js.
- [x] 23. **Protect content.** With the lock active, use `FLAG_SECURE` to hide the app in the recents list and block screenshots. Files: MainActivity.java.
- [x] 24. **Reminder (Android).** `AlarmManager` + notification channel + `POST_NOTIFICATIONS` permission; reschedule after the device restarts. The bridge is `setReminder(time)`/`cancelReminder()`. Files: Java (new ReminderReceiver), Manifest.
- [x] 25. **Reminder (screen).** In Settings → Reminder: on/off and time. In the browser, show "available in the app". Files: settings.js.

## Phase 4 — Launch
- [x] 26. **Final review.** Accessibility (labels, focus, contrast), text and tests. Update README and DESIGN.md. _Contrast fixed with tokens (`--muted`, dark `--on-accent`, `--gradient-accent`, new `--on-overlay`), `aria-current` in the menu; `npm test` now checks names, alt text and contrast on every route; en/pt texts complete (one unused key removed)._
- [x] 27. **Release 2.0.0.** Move Unreleased in the CHANGELOG to 2.0.0, update VERSION and meta and create the v2.0.0 tag.

## Visual identity adjustment
- [x] 28. **Pink v3 icons.** Use `diary-icon-pink-v3-1.png` as the app icon and `diary-icon-pink-v3-2.png` in the interface. Files: `index.html`, `manifest.webmanifest`, `assets/icon/`, `android/app/src/main/res/mipmap-*/ic_launcher_foreground.png`, `android/app/src/main/res/drawable/ic_launcher_background.xml`, `android/app/src/main/res/mipmap-anydpi/ic_launcher.xml`, `../../VERSION`, `../../CHANGELOG.md`, `../../docs/code/step-by-step.md`.

## Palette adjustment
- [x] 29. **Raspberry-pink palette.** Harmonize the light/dark tokens with the icon and align the background colors of the manifest and the Android bars. Files: `styles/tokens.css`, `index.html`, `manifest.webmanifest`, `android/app/src/main/res/values/colors.xml`, `android/app/src/main/java/com/mydiary/app/MainActivity.java`, `../../DESIGN.md`, `../../VERSION`, `../../CHANGELOG.md`, `../../docs/code/step-by-step.md`.

## Android icon adjustment
- [x] 30. **Uncropped icon.** Reserve the safe zone of the adaptive icon's foreground so the launcher doesn't crop the quill or the book. Files: `index.html`, `android/app/src/main/res/drawable/ic_launcher_foreground_safe.xml`, `android/app/src/main/res/mipmap-anydpi/ic_launcher.xml`, `../../VERSION`, `../../CHANGELOG.md`, `../../docs/code/step-by-step.md`.

## English codebase
- [x] 31. **Translate to English.** Documentation, comments, file and folder names, routes (`#home`, `#page/<id>`…), preference keys and the Java package in English, keeping the old routes, keys and stored data working. Files: all documentation and code files.

## Extras
- [x] 32. **Page backgrounds.** In the editor, choose one of 10 backgrounds (rose, peach, lemon, mint, sky, lavender, lined paper, dotted paper, sunset, night) or an image from the gallery; shown in the page, the book and the grid cards. Files: `styles/tokens.css`, `styles/app.css`, `js/components.js`, `js/store.js`, `js/pages/new.js`, `page.js`, `diary.js`, `pages.js`, `../../DESIGN.md`.
- [x] 33. **Page text size.** In the editor, choose the size of the page's text, 7 to 16 (default 15); shown in the editor, the page and the book. Files: `styles/tokens.css`, `styles/app.css`, `js/store.js`, `js/components.js`, `js/pages/new.js`, `page.js`, `diary.js`, `../../DESIGN.md`.
- [x] 34. **App zoom.** In Settings → Appearance, a slider from 80% to 150% (and Reset) enlarges or shrinks the whole app; saved on the device. Files: `js/app.js`, `js/dates.js`, `js/pages/settings.js`, `styles/tokens.css`, `styles/app.css`, `../../DESIGN.md`.
- [x] 35. **Your name.** In Settings → Profile, the user's name is used in the home greeting and in the sidebar avatar's initial (generic greeting without a name). Files: `index.html`, `js/app.js`, `js/i18n.js`, `js/icons.js`, `js/pages/home.js`, `js/pages/settings.js`, `styles/app.css`.
- [x] 36. **Numbered list and alignment.** A numbered list button (converts to and from bullets and checklist) and paragraph alignment as a single button that cycles left → center → right → justified; alignment is a fixed attribute the sanitizer knows. Files: `js/editor.js`, `js/i18n.js`, `js/icons.js`, `styles/app.css`, `../../DESIGN.md`.
- [x] 37. **Dark book paper.** In the dark theme the book page is a dark plum paper with light text. Files: `styles/tokens.css`, `styles/app.css`, `../../DESIGN.md`.
- [x] 38. **Compact page cards.** Lower cards (about 60 px) in Home, Pages, Favorites, tags and search; the app name and version leave the bottom of the phone home screen. Files: `styles/tokens.css`, `styles/app.css`, `js/pages/home.js`, `../../DESIGN.md`.
- [x] 39. **Form fits at high zoom.** Form fields keep the form's width (grid columns `minmax(0,1fr)`) so there is no sideways scroll at 150% on phones. Files: `styles/app.css`.
- [x] 40. **Home without repeated shortcuts.** Remove the home shortcuts that repeat the menu; "New page" becomes a wide banner; Tags and Favorites move to the phone bottom bar. Files: `index.html`, `js/pages/home.js`, `js/icons.js`, `js/i18n.js`, `styles/tokens.css`, `styles/app.css`, `tests/smoke.js`, `../../DESIGN.md`.
- [x] 41. **View without repeated modes.** Remove the Book and Calendar options from the View screen (they are menu items); an old saved "book"/"calendar" mode is treated as List. Files: `js/pages/view.js`, `js/components.js`, `js/i18n.js`, `tests/smoke.js`.
- [x] 42. **Security help.** The PIN note in Settings → Security moves behind a "?" button next to the title, opened in an information dialog. The Settings header has no theme/search buttons (the theme is in Appearance). Files: `js/icons.js`, `js/components.js`, `js/pages/settings.js`, `js/i18n.js`, `styles/app.css`, `tests/smoke.js`, `../../DESIGN.md`.
- [x] 43. **Name OK and zoom 50–150%.** OK button next to the name in Settings → Profile; zoom from 50% to 150%; on phones the zoom slider gets its own line and Settings fills the width at any zoom. Files: `js/pages/settings.js`, `js/app.js`, `styles/app.css`, `tests/smoke.js`, `../../DESIGN.md`.
- [x] 44. **Gallery fix and home without search.** Read every photo the gallery returns (ClipData) for `<input multiple>`; remove the search button from the home header. Files: `android/app/src/main/java/com/mydiary/app/MainActivity.java`, `js/pages/home.js`, `tests/smoke.js`.
- [x] 45. **Notes → Pages.** Rename the screen, route (`#pages`, old `#notes`/`#notas` kept), file `js/pages/pages.js`, texts and all documentation. Files: `index.html`, `js/app.js`, `js/components.js`, `js/i18n.js`, `js/icons.js`, `js/pages/*.js`, `styles/app.css`, `tests/smoke.js`, docs.
- [x] 46. **Photos in the text.** Gallery/camera insert the photo at the cursor (`img[data-img]`, only the id kept by the sanitizer), loaded with `hydrateRichImages`, owned by the page (deleted with it, in backups). Files: `js/editor.js`, `js/store.js`, `js/components.js`, `js/pages/new.js`, `page.js`, `diary.js`, `pages.js`, `js/i18n.js`, `styles/app.css`, `tests/smoke.js`, `../../DESIGN.md`.
- [x] 47. **5 formatted samples.** Sample bodies as translated HTML (`demo.b1`–`b5`) with backgrounds and text size; schema 4 updates untouched samples. Files: `js/store.js`, `js/editor.js`, `js/i18n.js`, `tests/store.test.js`, `tests/smoke.js`.
- [x] 48. **Plant behind the text.** The book's plant keeps its place but is drawn under the text (layers in CSS). Files: `styles/app.css`, `tests/smoke.js`.
- [x] 49. **Tag counts as (n).** The tag list shows "(1)" instead of "1 page"; the full text stays for screen readers. Files: `js/pages/tags.js`, `tests/smoke.js`.
- [x] 50. **Book footer.** "Open page" instead of "Open page"; no "Change view" link in the book. The page screen is titled "Page" / "Página". Files: `js/pages/diary.js`, `js/i18n.js`, `tests/smoke.js`.
- [x] 51. **Text of the pages in Settings.** Font (Default, sans, serif, typewriter) and default size 7–20 (14), device preferences like the zoom; pages can pick 7–20. Files: `js/app.js`, `js/components.js`, `js/store.js`, `js/pages/settings.js`, `js/pages/new.js`, `js/i18n.js`, `styles/tokens.css`, `styles/app.css`, `tests/smoke.js`, `tests/store.test.js`, `../../DESIGN.md`.
- [x] 52. **Entry → Page.** "Registro"/"entry" becomes "Página"/"page" in the interface (pt and en), the code (functions, files `js/pages/page.js`, CSS classes, route `#page/<id>` with `#entry`/`#registro` kept) and the documentation; the stored data and backups use `pages`, and older ones (`entries`) are still read. Files: all code and documentation files.
- [x] 53. **Bookmark and open-book icon.** Ribbon on the book page; `#diary` opens on the bookmarked page (store setting `bookmark`); the Diary menu icon is an open book. Files: `index.html`, `js/icons.js`, `js/pages/diary.js`, `js/i18n.js`, `styles/tokens.css`, `styles/app.css`, `tests/smoke.js`, `../../DESIGN.md`.
- [x] 54. **Web version always fresh.** `pages.yml` stamps `?v=<VERSION>` on every local link of the published `index.html` (the APK keeps the plain file). Files: `../../.github/workflows/pages.yml`, `../../CHANGELOG.md`.
- [x] 55. **Automatic backup.** In Settings → Your data, the Android app keeps a file chosen once in the system "Save as" (e.g. on Google Drive, no Google sign-in) with a persisted permission and replaces it with the full backup whenever the app goes to the background after a change; Back up now, Change file, Turn off, last copy and a warning when the file is gone. Files: `android/app/src/main/java/com/mydiary/app/MainActivity.java`, `js/backup.js` (new), `js/store.js`, `js/pages/settings.js`, `js/i18n.js`, `index.html`, `styles/app.css`, `tests/smoke.js`, `tests/store.test.js`, `README.md`, `../../README.md`, `../../VERSION`, `../../CHANGELOG.md`.
- [x] 56. **Autosave.** The editor saves the page 1.5 s after the last change, when leaving the screen (`render()` calls `window.leaveEditor` first) and when the app goes to the background (also before the automatic backup copy, via `window.flushEditor`); one page per editing session, nothing saved while the page is empty; status "Saved automatically at…". Files: `js/pages/new.js`, `js/app.js`, `js/backup.js`, `js/i18n.js`, `tests/smoke.js`, `../../VERSION`, `../../CHANGELOG.md`, `../../README.md`.
- [x] 57. **Photo size.** Tap a photo in the editor: Small / Medium / Large (`img[data-width]`, kept by the sanitizer), shown everywhere. Files: `js/editor.js`, `js/pages/new.js`, `js/i18n.js`, `styles/tokens.css`, `styles/app.css`, `tests/smoke.js`, `../../DESIGN.md`.
- [x] 58. **Links.** Link tool (address at the cursor, selection or typed; again removes it), pasted addresses become links; sanitizer keeps only `http(s)` `a[href]` with `target=_blank rel=noopener noreferrer`. Files: `js/editor.js`, `js/icons.js`, `js/i18n.js`, `styles/app.css`, `tests/smoke.js`, `../../DESIGN.md`.
- [x] 59. **Sub-items.** Bullet tool again → sub-item (smaller hollow bullet), third tap → plain text; Tab/Shift+Tab. Files: `js/editor.js`, `styles/tokens.css`, `styles/app.css`, `tests/smoke.js`, `../../DESIGN.md`, `../../VERSION`, `../../CHANGELOG.md`.
- [x] 60. **Highlighter and text color.** Two tools open a palette row under the toolbar; stored as `span[data-hl]` / `span[data-color]` with fixed names (sanitizer allowlist), colors are tokens with dark-theme values; execCommand works on stand-in inline colors that are turned back into names at once. Files: `js/editor.js`, `js/icons.js`, `js/i18n.js`, `styles/tokens.css`, `styles/app.css`, `tests/smoke.js`, `../../DESIGN.md`, `../../README.md`, `../../CHANGELOG.md`.
- [x] 61. **One-row toolbar and richer samples.** Tools in a sideways-scrolling `.tool-strip` with a ›/‹ `.tool-more` button; samples `demo.b1`–`b5` use highlighter, text colors, sub-items and a link; highlighter/text color tokens split into light/dark paper sets for page backgrounds. Files: `js/editor.js`, `js/i18n.js`, `styles/tokens.css`, `styles/app.css`, `tests/smoke.js`, `../../DESIGN.md`, `../../CHANGELOG.md`.
- [x] 62. **Sample illustrations.** Two SVG drawings in `assets/samples/` (coffee, lemon pasta) placed in samples 4 (medium) and 5 (small); `store.getImage()` falls back to `SAMPLE_IMAGES` for their ids, so nothing is stored or exported. Files: `assets/samples/coffee.svg`, `assets/samples/pasta.svg`, `js/store.js`, `js/i18n.js`, `tests/smoke.js`, `tests/store.test.js`, `../../DESIGN.md`, `../../CHANGELOG.md`.
- [x] 63. **More editor tools.** Aa palette (snippet size `span[data-fs]` tiny|small|large|xl via `fontSize` keywords, font `span[data-font]` hand|serif|mono via stand-in family names), clear formatting (`removeFormat` on stand-in styles), indent/outdent outside lists (`data-indent` 1–4), quote (`blockquote`), highlight box (`data-box` reminder|idea|gratitude, title from `--box-label-*` set by `render()`), divider (`hr`); undo/redo from `richHistory()` next to the editor label, with its own snapshot history (typing grouped after 0.5 s, each toolbar action one step, Ctrl+Z/Y and the keyboard's undo). Files: `js/editor.js`, `js/icons.js`, `js/i18n.js`, `js/app.js`, `js/pages/new.js`, `styles/tokens.css`, `styles/app.css`, `tests/smoke.js`, `../../DESIGN.md`, `../../README.md`, `../../CHANGELOG.md`.
- [x] 64. **Photo captions.** Caption button in the photo bar (`promptDialog` with `allowEmpty`); stored as `img[data-caption]` (plain text, 200 characters); `richCaption()` shows it in a display-only `span[data-fig]` + `span[data-cap]` (dropped by the sanitizer), called by `hydrateRichImages`; samples 4 and 5 get captions. Files: `js/editor.js`, `js/components.js`, `js/i18n.js`, `styles/app.css`, `tests/smoke.js`, `../../DESIGN.md`, `../../CHANGELOG.md`.
- [x] 65. **Illustrated backgrounds.** Presets `ocean`, `petals` (repeating tile), `roses` and `garden` (corner drawings) as SVG in `assets/backgrounds/`, made by `docs/code/tools/backgrounds.py` (watercolor look with an feTurbulence filter); tokens `--note-<name>` and `--note-<name>-thumb` (close-up in the picker). Files: `assets/backgrounds/*.svg`, `js/components.js`, `js/i18n.js`, `styles/tokens.css`, `styles/app.css`, `tests/smoke.js`, `../tools/backgrounds.py`, `../../DESIGN.md`, `../../CHANGELOG.md`.
- [x] 66. **Voice recordings, photo alignment, book controls.** Microphone button in the attach row (MediaRecorder, 32 kbps, up to 5 min, Stop and insert / Cancel), saved with `store.saveImage` and referenced as `audio[data-audio]` (sanitizer allowlist; `richVoice()` shows the player in a display-only `span[data-voice]`, with the length fixed for webm); Android: `RECORD_AUDIO` + `WebChromeClient.onPermissionRequest`. Alignment button aligns the selected photo's paragraph. Background picker folded in a `details`. Book controls fixed above the bottom menu; book plant removed. Samples use the new blocks. Nested checklists stay checklists. Files: `js/editor.js`, `js/components.js`, `js/store.js`, `js/icons.js`, `js/i18n.js`, `js/pages/new.js`, `js/pages/diary.js`, `styles/tokens.css`, `styles/app.css`, `tests/smoke.js`, `android/app/src/main/AndroidManifest.xml`, `android/app/src/main/java/com/mydiary/app/MainActivity.java`, `../../CHANGELOG.md`, `../../README.md`.
- [x] 67. **Note box, lighter settings.** The pink highlight box title becomes "Note" / "Nota" (`box.gratitude` text only; the stored name `gratitude` stays so existing pages keep working). Theme and Language rows removed from Settings → Appearance (the home screen has both). Files: `js/i18n.js`, `js/pages/settings.js`, `tests/smoke.js`, `../../DESIGN.md`, `../../README.md`, `../../VERSION`, `../../CHANGELOG.md`.
