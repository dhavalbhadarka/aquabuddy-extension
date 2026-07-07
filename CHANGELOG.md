# Changelog

## v2.2.0 — Pixel Buddy

**A new, optional character pack — a real pixel-art companion instead of a CSS-drawn shape.**
- New Settings toggle: **Pixel Buddy** (mutually exclusive with Buddy Mode). Off =
  Classic/Buddy work exactly as before. On = a two-frame pixel-art sprite
  (holding a water bottle / mid-sip) replaces the on-page character.
- Pixel Buddy doesn't live on the page between reminders — it stays
  off-screen and **walks in** from the bottom-right corner only when a
  reminder fires, shows its speech bubble, swaps to the drinking-pose
  sprite when you tap **Give Water**, then **walks back out**. The
  "Living Pet" setting doesn't apply while it's active.
- New `content/character-manager.js` provider (`pixelProvider`) following
  the existing Classic/Buddy plugin pattern — content.js and background.js
  needed no changes beyond the walk-in/out sequencing.

## v2.1.0 — Buddy Mode

**A new, fully optional character pack — the Classic system is untouched.**
- New Settings toggle: **Buddy Mode**. Off = everything works exactly as
  before, using the Classic droplet/shop system. On = a human companion
  (Boy in a blue hoodie, Girl in a pink hoodie, both always carrying a
  reusable water bottle) takes over the on-page character, drawn in the
  same CSS-vector style as the rest of the extension.
- **Buddy character** selection: Random, Boy, Girl, or Alternate every
  reminder. Random/Alternate only re-roll at the moment a reminder
  fires — the idle pet's identity stays stable between reminders.
- **Buddy Animation**, **Buddy Voice** (reads the current line aloud via
  the Web Speech API, pitched slightly per gender), and **Buddy
  Expressions** toggles, each independent.
- A 10-expression face system (Happy, Cute, Sad, Sleepy, Thinking,
  Excited, Surprised, Embarrassed, Confident, Thankful) driven purely by
  CSS attribute selectors off the current animation state — no JS
  per-expression logic needed.
- Buddy Mode's speech bubble adds a third **❌ Close** button (instant
  dismiss, no reaction) alongside the existing Give Water / Later.
- New dialogue library: ~90 Buddy-specific lines across reminder /
  thanks / later / auto-ignored / petted / idle-wave — kept separate
  from the droplet's lines so each character pack has its own voice.
  Auto-ignored (timeout) now plays a distinct, quieter line from an
  explicit "Later" click, matching the spec.

**Architecture — a real Character Engine, not a hardcoded if/else**
- New `content/character-manager.js`: the single place that decides
  Classic vs Buddy and exposes one interface (`dialogueFor`, `applySkin`,
  `speak`, `onAnimationState`, `sync`, `rollForReminder`) to `content.js`.
  `content.js`'s reminder state machine, XP calls, and timers are 100%
  unchanged — they just ask the manager for dialogue/visuals instead of
  calling `AquaDialog`/`applyCharacterSkin` directly.
- Both character layers live in the DOM side by side (`.aqua-classic-
  layer` / `.aqua-buddy-layer`), toggled via `display`, so switching is
  instant with no re-mount. Buddy's eyes/mouth/arms/feet reuse the exact
  same classes as the droplet's, so every existing state animation
  (blink, talk, drink, happy, sad, wave, alert...) works on Buddy Mode
  for free — no animation code was duplicated.
- Adding a third character pack later means adding one more entry to
  `providers` in `character-manager.js` plus a new CSS layer — nothing
  in `content.js` or `background.js` needs to change.

## v2.0.0 — Premium redesign pass

**Structure & code quality**
- Reorganized into `shared/`, `background/`, `content/`, `popup/`, `options/`.
- New `shared/tokens.css`: single source for colors across all 7 themes
  (was previously duplicated across `popup.css` and `options.css`).
- New `shared/components.css`: single source for buttons, cards, chips,
  switches, tabs, shop grid, theme grid, achievement rows (previously
  duplicated between popup and options stylesheets).
- New `shared/ui-shared.js`: shared render logic for the theme grid, shop
  grid, achievements list, and a generic accessible tab-bar controller
  (previously two near-identical copies in `popup.js` and `options.js`).
- `content.js` split into `pet-engine.js` (generic living-pet physics/
  interaction: wandering, drag-inertia, cursor-tracking eyes) and
  `content.js` (hydration-specific flow on top of it).
- Fixed a transform conflict where directional flip and state-animation
  keyframes both targeted the same element's `transform` — flip now
  lives on a dedicated `.aqua-visual` wrapper.

**The character is now a living desktop pet**
- Persistent mini (52px) idle presence on every page instead of
  appearing only during reminders.
- Idle wandering via CSS-transitioned `transform: translate()` (compositor-
  only, no per-frame JS layout work), paused automatically on hidden tabs.
- Cursor-aware pupils, draggable-with-inertia positioning, click-to-pet
  micro-interaction with a small daily-capped XP reward.
- Reminders now make the pet "perk up" (grow + bounce + talk) in place
  rather than sliding in from off-screen and back out again.

**New delightful, non-intrusive micro-interactions**
- Achievement/level-up toasts with a slide-in card, separate from the
  speech bubble, plus a lightweight confetti burst on level-up.
- Animated segmented tab bar with a sliding pill indicator (spring easing).
- Count-up number animation for XP and stats instead of instant jumps.
- A single, rare, one-per-session "still here" wave after long inactivity.

**Accessibility**
- `aria-live` announcements for reminders/toasts, auto-focus onto the
  primary action, `Escape` to snooze.
- Popup tabs are a real `role="tablist"` with arrow/Home/End keyboard nav.
- Visible `:focus-visible` ring everywhere.
- Explicit **Motion: Auto / Full / Reduced** setting on top of automatic
  `prefers-reduced-motion` support.
- Character widget is keyboard-focusable and activatable.

**New settings**
- "Living desktop pet" on/off toggle (falls back to reminder-only mode).
- "Auto" theme that follows the OS light/dark preference.
- Motion preference override.

## v1.0.0 — Initial build
- Core reminder loop, XP/level/achievement system, character shop,
  6 themes, statistics, Do Not Disturb, draggable character, synthesized
  sounds, 108 reminder lines.
