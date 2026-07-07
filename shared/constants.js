/**
 * shared/constants.js
 * Single source of truth for AquaBuddy's data model. Loaded as a classic
 * script (no ES modules) so it can be shared across background, content,
 * popup and options via <script>/importScripts.
 */

const AQUA_STORAGE_KEY = 'aquabuddy_state_v1';

const AQUA_DEFAULT_STATE = {
  xp: 0,
  level: 1,
  character: 'drop',
  unlockedCharacters: ['drop'],
  theme: 'light',
  reminderIntervalMinutes: 45,
  customIntervalMinutes: 45,
  soundEnabled: true,
  animationEnabled: true,
  dndEnabled: false,
  petEnabled: true,           // living-pet idle mode on the page
  reduceMotionOverride: null, // null = follow OS, true/false = explicit user choice
  characterPosition: { x: null, y: null },
  onboarded: false,
  lastPetInteractionAt: null,
  petClicksToday: 0,
  petClicksDate: null,

  // ---- Buddy Mode (optional, additive — classic character system above is untouched) ----
  buddyMode: false,
  buddySelection: 'random',   // 'random' | 'boy' | 'girl' | 'alternate'
  buddyCurrentPick: null,     // resolved 'boy' | 'girl' for the pick currently on screen
  buddyAnimationEnabled: true,
  buddyVoiceEnabled: false,
  buddyExpressionsEnabled: true,

  // ---- Pixel Buddy (optional, additive — a pixel-art companion that walks in only for
  // reminders instead of living on the page). Mutually exclusive with Buddy Mode; when both
  // are off, the Classic droplet/shop system is used exactly as before.
  pixelMode: false,

  stats: {
    todayDate: null,
    todayReminders: 0,
    todayAccepted: 0,
    todayIgnored: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastAcceptedDate: null,
    totalDrinks: 0,
    history: {}
  },
  achievements: {},
  lastReminderAt: null,
  nextReminderAt: null
};

const AQUA_XP = {
  GIVE_WATER: 20,
  OPEN_POPUP: 2,
  PET_CLICK: 1,
  STREAK_7: 100,
  ACHIEVEMENT: 300
};

const AQUA_PET_CLICK_DAILY_CAP = 5; // keeps click-to-pet a delight, not a farmable exploit

const AQUA_LEVELS = [
  { level: 1, xpRequired: 0, unlock: 'drop', title: 'Water Drop' },
  { level: 5, xpRequired: 400, unlock: 'cat', title: 'Cat' },
  { level: 10, xpRequired: 1200, unlock: 'penguin', title: 'Penguin' },
  { level: 20, xpRequired: 3200, unlock: 'fox', title: 'Fox' },
  { level: 30, xpRequired: 6000, unlock: 'robot', title: 'Robot' },
  { level: 50, xpRequired: 12000, unlock: 'dragon', title: 'Dragon' }
];

const AQUA_CHARACTERS = {
  drop:    { name: 'Water Drop', emojiFallback: '💧', xpCost: 0,   requiresLevel: 1 },
  cat:     { name: 'Cat',        emojiFallback: '🐱', xpCost: 0,   requiresLevel: 5 },
  dog:     { name: 'Dog',        emojiFallback: '🐶', xpCost: 500, requiresLevel: 1 },
  duck:    { name: 'Duck',       emojiFallback: '🦆', xpCost: 500, requiresLevel: 1 },
  fox:     { name: 'Fox',        emojiFallback: '🦊', xpCost: 0,   requiresLevel: 20 },
  robot:   { name: 'Robot',      emojiFallback: '🤖', xpCost: 0,   requiresLevel: 30 },
  penguin: { name: 'Penguin',    emojiFallback: '🐧', xpCost: 0,   requiresLevel: 10 },
  dragon:  { name: 'Dragon',     emojiFallback: '🐉', xpCost: 0,   requiresLevel: 50 },
  plant:   { name: 'Plant',      emojiFallback: '🌱', xpCost: 350, requiresLevel: 1 },
  cactus:  { name: 'Cactus',     emojiFallback: '🌵', xpCost: 350, requiresLevel: 1 }
};

const AQUA_THEMES = ['light', 'dark', 'ocean', 'galaxy', 'forest', 'pastel', 'auto'];

// Buddy Mode's two human companions. Not part of the XP shop — Buddy Mode is a
// free, optional alternate character *provider* (see character-manager.js),
// selected independently of the classic character the shop equips.
const AQUA_BUDDIES = {
  boy:  { name: 'Boy',  hoodie: '#3b82f6', hoodieDark: '#1d4ed8', skin: '#f4c9a0', hair: '#3a2a1e' },
  girl: { name: 'Girl', hoodie: '#f472b6', hoodieDark: '#db2777', skin: '#f4c9a0', hair: '#4a2e22' }
};

