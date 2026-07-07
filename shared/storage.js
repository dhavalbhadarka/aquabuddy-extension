/**
 * shared/storage.js
 * Thin wrapper around chrome.storage.local. Every read merges in
 * AQUA_DEFAULT_STATE so new fields introduced in later versions never
 * crash older stored data. All mutation goes through AquaStorage.update()
 * so writes are atomic and broadcast a STATE_UPDATED message to any
 * listening views (popup/options/content).
 */

const AquaStorage = (() => {

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function deepMerge(target, source) {
    const out = Array.isArray(target) ? target.slice() : { ...target };
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        out[key] = deepMerge(target[key] || {}, source[key]);
      } else if (target[key] === undefined) {
        out[key] = source[key];
      } else {
        out[key] = target[key];
      }
    }
    return out;
  }

  function rolloverDayIfNeeded(state) {
    const today = todayStr();
    if (state.stats.todayDate !== today) {
      if (state.stats.todayDate && state.stats.todayAccepted === 0) {
        state.stats.currentStreak = 0;
      }
      state.stats.todayDate = today;
      state.stats.todayReminders = 0;
      state.stats.todayAccepted = 0;
      state.stats.todayIgnored = 0;
    }
    if (state.petClicksDate !== today) {
      state.petClicksDate = today;
      state.petClicksToday = 0;
    }
    return state;
  }

  async function get() {
    const raw = await chrome.storage.local.get(AQUA_STORAGE_KEY);
    let state = deepMerge(raw[AQUA_STORAGE_KEY] || {}, AQUA_DEFAULT_STATE);
    state = rolloverDayIfNeeded(state);
    return state;
  }

  async function set(state) {
    await chrome.storage.local.set({ [AQUA_STORAGE_KEY]: state });
    try {
      chrome.runtime.sendMessage({ type: AQUA_MSG.STATE_UPDATED, state }).catch(() => {});
    } catch (e) { /* no listeners, fine */ }
    // chrome.runtime.sendMessage above only reliably reaches other extension pages
    // (background/popup/options) — content scripts in open tabs need an explicit
    // chrome.tabs.sendMessage fan-out. Only background/popup/options have
    // chrome.tabs at all (content scripts don't), so this is a no-op there.
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.query) {
      try {
        const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
        tabs.forEach(tab => {
          chrome.tabs.sendMessage(tab.id, { type: AQUA_MSG.STATE_UPDATED, state }).catch(() => {});
        });
      } catch (e) { /* best-effort */ }
    }
    return state;
  }

  async function update(mutator) {
    const state = await get();
    const result = mutator(state) || state;
    return set(result);
  }

  return { get, set, update, todayStr };
})();

if (typeof module !== 'undefined') {
  module.exports = { AquaStorage };
}
