/**
 * options/options.js
 * Full settings page logic. Shares the same state shape, messaging
 * pattern, and rendering helpers (shared/ui-shared.js) as popup.js.
 */

let currentState = null;
function $(id) { return document.getElementById(id); }

async function sendPatch(patch) {
  currentState = await chrome.runtime.sendMessage({ type: AQUA_MSG.SET_STATE, patch });
  render();
}

function applyTheme() { $('options-app').setAttribute('data-theme', currentState.theme); }

function renderIntervals() {
  const row = $('interval-chips');
  row.innerHTML = '';
  const frag = document.createDocumentFragment();
  AQUA_INTERVAL_OPTIONS.forEach(mins => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip' + (currentState.reminderIntervalMinutes === mins ? ' active' : '');
    chip.textContent = AquaHelpers.formatMinutes(mins);
    chip.addEventListener('click', () => sendPatch({ reminderIntervalMinutes: mins }));
    frag.appendChild(chip);
  });
  const customChip = document.createElement('button');
  customChip.type = 'button';
  customChip.className = 'chip' + (currentState.reminderIntervalMinutes === 'custom' ? ' active' : '');
  customChip.textContent = 'Custom';
  customChip.addEventListener('click', () => sendPatch({ reminderIntervalMinutes: 'custom' }));
  frag.appendChild(customChip);
  row.appendChild(frag);

  $('custom-row').classList.toggle('visible', currentState.reminderIntervalMinutes === 'custom');
  $('custom-input').value = currentState.customIntervalMinutes;
}

function renderMotionChips() {
  const row = $('motion-chips');
  row.innerHTML = '';
  const options = [
    { value: null, label: 'Auto' },
    { value: false, label: 'Full' },
    { value: true, label: 'Reduced' }
  ];
  const frag = document.createDocumentFragment();
  options.forEach(opt => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip' + (currentState.reduceMotionOverride === opt.value ? ' active' : '');
    chip.textContent = opt.label;
    chip.addEventListener('click', () => sendPatch({ reduceMotionOverride: opt.value }));
    frag.appendChild(chip);
  });
  row.appendChild(frag);
}

function renderToggles() {
  $('toggle-dnd').checked = currentState.dndEnabled;
  $('toggle-pet').checked = currentState.petEnabled;
  $('toggle-sound').checked = currentState.soundEnabled;
  $('toggle-animation').checked = currentState.animationEnabled;
}

function renderBuddyMode() {
  $('toggle-buddy-mode').checked = currentState.buddyMode;
  $('buddy-mode-options').style.display = currentState.buddyMode ? 'flex' : 'none';
  $('toggle-buddy-animation').checked = currentState.buddyAnimationEnabled;
  $('toggle-buddy-voice').checked = currentState.buddyVoiceEnabled;
  $('toggle-buddy-expressions').checked = currentState.buddyExpressionsEnabled;

  const row = $('buddy-selection-chips');
  row.innerHTML = '';
  const frag = document.createDocumentFragment();
  const labels = { random: 'Random', boy: '👦 Boy', girl: '👧 Girl', alternate: 'Alternate every reminder' };
  AQUA_BUDDY_SELECTIONS.forEach(sel => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip' + (currentState.buddySelection === sel ? ' active' : '');
    chip.textContent = labels[sel];
    chip.addEventListener('click', () => sendPatch({ buddySelection: sel }));
    frag.appendChild(chip);
  });
  row.appendChild(frag);
}

function renderPixelMode() {
  $('toggle-pixel-mode').checked = currentState.pixelMode;
}

function renderStats() {
  const s = currentState.stats;
  $('stats-grid').innerHTML = [
    ['Total drinks', s.totalDrinks],
    ['Current streak', s.currentStreak],
    ['Longest streak', s.longestStreak],
    ['Today accepted', s.todayAccepted]
  ].map(([label, value]) => `<div class="stat-box"><span class="value">${value}</span><span class="label">${label}</span></div>`).join('');
}

function render() {
  applyTheme();
  renderIntervals();
  renderMotionChips();
  renderToggles();
  renderBuddyMode();
  renderPixelMode();
  AquaUI.renderThemeGrid($('theme-grid'), currentState, (theme) => sendPatch({ theme }));
  $('shop-buddy-note').hidden = !currentState.buddyMode && !currentState.pixelMode;
  $('shop-grid').classList.toggle('shop-disabled', currentState.buddyMode || currentState.pixelMode);
  AquaUI.renderShopGrid($('shop-grid'), currentState, async (action) => {
    if (currentState.buddyMode || currentState.pixelMode) return;
    if (action.type === 'equip') await sendPatch({ character: action.id });
    else if (action.type === 'purchase') {
      await sendPatch({
        unlockedCharacters: [...currentState.unlockedCharacters, action.id],
        xp: currentState.xp - action.cost,
        character: action.id
      });
    }
  });
  renderStats();
  AquaUI.renderAchievements($('achievements-list'), currentState);
}

function setupEvents() {
  $('toggle-dnd').addEventListener('change', e => sendPatch({ dndEnabled: e.target.checked }));
  $('toggle-pet').addEventListener('change', e => sendPatch({ petEnabled: e.target.checked }));
  $('toggle-sound').addEventListener('change', e => sendPatch({ soundEnabled: e.target.checked }));
  $('toggle-animation').addEventListener('change', e => sendPatch({ animationEnabled: e.target.checked }));
  $('toggle-buddy-mode').addEventListener('change', e => {
    const buddyMode = e.target.checked;
    sendPatch(buddyMode ? { buddyMode, pixelMode: false } : { buddyMode });
  });
  $('toggle-pixel-mode').addEventListener('change', e => {
    const pixelMode = e.target.checked;
    sendPatch(pixelMode ? { pixelMode, buddyMode: false } : { pixelMode });
  });
  $('toggle-buddy-animation').addEventListener('change', e => sendPatch({ buddyAnimationEnabled: e.target.checked }));
  $('toggle-buddy-voice').addEventListener('change', e => sendPatch({ buddyVoiceEnabled: e.target.checked }));
  $('toggle-buddy-expressions').addEventListener('change', e => sendPatch({ buddyExpressionsEnabled: e.target.checked }));
  $('custom-input').addEventListener('change', e => {
    const v = Math.max(1, parseInt(e.target.value, 10) || 1);
    sendPatch({ customIntervalMinutes: v });
  });
  $('reset-position-btn').addEventListener('click', () => sendPatch({ characterPosition: { x: null, y: null } }));
}

async function init() {
  setupEvents();
  currentState = await chrome.runtime.sendMessage({ type: AQUA_MSG.GET_STATE });
  render();
  chrome.runtime.onMessage.addListener(msg => {
    if (msg.type === AQUA_MSG.STATE_UPDATED) { currentState = msg.state; render(); }
  });
}

document.addEventListener('DOMContentLoaded', init);