const AQUA_BUDDY_SELECTIONS = ['random', 'boy', 'girl', 'alternate'];

// Pixel Buddy: a single fixed pixel-art character (not part of the shop or the
// boy/girl gender pool) rendered from two sprite frames instead of CSS shapes.
const AQUA_PIXEL_BUDDY = {
  name: 'Pixel Buddy',
  poses: {
    idle: 'assets/pixelbuddy/idle.png',
    drink: 'assets/pixelbuddy/drink.png'
  }
};

// The 10 expressions Buddy Mode's expression system can show. Purely a
// visual/CSS concern (see .aqua-expr-* in content/character.css) — listed
// here so settings/docs and the character manager share one source.
const AQUA_EXPRESSIONS = [
  'happy', 'cute', 'sad', 'sleepy', 'thinking',
  'excited', 'surprised', 'embarrassed', 'confident', 'thankful'
];

// Single source for the little gradient swatches shown in Settings —
// previously duplicated inside popup.js AND options.js.
const AQUA_THEME_GRADIENTS = {
  light:  'linear-gradient(135deg,#e0f2fe,#0ea5e9)',
  dark:   'linear-gradient(135deg,#111c2f,#0369a1)',
  ocean:  'linear-gradient(135deg,#013a63,#38bdf8)',
  galaxy: 'linear-gradient(135deg,#1e1b4b,#8b5cf6)',
  forest: 'linear-gradient(135deg,#052e26,#34d399)',
  pastel: 'linear-gradient(135deg,#fdf2f8,#f472b6)',
  auto:   'linear-gradient(135deg,#0ea5e9 0%,#0ea5e9 50%,#111c2f 50%,#111c2f 100%)'
};

const AQUA_ACHIEVEMENTS = {
  first_sip:      { name: 'First Sip',        desc: 'Give AquaBuddy water for the first time.', xp: 300, icon: '💧' },
  streak_7:       { name: '7 Day Streak',      desc: 'Accept a reminder 7 days in a row.', xp: 300, icon: '🔥' },
  streak_30:      { name: '30 Day Streak',     desc: 'Accept a reminder 30 days in a row.', xp: 300, icon: '🏆' },
  drinks_100:     { name: '100 Drinks',        desc: 'Give water 100 times total.', xp: 300, icon: '💯' },
  hydration_hero: { name: 'Hydration Hero',    desc: 'Reach Level 10.', xp: 300, icon: '🦸' },
  never_ignore:   { name: 'Never Ignore',      desc: 'Accept 20 reminders in a row without ignoring.', xp: 300, icon: '🎯' },
  perfect_week:   { name: 'Perfect Week',      desc: 'Accept every reminder for 7 straight days.', xp: 300, icon: '📅' },
  early_bird:     { name: 'Early Bird',        desc: 'Give water before 8 AM.', xp: 300, icon: '🌅' },
  night_owl:      { name: 'Night Owl',         desc: 'Give water after 11 PM.', xp: 300, icon: '🦉' }
};

const AQUA_INTERVAL_OPTIONS = [15, 30, 45, 60, 90, 120];

const AQUA_ALARM_NAME = 'aquabuddy-reminder';

const AQUA_MSG = {
  TRIGGER_REMINDER: 'AQUA_TRIGGER_REMINDER',
  GIVE_WATER: 'AQUA_GIVE_WATER',
  SNOOZE: 'AQUA_SNOOZE',
  STATE_UPDATED: 'AQUA_STATE_UPDATED',
  GET_STATE: 'AQUA_GET_STATE',
  SET_STATE: 'AQUA_SET_STATE',
  RESCHEDULE: 'AQUA_RESCHEDULE',
  PET_CLICK: 'AQUA_PET_CLICK'
};

if (typeof module !== 'undefined') {
  module.exports = {
    AQUA_STORAGE_KEY, AQUA_DEFAULT_STATE, AQUA_XP, AQUA_PET_CLICK_DAILY_CAP, AQUA_LEVELS,
    AQUA_CHARACTERS, AQUA_THEMES, AQUA_THEME_GRADIENTS, AQUA_ACHIEVEMENTS,
    AQUA_INTERVAL_OPTIONS, AQUA_ALARM_NAME, AQUA_MSG,
    AQUA_BUDDIES, AQUA_BUDDY_SELECTIONS, AQUA_EXPRESSIONS, AQUA_PIXEL_BUDDY
  };
}
