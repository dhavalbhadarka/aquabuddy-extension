/**
 * content/character-manager.js
 * The "Character Engine" — the single place that decides which character
 * *provider* is currently active (Classic vs Buddy) and exposes a uniform
 * API to content.js. The reminder flow in content.js (state machine, XP
 * calls, timers — all reused from before) is completely unaware of which
 * provider is active; it just asks this manager for dialogue, which DOM
 * layer to show, and which expression to apply.
 *
 * Adding a future character pack means adding one more entry to
 * `providers` below (and a new visual layer in character.css) — nothing
 * in content.js or background.js needs to change.
 */

function createCharacterManager({ characterEl, classicLayerEl, buddyLayerEl, pixelLayerEl, pixelImgEl, emojiOverlayEl, buddyFaceEl }) {

  // ---------- Provider: Classic (the original droplet / emoji-shop system, untouched) ----------
  const classicProvider = {
    id: 'classic',
    activate(state) {
      characterEl.setAttribute('data-mode', 'classic');
      characterEl.setAttribute('aria-label', 'AquaBuddy, your hydration companion. Press Enter to say hi.');
      characterEl.setAttribute('role', 'button');
      characterEl.setAttribute('tabindex', '0');
      this.applySkin(state);
    },
    applySkin(state) {
      const info = AQUA_CHARACTERS[state.character] || AQUA_CHARACTERS.drop;
      characterEl.setAttribute('data-character', state.character);
      if (state.character === 'drop') {
        emojiOverlayEl.textContent = '';
        characterEl.classList.remove('aqua-emoji-mode');
      } else {
        emojiOverlayEl.textContent = info.emojiFallback;
        characterEl.classList.add('aqua-emoji-mode');
      }
    },
    applyExpression() { /* the classic droplet has no expression system — no-op, by design */ },
    dialogue: {
      reminder: () => AquaDialog.reminderLine(),
      thanks: () => AquaDialog.thanksLine(),
      later: () => AquaDialog.sadLine(),
      ignored: () => AquaDialog.sadLine(),
      petted: () => AquaDialog.pettedLine(),
      idleWave: () => AquaDialog.idleWaveLine()
    },
    speak() { /* Classic mode has no voice feature — no-op */ },
    hasCloseButton: false
  };

  // ---------- Provider: Buddy Mode (human companions) ----------
  let currentBuddyGender = 'boy';

  function resolveBuddyGender(state) {
    if (state.buddySelection === 'boy' || state.buddySelection === 'girl') return state.buddySelection;
    if (state.buddySelection === 'alternate') return state.buddyCurrentPick === 'boy' ? 'girl' : 'boy';
    return Math.random() < 0.5 ? 'boy' : 'girl'; // 'random'
  }

  const buddyProvider = {
    id: 'buddy',
    applyGender(gender, state) {
      currentBuddyGender = gender;
      characterEl.setAttribute('data-mode', 'buddy');
      characterEl.setAttribute('data-buddy', gender);
      characterEl.setAttribute('aria-label', `AquaBuddy's ${AQUA_BUDDIES[gender].name}, your hydration companion. Press Enter to say hi.`);
      characterEl.setAttribute('role', 'button');
      characterEl.setAttribute('tabindex', '0');
      this.applyExpression('confident', state);
    },
    /** Non-reminder syncs (init, settings toggles) — keeps whichever buddy is already showing instead of re-rolling. */
    activate(state) {
      const gender = state.buddyCurrentPick || resolveBuddyGender(state);
      this.applyGender(gender, state);
    },
    /** The one moment Random/Alternate selection actually re-rolls: a new reminder starting. */
    rollForReminder(state) {
      const gender = resolveBuddyGender(state);
      this.applyGender(gender, state);
      return gender;
    },
    applySkin() { /* buddy skin (boy/girl) is fixed per pick, no shop swapping */ },
    applyExpression(name, state) {
      if (!buddyFaceEl) return;
      if (state && state.buddyExpressionsEnabled === false) {
        buddyFaceEl.removeAttribute('data-expr');
        return;
      }
      buddyFaceEl.setAttribute('data-expr', AQUA_EXPRESSIONS.includes(name) ? name : 'confident');
    },
    dialogue: {
      reminder: () => AquaDialog.buddy.reminderLine(),
      thanks: () => AquaDialog.buddy.thanksLine(),
      later: () => AquaDialog.buddy.laterLine(),
      ignored: () => AquaDialog.buddy.ignoredLine(),
      petted: () => AquaDialog.buddy.pettedLine(),
      idleWave: () => AquaDialog.buddy.idleWaveLine()
    },
    speak(text, state) {
      if (!state.buddyVoiceEnabled || !state.buddyMode) return;
      if (typeof window === 'undefined' || !window.speechSynthesis) return;
      try {
        window.speechSynthesis.cancel(); // never let utterances overlap
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 1.02;
        utter.pitch = currentBuddyGender === 'girl' ? 1.25 : 0.92;
        utter.volume = 0.85;
        window.speechSynthesis.speak(utter);
      } catch (e) { /* speech synthesis is best-effort only */ }
    },
    hasCloseButton: true,
    get currentGender() { return currentBuddyGender; }
  };

  // ---------- Provider: Pixel Buddy (single pixel-art companion, walk-in/out only) ----------
  const pixelProvider = {
    id: 'pixel',
    activate(state) {
      characterEl.setAttribute('data-mode', 'pixel');
      characterEl.setAttribute('aria-label', `AquaBuddy's ${AQUA_PIXEL_BUDDY.name}, your hydration companion.`);
      characterEl.setAttribute('role', 'presentation'); // decorative only — not clickable or focusable
      characterEl.setAttribute('tabindex', '-1');
      this.setPose('idle');
    },
    applySkin() { /* one fixed character — no shop/skin swapping */ },
    applyExpression() { /* sprite-based, no CSS expression system */ },
    setPose(pose) {
      if (!pixelImgEl) return;
      const rel = AQUA_PIXEL_BUDDY.poses[pose] || AQUA_PIXEL_BUDDY.poses.idle;
      pixelImgEl.src = chrome.runtime.getURL(rel);
    },
    dialogue: {
      reminder: () => AquaDialog.buddy.reminderLine(),
      thanks: () => AquaDialog.buddy.thanksLine(),
      later: () => AquaDialog.buddy.laterLine(),
      ignored: () => AquaDialog.buddy.ignoredLine(),
      petted: () => AquaDialog.buddy.pettedLine(),
      idleWave: () => AquaDialog.buddy.idleWaveLine()
    },
    speak() { /* no voice feature for Pixel Buddy — kept out of scope */ },
    hasCloseButton: true
  };

  const providers = { classic: classicProvider, buddy: buddyProvider, pixel: pixelProvider };
  let active = classicProvider;

  /** Maps a content.js animation state name to a sensible Buddy Mode expression. Purely cosmetic; classic mode ignores this entirely. */
  const EXPRESSION_FOR_STATE = {
    idle: 'confident', alert: 'surprised', talking: 'happy', drinking: 'cute',
    happy: 'excited', sad: 'sad', wave: 'happy', petted: 'embarrassed',
    sleeping: 'sleepy', thinking: 'thinking'
  };

  /** Call whenever content.js changes its animation state — keeps Buddy Mode's face in sync for free. */
  function onAnimationState(stateName, state) {
    if (active.id !== 'buddy') return;
    active.applyExpression(EXPRESSION_FOR_STATE[stateName] || 'confident', state);
  }

  function resolveProviderId(state) {
    if (state.pixelMode) return 'pixel';
    if (state.buddyMode) return 'buddy';
    return 'classic';
  }

  /** General sync for init/settings changes — switches provider if buddyMode/pixelMode changed, but never re-rolls which buddy is shown. */
  function sync(state) {
    const nextId = resolveProviderId(state);
    active = providers[nextId];
    classicLayerEl.style.display = nextId === 'classic' ? '' : 'none';
    buddyLayerEl.style.display = nextId === 'buddy' ? '' : 'none';
    pixelLayerEl.style.display = nextId === 'pixel' ? '' : 'none';
    active.activate(state);
    return nextId;
  }

  /** Called right as a new reminder starts — the one moment Random/Alternate selection actually re-rolls. No-op in Classic mode. */
  function rollForReminder(state) {
    if (active.id !== 'buddy') return null;
    return buddyProvider.rollForReminder(state);
  }

  async function persistCurrentPick() {
    if (active.id !== 'buddy') return;
    await AquaStorage.update(s => { s.buddyCurrentPick = buddyProvider.currentGender; return s; });
  }

  return {
    sync,
    rollForReminder,
    onAnimationState,
    persistCurrentPick,
    dialogueFor(kind, state) { return providers[resolveProviderId(state)].dialogue[kind](); },
    applySkin(state) { active.applySkin(state); },
    speak(text, state) { active.speak(text, state); },
    setPixelPose(pose) { if (active.id === 'pixel') pixelProvider.setPose(pose); },
    get hasCloseButton() { return active.hasCloseButton; },
    get activeId() { return active.id; }
  };
}
