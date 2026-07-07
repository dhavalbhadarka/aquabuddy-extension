/**
 * content/content.js
 * Injects AquaBuddy as a persistent, living desktop pet (not a popup that
 * appears from nowhere): a small idle version of the character sits on
 * the page at all times, wanders gently, watches the cursor, and can be
 * pet or dragged. When a reminder fires it "perks up" in place — grows,
 * bounces, and talks — rather than sliding in from off-screen each time.
 */

(function () {
  if (window.__aquabuddyInjected) return;
  window.__aquabuddyInjected = true;

  const AUTO_IGNORE_MS = 25000;
  const IDLE_WAVE_AFTER_MS = 20 * 60 * 1000; // gentle, once-per-session, never nags

  let state = null;
  let ignoreTimer = null;
  let idleWaveTimer = null;
  let petEngine = null;
  let characterManager = null;
  let root, characterEl, bubbleEl, bubbleTextEl, heartsEl, sparklesEl, emojiOverlayEl, buddyFaceEl, pixelImgEl, liveRegion;
  let closeBtnEl = null;
  let reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let hasWavedThisSession = false;

  function el(tag, className, parent) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (parent) parent.appendChild(e);
    return e;
  }

  function buildEye(parent, side) {
    const eye = el('span', `aqua-eye aqua-eye-${side}`, parent);
    el('span', 'aqua-pupil-highlight', eye);
    return eye;
  }

  function build() {
    root = el('div', 'aqua-root aqua-entering');

    characterEl = el('div', 'aqua-character aqua-mini aqua-state-idle', root);
    characterEl.setAttribute('tabindex', '0');
    characterEl.setAttribute('role', 'button');
    characterEl.setAttribute('aria-label', 'AquaBuddy, your hydration companion. Press Enter to say hi.');
    el('div', 'aqua-shadow', characterEl);

    const visual = el('div', 'aqua-visual', characterEl);

    // ---- Classic layer: the original droplet/emoji-shop system, untouched ----
    const classicLayer = el('div', 'aqua-classic-layer', visual);
    const body = el('div', 'aqua-body', classicLayer);
    el('div', 'aqua-highlight', body);
    const eyes = el('div', 'aqua-eyes', body);
    buildEye(eyes, 'left');
    buildEye(eyes, 'right');
    el('span', 'aqua-blush aqua-blush-left', body);
    el('span', 'aqua-blush aqua-blush-right', body);
    el('div', 'aqua-mouth', body);
    el('div', 'aqua-arm aqua-arm-left', body);
    el('div', 'aqua-arm aqua-arm-right', body);
    const feet = el('div', 'aqua-feet', classicLayer);
    el('span', 'aqua-foot', feet);
    el('span', 'aqua-foot', feet);
    emojiOverlayEl = el('div', 'aqua-emoji-overlay', classicLayer);

    // ---- Buddy layer: the new optional human companions (Boy / Girl) ----
    const buddyLayer = el('div', 'aqua-buddy-layer', visual);
    el('div', 'aqua-buddy-backpack', buddyLayer);
    const buddyBody = el('div', 'aqua-buddy-body', buddyLayer);
    const buddyHead = el('div', 'aqua-buddy-head', buddyBody);
    el('div', 'aqua-buddy-hair', buddyHead);
    buddyFaceEl = el('div', 'aqua-buddy-face', buddyHead);
    el('div', 'aqua-buddy-eyebrow aqua-buddy-eyebrow-left', buddyFaceEl);
    el('div', 'aqua-buddy-eyebrow aqua-buddy-eyebrow-right', buddyFaceEl);
    const buddyEyes = el('div', 'aqua-eyes', buddyFaceEl);
    buildEye(buddyEyes, 'left');
    buildEye(buddyEyes, 'right');
    el('span', 'aqua-blush aqua-blush-left', buddyFaceEl);
    el('span', 'aqua-blush aqua-blush-right', buddyFaceEl);
    el('div', 'aqua-mouth', buddyFaceEl);
    el('div', 'aqua-buddy-expr-icon', buddyFaceEl);
    el('div', 'aqua-arm aqua-arm-left', buddyBody);
    el('div', 'aqua-arm aqua-arm-right', buddyBody);
    el('div', 'aqua-buddy-bottle', buddyBody);
    const buddyFeet = el('div', 'aqua-feet', buddyLayer);
    el('span', 'aqua-foot', buddyFeet);
    el('span', 'aqua-foot', buddyFeet);

    // ---- Pixel layer: the new pixel-art walk-in/out companion ----
    const pixelLayer = el('div', 'aqua-pixel-layer', visual);
    pixelImgEl = el('img', 'aqua-pixel-img', pixelLayer);
    pixelImgEl.alt = '';
    pixelImgEl.draggable = false;

    heartsEl = el('div', 'aqua-fx aqua-fx-hearts', characterEl);
    sparklesEl = el('div', 'aqua-fx aqua-fx-sparkles', characterEl);

    bubbleEl = el('div', 'aqua-bubble aqua-bubble-hidden', root);
    bubbleEl.setAttribute('role', 'dialog');
    bubbleEl.setAttribute('aria-modal', 'false');
    bubbleTextEl = el('div', 'aqua-bubble-text', bubbleEl);
    const actions = el('div', 'aqua-bubble-actions', bubbleEl);
    const giveBtn = el('button', 'aqua-btn aqua-btn-primary', actions);
    giveBtn.type = 'button';
    giveBtn.textContent = '💧 Give Water';
    giveBtn.addEventListener('click', onGiveWater);
    const laterBtn = el('button', 'aqua-btn aqua-btn-secondary', actions);
    laterBtn.type = 'button';
    laterBtn.textContent = '⏰ Later';
    laterBtn.addEventListener('click', onLaterClick);
    closeBtnEl = el('button', 'aqua-btn aqua-btn-close', actions);
    closeBtnEl.type = 'button';
    closeBtnEl.textContent = '❌';
    closeBtnEl.setAttribute('aria-label', 'Close');
    closeBtnEl.addEventListener('click', onClose);

    liveRegion = el('div', 'aqua-sr-only', root);
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.setAttribute('aria-atomic', 'true');

    document.documentElement.appendChild(root);

    characterEl.addEventListener('click', onCharacterClick);
    characterEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onCharacterClick(); }
    });
    bubbleEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !bubbleEl.classList.contains('aqua-bubble-hidden')) onLaterClick();
    });

    petEngine = createAquaPetEngine({
      root, characterEl, visualEl: visual, onPositionSettled: savePosition
    });

    characterManager = createCharacterManager({
      characterEl, classicLayerEl: classicLayer, buddyLayerEl: buddyLayer,
      pixelLayerEl: pixelLayer, pixelImgEl, emojiOverlayEl, buddyFaceEl
    });
  }

  async function savePosition(pos) {
    await AquaStorage.update(s => { s.characterPosition = pos; return s; });
  }

  function setCharState(cls) {
    const preserved = ['aqua-mini', 'aqua-emoji-mode', 'aqua-dragging'].filter(c => characterEl.classList.contains(c));
    characterEl.className = ['aqua-character', 'aqua-state-' + cls, ...preserved].join(' ');
    characterManager.onAnimationState(cls, state);
  }

  function announce(text) { liveRegion.textContent = text; }

  function showBubble(text, withActions) {
    bubbleTextEl.textContent = text;
    bubbleEl.classList.toggle('aqua-bubble-no-actions', !withActions);
    bubbleEl.classList.remove('aqua-bubble-hidden');
    announce(text);
  }
  function hideBubble() { bubbleEl.classList.add('aqua-bubble-hidden'); }

  function burstFx(container, symbol, count) {
    if (reducedMotion) return;
    container.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const p = el('span', 'aqua-fx-particle', container);
      p.textContent = symbol;
      p.style.setProperty('--angle', `${(360 / count) * i}deg`);
    }
    requestAnimationFrame(() => container.classList.add('aqua-fx-active'));
    setTimeout(() => { container.classList.remove('aqua-fx-active'); container.innerHTML = ''; }, 1200);
  }

  // ---------- Toasts (achievements / level-up) ----------
  function showToast(icon, title, desc) {
    const rect = characterEl.getBoundingClientRect();
    const toast = document.createElement('div');
    toast.className = 'aqua-toast aqua-toast-in';
    toast.style.left = Math.min(window.innerWidth - 280, rect.left) + 'px';
    toast.style.top = Math.max(12, rect.top - 70) + 'px';
    toast.innerHTML = `
      <span class="aqua-toast-icon" aria-hidden="true">${icon}</span>
      <div><div class="aqua-toast-title">${title}</div><div class="aqua-toast-desc">${desc}</div></div>
    `;
    document.documentElement.appendChild(toast);
    announce(`${title}. ${desc}`);
    setTimeout(() => {
      toast.classList.remove('aqua-toast-in');
      toast.classList.add('aqua-toast-out');
      setTimeout(() => toast.remove(), 260);
    }, 2600);
  }

  // ---------- Confetti (level-up only, capped particle count for perf) ----------
  function burstConfetti() {
    if (reducedMotion) return;
    const colors = ['#0ea5e9', '#22d3ee', '#8b5cf6', '#f472b6', '#f59e0b'];
    const rect = characterEl.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top;
    const count = 18;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('div');
      piece.className = 'aqua-confetti-piece';
      const angle = Math.random() * Math.PI - Math.PI / 2 - Math.PI / 2;
      const dist = 60 + Math.random() * 90;
      piece.style.setProperty('--cx', originX + 'px');
      piece.style.setProperty('--cy', originY + 'px');
      piece.style.setProperty('--cdx', Math.cos(angle) * dist + 'px');
      piece.style.setProperty('--cdy', (Math.sin(angle) * dist + 120) + 'px');
      piece.style.setProperty('--crot', `${Math.round(Math.random() * 720 - 360)}deg`);
      piece.style.setProperty('--cdur', `${900 + Math.random() * 500}ms`);
      piece.style.background = colors[i % colors.length];
      document.documentElement.appendChild(piece);
      piece.addEventListener('animationend', () => piece.remove());
      setTimeout(() => piece.remove(), 1700); // safety net
    }
  }

  // ---------- Pixel Buddy: walk-in / walk-out (hidden between reminders) ----------
  // Rests bottom-center (a little above the true bottom edge) and walks in/out from
  // the right side of the screen. Horizontal centering (-50%) and the off-screen
  // offset (+60vw) are combined in one transform so both can animate together.
  const PIXEL_BOTTOM_GAP = 48;
  const PIXEL_WALK_MS = 850;
  const PIXEL_HIDDEN_X = 'calc(-50% + 60vw)';
  const PIXEL_HOME_X = '-50%';

  function pixelSetOffscreen() {
    root.style.position = 'fixed';
    root.style.right = 'auto';
    root.style.top = 'auto';
    root.style.left = '50%';
    root.style.bottom = PIXEL_BOTTOM_GAP + 'px';
    root.style.transition = 'none';
    root.style.transform = `translateX(${PIXEL_HIDDEN_X})`;
    root.style.pointerEvents = 'none';
  }

  function pixelWalkIn() {
    const instant = !state.animationEnabled || reducedMotion;
    root.style.pointerEvents = '';
    if (instant) {
      root.style.transition = 'none';
      root.style.transform = `translateX(${PIXEL_HOME_X})`;
      return Promise.resolve();
    }
    return new Promise(resolve => {
      characterEl.classList.add('aqua-walking');
      requestAnimationFrame(() => {
        root.style.transition = `transform ${PIXEL_WALK_MS}ms var(--aqua-out-expo, ease-out)`;
        root.style.transform = `translateX(${PIXEL_HOME_X})`;
      });
      setTimeout(() => {
        characterEl.classList.remove('aqua-walking');
        resolve();
      }, PIXEL_WALK_MS);
    });
  }

  function pixelWalkOut() {
    const instant = !state.animationEnabled || reducedMotion;
    if (instant) {
      root.style.transition = 'none';
      root.style.transform = `translateX(${PIXEL_HIDDEN_X})`;
      root.style.pointerEvents = 'none';
      return Promise.resolve();
    }
    return new Promise(resolve => {
      characterEl.classList.add('aqua-walking');
      root.style.transition = `transform ${PIXEL_WALK_MS}ms var(--aqua-out-expo, ease-out)`;
      root.style.transform = `translateX(${PIXEL_HIDDEN_X})`;
      setTimeout(() => {
        characterEl.classList.remove('aqua-walking');
        root.style.pointerEvents = 'none';
        resolve();
      }, PIXEL_WALK_MS);
    });
  }

  // ---------- Reminder flow ----------
  async function playReminder() {
    if (document.fullscreenElement) return; // respect presentation / fullscreen DND
    state = await AquaStorage.get();
    if (!state.petEnabled && !state.pixelMode) root.classList.remove('aqua-quiet-hidden');

    const nextId = characterManager.sync(state);
    root.dataset.charMode = nextId;
    characterManager.rollForReminder(state);
    characterManager.persistCurrentPick();
    bubbleEl.classList.toggle('aqua-bubble-has-close', characterManager.hasCloseButton);
    AquaAudio.setEnabled(!!state.soundEnabled);
    clearTimeout(idleWaveTimer);

    if (state.pixelMode) {
      setCharState('idle');
      await pixelWalkIn();
      const line = characterManager.dialogueFor('reminder', state);
      showBubble(line, true);
      AquaAudio.pop();
      armIgnoreTimer();
      focusFirstAction();
      return;
    }

    const buddyAnimOff = state.buddyMode && !state.buddyAnimationEnabled;

    if (!state.animationEnabled || reducedMotion || buddyAnimOff) {
      petEngine.grow();
      setCharState('idle');
      const line = characterManager.dialogueFor('reminder', state);
      showBubble(line, true);
      characterManager.speak(line, state);
      if (state.soundEnabled) AquaAudio.pop();
      armIgnoreTimer();
      focusFirstAction();
      return;
    }

    petEngine.grow();
    setCharState('alert');
    AquaAudio.bubble();
    await wait(550);
    setCharState('idle');
    await wait(200);
    setCharState('talking');
    const line = characterManager.dialogueFor('reminder', state);
    showBubble(line, true);
    characterManager.speak(line, state);
    AquaAudio.pop();
    armIgnoreTimer();
    focusFirstAction();
  }

  function focusFirstAction() {
    const btn = bubbleEl.querySelector('.aqua-btn-primary');
    if (btn) btn.focus({ preventScroll: true });
  }

  function armIgnoreTimer() {
    clearTimeout(ignoreTimer);
    ignoreTimer = setTimeout(onAutoIgnore, AUTO_IGNORE_MS);
  }

  async function onGiveWater() {
    clearTimeout(ignoreTimer);
    hideBubble();
    if (state.pixelMode) characterManager.setPixelPose('drink');
    setCharState('drinking');
    AquaAudio.splash();
    await wait(650);

    const response = await chrome.runtime.sendMessage({ type: AQUA_MSG.GIVE_WATER });
    const { state: newState, leveledUp, newAchievements } = response;
    state = newState;

    if (state.pixelMode) characterManager.setPixelPose('idle');
    setCharState('happy');
    burstFx(heartsEl, '💙', 6);
    burstFx(sparklesEl, '✨', 8);
    AquaAudio.success();
    const thanks = characterManager.dialogueFor('thanks', state);
    showBubble(thanks, false);
    characterManager.speak(thanks, state);

    if (leveledUp) {
      burstConfetti();
      showToast('⭐', `Level ${state.level}!`, AquaHelpers.levelForXp(state.xp).title);
    }
    (newAchievements || []).forEach((id, i) => {
      const info = AQUA_ACHIEVEMENTS[id];
      setTimeout(() => showToast(info.icon, 'Achievement unlocked', info.name), 500 + i * 900);
    });

    setCharState('wave');
    await wait(1300);
    hideBubble();
    returnToIdle();
  }

  /** Explicit "Later" button press — a warm, conversational reaction. */
  async function onLaterClick() {
    clearTimeout(ignoreTimer);
    hideBubble();
    await chrome.runtime.sendMessage({ type: AQUA_MSG.SNOOZE });
    setCharState('sad');
    const line = characterManager.dialogueFor('later', state);
    showBubble(line, false);
    characterManager.speak(line, state);
    await wait(1100);
    hideBubble();
    returnToIdle();
  }

  /** The reminder timed out with no response at all — a quieter, more wistful reaction than an explicit "Later". */
  async function onAutoIgnore() {
    hideBubble();
    await chrome.runtime.sendMessage({ type: AQUA_MSG.SNOOZE });
    setCharState('sad');
    const line = characterManager.dialogueFor('ignored', state);
    showBubble(line, false);
    characterManager.speak(line, state);
    await wait(1300);
    hideBubble();
    returnToIdle();
  }

  /** Buddy Mode's "❌ Close" button — dismiss right away, no reaction, still counts as a snooze. */
  async function onClose() {
    clearTimeout(ignoreTimer);
    hideBubble();
    await chrome.runtime.sendMessage({ type: AQUA_MSG.SNOOZE });
    returnToIdle();
  }

  function returnToIdle() {
    setCharState('idle');
    if (state.pixelMode) {
      pixelWalkOut();
      return;
    }
    if (state.petEnabled) {
      petEngine.shrink();
    } else {
      root.classList.add('aqua-quiet-hidden');
    }
    scheduleIdleWave();
  }

  // ---------- Delightful, non-intrusive micro-interactions ----------
  async function onCharacterClick() {
    if (!bubbleEl.classList.contains('aqua-bubble-hidden')) return; // don't interrupt an active reminder
    clearTimeout(idleWaveTimer);
    setCharState(petEngine.mode === 'mini' ? 'petted' : 'happy');
    if (petEngine.mode === 'full') characterEl.classList.add('aqua-mini');
    if (!reducedMotion) { AquaAudio.setEnabled(!!state?.soundEnabled); AquaAudio.boop(); }
    burstFx(heartsEl, '💕', 3);
    const line = characterManager.dialogueFor('petted', state);
    showBubble(line, false);
    characterManager.speak(line, state);

    const res = await chrome.runtime.sendMessage({ type: AQUA_MSG.PET_CLICK });
    state = res.state;

    setTimeout(() => {
      hideBubble();
      setCharState('idle');
      scheduleIdleWave();
    }, 1300);
  }

  function scheduleIdleWave() {
    clearTimeout(idleWaveTimer);
    if (hasWavedThisSession || reducedMotion) return;
    idleWaveTimer = setTimeout(() => {
      if (document.hidden || !bubbleEl.classList.contains('aqua-bubble-hidden')) return;
      hasWavedThisSession = true;
      setCharState('wave');
      const line = characterManager.dialogueFor('idleWave', state);
      showBubble(line, false);
      characterManager.speak(line, state);
      setTimeout(() => { hideBubble(); setCharState('idle'); }, 1600);
    }, IDLE_WAVE_AFTER_MS);
  }

  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  async function init() {
    build();
    state = await AquaStorage.get();
    reducedMotion = reducedMotion || state.reduceMotionOverride === true;
    if (state.reduceMotionOverride === false) reducedMotion = false;

    const nextId = characterManager.sync(state);
    root.dataset.charMode = nextId;
    characterManager.persistCurrentPick();

    petEngine.setReducedMotion(reducedMotion);
    if (state.pixelMode) {
      petEngine.setPositioningEnabled(false);
      pixelSetOffscreen();
    } else {
      petEngine.setInitialPosition(state.characterPosition);
      petEngine.setEyeTrackingEnabled(state.petEnabled && !reducedMotion);
      if (!state.petEnabled) {
        root.classList.add('aqua-quiet-hidden');
      } else if (state.animationEnabled && !reducedMotion) {
        petEngine.startWandering();
      }
    }

    requestAnimationFrame(() => root.classList.remove('aqua-entering'));
    if (!state.pixelMode) scheduleIdleWave();

    chrome.runtime.onMessage.addListener((msg) => {
      if (msg.type === AQUA_MSG.TRIGGER_REMINDER) playReminder();
      if (msg.type === AQUA_MSG.STATE_UPDATED && msg.state) {
        const prevPet = state?.petEnabled;
        const prevPixel = state?.pixelMode;
        state = msg.state;
        const nextId = characterManager.sync(state);
        root.dataset.charMode = nextId;

        if (state.pixelMode !== prevPixel) {
          petEngine.stopWandering();
          if (state.pixelMode) {
            petEngine.setPositioningEnabled(false);
            root.classList.remove('aqua-quiet-hidden');
            pixelSetOffscreen();
          } else {
            petEngine.setPositioningEnabled(true);
            petEngine.setInitialPosition(state.characterPosition);
            petEngine.setEyeTrackingEnabled(state.petEnabled && !reducedMotion);
            if (!state.petEnabled) root.classList.add('aqua-quiet-hidden');
            else if (state.animationEnabled && !reducedMotion) petEngine.startWandering();
          }
        } else if (!state.pixelMode && prevPet !== state.petEnabled) {
          if (state.petEnabled) { root.classList.remove('aqua-quiet-hidden'); petEngine.startWandering(); }
          else { petEngine.stopWandering(); root.classList.add('aqua-quiet-hidden'); }
        }
      }
    });
  }

  init();
})();
