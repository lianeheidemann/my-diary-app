# Visual standard — My Diary

All visual values live in **`code/styles/tokens.css`**. New screens and components use **only** these variables: no loose `px` values or colors (`#...`) in `code/index.html`, `code/styles/*.css` (except `tokens.css`) or `code/js/`. The `node code/scripts/check.js` command (also run in CI) flags any value outside the standard.

> Need a value that doesn't exist? Add a token to `code/styles/tokens.css` (with a usage comment) and document it here — don't write the number directly in the component.

## Tokens

### Colors
| Token | Use |
|---|---|
| `--bg` | Page background |
| `--surface` | Cards, panels, fields, buttons |
| `--surface-2` | Secondary surface: toolbar, date box, navigation hover |
| `--ink` | Main text |
| `--muted` | Secondary text, inactive icons, placeholders (4.5:1 on every surface of its theme) |
| `--line` | Borders and dividers |
| `--accent` / `--accent-2` | Brand color (active, links, focus) / second gradient color and border hover |
| `--accent-soft` | Background of an active or selected item |
| `--on-accent` | Text/icon on `--accent` or `--gradient-accent`: white in the light theme, dark plum in the dark theme (the dark accent is light pink) |
| `--on-overlay` | Text/icon on `--overlay` (e.g. the remove button on a photo), white in both themes |
| `--gradient-accent` | Primary button and main shortcut background; goes from `--accent` to a 75% mix with `--accent-2`, so the text keeps 4.5:1 on both ends |
| `--danger` | Destructive actions and errors |
| `--paper*`, `--leaf*` | Book only: light paper in the light theme, dark plum paper in the dark theme |
| `--page-text-7` … `--page-text-20` | Text size chosen per page in the editor (7–20 px; default `--page-text-default`, set from Settings → Appearance with `applyTextSize`), applied as `.rich[data-size="N"]` |
| `--font-mono` | "Typewriter" font of the pages (Settings → Appearance → Font of the pages; `<html data-page-font="sans|serif|mono">`, none = Default) |
| `--note-paper` | Light base under a page image background (stays light in both themes) |
| `--note-*` | Page backgrounds chosen in the editor (same in both themes): `--note-rose`, `-peach`, `-lemon`, `-mint`, `-sky`, `-lavender`, `-lined`, `-dots`, `-sunset`, `-night`; their text colors `--note-ink`/`-muted`/`-accent` (and the `-night` versions); `--note-veil` over an image; illustrated and full-page ones (`ocean`, `petals`, `roses`, `garden`, `coffee`) below. `--paper-tint-mix`, `--paper-tint-base`: a chosen paper color. `--hl-custom-mix`: a highlighter in a chosen color |

The **dark theme is the default** (`<html data-theme="dark">`); light is optional via the theme button. The dark theme redefines the same variables in `[data-theme=dark]`. Components never test the theme — they only use the variables.

### Brand palette

The identity uses the icon's raspberry and light pinks: the light theme combines backgrounds with a slight pink tint, white surfaces and raspberry accents; the dark theme uses plum backgrounds and brighter pink accents. The `--paper*` and `--leaf*` tokens follow this palette too, without losing the comfortable reading of the book page.

### Typography
| Token | px | Use |
|---|---|---|
| `--text-2xs` | 10 | Bottom bar labels |
| `--text-xs` | 11 | Captions, metadata, uppercase labels |
| `--text-sm` | 13 | Labels, links, chips, card titles |
| `--text-base` | 15 | Body text (`body` default) |
| `--text-md` | 17 | Section title, book text |
| `--text-lg` | 21 | Brand, page title on phones |
| `--text-xl` | 28 | Book date, page title (minimum on desktop) |
| `--text-2xl` | 36 | Page title on desktop |

