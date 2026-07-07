/**
 * shared/audio.js
 * All AquaBuddy sound effects are synthesized on the fly with the Web
 * Audio API — no binary asset files to ship or license. Respects the
 * user's soundEnabled setting via setEnabled().
 */

const AquaAudio = (() => {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function setEnabled(v) { enabled = v; }

  function tone({ freq = 440, duration = 0.15, type = 'sine', gain = 0.15, delay = 0, glideTo = null }) {
    if (!enabled) return;
    const c = ensureCtx();
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime + delay);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, c.currentTime + delay + duration);
    g.gain.setValueAtTime(0.0001, c.currentTime + delay);
    g.gain.exponentialRampToValueAtTime(gain, c.currentTime + delay + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + delay + duration);
    osc.connect(g).connect(c.destination);
    osc.start(c.currentTime + delay);
    osc.stop(c.currentTime + delay + duration + 0.05);
  }

  function bubble() { tone({ freq: 520, glideTo: 880, duration: 0.18, type: 'sine', gain: 0.12 }); }
  function splash() {
    tone({ freq: 700, glideTo: 220, duration: 0.28, type: 'triangle', gain: 0.15 });
    tone({ freq: 300, glideTo: 120, duration: 0.3, type: 'sine', gain: 0.08, delay: 0.05 });
  }
  function click() { tone({ freq: 900, duration: 0.05, type: 'square', gain: 0.06 }); }
  function pop() { tone({ freq: 660, glideTo: 990, duration: 0.09, type: 'sine', gain: 0.1 }); }
  function success() {
    tone({ freq: 523.25, duration: 0.14, type: 'sine', gain: 0.13 });
    tone({ freq: 659.25, duration: 0.14, type: 'sine', gain: 0.13, delay: 0.1 });
    tone({ freq: 783.99, duration: 0.22, type: 'sine', gain: 0.14, delay: 0.2 });
  }
  // A tiny, soft "boop" — used for the click-to-pet micro-interaction.
  function boop() { tone({ freq: 1046, glideTo: 1318, duration: 0.07, type: 'sine', gain: 0.07 }); }

  return { setEnabled, bubble, splash, click, pop, success, boop };
})();

if (typeof module !== 'undefined') {
  module.exports = { AquaAudio };
}
