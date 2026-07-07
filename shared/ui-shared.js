/**
 * shared/ui-shared.js
 * Rendering logic shared by the popup and the options page. Both used to
 * carry their own near-identical copies of the theme grid, shop grid,
 * and achievements list markup — this is now the single implementation.
 */

const AquaUI = (() => {

  /** Renders the 7 theme swatches and wires up selection. */
  function renderThemeGrid(container, state, onSelect) {
    container.innerHTML = '';
    const frag = document.createDocumentFragment();
    AQUA_THEMES.forEach(theme => {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'theme-swatch' + (state.theme === theme ? ' active' : '');
      sw.style.background = AQUA_THEME_GRADIENTS[theme];
      sw.textContent = theme === 'auto' ? 'Auto' : theme[0].toUpperCase() + theme.slice(1);
      sw.setAttribute('aria-pressed', state.theme === theme ? 'true' : 'false');
      sw.setAttribute('aria-label', `${theme} theme`);
      sw.addEventListener('click', () => onSelect(theme));
      frag.appendChild(sw);
    });
    container.appendChild(frag);
  }

  /** Renders the character shop grid and wires up equip/unlock. */
  function renderShopGrid(container, state, onSelect) {
    container.innerHTML = '';
    const frag = document.createDocumentFragment();
    Object.entries(AQUA_CHARACTERS).forEach(([id, info]) => {
      const isOwned = state.unlockedCharacters.includes(id);
      const levelLocked = info.xpCost === 0 && state.level < info.requiresLevel;
      const affordable = info.xpCost > 0 && state.xp >= info.xpCost;
      const isEquipped = state.character === id;

      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'shop-item' + (isEquipped ? ' selected' : '') + (levelLocked && !isOwned ? ' locked' : '');
      item.setAttribute('aria-label', `${info.name}${isEquipped ? ', equipped' : isOwned ? ', owned' : levelLocked ? `, unlocks at level ${info.requiresLevel}` : `, costs ${info.xpCost} XP`}`);
      item.innerHTML = `
        <span class="emoji" aria-hidden="true">${info.emojiFallback}</span>
        <span class="name">${info.name}</span>
        <span class="cost">${isOwned ? (isEquipped ? 'Equipped' : 'Owned') : (levelLocked ? `Lv. ${info.requiresLevel}` : `${info.xpCost} XP`)}</span>
        ${isEquipped ? '<span class="equipped-badge" aria-hidden="true">✓</span>' : ''}
      `;
      item.disabled = levelLocked && !isOwned;
      item.addEventListener('click', () => {
        if (isOwned) onSelect({ type: 'equip', id });
        else if (levelLocked) return;
        else if (affordable) onSelect({ type: 'purchase', id, cost: info.xpCost });
      });
      frag.appendChild(item);
    });
    container.appendChild(frag);
  }

  /** Renders the achievements list; newAchievementIds get a celebratory pop-in animation. */
  function renderAchievements(container, state, newAchievementIds = []) {
    container.innerHTML = '';
    const frag = document.createDocumentFragment();
    Object.entries(AQUA_ACHIEVEMENTS).forEach(([id, info]) => {
      const unlocked = !!state.achievements[id];
      const row = document.createElement('div');
      row.className = 'achievement-row' + (unlocked ? '' : ' locked') + (newAchievementIds.includes(id) ? ' newly-unlocked' : '');
      row.setAttribute('role', 'listitem');
      row.innerHTML = `
        <span class="achievement-icon" aria-hidden="true">${unlocked ? info.icon : '🔒'}</span>
        <div>
          <div class="achievement-name">${info.name}</div>
          <div class="achievement-desc">${info.desc}</div>
        </div>
      `;
      frag.appendChild(row);
    });
    container.appendChild(frag);
  }

  /**
   * Wires an accessible, animated segmented tab bar.
   * Expects: container with .tab buttons (role=tab) + a .tab-indicator element.
   * Supports click and Left/Right/Home/End keyboard navigation per WAI-ARIA APG.
   */
  function initTabBar(container, indicator, onChange) {
    const tabs = Array.from(container.querySelectorAll('.tab'));

    function moveIndicatorTo(tab) {
      indicator.style.width = tab.offsetWidth + 'px';
      indicator.style.transform = `translateX(${tab.offsetLeft - 4}px)`;
    }

    function activate(tab, { focus = false, notify = true } = {}) {
      tabs.forEach(t => {
        const isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', isActive ? 'true' : 'false');
        t.tabIndex = isActive ? 0 : -1;
      });
      moveIndicatorTo(tab);
      if (focus) tab.focus();
      if (notify) onChange(tab.dataset.tab);
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (e) => {
        let target = null;
        if (e.key === 'ArrowRight') target = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') target = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') target = tabs[0];
        else if (e.key === 'End') target = tabs[tabs.length - 1];
        if (target) { e.preventDefault(); activate(target, { focus: true }); }
      });
    });

    // Keep the indicator aligned on resize (popup width can change with OS zoom).
    window.addEventListener('resize', () => {
      const active = tabs.find(t => t.classList.contains('active'));
      if (active) moveIndicatorTo(active);
    });

    const initial = tabs.find(t => t.classList.contains('active')) || tabs[0];
    // Position without animating on first paint.
    indicator.style.transition = 'none';
    activate(initial, { notify: false });
    requestAnimationFrame(() => { indicator.style.transition = ''; });

    return { activate: (name) => {
      const tab = tabs.find(t => t.dataset.tab === name);
      if (tab) activate(tab);
    } };
  }

  /** Animates a number counting up (or down) inside el.textContent. Cancels any in-flight animation on the same element. */
  function animateCountUp(el, toValue, { duration = 500, formatter = (v) => Math.round(v).toString() } = {}) {
    const fromValue = Number(el.dataset.countValue || 0);
    if (fromValue === toValue) { el.textContent = formatter(toValue); el.dataset.countValue = toValue; return; }
    if (el._aquaCountRaf) cancelAnimationFrame(el._aquaCountRaf);

    const start = performance.now();
    const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = easeOutExpo(t);
      const value = fromValue + (toValue - fromValue) * eased;
      el.textContent = formatter(value);
      if (t < 1) {
        el._aquaCountRaf = requestAnimationFrame(step);
      } else {
        el.dataset.countValue = toValue;
      }
    }
    el._aquaCountRaf = requestAnimationFrame(step);
  }

  return { renderThemeGrid, renderShopGrid, renderAchievements, initTabBar, animateCountUp };
})();

if (typeof module !== 'undefined') {
  module.exports = { AquaUI };
}