Weights: `--weight-regular` 400 · `--weight-medium` 500 · `--weight-semibold` 650 (buttons, labels, links) · `--weight-bold` 700 · `--weight-heading` 720 (titles).
Line heights: `--leading-tight` 1.2 (titles) · `--leading-normal` 1.5 · `--leading-relaxed` 1.75 (long text).
Fonts: `--font-sans` (interface) and `--font-serif` (book only).

### Spacing (4px base)
`--space-1` 4 · `--space-2` 8 · `--space-3` 12 · `--space-4` 16 · `--space-5` 20 · `--space-6` 24 · `--space-8` 32 · `--space-10` 40 · `--space-12` 48 · `--space-16` 64 · `--space-24` 96

Quick reference:
- Inside a component (icon ↔ text): `--space-2`
- Between items in a list/grid: `--space-3` (phone `--space-2`)
- Card padding: `--space-4`–`--space-5`; panel: `--space-6` (phone `--space-4`)
- Between page sections: `--space-8`–`--space-10`

### Radii, borders and shadows
| Token | Use |
|---|---|
| `--radius-sm` (8) | Tool buttons, calendar days |
| `--radius-md` (12) | Buttons, fields, navigation items, date box |
| `--radius-lg` (16) | Cards: shortcut, page, option |
| `--radius-xl` (20) | Panels and windows (`.card`) |
| `--radius-pill` / `--radius-round` | Chips / avatars and round buttons |
| `--border` | Default border for everything (1px `--line`) |
| `--border-strong` | Selected item (2px `--accent`) |
| `--shadow-md` | Panels; `--shadow-accent` on primary buttons |
| `--focus-ring` / `--selected-ring` | Field focus / selected item |

