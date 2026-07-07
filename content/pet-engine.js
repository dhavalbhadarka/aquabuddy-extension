/**
 * content/pet-engine.js
 * Generic "living desktop pet" mechanics: idle wandering, cursor-aware
 * eyes, inertial drag, and grow/shrink transitions. Knows nothing about
 * hydration, XP, or reminders — content.js drives that on top of this.
 *
 * Wandering and drag-inertia both animate via a single CSS `transform:
 * translate()` on top of a fixed left/top "anchor", so the browser
 * compositor does the interpolation instead of a per-frame JS loop.
 */

function createAquaPetEngine({ root, characterEl, visualEl, onPositionSettled }) {
  const WANDER_MIN_DELAY = 3500;
  const WANDER_MAX_DELAY = 8500;
  const WANDER_RADIUS = 70;
  const WANDER_DURATION = 1400;
  const EYE_TRACK_RADIUS = 190;
  const EYE_TRACK_MAX_OFFSET = 3.2;
  const EDGE_MARGIN = 10;

  let anchor = { x: 0, y: 0 };
  let offset = { x: 0, y: 0 }; // current translate() applied on top of anchor
  let mode = 'mini'; // 'mini' | 'full'
  let wandering = false;
  let wanderTimeoutId = null;
  let dragging = false;
  let dragPointerId = null;
  let dragStart = { x: 0, y: 0, offX: 0, offY: 0, t: 0 };
  let lastMove = { x: 0, y: 0, t: 0, vx: 0, vy: 0 };
  let inertiaRaf = null;
  let reducedMotion = false;
  let eyeTrackingEnabled = true;
  let pointerMoveRaf = null;
  let lastPointerEvent = null;
  let positioningEnabled = true; // false while a different mode (e.g. Pixel Buddy) owns root's position

  function petWidth() { return mode === 'mini' ? 52 : 88; }
  function petHeight() { return mode === 'mini' ? 58 : 96; }

  function setTransform(x, y, animated) {
    root.style.transition = animated ? `transform ${WANDER_DURATION}ms var(--ease-out-expo, var(--aqua-out-expo, ease))` : 'none';
    root.style.transform = `translate(${x}px, ${y}px)`;
  }

  function applyAnchor() {
    root.style.left = anchor.x + 'px';
    root.style.top = anchor.y + 'px';
    root.style.right = 'auto';
    root.style.bottom = 'auto';
  }

  function clampAnchor() {
    const maxX = window.innerWidth - petWidth() - EDGE_MARGIN;
    const maxY = window.innerHeight - petHeight() - EDGE_MARGIN;
    anchor.x = Math.min(Math.max(EDGE_MARGIN, anchor.x), Math.max(EDGE_MARGIN, maxX));
    anchor.y = Math.min(Math.max(EDGE_MARGIN, anchor.y), Math.max(EDGE_MARGIN, maxY));
  }

  function setInitialPosition(pos) {
    if (pos && pos.x != null && pos.y != null) {
      anchor = { x: pos.x, y: pos.y };
    } else {
      anchor = { x: window.innerWidth - petWidth() - 28, y: window.innerHeight - petHeight() - 28 };
    }
    clampAnchor();
    applyAnchor();
    setTransform(0, 0, false);
  }

  function setReducedMotion(v) { reducedMotion = v; if (v) stopWandering(); }
  function setPositioningEnabled(v) { positioningEnabled = v; }
  function setEyeTrackingEnabled(v) { eyeTrackingEnabled = v; if (!v) setPupilOffset(0, 0); }

  // ---------- Idle wandering ----------
  function scheduleWander() {
    if (!wandering || reducedMotion) return;
    const delay = WANDER_MIN_DELAY + Math.random() * (WANDER_MAX_DELAY - WANDER_MIN_DELAY);
    wanderTimeoutId = setTimeout(doWanderStep, delay);
  }

  function doWanderStep() {
    if (!wandering || dragging) return;
    const dx = (Math.random() * 2 - 1) * WANDER_RADIUS;
    const dy = (Math.random() * 2 - 1) * (WANDER_RADIUS * 0.4); // mostly horizontal drift, feels more "grounded"
    let targetX = anchor.x + dx;
    let targetY = anchor.y + dy;
    const maxX = window.innerWidth - petWidth() - EDGE_MARGIN;
    const maxY = window.innerHeight - petHeight() - EDGE_MARGIN;
    targetX = Math.min(Math.max(EDGE_MARGIN, targetX), Math.max(EDGE_MARGIN, maxX));
    targetY = Math.min(Math.max(EDGE_MARGIN, targetY), Math.max(EDGE_MARGIN, maxY));

    const faceRight = targetX < anchor.x;
    visualEl.style.transform = faceRight ? 'scaleX(-1)' : 'scaleX(1)';

    anchor = { x: targetX, y: targetY };
    applyAnchor();
    setTransform(0, 0, true);
    scheduleWander();
  }

  function startWandering() {
    if (wandering || reducedMotion) return;
    wandering = true;
    scheduleWander();
  }
  function stopWandering() {
    wandering = false;
    clearTimeout(wanderTimeoutId);
  }

  // ---------- Cursor-aware pupils ----------
  function setPupilOffset(x, y) {
    characterEl.style.setProperty('--aqua-pupil-x', x.toFixed(1) + 'px');
    characterEl.style.setProperty('--aqua-pupil-y', y.toFixed(1) + 'px');
  }

  function handlePointerMoveForEyes(e) {
    lastPointerEvent = e;
    if (pointerMoveRaf) return;
    pointerMoveRaf = requestAnimationFrame(() => {
      pointerMoveRaf = null;
      if (!eyeTrackingEnabled || !lastPointerEvent || dragging) return;
      const rect = characterEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = lastPointerEvent.clientX - cx;
      const dy = lastPointerEvent.clientY - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < EYE_TRACK_RADIUS && dist > 4) {
        const scale = Math.min(1, (EYE_TRACK_RADIUS - dist) / EYE_TRACK_RADIUS + 0.35);
        const nx = (dx / dist) * EYE_TRACK_MAX_OFFSET * scale;
        const ny = (dy / dist) * EYE_TRACK_MAX_OFFSET * scale;
        setPupilOffset(nx, ny);
      } else {
        setPupilOffset(0, 0);
      }
    });
  }

  // ---------- Drag with inertia ----------
  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    dragging = true;
    dragPointerId = e.pointerId;
    characterEl.setPointerCapture?.(dragPointerId);
    cancelAnimationFrame(inertiaRaf);
    stopWandering();
    root.style.transition = 'none';
    const now = performance.now();
    dragStart = { x: e.clientX, y: e.clientY, offX: offset.x, offY: offset.y, t: now };
    lastMove = { x: e.clientX, y: e.clientY, t: now, vx: 0, vy: 0 };
    characterEl.classList.add('aqua-dragging');
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastMove.t);
    const x = dragStart.offX + (e.clientX - dragStart.x);
    const y = dragStart.offY + (e.clientY - dragStart.y);
    offset = { x, y };
    root.style.transform = `translate(${x}px, ${y}px)`;

    lastMove.vx = (e.clientX - lastMove.x) / dt;
    lastMove.vy = (e.clientY - lastMove.y) / dt;
    lastMove.x = e.clientX;
    lastMove.y = e.clientY;
    lastMove.t = now;
  }

  function onPointerUp() {
    if (!dragging) return;
    dragging = false;
    characterEl.classList.remove('aqua-dragging');

    let vx = lastMove.vx * 14; // px per frame-ish, tuned by feel
    let vy = lastMove.vy * 14;
    const friction = 0.92;

    function inertiaStep() {
      vx *= friction; vy *= friction;
      offset.x += vx; offset.y += vy;
      root.style.transform = `translate(${offset.x}px, ${offset.y}px)`;
      if (Math.abs(vx) > 0.3 || Math.abs(vy) > 0.3) {
        inertiaRaf = requestAnimationFrame(inertiaStep);
      } else {
        settlePosition();
      }
    }

    if (Math.abs(vx) > 0.5 || Math.abs(vy) > 0.5) {
      inertiaRaf = requestAnimationFrame(inertiaStep);
    } else {
      settlePosition();
    }
  }

  function settlePosition() {
    anchor = { x: anchor.x + offset.x, y: anchor.y + offset.y };
    clampAnchor();
    offset = { x: 0, y: 0 };
    root.style.transition = 'none';
    applyAnchor();
    root.style.transform = 'translate(0px, 0px)';
    onPositionSettled?.({ x: anchor.x, y: anchor.y });
    if (mode === 'mini') startWandering();
  }

  // ---------- Grow / shrink between mini pet and full reminder pose ----------
  function grow() {
    stopWandering();
    setTransform(0, 0, false);
    mode = 'full';
    characterEl.classList.remove('aqua-mini');
    visualEl.style.transform = 'scaleX(1)';
  }
  function shrink() {
    mode = 'mini';
    characterEl.classList.add('aqua-mini');
    startWandering();
  }

  function bindEvents() {
    characterEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('mousemove', handlePointerMoveForEyes, { passive: true });
    window.addEventListener('resize', () => { if (positioningEnabled) { clampAnchor(); applyAnchor(); } });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopWandering();
      else if (mode === 'mini') startWandering();
    });
  }

  bindEvents();

  return {
    setInitialPosition, startWandering, stopWandering, grow, shrink,
    setReducedMotion, setEyeTrackingEnabled, setPositioningEnabled,
    get mode() { return mode; }
  };
}
