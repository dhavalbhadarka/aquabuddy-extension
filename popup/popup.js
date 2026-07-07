/**
 * popup/popup.js
 * Renders live state into the popup UI and wires up every control.
 * Persistent changes go through the background service worker
 * (AQUA_MSG.SET_STATE) so alarm scheduling stays centralized.
 */

let currentState = null;
let tabController = null;

function $(id) { return document.getElementById(id); }

async function sendPatch(patch) {
  currentState = await chrome.runtime.sendMessage({ type: AQUA_MSG.SET_STATE, patch });
  render();
}

function showSkeleton(isLoading) {
  document.querySelectorAll('.count-up, #next-reminder-value, #level-title').forEach(elx => {
    elx.classList.toggle('skeleton', isLoading);
  });
}

function setupTabs() {
  tabController = AquaUI.initTabBar($('tabs'), $('tab-indicator'), (tabName) => {
    document.querySelectorAll('.panel').forEach(p => {
      const active = p.id === 'panel-' + tabName;
      p.classList.toggle('active', active);
      p.hidden = !active;
    });
  });
  $('options-btn').addEventListener('click', () => chrome.runtime.openOptionsPage());
}

function renderHero() {
  const info = AQUA_CHARACTERS[currentState.character] || AQUA_CHARACTERS.drop;
  $('hero-character').textContent = currentState.character === 'drop' ? '💧' : info.emojiFallback;
  const levelInfo = AquaHelpers.levelForXp(currentState.xp);
  const next = AquaHelpers.nextLevelInfo(currentState.xp);
  $('level-badge').textContent = `Lv. ${currentState.level}`;
  $('level-title').textContent = levelInfo.title;
  const pct = Math.round(AquaHelpers.progressToNextLevel(currentState.xp) * 100);
  $('xp-bar-fill').style.width = pct + '%';
  $('xp-label').textContent = next
    ? `${currentState.xp} / ${next.xpRequired} XP`
    : `${currentState.xp} XP — max level!`;
}

function renderHomeStats() {
  const s = currentState.stats;
  AquaUI.animateCountUp($('stat-streak'), s.currentStreak);
  AquaUI.animateCountUp($('stat-today'), s.todayAccepted);
  $('next-reminder-value').textContent = AquaHelpers.formatTimeUntil(currentState.nextReminderAt);

  const goal = 8;
  const pct = Math.min(100, Math.round((s.todayAccepted / goal) * 100));
  $('today-progress-fill').style.width = pct + '%';
  $('today-progress-caption').textContent = `${s.todayAccepted} of ${goal} glasses`;
}

function renderStatsTab() {
  const s = currentState.stats;
  AquaUI.animateCountUp($('s-today-reminders'), s.todayReminders);
  AquaUI.animateCountUp($('s-today-accepted'), s.todayAccepted);
  AquaUI.animateCountUp($('s-today-ignored'), s.todayIgnored);
  AquaUI.animateCountUp($('s-longest-streak'), s.longestStreak);

  const total = s.todayAccepted + s.todayIgnored;
  const rate = total > 0 ? Math.round((s.todayAccepted / total) * 100) : 0;
  $('completion-fill').style.width = rate + '%';
  $('completion-caption').textContent = rate + '%';

  renderChart('weekly-chart', 7);
  renderChart('monthly-chart', 30);
}

