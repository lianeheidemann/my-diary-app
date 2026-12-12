# Changelog

All notable changes to My Diary. Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.17.1] - 2026-12-12

### Fixed
- **Leaving a highlight box or a quote**: pressing Enter on an empty line of a box (or a quote) now ends it and gives a normal line, so you can keep writing below a box at the end of the page.

## [2.17.0] - 2026-12-12

### Added
- **Paste photos into the text**: tap an image in the keyboard's clipboard (e.g. Gboard) or use the Paste button with an image copied, and it goes in at the cursor like a gallery photo (resized, sizable, with a caption). On a computer, Ctrl+V with an image works too.

## [2.16.1] - 2026-12-11

### Fixed
- **"Back up now" always makes a copy**: tapped while an automatic copy was still finishing, it used to only wait for that one; now it waits and then copies again, so the latest changes are in the file.

## [2.16.0] - 2026-12-11

### Added
- **Star in the Diary header**: mark the page you are reading as a favorite, next to the pencil. It fills when the page is a favorite and follows the page as you turn.

## [2.15.2] - 2026-12-11

### Fixed
- **Better proportions**: tag rows are slimmer, with smaller edit and delete buttons and a compact "+ New tag"; the photo, camera and microphone buttons under the editor are small squares instead of three wide boxes.

## [2.15.1] - 2026-12-11

### Changed
- **Size and font of the selection are two tools**: the Aa tool now opens only the sizes, and a new Font tool next to it opens the fonts (default, handwritten, serif, typewriter), each in its own row.

## [2.15.0] - 2026-12-11

### Changed
- **Text size and Background are in the editor's toolbar**: two new tools (Page group) open their options right under the toolbar, where the colors open. Like the other tools, hold one to move it anywhere in the bar. The card under the text keeps only photos, camera and voice.

## [2.14.0] - 2026-12-11

### Added
- **16 new page backgrounds**: grid paper (large and fine squares), indigo, bike & cat, study time, cosmos flowers, pastel hills, pink clouds, moonlit lake, northern lights, violet peaks, dusk sky, dreamy planets, starry sunrise, sea at sunset and starry lake. On the dark ones the text turns light, over a soft veil so it stays readable.

## [2.13.1] - 2026-12-11

### Added
- **Pencil in the Diary header**: edits the page you are reading, next to the theme and search buttons.

### Changed
- **Favorite is a star at the top of a page**, next to the pencil and the trash; it fills when the page is a favorite. The Favorite and Edit buttons under the text are gone.

### Removed
- **The page-turn animation** in the Diary: pages change at once again. The spiral stays.

## [2.13.0] - 2026-12-11

### Added
- **The Diary looks like a spiral notebook**: rings along the left edge of the page.
- **Pages turn like a real diary**: going to the next page lifts the sheet off on its spiral; going back brings the earlier page down again. With "reduce motion" on in the phone, the page just changes.

## [2.12.3] - 2026-12-10

### Fixed
- **Tags, the date and the buttons stay crisp on picture backgrounds**: the white glow is now only on the title and the text; the date and Tags ▾ sit on a soft paper pill.

## [2.12.2] - 2026-12-10

### Changed
- **Edit page lights Pages** in the bottom bar (it showed Diary). A new page still belongs to the Diary.

## [2.12.1] - 2026-12-10

### Changed
- **Zoom starts at 80%**, so more of the page fits on the screen. A zoom you already chose is kept; Reset goes back to 80%.
- **Cleaner editor**: the notices "Editing a page…" and "Saved automatically at…" no longer show under the date (the page still saves by itself).

### Internal
- Code split into smaller files, one job each: data layer (`js/store/`), shared components (`js/components/`), the PIN pad (`js/lock/pad.js`), the editor screen (photos and voice, autosave), page text helpers, the Android WebView setup and system bars, and the data and clipboard tests.

## [2.12.0] - 2026-12-10

### Added
- **Help about background pictures**: a ? next to Background explains the size, shape and format that work best for a full-page picture.

### Changed
- **Pages are full-screen sheets**, like a notes app: the background fills the screen and stays still while the date, title and text scroll over it, in the editor, the page and the book. The book page has the same shape as the editor's.
- **Editor**: at the top, the date as short text with ✎ (tap to change it), **Tags ▾** and undo/redo, then a big Title. The text uses the full width; the editing bar comes after it, stays at the bottom of the sheet while you write, and rests above Text size. Tags moved from the fields below the text to the date line.
- **Book**: ‹ 1/5 › and Open page stay at the bottom of the page.
- **Coffee & books**: the flowers stay at the top of the screen and the books at the bottom, at any screen size and zoom; the text is no longer squeezed into a window in the middle.

