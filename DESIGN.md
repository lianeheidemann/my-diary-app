# Visual standard — My Diary

All visual values live in **`code/styles/tokens.css`**. New screens and components use **only** these variables: no loose `px` values or colors (`#...`) in `code/index.html`, `code/styles/app.css` or `code/js/`. The `node code/scripts/check.js` command (also run in CI) flags any value outside the standard.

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
| `--entry-text-7` … `--entry-text-20` | Text size chosen per entry in the editor (7–20 px; default `--entry-text-default`), applied as `.rich[data-size="N"]` |
| `--paper-rose` / `-cream` / `-lavender` / `-night` (+ `-ink`, `-muted`, `-line`, `-margin`, `-edge`, `-spine`, `-leaf`, `-stem`) | Book papers chosen with the palette in the Diary (same in both themes); `.book[data-paper=…]` maps them onto `--paper*`, `--muted` and `--leaf*`. "classic" uses `--paper*` of the theme |
| `--entry-text-default` | Size of entries without their own size; set on `<html>` from Settings → Appearance (`applyTextSize`, 7–20, default 14) |
| `--note-paper` | Light base under an entry image background (stays light in both themes) |
| `--note-*` | Entry backgrounds chosen in the editor (same in both themes): `--note-rose`, `-peach`, `-lemon`, `-mint`, `-sky`, `-lavender`, `-lined`, `-dots`, `-sunset`, `-night`; their text colors `--note-ink`/`-muted`/`-accent` (and the `-night` versions); `--note-veil` over an image |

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
| `--radius-lg` (16) | Cards: shortcut, entry, option |
| `--radius-xl` (20) | Panels and windows (`.card`) |
| `--radius-pill` / `--radius-round` | Chips / avatars and round buttons |
| `--border` | Default border for everything (1px `--line`) |
| `--border-strong` | Selected item (2px `--accent`) |
| `--shadow-md` | Panels; `--shadow-accent` on primary buttons |
| `--focus-ring` / `--selected-ring` | Field focus / selected item |

### Sizes
- Controls: `--control-h` 44 (buttons, fields, icon buttons — minimum touch target) and `--control-h-sm` 36 (editor tools).
- Icons: `--icon-xs` 14 · `--icon-sm` 18 (inside buttons) · `--icon-md` 20 (default) · `--icon-lg` 24 (cards) · `--icon-xl` 32 (brand).
- Zoom: `--zoom` (1 = 100%) is set on `<html>` together with CSS `zoom` (Settings → Appearance, 50–150%). Screen heights such as `100vh` must be written as `calc(100vh / var(--zoom))`, or they grow with the zoom.
- Lock screen: `--lock-key` 64 (PIN pad key) and the layer `--z-lock` (above the page and toasts, below dialogs).
- Layout: `--content-max`, `--sidebar-w`, `--reading-max`, `--card-min-h`, `--banner-min-h`, `--banner-feather`, `--option-min-h`, `--editor-min-h`, `--book-min-h`, `--nav-pad-bottom`.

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
| `.rich img[data-img]` | Photo placed in an entry's text: only the photo id is stored (see `js/editor.js`); `hydrateRichImages(root)` loads it from the store, a tap opens `openLightbox`; inline-block, follows the paragraph's alignment |
| `.book[data-paper][data-font][data-branch]` | Book appearance (`bookLook()` / `bookLookDialog()` in `js/components.js`, store setting `bookLook`). The plant (`.book-branch`) is the last flex item of `.book`, so it never covers the text |
| `.settings-help` | Round "?" button next to a section title (`extra` of `section()` in Settings); opens `infoDialog(message)` (one OK button, focus returns to the "?") |
| `.new-banner` | Home only: wide "New entry" banner with the gradient, `--banner-min-h` tall, soft waves and a decorative feather (`--banner-feather`, `aria-hidden`) |
| `.btn-icon` (alias `.icon-btn`) | Square icon-only button; add `.btn-round` for a round one |
| `.chip` (alias `.tag-chip`) | Rounded label; `.selected` when active |
| `.field` + `label` + `.input`/`select`/`textarea` | Form field; `.field-ico` for a left icon |
| `.form-stack` | Vertical stack of fields |
| `.section-head` | Section title + link on the right |
| `.entries` + `.entry` | Entry list (compact cards: `--date-box-sm`, small padding, so they stay lower than the home shortcuts) |
| `.text-link` | Highlighted text link |
| `.simple-empty` + `.empty-icon` | Empty state of a list (use `entryList(list, {title, hint})`, which builds it) |
| `toast(msg)` | Quick notice at the bottom that disappears on its own ("Entry saved") |
| `confirmDialog({message, confirmLabel, danger})` | Confirmation before a destructive action; returns `Promise<boolean>`. Don't use `confirm()`/`alert()`: they don't show on Android |
| `.field-error` | Error message below a field |
| `photoGrid(ids)` + `hydratePhotos(el)` | Photo thumbnails (tap enlarges in `.lightbox`); `{removable:true}` shows the remove button |
| `resizeImage(file)` | Shrinks the photo (max. `PHOTO_MAX_SIDE`) before storing it |
| `tf('key', {value})` | i18n text with values (`{n} photos`) |
| `.visually-hidden` | Hides an element (e.g. an `<input type="file">` opened by a `<label>`) without removing it from screen readers |