function renderChart(elementId, days) {
  const container = $(elementId);
  container.innerHTML = '';
  const history = currentState.stats.history || {};
  const max = Math.max(1, ...Object.values(history));
  const today = new Date();
  const frag = document.createDocumentFragment();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${AquaHelpers.pad2(d.getMonth() + 1)}-${AquaHelpers.pad2(d.getDate())}`;
    const val = history[key] || 0;
    const col = document.createElement('div');
    col.className = 'bar-col';
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.style.height = `${Math.max(3, (val / max) * 100)}%`;
    bar.title = `${key}: ${val}`;
    col.appendChild(bar);
    if (days === 7) {
      const label = document.createElement('div');
      label.className = 'bar-label';
      label.textContent = d.toLocaleDateString(undefined, { weekday: 'narrow' });
      col.appendChild(label);
    }
    frag.appendChild(col);
  }
  container.appendChild(frag);
}

function renderShop() {
  $('shop-xp-pill').textContent = `${currentState.xp} XP`;
  $('shop-buddy-note').hidden = !currentState.buddyMode && !currentState.pixelMode;
  $('shop-grid').classList.toggle('shop-disabled', currentState.buddyMode || currentState.pixelMode);
  AquaUI.renderShopGrid($('shop-grid'), currentState, async (action) => {
    if (currentState.buddyMode || currentState.pixelMode) return;
    if (action.type === 'equip') {
      await sendPatch({ character: action.id });
    } else if (action.type === 'purchase') {
      await sendPatch({
        unlockedCharacters: [...currentState.unlockedCharacters, action.id],
        xp: currentState.xp - action.cost,
        character: action.id
      });
    }
  });
}

function renderBuddyMode() {
  $('toggle-buddy-mode').checked = currentState.buddyMode;
  $('buddy-mode-options').style.display = currentState.buddyMode ? 'block' : 'none';
  $('toggle-buddy-animation').checked = currentState.buddyAnimationEnabled;
  $('toggle-buddy-voice').checked = currentState.buddyVoiceEnabled;
  $('toggle-buddy-expressions').checked = currentState.buddyExpressionsEnabled;

  const row = $('buddy-selection-chips');
  row.innerHTML = '';
  const frag = document.createDocumentFragment();
  const labels = { random: 'Random', boy: '👦 Boy', girl: '👧 Girl', alternate: 'Alternate' };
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

function renderAchievements() {
  AquaUI.renderAchievements($('achievements-list'), currentState);
}

function renderSettings() {
  const chipRow = $('interval-chips');
  chipRow.innerHTML = '';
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
  chipRow.appendChild(frag);

  $('custom-interval-row').classList.toggle('visible', currentState.reminderIntervalMinutes === 'custom');
  $('custom-interval-input').value = currentState.customIntervalMinutes;

  $('toggle-pet').checked = currentState.petEnabled;
  $('toggle-sound').checked = currentState.soundEnabled;
  $('toggle-animation').checked = currentState.animationEnabled;
  $('toggle-dnd').checked = currentState.dndEnabled;

  AquaUI.renderThemeGrid($('theme-grid'), currentState, (theme) => sendPatch({ theme }));
}

function applyTheme() { $('app').setAttribute('data-theme', currentState.theme); }

function render() {
  applyTheme();
  renderHero();
  renderHomeStats();
  renderStatsTab();
  renderShop();
  renderBuddyMode();
  renderPixelMode();
  renderAchievements();
  renderSettings();
}

function setupSettingsEvents() {
  $('custom-interval-input').addEventListener('change', (e) => {
    const v = Math.max(1, parseInt(e.target.value, 10) || 1);
    sendPatch({ customIntervalMinutes: v });
  });
  $('toggle-pet').addEventListener('change', (e) => sendPatch({ petEnabled: e.target.checked }));
  $('toggle-sound').addEventListener('change', (e) => sendPatch({ soundEnabled: e.target.checked }));
  $('toggle-animation').addEventListener('change', (e) => sendPatch({ animationEnabled: e.target.checked }));
  $('toggle-dnd').addEventListener('change', (e) => sendPatch({ dndEnabled: e.target.checked }));
  $('toggle-buddy-mode').addEventListener('change', (e) => {
    const buddyMode = e.target.checked;
    sendPatch(buddyMode ? { buddyMode, pixelMode: false } : { buddyMode });
  });
  $('toggle-pixel-mode').addEventListener('change', (e) => {
    const pixelMode = e.target.checked;
    sendPatch(pixelMode ? { pixelMode, buddyMode: false } : { pixelMode });
  });
  $('toggle-buddy-animation').addEventListener('change', (e) => sendPatch({ buddyAnimationEnabled: e.target.checked }));
  $('toggle-buddy-voice').addEventListener('change', (e) => sendPatch({ buddyVoiceEnabled: e.target.checked }));
  $('toggle-buddy-expressions').addEventListener('change', (e) => sendPatch({ buddyExpressionsEnabled: e.target.checked }));
  $('give-water-now-btn').addEventListener('click', async () => {
    const res = await chrome.runtime.sendMessage({ type: AQUA_MSG.GIVE_WATER });
    currentState = res.state;
    render();
  });
  $('reset-position-btn').addEventListener('click', () => sendPatch({ characterPosition: { x: null, y: null } }));
}

async function init() {
  setupTabs();
  setupSettingsEvents();
  showSkeleton(true);

  currentState = await chrome.runtime.sendMessage({ type: AQUA_MSG.GET_STATE });
  const updated = await chrome.runtime.sendMessage({ type: AQUA_MSG.SET_STATE, patch: { xp: currentState.xp + AQUA_XP.OPEN_POPUP } });
  currentState = updated;

  showSkeleton(false);
  render();

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === AQUA_MSG.STATE_UPDATED) {
      currentState = msg.state;
      render();
    }
  });
}

document.addEventListener('DOMContentLoaded', init);
