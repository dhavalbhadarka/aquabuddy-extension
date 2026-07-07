# AquaBuddy 💧
### Your Cute Water Reminder Buddy

AquaBuddy is a Manifest V3 Chrome Extension built around a **living desktop
pet** — a small character that stays on the page, wanders gently, notices
your cursor, can be dragged around or petted, and perks up in place to ask
for water instead of popping up like a notification.

Everything runs 100% locally. No account, no backend, no data ever leaves
your browser. See `CHANGELOG.md` for what changed in this redesign pass.

## Folder structure

```
manifest.json
shared/              Code and design tokens used by every surface
  constants.js         Data model: levels, characters, achievements, XP, themes
  storage.js           chrome.storage.local wrapper (defaults-merge + daily rollover)
  helpers.js           Pure helpers: level math, formatting, resolveTheme(), clamp/lerp
  dialog.js            100+ speech-bubble lines (reminder/thanks/sad/petted/idle-wave)
  audio.js             Web Audio API sound effects — no binary audio assets
  tokens.css           Design tokens + all 7 themes (single source, was duplicated before)
  components.css       Every reusable UI component (buttons, cards, tabs, shop, etc.)
  ui-shared.js         Shared render logic for popup + options (theme/shop/achievements/tabs)
background/
  background.js        Service worker: chrome.alarms scheduling, XP/streak/achievement logic
content/
  pet-engine.js         Generic living-pet mechanics: wandering, drag+inertia, cursor-eyes
  content.js             Hydration flow on top of pet-engine: reminders, toasts, confetti
  character.css           Droplet mascot shape + widget layout
  animations.css          Keyframes for every character state
popup/
  popup.html/css/js      Extension popup (Home, Stats, Shop, Achievements, Settings)
options/
  options.html/css/js    Full-page settings
assets/icons/           Generated PNG icons (16/32/48/128)
```

`shared/` is the key structural change from v1: theme colors, buttons,
tabs, shop grids, achievement lists, and their JS render logic used to be
copy-pasted between the popup and options page. They now live once and
are consumed by both.

## What makes it feel like a living pet, not a popup

- A **mini version of the character (52px)** sits on the page at all
  times (unless you turn this off in Settings), gently bobbing, blinking,
  and occasionally wandering a short, natural-looking distance.
- Its **eyes track your cursor** within ~190px, subtly, using a
  dedicated pupil element so it never fights the character's other
  animations.
- **Drag it anywhere** — releasing it applies real inertia (it slides
  and settles, like flicking a sticker), and its position is remembered
  forever.
- When a reminder fires, it **perks up in place** — grows, bounces,
  talks — instead of sliding on/off screen. When you respond, it shrinks
  back down and keeps living on the page.
- **Click it any time** for a small "petted" reaction (capped XP nudge,
  so it stays a delight rather than something to farm).
- A rare, one-per-session, non-nagging wave if you've been away a while.

## Accessibility

- Every animation respects `prefers-reduced-motion`, plus an explicit
  in-app **Motion: Auto / Full / Reduced** override in Settings.
- The reminder bubble is announced via an `aria-live` region; focus
  automatically moves to the primary action button; `Escape` snoozes.
- The popup's tab bar is a real `role="tablist"` with arrow-key/Home/End
  navigation and a visible focus ring throughout (`:focus-visible`).
- The character is a focusable, keyboard-activatable control
  (`Enter`/`Space`), not just a mouse target.
- Color tokens were re-tuned per theme for stronger text contrast.

## Performance notes

- The idle wander and drag-inertia animations move a single
  `transform: translate()` on a `position: fixed` root — compositor-only,
  no layout thrashing — and pause automatically when the tab is hidden.
- Cursor tracking is throttled to one calculation per animation frame.
- Popup stat numbers animate via a single cancel-safe `requestAnimationFrame`
  count-up helper instead of ad hoc timers per element.
- `contain: layout style` on the widget root limits reflow scope.

## Install (load unpacked)

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Visit any `http(s)://` page — the pet appears automatically. Use
   **Give Water Now** in the popup to preview the full reminder flow
   immediately.

## Notes on assets

The mascot is drawn entirely in CSS (no image sprites), and every sound
is synthesized with the Web Audio API — the extension ships with zero
binary asset dependencies beyond the toolbar icon. The nine non-default
shop characters currently render as an emoji inside the same animated
rig as the droplet; swapping in bespoke art per character is a scoped
change inside `content/content.js` (`applyCharacterSkin`) and
`content/character.css` (`.aqua-emoji-overlay`).

## Publishing to the Chrome Web Store

1. Bump `version` in `manifest.json`.
2. Zip the folder's *contents* (not the folder itself) — `manifest.json`
   must sit at the zip root.
3. Upload via the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
4. Use `STORE_LISTING.md` for the listing copy and `PRIVACY_POLICY.md`
   (hosted anywhere, e.g. GitHub Pages) for the privacy policy URL field.