## [2.11.1] - 2026-12-10

### Changed
- **Pages are sheets**: a new page in the editor, and a page with a background, start as a full sheet (3:4) instead of a short strip; longer text makes them taller. On wide screens the sheet is as tall as the book.
- **Coffee & books fills the width at any zoom** (50% to 150%) on the phone.

## [2.11.0] - 2026-12-10

### Added
- **Coffee & books background**: a full-page watercolor. The page keeps the picture's shape and the text scrolls inside its empty middle, so the picture stays still and never stretches, at any zoom, in the editor, the page and the book.
- **Tool order panel**: when you hold a tool to reorder, a list opens under the toolbar with every tool by its full name. Hold a row by ⠿ and drag it up or down (or use ↑ / ↓); the toolbar follows at once. Done and Original order are at the bottom of the list.
- **Background colors**: under the background swatches, choose **Drawing colors** (the same drawing in another color) and **Paper color** on a color wheel, with a live preview on the page. Original brings back the colors of the background. Shown in the page, the book and the list.
- **Highlighter and text in any color**: the highlighter and text color rows end with a color wheel, like the highlight boxes. The highlighter lets the paper show through, so the text stays readable.

## [2.10.1] - 2026-12-10

### Changed
- The newest sample page ("Thoughts on the tech event") uses the **Under the sea** paper, with the fish. Samples you edited keep their own background.

### Fixed
- The toolbar order test waits for the order to be saved (it failed on slower machines).

## [2.10.0] - 2026-12-10

### Added
- **Highlight box in any color**: the box row has a color wheel. Choose the color on the wheel (and its brightness), see a preview, and tap Apply. The box has no title, like Simple box, and its color tints the paper so the text stays readable on light and dark pages.
- **Reorder the toolbar**: hold a tool for a moment and the tools start to wiggle. Drag them to put the ones you use most first, then tap ✓ (or anywhere outside). The order is kept, also in backups; the ↺ button brings back the original order.

### Fixed
- The toolbar scroll test waits long enough on slower machines (the toolbar has more tools since 2.9.0).

## [2.9.0] - 2026-12-10

### Added
- Editor toolbar: **Select all, Cut, Copy, Paste and Translate** buttons, first in the toolbar. Cut, Copy and Translate turn on when text is selected; Translate opens the phone's translator.

### Changed
- Selecting text in the editor no longer shows the phone's floating menu over the text; the toolbar buttons replace it (the selection handles stay).

## [2.8.3] - 2026-12-08

### Changed
- Settings: shorter, without the explanation lines under Your name, Zoom, Font of the pages and Default text size.
- Documentation updated for an APK-only app (how to install, current screens and settings, Android bridges, assets).
- README: new interface screenshots (dark and light): home, editing a page, the book and the calendar; the wide-screen (browser) image and the "prototype" badge are gone.
- Code split into smaller files (editor features, translations, styles per area, tests per area, Android classes per feature); the app is unchanged.

### Removed
- The web version on GitHub Pages: the app is now only the Android APK (Releases). The Pages workflow, the browser install manifest, the favicon and the browser bar color are gone; nothing changes inside the app.

## [2.8.2] - 2026-12-08

### Changed
- README: new interface screenshots (2.5): home, new page, the book with its bookmark, and the Pages list.

## [2.8.1] - 2026-12-07

### Changed
- The pink highlight box is now titled **Note** (Nota in Portuguese) instead of Gratitude. Pages that already use it keep working and show the new title.
- Settings: the Theme and Language choices are gone from Appearance, since the home screen already has them.

## [2.8.0] - 2026-12-07

