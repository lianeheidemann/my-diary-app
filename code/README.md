<h1 align="center">My Diary code</h1>

<p align="center">
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white">
  <img alt="CSS3" src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?style=for-the-badge&logo=javascript&logoColor=111111">
  <img alt="Android WebView" src="https://img.shields.io/badge/Android-WebView-3DDC84?style=for-the-badge&logo=android&logoColor=white">
  <img alt="Java 17" src="https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white"><br>
  <img alt="Gradle" src="https://img.shields.io/badge/Gradle-8.14.3-02303A?style=for-the-badge&logo=gradle&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-22-339933?style=for-the-badge&logo=nodedotjs&logoColor=white">
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-1.63.0-2EAD33?style=for-the-badge&logo=playwright&logoColor=white">
  <img alt="IndexedDB" src="https://img.shields.io/badge/IndexedDB-local%20data-4B65BA?style=for-the-badge">
</p>


This folder holds **all the code** of the app. It is **a single app**: the interface is built with web technology (HTML, CSS and JavaScript) and Android shows it full screen. There is no "web version" separate from the "Android version".

```
                 ┌──────────────────────────────┐
                 │    Interface (HTML + CSS + JS)    │  ← index.html, styles/, js/
                 └──────────────┬───────────────┘
           ┌───────────────────┴───────────────────┐
   preview in a browser (development)     on the phone (APK) — the only way the app is used
   tests and screenshots                  android/ packages the same interface
```

## How to run

| What | How |
|---|---|
| Preview while developing | Open `code/index.html` in a browser (only for testing; the app runs from the APK). |
| Check the standard | `node code/scripts/check.js` |
| Run the tests | `cd code && npm install && npm test` |
| Build the APK | `cd code/android && ./gradlew assembleRelease` → `android/app/build/outputs/apk/release/app-release.apk` |

## Structure

```
code/
├── index.html            Page skeleton and script LOAD ORDER
├── styles/
│   ├── tokens.css        Visual values: colors, fonts, spacing, borders (DESIGN.md)
│   └── <area>.css        Styles per area, only with tokens.css variables: base, layout, home, lists, calendar,
│                         photos, book, page, rich (page text), backgrounds, editor, settings, lock
├── js/
│   ├── i18n.js           The text dictionary (I18N); the texts are in i18n/en.js (default) and i18n/pt.js
│   ├── icons.js          SVG icons — I('name')
│   ├── dates.js          Today's date and date formats in the current language
│   ├── editor/           Rich text: sanitize.js (HTML allowlist, used everywhere), display.js (captions, voice
│   │                     players), toolbar.js, and the editor (editor.js) with one file per feature: selection,
│   │                     styles (colors, size, font, palettes), history (undo/redo), commands (toolbar buttons),
│   │                     wheel (any color for boxes, highlighter and text), lists, links, clipboard (select all, cut, copy, paste, translate), reorder (hold and drag the tools) + reorder-panel (the list of tools meanwhile),
│   │                     photos, insert (at the cursor)
│   ├── color-wheel.js    The color wheel (hue, saturation, brightness) shared by the editor and the background colors
│   ├── store.js          Data on the device (IndexedDB, localStorage fallback): pages, tags, photos, backup
│   ├── backup.js         Automatic backup (Android): copies the data to a file chosen once, e.g. on Google Drive
│   ├── voice.js          Voice recording for the editor (microphone, recording bar)
│   ├── lock.js           PIN lock: hash, lock screen, when to lock (Settings → Security)
│   ├── components.js     Screen registry (pages) and shared pieces: page card and list, notice, dialog, esc()
│   ├── pages/            One screen per file (home, page, pages, favorites…) or folder: new/ (create/edit, background
│   │                     picker and its colors) and settings/ (index + one file per section)
│   └── app.js            Navigation, header, language and theme — loaded last, ties it all together
├── assets/
│   ├── icon/             Logo (light and dark) shown in the interface; source of the app icon
│   ├── backgrounds/      Illustrated page backgrounds (SVG) and framed ones (a 3:4 WebP picture)
│   └── samples/          Illustrations of the sample pages (SVG)
├── scripts/check.js      Standard check (loose values, text in both languages, version)
├── tests/
│   ├── store.test.js     Data layer tests
│   ├── smoke.js          Runs the screen test: every screen (390px/1280px, EN/PT, dark/light) and each feature
│   └── smoke/            One module per area (routes, editor, book, lock…) and helpers.js (shared constants, checks)
├── package.json          npm commands (check, test) and the test tool (Playwright)
└── android/              Android project that packages the interface into the APK
```

## How the pieces fit together

