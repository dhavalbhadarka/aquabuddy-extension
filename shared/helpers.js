/**
 * shared/helpers.js
 * Pure, side-effect-free helper functions shared across contexts.
 */

const AquaHelpers = (() => {

  function levelForXp(xp) {
    let current = AQUA_LEVELS[0];
    for (const l of AQUA_LEVELS) if (xp >= l.xpRequired) current = l;
    return current;
  }

  function nextLevelInfo(xp) {
    const idx = AQUA_LEVELS.findIndex(l => l === levelForXp(xp));
    return AQUA_LEVELS[idx + 1] || null;
  }

  function progressToNextLevel(xp) {
    const current = levelForXp(xp);
    const next = nextLevelInfo(xp);
    if (!next) return 1;
    const span = next.xpRequired - current.xpRequired;
    const gained = xp - current.xpRequired;
    return Math.min(1, Math.max(0, gained / span));
  }

  function unlockedCharactersForLevel(level) {
    return Object.entries(AQUA_CHARACTERS)
      .filter(([, c]) => c.requiresLevel <= level && c.xpCost === 0)
      .map(([id]) => id);
  }

  function formatMinutes(mins) {
    if (mins < 60) return `${mins} min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}m`;
  }

  function formatTimeUntil(timestamp) {
    if (!timestamp) return '—';
    const diff = timestamp - Date.now();
    if (diff <= 0) return 'any moment now';
    const mins = Math.round(diff / 60000);
    if (mins < 1) return 'less than a minute';
    if (mins === 1) return '1 minute';
    if (mins < 60) return `${mins} minutes`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}m`;
  }

  function checkNewAchievements(state) {
    const unlocked = [];
    const a = state.achievements;
    const s = state.stats;
    const hour = new Date().getHours();
    const maybeUnlock = (id) => { if (!a[id]) { a[id] = true; unlocked.push(id); } };

    if (s.totalDrinks >= 1) maybeUnlock('first_sip');
    if (s.currentStreak >= 7) maybeUnlock('streak_7');
    if (s.currentStreak >= 30) maybeUnlock('streak_30');
    if (s.totalDrinks >= 100) maybeUnlock('drinks_100');
    if (state.level >= 10) maybeUnlock('hydration_hero');
    if (hour < 8) maybeUnlock('early_bird');
    if (hour >= 23) maybeUnlock('night_owl');
    if (s.currentStreak >= 7 && s.todayIgnored === 0) maybeUnlock('perfect_week');

    return unlocked;
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  /** Resolves 'auto' to 'light'/'dark' based on the OS preference; passes through any other theme untouched. Only meaningful in a window context. */
  function resolveTheme(theme) {
    if (theme !== 'auto') return theme;
    if (typeof window === 'undefined' || !window.matchMedia) return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  /** Clamp a number between min and max. */
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  /** Linear interpolation, used by the pet's spring-ish movement. */
  function lerp(a, b, t) { return a + (b - a) * t; }

  return {
    levelForXp, nextLevelInfo, progressToNextLevel, unlockedCharactersForLevel,
    formatMinutes, formatTimeUntil, checkNewAchievements, pad2, resolveTheme,
    clamp, lerp
  };
})();

if (typeof module !== 'undefined') {
  module.exports = { AquaHelpers };
}