### Added
- **Photo size in the text**: tap a photo in the editor to choose Small, Medium or Large. Small photos can sit side by side. The size is shown in the page and the book.
- **Links**: a new Link button in the editor turns the web address at the cursor (or a selection) into a clickable link, and tapping it inside a link removes it. Addresses you paste become links on their own. Links open in the browser.
- **Highlighter and text color**: two new buttons in the editor open a row of colors under the toolbar. The highlighter marks the selected text like a marker pen (yellow, green, pink, blue, orange); text color paints the letters (red, orange, green, blue, purple, pink). Choosing another color replaces it; ✕ removes it. Both have lighter/darker versions so they stay readable in the light and dark themes.
- **Sub-items in bulleted lists**: tapping the bullet button again on a bulleted item makes it a sub-item, more indented with a smaller bullet; a third tap goes back to plain text. Tab / Shift+Tab also work.
- **Undo and redo**: two arrows next to "Your page" undo and redo the last changes (typing, formatting, photos), useful on phones where there is no Ctrl+Z. Ctrl+Z / Ctrl+Y also work.
- **Size and font of a snippet** (Aa button): very small, small, normal, large or very large, and a handwritten, serif or typewriter font, only for the selected text.
- **Clear formatting**: removes bold, italic, colors, highlight, size and font from the selection (or from the paragraph at the cursor) at once.
- **Indent outside lists**: two buttons move a paragraph right or back (up to 4 steps); inside a list they make or undo a sub-item.
- **Quote**: a block with a colored bar on the side, for sentences that matter.
- **Highlight box**: a colored post-it-like block titled Reminder, Idea or Gratitude, or a green Simple box with no title (write your own if you want); paragraphs of the same box in a row join into one.
- **Divider line**: separates subjects inside the same page.
- **4 illustrated page backgrounds**: Under the sea (little fish and bubbles at the bottom), Little flowers (pale watercolor flowers spread over pink paper), Roses (rose bouquets in two corners and golden sprigs in the others) and Watercolor garden (coral and blue flowers with leaves on the four corners). The center stays light so the text is easy to read.
- **Voice recordings**: a microphone button next to the photo buttons records a short audio (up to 5 minutes) and places a player in the page; Stop and insert or Cancel. The recording is stored with the page and goes into the backups. On Android the app asks for the microphone the first time.
- **Photo alignment**: with a photo selected, the alignment button moves it left, center, right or justified with its paragraph.
- **Photo captions**: tap a photo in the editor and choose Caption to write a short text that appears under it (empty removes it). The two sample illustrations have captions.

### Changed
- The 5 sample pages now also use quotes, highlight boxes (Idea, Reminder, Gratitude), divider lines, snippet sizes, the handwritten and typewriter fonts and an indent.
- The background picker of the editor starts folded, showing the current background; tap it to see all the options.
- Book: the ‹ › buttons and the page counter stay in the same place on the screen (above the bottom menu on phones), so turning pages does not move them.
- Book: the plant drawing is gone; only the page background is shown.
- The editor's note now says changes are saved automatically.
- The editor toolbar has a new group (highlighter, text color, link) and stays in **one row**: when the tools don't fit (phones), the row slides sideways and a **›** arrow at its end shows the hidden ones; at the end it becomes **‹** to go back.
- The 5 sample pages now show the new features: highlighter, text colors, sub-items, a link and two new illustrations (two cups of coffee, medium size, in "A conversation that inspired me"; a bowl of lemon pasta, small size, in "Small wins"). Samples you never edited update by themselves; edited ones keep your text.

### Fixed
- Tab (or indent) in a checklist made a bulleted sub-item; it now makes an indented checklist item.
- The photo bar (Small, Medium, Large, Caption) had dark text on a dark bar over page backgrounds and could go past the editor's right edge.
- The largest size in the Aa row did not fit its circle.
- Text colors and highlights stay readable on the light page backgrounds in the dark theme (and on "night" in the light theme).
- Adding a photo while text was selected replaced the selected text with the photo; the photo now goes after it.
- Checking a checklist box or changing the list type in the editor now also triggers the autosave.

## [2.7.0] - 2026-12-07

### Added
- **Autosave in the editor**: a page saves itself 1.5 seconds after you stop typing (text, title, date, tags, size, background, photos), when you leave the screen and when the app goes to the background — no need to tap Save. A new page is created on the first autosave and updated after that; an empty editor creates nothing, and emptying an existing page does not erase it. "Saved automatically at 10:32" appears at the top of the form. Save still saves and closes the editor.
- The automatic backup saves the page being written before copying, so the copy includes it.

## [2.6.0] - 2026-12-06

### Added
- **Automatic backup** (Android app): in Settings → Your data, choose a file once in the Save as screen (pick Google Drive to keep a copy in the cloud). After that, the whole diary, photos included, replaces that file every time you leave the app after a change. "Back up now", "Change file" and "Turn off"; Settings shows the file and the time of the last copy, and warns if the file can no longer be reached. No Google sign-in needed. To restore, use Import backup and open the file from Drive. In the browser, the option shows "available in the app".