### Sizes
- Controls: `--control-h` 44 (header buttons, a form's fields and main buttons) and `--control-h-sm` 36 (editor tools; compact buttons `.btn-sm` and icon buttons `.icon-btn-sm` inside a card or list row; the editor's attach buttons). A list row is at least `--row-min-h` 48. The full table of which size goes where is in AGENTS.md → Component sizes. The toolbar is one row: `.tool-strip` scrolls sideways when the tools don't fit, and `.tool-more` at its end shows › (scroll on) or ‹ (back to the start), hidden when everything fits. The first group is the clipboard (select all, cut, copy, paste, and translate in the Android app): the app hides the phone's floating selection menu, and cut/copy/translate are `disabled` without selected text. Holding a tool (`RICH_REORDER_HOLD`, 1.5 s) puts the toolbar in `.reordering`: tools wiggle (`--wiggle-angle` 4deg, `--wiggle-duration` .28s; a dashed outline with reduced motion), the dragged one grows (`--drag-scale`) and `.tool-reorder` (Reset ↺, Done ✓) replaces ›. Meanwhile `.tool-order` opens under the toolbar: one row per tool (grip `⠿`, icon, full name; `--control-h` tall), a line between groups, the list at most half the screen high and scrolling, Reset and Done at the bottom. The order is the setting `toolOrder` (groups of commands, `RICH_TOOL_GROUPS` is the default). The last group, Page, holds Text size and Background (`RICH_PANEL_TOOLS`, reorderable like the rest): each opens its `.tool-panel` under the toolbar (the screen gives the panel's fields to `richToolbar`), at most `--tool-panel-max-h` (45% of the screen) high and scrolling; the open tool shows `aria-expanded`, and only one panel or palette row is open at a time.
- Icons: `--icon-xs` 14 · `--icon-sm` 18 (inside buttons) · `--icon-md` 20 (default) · `--icon-lg` 24 (cards) · `--icon-xl` 32 (brand).
- Zoom: `--zoom` (1 = 100%) is set on `<html>` together with CSS `zoom` (Settings → Appearance, 50–150%, 80% by default). Screen heights such as `100vh` must be written as `calc(100vh / var(--zoom))`, or they grow with the zoom.
- Lock screen: `--lock-key` 64 (PIN pad key) and the layer `--z-lock` (above the page and toasts, below dialogs).
- Layout: `--content-max`, `--sidebar-w`, `--reading-max`, `--card-min-h`, `--banner-min-h`, `--banner-feather`, `--option-min-h`, `--editor-min-h`, `--book-min-h`, `--nav-pad-bottom`.
- Editor: highlighter `--hl-yellow|green|pink|blue|orange` with `--hl-ink` (text on a mark) and text colors `--tc-red|orange|green|blue|purple|pink`, in two sets, `-light` (light paper) and `-dark` (dark paper): the theme picks one, and page backgrounds pick their own (`.nb` light, `.nb-night` dark) so the colors stay readable; `--radius-xs` rounds the marks. `--rich-img-small` 33% and `--rich-img-medium` 60% (photo sizes in the text; Large has no attribute and fills the width), `--sub-bullet-size` 0.8em (bullet of a sub-item). Snippet sizes `--rich-size-tiny|small|large|xl` (0.7, 0.85, 1.3, 1.6em, relative to the page text; the size tool's row) and the handwritten font `--font-hand` (system cursive on Android; the font tool has its own row: default, handwritten, serif, typewriter); `--rich-indent` 2em per indent step outside lists; `--quote-bar` 3px (side bar of quotes and highlight boxes). Highlight boxes reuse the highlighter and text color sets: Reminder `--hl-yellow` + `--tc-orange` bar, Idea `--hl-blue` + `--tc-blue`, Note `--hl-pink` + `--tc-pink`, Simple box (no title) `--hl-green` + `--tc-green`, text `--hl-ink`; their titles come from i18n through `--box-label-*` (set on `<html>` by `render()`). A box in any color (`data-box="custom"` + `data-box-color`, no title) is picked on the color wheel (`.color-picker`: `.color-wheel` with `--color-wheel` (hue = angle, saturation = distance), `--color-wheel-size` 168, knob `--color-wheel-knob` 22, brightness slider, preview, Apply); it starts at `--box-custom-default` and tints the paper with `--box-custom-mix` 40% of the color, so the text stays readable on light and dark paper. The same wheel (`js/color-wheel.js`, shared) ends the highlighter and text color rows: `data-hl` / `data-color="#rrggbb"`, the highlighter with `--hl-custom-mix` 60% of the color over the paper, the text in the color itself. Page backgrounds use it too (drawing and paper colors, see Backgrounds). Photo captions (`.rich-cap`) use `--text-sm`, italic, `--muted`, centered under the photo.

### Breakpoints
CSS does not accept variables in `@media`, so these are fixed:
- `max-width: 980px` — the sidebar disappears, the bottom bar appears.
- `max-width: 650px` — phone: 3/2-column grids, smaller titles, less padding.

Always test at **390px** (phone) and **1280px** (desktop), in the **light and dark** themes.

## Base components
Use these classes before creating a new one:

| Class | What it is |
|---|---|
| `.card` (alias `.panel`) | Window/panel: surface, border, `--radius-xl`, shadow. Add `.card-pad` for padding |
| `.btn` | Secondary button with a border |
| `.btn-primary` (alias `.primary`) | Main button with gradient |
| `.btn-sm` (with `.btn` / `.btn-primary`) | Compact button for a card or section head: `--control-h-sm`, `--text-sm`, `--shadow-sm` |
| `.icon-btn-sm` (with `.icon-btn` / `.btn-icon`) | Compact icon button inside a card or list row: `--control-h-sm` square, `--icon-sm`, no border until hover |
| `.rich img[data-img]` | Photo placed in a page's text: only the photo id is stored (see `js/editor/sanitize.js`); `hydrateRichImages(root)` loads it from the store, a tap opens `openLightbox`; inline-block, follows the paragraph's alignment |
| `.book-ribbon` | Bookmark ribbon at the top right of the book page (`--ribbon-w` × `--ribbon-h`); outline when off, filled `--accent` when this is the bookmarked page (`aria-pressed`). Store setting `bookmark` = page id; `#diary` without an id opens on it |
| Spiral binding | `styles/book-spiral.css`: the book sheet starts `--book-spiral-room` from the left; `.book-box:before` (holes, `--book-spiral-hole`) and `:after` (wire, `--book-spiral-ring`) repeat a 24 × 24 masked ring every `--book-spiral-step` over that edge. Pages change without animation. The header's star (`favButtonHtml` + `bindFavButton`, shared with the page view) marks the page on screen as a favorite, and its pencil (`headerButtons.edit`) opens it in the editor |
| Page header | The page view's actions are icons in the header: star `.fav-btn` (filled `--accent` with `aria-pressed=true`), pencil `headerButtons.edit(id)` (star and pencil also in the Diary header), trash. No buttons under the text |
| `.settings-help` | Round "?" button next to a section title (`extra` of `section()` in Settings); opens `infoDialog(message)` (one OK button, focus returns to the "?") |
| `.new-banner` | Home only: wide "New page" banner with the gradient, `--banner-min-h` tall, soft waves and a decorative feather (`--banner-feather`, `aria-hidden`) |
| `.btn-icon` (alias `.icon-btn`) | Square icon-only button; add `.btn-round` for a round one |
| `.chip` (alias `.tag-chip`) | Rounded label; `.selected` when active |
| `.field` + `label` + `.input`/`select`/`textarea` | Form field; `.field-ico` for a left icon |
| `.form-stack` | Vertical stack of fields |
| `.section-head` | Section title + link on the right |
| `.pages` + `.page` | Page list (compact cards: `--date-box-sm`, small padding, so they stay lower than the home shortcuts) |
| `.text-link` | Highlighted text link |
| `.simple-empty` + `.empty-icon` | Empty state of a list (use `pageList(list, {title, hint})`, which builds it) |
| `toast(msg)` | Quick notice at the bottom that disappears on its own ("Page saved") |
| `confirmDialog({message, confirmLabel, danger})` | Confirmation before a destructive action; returns `Promise<boolean>`. Don't use `confirm()`/`alert()`: they don't show on Android |
| `.field-error` | Error message below a field |
| `photoGrid(ids)` + `hydratePhotos(el)` | Photo thumbnails (tap enlarges in `.lightbox`); `{removable:true}` shows the remove button |
| `resizeImage(file)` | Shrinks the photo (max. `PHOTO_MAX_SIDE`) before storing it |
| `tf('key', {value})` | i18n text with values (`{n} photos`) |
| `.visually-hidden` | Hides an element (e.g. an `<input type="file">` opened by a `<label>`) without removing it from screen readers |

| `.nb` + `.nb-<name>` | Page background (`noteBgClass(page.background)`); it also redefines `--ink`, `--muted`, `--accent` and `--line` inside, so components stay readable. Image backgrounds: `.nb-image` + `noteBgAttr()`, loaded by `hydrateNoteBackgrounds()` |
| `.rich` | Formatted page text (paragraphs, bulleted and numbered lists, sub-items, checklist, alignment via `data-align`, links); `richToolbar()` + `mountRichEditor()` build the editor |
| `.rich a` | Link in a page (`--accent`, underlined); only `http(s)` addresses survive `sanitizeHtml()`, always `target="_blank" rel="noopener noreferrer"` (the Android app opens them in the browser). The Link tool links the address at the cursor or the selection, or removes the link; pasted addresses become links |
| `.rich [data-hl]` / `[data-color]` + `.tool-palette` + `.swatch` | Highlighter and text color: the toolbar button opens a row of round swatches under the toolbar (the ✕ swatch removes); only the names in `RICH_HIGHLIGHTS` / `RICH_COLORS` are stored |
| `assets/samples/*.svg` | Illustrations of the sample pages, placed like photos (`img[data-img="img-sample-…"]`); `store.getImage()` serves them from the app files when the store doesn't have that id, so they never go into the store or backups. Pastel palette matching the page backgrounds |
| `.img-tools` + `.img-size` | Size bar over a photo tapped in the editor (Small / Medium / Large → `img[data-width]`); the photo gets `.rich-img-selected` while chosen |
| `.rich ul ul` | Sub-item: tapping the bullet tool again inside a bulleted list (or Tab) indents the item, with a smaller hollow bullet; a third tap goes back to plain text |

Text typed by the user always goes through `esc()` before going into HTML; a page's formatted text goes through `sanitizeHtml()` (via `pageHtml()`).

## Logo
The logo (quill + book) has two versions in `code/assets/icon/`: `diary-icon-pink-v3-2.png` (light theme) and `diary-icon-pink-v3-2-dark.png` (dark theme, light pink `#f9b4d3`). Use both `<img>` with the `logo-light` / `logo-dark` classes; the CSS shows the right one for the theme. Don't use the image as a CSS `mask`: the Android WebView blocks masks loaded from a local file.

## Icons
24×24 SVG, `stroke` of `--icon-stroke` (1.8), rounded corners, no fill. They live in the `icon` object in `code/js/icons.js` and are inserted with `I('name')`. Color always via `currentColor`.

## Text and languages
- English is the default language; Portuguese (pt-BR) is chosen with the EN/PT button on the home screen (saved in `localStorage`).
- All text comes from `code/js/i18n/en.js` and `pt.js` with `t('key')` (or `data-i18n="key"` in static HTML). Every key exists in `en` and `pt`; `check.js` flags it if one is missing.
- Short phrases; capitalize only the first word ("New page" / "Nova página").
- Dates with the formatting helpers (`Intl`), never built by hand.

## Accessibility
- **Contrast (WCAG AA):** text 4.5:1 (3:1 from 24px, or 18.66px bold) in both themes; check new color pairs before adding a token. `npm test` measures the contrast of every visible text and of the primary buttons on every route.
- **Names:** every button, link and field has an accessible name: visible text, a `<label for>`, or `aria-label` (with `t('key')`) on icon-only buttons. Images have `alt` (`alt=""` when decorative).
- **Focus:** fields and the editor show `--focus-ring` with an `--accent` border; never remove the outline of buttons without a replacement.
- **State:** the current menu item has `aria-current="page"`; toggles and choice chips use `aria-pressed`, background swatches `role="radio"` + `aria-checked`; notices use `role="status"`, errors `role="alert"`; dialogs are `role="alertdialog"` with `aria-modal`.
- **Motion:** animations and transitions stop under `prefers-reduced-motion: reduce`.

## New screen checklist
1. Create `code/js/pages/<screen>.js` with `pages.<screen>={title,sub,body}`, load it in `code/index.html` before `js/app.js` (and add it to the navigation, if needed). The screen's styles go in a `code/styles/<screen>.css` linked in `code/index.html` (after the files whose rules it builds on), or in the area file it belongs to.
2. Build it with the base components above; new styles only with tokens; sizes from the table in AGENTS.md → Component sizes; new text in `code/js/i18n/en.js` and `pt.js`.
3. `node code/scripts/check.js` with no errors.
4. Check at 390px and 1280px, light and dark, with no horizontal scrolling; `cd code && npm test` (it also checks names and contrast; see "Accessibility").
5. Update `VERSION` and `CHANGELOG.md` (see README → "How to release a version").

### Illustrated page backgrounds
`ocean`, `petals`, `roses` and `garden` are SVG drawings in `code/assets/backgrounds/`, generated by `docs/code/tools/backgrounds.py` (run it again after changing a drawing). Tokens: `--note-<name>` (the full background: drawing layers + paper color) and `--note-<name>-thumb` (a close-up for the 44px swatch). Rules: decoration only on the edges or very pale, so the center stays light and the text (`.nb` ink) readable; no text in the drawings.

### Sheet
The editor, the book and a page with a background are a **sheet** (`sheetHtml()` and `fitSheets()` in `code/js/components/sheet.js`, styles in `code/styles/sheet.css`). `.sheet-box` takes the height left on the screen above the bottom bar (`--sheet-h`, set after each render and on resize; `--sheet-h-fallback` until then, never under `--sheet-min-h`, minus `--sheet-room` under it) and is a size container. `.sheet` inside carries the background and scrolls its content, so the picture stays still while the date, title and text scroll over it, like a notes app. Padding `--sheet-pad`. The book uses the same box, so the book page and the editor page have the same shape.
- **Editor:** a date line (the date as short text with ✎; a transparent date input over it opens the system picker; `js/pages/new/date-line.js`), "Tags ▾" and undo/redo on its right (`js/pages/new/tags-line.js`; the button is at most `--sheet-tags-max` wide and the line wraps under `--sheet-tags-min`), the big title (`--text-xl`, placeholder "Title"), the text across the full width, then the toolbar, which sticks to the bottom of the sheet while the text scrolls and rests above the other fields (`.sheet-extras`: photos, camera, voice). Text size and Background open from the toolbar (Page group).
- **Book:** ‹ 1/5 › and "Open page" stick to the bottom of the sheet, in the same place on every page.
- **Readability:** on a picture the title and text get a soft paper halo (`text-shadow` with `--note-paper`); the date, Tags ▾ and the page view's date sit on a paper pill instead (`--sheet-pill-mix`), and chips and buttons get no halo. Controls on the paper (toolbar, tags, other fields, buttons) keep the theme's colors through the `--ink-theme`, `--muted-theme`, `--accent-theme`, `--accent-soft-theme` and `--line-theme` aliases.

### Full-page pictures
`coffee` is a 3:4 watercolor cut in two (`code/assets/backgrounds/coffee-top.webp`, the flowers, and `coffee-bottom.webp`, the books; WebP quality 85). `--note-coffee` pins the top piece to the top of the sheet and the bottom piece to its bottom, both `min(100cqw, 75cqh)` wide (full width on a phone, the picture's own scale on a wide screen), with the paper color in between, so nothing is stretched or cropped at any screen height or zoom. List cards use `--note-coffee-card` and swatches `--note-coffee-thumb`. To add one: a 3:4 picture with a plain, light middle (1500×2000 is sharp everywhere), cut into top and bottom pieces, the three tokens, `NOTE_BACKGROUNDS`, and `bg.<name>` in both languages.

Whole pictures (`<name>.webp`, 3:4, WebP quality 78, listed in `NOTE_PICTURES`) get `.nb-pic` and one token `--note-<name>`: they cover the sheet from the bottom up. Pictures with a drawing only at the bottom and a plain top are `'low'` (`.nb-pic-low`): the drawing keeps its 3:4 scale at the bottom and the rest is their sky color `--note-<name>-sky`. Swatches and list cards show the bottom of the picture. Dark backgrounds (`NOTE_DARK`: night, indigo and the dark photos) get `.nb-dark`: light text, the dark highlighter set, a night-blue halo and pills, and on pictures the veil `--note-veil-dark`. Graph paper (`grid`, `gridFine`) and `indigo` are drawn in CSS.

### Background colors
`.nb` draws the background from `--nb-bg` (set by each `.nb-<name>`) under two optional layers: the drawing's colors (`data-tone` + `--nb-tone`, blend `hue`: the drawing keeps its shading in the chosen hue) and the paper color (`data-paper` + `--nb-paper`, blend `multiply` with `--paper-tint-mix` 30% of the color over `--paper-tint-base`, so the text stays readable). Pages keep them as `bgTone` / `bgPaper`; `noteColorAttr()` writes them in HTML and `setNoteColors()` on screen. They are chosen on the shared color wheel in the background picker (Original or the wheel, per row), with a live preview.
