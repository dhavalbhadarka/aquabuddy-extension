/**
 * background/background.js
 * MV3 service worker. Owns:
 *  - Scheduling reminders with chrome.alarms (survives suspension, unlike setTimeout)
 *  - All state mutations that affect XP / streaks / achievements
 *  - Relaying "show yourself" messages to the active tab's content script
 *  - Falling back to a system notification if no content script can render
 */

importScripts('../shared/constants.js', '../shared/storage.js', '../shared/helpers.js');

// ---------- Alarm scheduling ----------

async function scheduleNextReminder() {
  const state = await AquaStorage.get();
  const minutes = state.reminderIntervalMinutes === 'custom'
    ? state.customIntervalMinutes
    : state.reminderIntervalMinutes;

  await chrome.alarms.clear(AQUA_ALARM_NAME);
  chrome.alarms.create(AQUA_ALARM_NAME, { delayInMinutes: Math.max(1, minutes) });

  await AquaStorage.update(s => {
    s.nextReminderAt = Date.now() + Math.max(1, minutes) * 60000;
    return s;
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  await AquaStorage.update(s => s); // ensure defaults are persisted
  scheduleNextReminder();
});

chrome.runtime.onStartup.addListener(() => {
  scheduleNextReminder();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== AQUA_ALARM_NAME) return;
  await handleReminderFire();
});

async function isMachineIdleOrLocked() {
  try {
    const idleState = await chrome.idle.queryState(60);
    return idleState === 'locked';
  } catch (e) {
    return false;
  }
}

async function handleReminderFire() {
  const state = await AquaStorage.update(s => {
    s.stats.todayReminders += 1;
    s.lastReminderAt = Date.now();
    return s;
  });

  if (state.dndEnabled || await isMachineIdleOrLocked()) {
    scheduleNextReminder();
    return;
  }

  const delivered = await tryDeliverToActiveTab();
  if (!delivered) {
    chrome.notifications.create('aquabuddy-reminder-' + Date.now(), {
      type: 'basic',
      iconUrl: 'assets/icons/icon128.png',
      title: 'AquaBuddy',
      message: 'I\u2019m thirsty! Open a webpage or click the AquaBuddy icon for a water break.',
      priority: 1
    });
  }

  scheduleNextReminder();
}

async function tryDeliverToActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab || !tab.id || !/^https?:/.test(tab.url || '')) return false;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: AQUA_MSG.TRIGGER_REMINDER });
    return true;
  } catch (e) {
    return false; // content script not injected on this page (e.g. Chrome Web Store, chrome://)
  }
}

// ---------- Message handling from popup / options / content ----------

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  handleMessage(msg, sender).then(sendResponse);
  return true; // keep channel open for async sendResponse
});

async function handleMessage(msg) {
  switch (msg.type) {
    case AQUA_MSG.GET_STATE:
      return AquaStorage.get();

    case AQUA_MSG.GIVE_WATER:
      return awardWater();

    case AQUA_MSG.SNOOZE:
      await AquaStorage.update(s => { s.stats.todayIgnored += 1; return s; });
      scheduleNextReminder();
      return AquaStorage.get();

    case AQUA_MSG.RESCHEDULE:
      await scheduleNextReminder();
      return AquaStorage.get();

    case AQUA_MSG.PET_CLICK:
      return awardPetClick();

    case AQUA_MSG.SET_STATE: {
      const newState = await AquaStorage.update(s => Object.assign(s, msg.patch));
      if (msg.patch && (msg.patch.reminderIntervalMinutes !== undefined || msg.patch.customIntervalMinutes !== undefined)) {
        scheduleNextReminder();
      }
      return newState;
    }

    default:
      return null;
  }
}

/** Small, capped XP nudge for the click-to-pet micro-interaction (see content/pet-engine.js). */
async function awardPetClick() {
  let granted = false;
  const state = await AquaStorage.update(s => {
    if (s.petClicksToday < AQUA_PET_CLICK_DAILY_CAP) {
      s.xp += AQUA_XP.PET_CLICK;
      s.petClicksToday += 1;
      granted = true;
    }
    s.lastPetInteractionAt = Date.now();
    return s;
  });
  return { state, granted };
}

async function awardWater() {
  const newlyUnlockedAchievements = [];
  let leveledUp = false;
  const newState = await AquaStorage.update(s => {
    const today = AquaStorage.todayStr();

    s.xp += AQUA_XP.GIVE_WATER;
    s.stats.totalDrinks += 1;
    s.stats.todayAccepted += 1;
    s.stats.history[today] = (s.stats.history[today] || 0) + 1;

    if (s.stats.lastAcceptedDate !== today) {
      const yesterday = new Date(Date.now() - 86400000);
      const yStr = `${yesterday.getFullYear()}-${AquaHelpers.pad2(yesterday.getMonth() + 1)}-${AquaHelpers.pad2(yesterday.getDate())}`;
      s.stats.currentStreak = (s.stats.lastAcceptedDate === yStr) ? s.stats.currentStreak + 1 : 1;
      s.stats.lastAcceptedDate = today;
      s.stats.longestStreak = Math.max(s.stats.longestStreak, s.stats.currentStreak);
      if (s.stats.currentStreak > 0 && s.stats.currentStreak % 7 === 0) {
        s.xp += AQUA_XP.STREAK_7;
      }
    }

    const prevLevel = s.level;
    s.level = AquaHelpers.levelForXp(s.xp).level;
    if (s.level > prevLevel) leveledUp = true;

    AquaHelpers.unlockedCharactersForLevel(s.level).forEach(id => {
      if (!s.unlockedCharacters.includes(id)) s.unlockedCharacters.push(id);
    });

    const newAch = AquaHelpers.checkNewAchievements(s);
    newAch.forEach(id => {
      s.xp += AQUA_XP.ACHIEVEMENT;
      newlyUnlockedAchievements.push(id);
    });
    if (newAch.length) {
      const relevel = AquaHelpers.levelForXp(s.xp);
      if (relevel.level > s.level) { s.level = relevel.level; leveledUp = true; }
    }

    return s;
  });

  return { state: newState, leveledUp, newAchievements: newlyUnlockedAchievements };
}