### Fixed
- Web version (GitHub Pages): after an update the browser could keep showing the old screens (cached files). Each version is now published with versioned file links, so the browser always loads the new files. The Android app is unchanged.

## [2.5.0] - 2026-12-02

### Added
- **Bookmark in the book**: a ribbon at the top right of each page marks it (tap again to remove). Opening the Diary goes straight to the bookmarked page; without a bookmark (or if that page was deleted) it opens the latest page. One bookmark for the whole book, kept in backups.

### Changed
- The Diary icon in the menu and the bottom bar is now an open book.
- Settings → Appearance: the font of the pages is chosen from a drop-down list, like the text size.

## [2.4.0] - 2026-12-02

### Added
- **Text of the pages** in Settings → Appearance: the font (Default, Without serif, With serif or Typewriter) and the default size (7 to 20, 14 by default), saved on this device. They apply to the editor, the page and the book; the rest of the app keeps its font. Each page can now choose a size from 7 to 20.

### Changed
- Book: the link under the page reads "Open page" ("Abrir página"); "Change view" was removed from the book (View is reached from Pages).
- **"Entry" is now "Page" everywhere** ("Registro" → "Página"): the screen of a page, buttons, messages, samples, settings and the whole documentation; in the code too (functions, files, CSS classes, route `#page/<id>`). Old `#entry/…` and `#registro/…` links still open the page, and data and backups saved by older versions are read as before.

## [2.3.1] - 2026-12-02

### Changed
- Tags: the list shows only the number of pages in parentheses, e.g. "(1)" (screen readers still hear "1 page").

### Fixed
- Book: the plant at the bottom of the page was drawn over the last lines of long pages; it now always stays behind the text.

## [2.3.0] - 2026-12-02

### Added
- **Photos in the middle of the text**: in the editor, the gallery and camera buttons now place the photo where the cursor is, between the lines of the page. Photos show in the page, the book and the cards' photo count; a tap opens them full screen. Removing a photo from the text deletes it when saving; deleting the page deletes its photos; backups include them. Older pages keep their photos attached below the text.
- **5 formatted samples** (English and Portuguese): bold and bullets; a checklist on lined paper; a numbered list with strikethrough on lemon; a centered quote with larger text on lavender; a finished checklist with right-aligned text on mint. Samples you never edited get the new versions; edited ones are kept.

### Changed
- **"Notes" is now "Pages"** ("Notas" → "Páginas"): menu, screen, route `#pages` and the whole documentation. Old `#notes` / `#notas` links still open Pages.
- Home screen: the search button was removed from the top (search is still on Pages, Calendar, Tags, Favorites and the other screens).

### Fixed
- Android: the gallery button under the editor did nothing, because the gallery returns the chosen photos as a list (multiple choice) and the app only read a single one. Now one or several photos are added.

## [2.2.0] - 2026-12-02

### Changed
- Settings → Profile: an OK button next to "Your name" saves the name (Enter and leaving the field still work); it sits at the right edge of the card.
- Zoom now goes from 50% to 150% (it was 80–150%).
- Settings: the theme and search buttons left the top of the screen (the theme is chosen in Appearance).
- Settings → Security: the note about the PIN (no encryption, keep a backup) moved behind a "?" button next to the title; tapping it shows the note with an OK button.
- View: removed the Book and Calendar options, which repeat the Diary and Calendar items of the menu; View now only chooses how Pages are shown (list, grid, timeline), the sorting and the tag filter.
- README: new interface screenshots (v2.1), with the dark and light images under the right labels.

### Fixed
- Settings on phones: the zoom slider has its own line, so it no longer shrinks to a stub at high zoom; at low zoom the cards fill the screen width.

## [2.1.0] - 2026-12-02

### Changed
- Home screen: the shortcuts that repeated the menu (Pages, Book, Calendar, Tags, Favorites) were removed; "New page" is now a wide banner with soft waves and a feather.
- Phone bottom bar: Tags and Favorites joined Home, Diary, Pages and Calendar (6 items).

## [2.0.0] - 2026-12-02

First complete version: every step of the roadmap is done (pages, book, calendar, tags, search, backup, photos, PIN and fingerprint lock, daily reminder, backgrounds, text size, zoom), with a final accessibility review.