| `.nb` + `.nb-<name>` | Entry background (`noteBgClass(entry.background)`); it also redefines `--ink`, `--muted`, `--accent` and `--line` inside, so components stay readable. Image backgrounds: `.nb-image` + `noteBgAttr()`, loaded by `hydrateNoteBackgrounds()` |
| `.rich` | Formatted entry text (paragraphs, bulleted and numbered lists, checklist, alignment via `data-align`); `richToolbar()` + `mountRichEditor()` build the editor |

Text typed by the user always goes through `esc()` before going into HTML; an entry's formatted text goes through `sanitizeHtml()` (via `entryHtml()`).

## Logo
The logo (quill + book) has two versions in `code/assets/icon/`: `diary-icon-pink-v3-2.png` (light theme) and `diary-icon-pink-v3-2-dark.png` (dark theme, light pink `#f9b4d3`). Use both `<img>` with the `logo-light` / `logo-dark` classes; the CSS shows the right one for the theme. Don't use the image as a CSS `mask`: the Android WebView blocks masks loaded from a local file.

## Icons
24×24 SVG, `stroke` of `--icon-stroke` (1.8), rounded corners, no fill. They live in the `icon` object in `code/js/icons.js` and are inserted with `I('name')`. Color always via `currentColor`.

## Text and languages
- English is the default language; Portuguese (pt-BR) is chosen with the EN/PT button on the home screen (saved in `localStorage`).
- All text comes from `code/js/i18n.js` with `t('key')` (or `data-i18n="key"` in static HTML). Every key exists in `en` and `pt`; `check.js` flags it if one is missing.
- Short phrases; capitalize only the first word ("New entry" / "Novo registro").
- Dates with the formatting helpers (`Intl`), never built by hand.

## Accessibility
- **Contrast (WCAG AA):** text 4.5:1 (3:1 from 24px, or 18.66px bold) in both themes; check new color pairs before adding a token. `npm test` measures the contrast of every visible text and of the primary buttons on every route.
- **Names:** every button, link and field has an accessible name: visible text, a `<label for>`, or `aria-label` (with `t('key')`) on icon-only buttons. Images have `alt` (`alt=""` when decorative).
- **Focus:** fields and the editor show `--focus-ring` with an `--accent` border; never remove the outline of buttons without a replacement.
- **State:** the current menu item has `aria-current="page"`; toggles and choice chips use `aria-pressed`, background swatches `role="radio"` + `aria-checked`; notices use `role="status"`, errors `role="alert"`; dialogs are `role="alertdialog"` with `aria-modal`.
- **Motion:** animations and transitions stop under `prefers-reduced-motion: reduce`.

## New screen checklist
1. Create `code/js/pages/<screen>.js` with `pages.<screen>={title,sub,body}`, load it in `code/index.html` before `js/app.js` (and add it to the navigation, if needed). The screen's styles go in `code/styles/app.css`.
2. Build it with the base components above; new styles only with tokens; new text in `code/js/i18n.js` (en + pt).
3. `node code/scripts/check.js` with no errors.
4. Check at 390px and 1280px, light and dark, with no horizontal scrolling; `cd code && npm test` (it also checks names and contrast; see "Accessibility").
5. Update `VERSION` and `CHANGELOG.md` (see README → "How to release a version").