1. `index.html` loads the scripts **in this order**: `i18n` (+ `i18n/en`, `i18n/pt`) → `icons` → `dates` → `store` → `editor/*` (sanitize, display, toolbar, the features, then `editor/editor.js`) → `components` → `lock`, `backup`, `voice` → `pages/*` (a screen's `index.js` before its other files) → `app`.
   The stylesheets: `tokens.css` first, then the area files; their order is part of the cascade (a later file wins on equal selectors).
   They are plain scripts (no `import`), because modules don't work when opening the file directly or inside the Android app.
2. Each file in `js/pages/` registers a screen:
   ```js
   pages.pages = {
     title: 'pages.title',            // text key (or a function of the route parameter)
     sub: 'pages.sub',                // line above the title
     body: async (param) => pageList(await store.listPages()),   // HTML; may await the store
     actions: (param) => headerButtons.theme(),  // optional: header buttons
     back: '#home',                   // optional: where the back button goes
     mount: (param) => { /* optional: wires up clicks once the screen is shown */ },
   };
   ```
   Routes with a parameter: `#page/<id>` calls `body('<id>')`.
3. `app.js` reads the address (`#pages`, `#calendar`…), builds the header and puts the screen's `body()` into `<main>`.
   Switching language or screen calls `render()` again.

## Everyday rules

- **Text:** never write phrases directly in the code. Create the key in `js/i18n.js` in both languages and use `t('key')`.
- **Visuals:** no loose `px` values or `#...` colors. Use `var(--token)` from `styles/tokens.css`. `check.js` flags them.
- **Page text:** it is HTML. Show it with `pageHtml(e)` (already sanitized) and search it with `pageText(e)`; never put a page's `body` into the page without `sanitizeHtml()`.
- **Dates:** use `today()` and the formats in `js/dates.js` (`dateMed`, `dateLong`…). Don't build dates by hand.
- **Data:** use the `store` API (`await store.listPages()`, `savePage`, `listTags`, `saveImage`, `exportAll`…). Don't access IndexedDB/localStorage directly. Changed the format? Bump `SCHEMA_VERSION` and add a migration to `MIGRATIONS`.
- **New screen:** create `js/pages/<screen>.js` (or a folder when it grows: `index.js` defines `pages.<screen>`, other files add to it with `Object.assign`), add the `<script>` to `index.html` before `app.js`, put the styles in `styles/<screen>.css` (linked in `index.html`) and the route in `ROUTES` of `tests/smoke/helpers.js`.
- **New editor feature:** a `js/editor/<feature>.js` with `richInstall<Feature>(ed)`, called from `mountRichEditor` in `js/editor/editor.js`; what it offers to the other features goes on `ed`.
- **New test:** a module in `tests/smoke/<area>.js` (`module.exports = async browser => …`, counting with `ctx`), listed in `AREAS` of `tests/smoke.js`.
- **New file loaded by the page:** make sure the `copyWebAssets` task in `android/app/build.gradle` includes it in the APK.

## Android-only parts (`android/`)

- `MainActivity.java`: opens the interface full screen, handles the back button, the system bars and content protection, and passes the system's answers (activity results, permissions) to the classes below.
- `WebBridge.java`: what the page calls (`window.AndroidApp`): `setTheme(theme)` (bar colors), `saveFile(name, type, content)`, automatic backup (`chooseAutoBackup`, `writeAutoBackup`, `getAutoBackup`, `stopAutoBackup`), daily reminder (`setReminder`, `cancelReminder`, `getReminder`), lock (`setSecure`, `canUseBiometric`, `biometric`), editor clipboard (`copyText`, `readClipboard`, `translate`).
- `PageEvents.java`: replies to the page (`window.onAndroidFileSaved(ok)`, `onAndroidAutoBackup`, `onAndroidReminder`, `onAndroidBiometric`, `onAndroidPause`…).
- `PageChromeClient.java`: file picker and camera for `<input type="file">`, microphone for voice recordings. `TextFiles.java`: system "Save as" and writing files. `AutoBackup.java`, `Biometric.java`, `Reminders.java` (with `ReminderReceiver.java`, which schedules and shows the notification).
- `EditorWebView.java`: the app's WebView without the phone's floating text-selection menu (the editor's toolbar has those buttons). `Clipboard.java`: copy, paste and translate for those buttons.
- `CameraPhotoProvider.java`: hands the camera app a temporary file for the photo.
- `res/`: app icon (quill and book over a pink gradient), bar colors and the name "My Diary".
- Gradle copies `index.html`, `styles/`, `js/` and `assets/` into the APK on every build.
- The APK version comes from the `VERSION` file at the repository root.
- The Java package is `com.mydiary.app`; the `applicationId` stays `com.meudiario.app` so updates install over existing installs.

## Names kept for compatibility

Up to 1.6.0 routes, files and keys had Portuguese names. So nothing breaks for existing users:
- `app.js` maps the old routes (`#inicio`, `#registro/<id>`, `#configuracoes`…) to the new ones (`ALIASES`).
- Preferences are saved as `lang`/`theme`, and the old `idioma`/`tema` are still read.
- The store's localStorage keys (`diario.dados`, `diario.img.*`, fallback and migration source) and the Android `applicationId` keep their original names.

## More details

- Visual standard and components: [`../DESIGN.md`](../DESIGN.md)
- Rules for coding assistants: [`../AGENTS.md`](../AGENTS.md)
- Roadmap of what's left to do: [`../docs/code/step-by-step.md`](../docs/code/step-by-step.md)
- Version history: [`../CHANGELOG.md`](../CHANGELOG.md)