### Changed
- Accessibility review (step 26): secondary text in the light theme is a little darker, and text on pink buttons in the dark theme is now dark plum instead of white, so all text reaches WCAG AA contrast (4.5:1). The primary button gradient ends slightly darker for the same reason. The current menu item is announced to screen readers.
- README and DESIGN.md updated (screens, tests, accessibility rules).

### Removed
- An unused interface text ("More options").

## [1.11.0] - 2026-12-02

### Added
- **Text size per page**: in the editor, "Text size" chooses the size of the page's text from 7 to 16 (default 15), with a live preview; the page screen and the book use it too. Checklist boxes scale with the text.
- **Zoom** in Settings → Appearance: a slider from 80% to 150% enlarges or shrinks the whole app (text, buttons and spacing), with a Reset button; the choice is kept on this device.

### Changed
- Editor: the four alignment buttons became one; each tap switches to the next alignment (left → center → right → justified) and its icon shows the alignment of the paragraph where the cursor is. The toolbar now fits in one row on phones.
- Book: in the dark theme the page is now a dark plum paper with light text, instead of the bright page.
- Page lists (Home, Pages, Favorites, tags, search): lower, more compact cards (about 60 px instead of 82 px), so the home screen hierarchy is clearer.
- Home screen (phone): the app name and version at the bottom were removed; the version is still in Settings → About.

### Fixed
- New page at high zoom on phones: the form fields no longer stick out past the card (which could cause sideways scrolling).

## [1.10.0] - 2026-12-02

### Added
- **Editor: numbered list and alignment**: a numbered list button (it converts to and from bullets and checklist, the whole list at once) and four alignment buttons — left, center, right and justified — for each paragraph. The toolbar wraps onto two rows on phones. Alignment is stored as a fixed attribute the HTML filter knows (center, right, justify), never as free styles.
- **Your name** in Settings → Profile: the home greeting uses it ("Hi, Ana. How was your day?") and the sidebar avatar shows its initial. Without a name, the greeting is "Hi! How was your day?". The name was fixed in the app before.

### Fixed
- Checklist: the boxes were higher than the text on some phones; they are now centered on the first line of each item, also with larger system fonts.
- Page lists: a stray number (0, 1, 2…) appeared after the year under each page title.

## [1.9.0] - 2026-12-02

### Added
- **PIN lock** (step 21): in Settings → Security, set, change or remove a PIN (4 to 8 digits, typed twice). The lock screen appears when the app opens and when you come back after more than 10 seconds away (not after taking a photo or picking a file); "Lock now" shows it right away. Only a salted PBKDF2-SHA-256 hash of the PIN is stored, on this device only (not in backups). After 5 wrong attempts the app waits 30 seconds. "Forgot PIN?" erases the diary on this device (a backup can then be imported).
- **Fingerprint or face** (step 22, Android 9+): with a PIN set, Settings → Security can turn on unlocking with the fingerprint or face registered on the phone (it asks for it once to confirm it works). The lock screen then opens the system prompt by itself; the PIN keeps working as the alternative.
- **Content protection** (step 23, Android): while the PIN lock is on, the app shows a blank preview in the recent apps list and screenshots are blocked; it applies from the moment the app opens.
- **Daily reminder, Android side** (step 24): a daily notification at the chosen time (inexact alarm, so it needs no special permission and may arrive a few minutes late), scheduled again after a restart, an app update or a time-zone change; asks for the notification permission on Android 13+; tapping it opens the app.
- **Daily reminder** (step 25): in Settings → Daily reminder (Android app), turn the reminder on or off and choose the time; the notification text follows the app's language. In the browser, the section says it is available in the Android app. The "Coming soon" labels in Security and Daily reminder are gone.

### Changed
- Settings: removed the explanatory texts under Your data, Export backup, Import backup and About.

## [1.8.0] - 2026-12-02

### Added
- **Tags** (step 9): create, rename and delete tags on the Tags screen, with the real number of pages; open a tag to see its pages (`#tags/<id>`); choose tags (or create one) when writing a page; the page screen shows its tags.
- **Book** (step 10): pages through the real pages in chronological order, opening on the newest; turn pages with the arrows, by swiping or with the ← → keys; "n / total" indicator, the page's title and photos on the page, and a link to open the page (`#diary/<id>` opens a given page).
- **Calendar** (step 11): navigate between months (with a Today button), days with pages are marked and the month shows its page count; tapping a day lists its pages (`#calendar/YYYY-MM` and `#calendar/YYYY-MM-DD`).
- **Rich text editor** (step 13): bold, italic, underline, strikethrough, bulleted list and checklist (tap the box to check an item); formatting shows in the page and in the book. Pasted text comes in without formatting. Page text is stored as HTML limited to an allowlist (anything else, such as scripts or links, is removed on save, on display and on backup import); existing pages are converted automatically (data format version 3).
- **Search** (step 14): the search button opens `#search`; results by title, text and tag appear while typing, with the matching words highlighted. Every word must match; case and accents are ignored ("inspiracao" finds "Inspiração"). The address keeps the words (`#search/<words>`).
- **View** (step 12): the choice of book, list, grid, timeline or calendar, the sorting and the tag filter are saved; Pages shows the pages as a list, as a grid of cards with a preview of the text, or as a timeline grouped by month, with the chosen sorting and tag filter (shown at the top, with a button to remove the filter).
- **Page backgrounds**: in the editor, choose one of 10 backgrounds — rose, peach, lemon, mint, sky, lavender, lined paper, dotted paper, sunset and night — or an image from the gallery. The background shows in the editor, on the page screen, on the book page and on the grid cards, with text colors that stay readable in both themes. A background image is stored like a photo: included in backups and deleted with the page or when replaced.

### Changed
- Home screen: the decorative ✦ symbol on the welcome card was removed.
- Editor: the buttons that did nothing (text color, highlight, formula, more, text size, link, record audio) were removed.

## [1.7.0] - 2026-12-01

### Added
- Web version published to GitHub Pages (`.github/workflows/pages.yml`) on every push to `main`.

### Changed
- Documentation, code comments, file names and messages translated to English.
- Screen routes in English: `#home`, `#new`, `#page/<id>`, `#diary`, `#view`, `#pages`, `#calendar`, `#tags`, `#favorites`, `#settings` (files in `code/js/pages/` renamed to match). The old Portuguese routes (`#inicio`, `#registro/<id>`, `#configuracoes`…) still work.
- Preferences saved as `lang` and `theme`; choices saved under the old keys (`idioma`, `tema`) are still read. Stored diary data is unchanged.
- Icon files renamed from `diary-icon-rosa-*` to `diary-icon-pink-*`; Java package `com.mydiary.app` (the Android `applicationId` stays `com.meudiario.app`, so updates install over existing installs).
- `android.yml` workflow input renamed from `substituir_apk` to `replace_apk`.

## [1.6.0] - 2026-12-01

### Added
- **Photos in pages**: the gallery and camera buttons attach up to 10 photos (resized to at most 1600px), with thumbnails in the form (with remove), on the page screen (tap to enlarge) and an indicator on the list cards. A page can have only photos. Deleting the page deletes its photos; the backup includes them.
- Android: exporting a backup opens the system "Save as"; file fields open the system picker (gallery/files) and the camera when the page asks for a photo.
- **Backup**: in Settings → Your data, export a `my-diary-backup-YYYY-MM-DD.json` file (pages, tags and photos) and import it back, with a summary and confirmation before replacing; invalid or newer-version files are rejected.
- Data stored in **IndexedDB** (with room for photos), with automatic migration from the previous storage; if IndexedDB is not available, it stays on the old storage.
- **Settings** screen (gear on the home screen): theme, language, your data, security and reminder (coming soon) and version.

## [1.5.0] - 2026-12-01

### Added
- Real pages (steps 5–8): **save** a new page (date, title, text) with an "Page saved" notice; Home, Pages and Favorites show the pages stored on the device, with an empty-list screen; **view** a page (`#page/<id>`), **edit** it (`#new/<id>`) and **delete** it with confirmation; the **star** favorites it and is saved.
- Components: quick notice (`toast`), custom confirmation dialog (`confirmDialog`, works on Android), `pageList`/`pageCard` and `esc()` to show typed text safely.
- The screen test covers the full page flow (create, view, edit, favorite, delete, empty list).

### Changed
- `js/app.js` reorganized: each screen declares its own header buttons (`actions`), the back target (`back`) and can load data asynchronously; routes accept a parameter (`#screen/<id>`).

## [1.4.0] - 2026-12-01

### Changed
- Page list: below the title only the weekday and year are shown (day and month are already in the box on the left).
- Real dates: the home screen, new page and calendar use the device's date (previously fixed at 12/1/2026). The calendar builds any month, including 6-week ones.

### Added
- `code/README.md` explaining how the code is organized.
- Data layer `code/js/store.js` (pages, tags and settings on the device, asynchronous API, `schemaVersion` and migrations), with tests in `code/tests/store.test.js`. Not used by the screens yet.
- Screen test (`code/tests/smoke.js`, Playwright): opens the 8 routes at 390px and 1280px, in English/Portuguese and dark/light theme; fails on a JS error, a file that didn't load or horizontal scrolling. Runs in CI (`npm test` in `code/`).

## [1.3.2] - 2026-12-01

### Added
- Automatic release: on every push to `main`, CI publishes the `vX.Y.Z` release (from the `VERSION` file) with the `MyDiary-vX.Y.Z.apk` APK and the text of this CHANGELOG section, if it doesn't exist yet.

### Changed
- Interface code split into files: `styles/app.css`, `js/icons.js`, `js/dates.js`, `js/components.js`, `js/app.js` and one screen per file in `js/pages/` (no visual change). `check.js` now checks these files.
- APK and GitHub artifact are now named `MyDiary.apk` / `MyDiary-apk` (Gradle project `MyDiary`); releases titled "My Diary".
- CI actions updated (checkout v7, setup-java v6, setup-gradle v6, upload-artifact v7), removing the deprecated Node.js 20 warnings.

## [1.3.1] - 2026-12-01

### Fixed
- The Android adaptive icon now reserves a safe zone so the quill and book show without being cropped by the launcher.

## [1.3.0] - 2026-12-01

### Changed
- Dark mode is now the default on first launch (browser and Android, including the splash screen and system bars); the choice made with the theme button is still saved.

### Added
- Interface images in the README (`docs/images/`).

## [1.2.1] - 2026-12-01

### Fixed
- Header logo much lighter in dark mode (`diary-icon-pink-v3-2-dark.png`, pink `#f9b4d3`); light mode keeps the original artwork.

## [1.2.0] - 2026-12-01

### Added
- Interface in English by default ("My Diary"), with an EN/PT button in the home screen header to switch to Portuguese; the choice is saved.
- Text centralized in `code/js/i18n.js`; dates and calendar formatted in the chosen language.
- `check.js` verifies that English and Portuguese have the same text keys.

### Changed
- Android app and web manifest name: "My Diary".

## [1.1.2] - 2026-12-01

### Changed
- Light/dark theme palette aligned with the raspberry-pink tones of the app icon.
- Android system bars use the themes' background colors (`bg` / `bg_dark`).

## [1.1.1] - 2026-12-01

### Added
- Step-by-step implementation roadmap: `docs/code/step-by-step.md`.

### Changed
- Code (web interface, Android and scripts) moved to the `code/` folder.
- New brand artwork: `diary-icon-pink-v3-2.png` as the interface logo; `diary-icon-pink-v3-1.png` as favicon/manifest and base of the Android app icon (white quill and book over a pink gradient, with a monochrome version for themed icons).
- The development branch is now called `develop`; `main` receives the integrated versions.

## [1.1.0] - 2026-12-01

### Added
- Visual standard in `styles/tokens.css`: colors, font scale, spacing, radii, borders, shadows and sizes.
- Reusable base components: `.card`, `.btn`, `.btn-primary`, `.btn-icon`, `.chip`.
- `DESIGN.md` guide and assistant instructions in `AGENTS.md` / `CLAUDE.md`.
- Versioning: `VERSION` file as the single source, version shown in the app, `scripts/check.js` check in CI.

### Changed
- All CSS in `index.html` now uses the tokens (small 1–2px adjustments to unify sizes).
- Home screen shortcuts in 3 columns on desktop.

### Fixed
- Android app: content sat under the status bar and the system navigation buttons (Android 15+).

## [1.0.0] - 2026-12-01

### Added
- Android app (WebView) that packages `index.html`, with the theme synced to the system bars and the back button.
- CI workflow that builds the APK, runs lint and attaches the APK to releases of `v*` tags.

### Changed
- Phone screens aligned with the reference images (header with brand, back button, editor bars, book controls, view options).

### Fixed
- Horizontal scrolling on phones caused by long page titles.
- Broken settings icon and badly rendered theme/leaf symbols.
- Favorite star navigated to the book instead of marking the page.
- Light/dark theme is now remembered.
