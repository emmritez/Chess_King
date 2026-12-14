const AudioFX = (() => {
  let ctx = null;

  function ensureCtx() {
    if (!State.get().soundEnabled) return null;
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) ctx = new AudioContext();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, duration, type = 'sine', gainVal = 0.12, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime + delay);
    gain.gain.setValueAtTime(gainVal, c.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(c.currentTime + delay);
    osc.stop(c.currentTime + delay + duration);
  }

  return {
    move: () => tone(420, 0.09, 'triangle', 0.14),
    capture: () => {
      tone(240, 0.11, 'sawtooth', 0.15);
      tone(150, 0.14, 'square', 0.1, 0.05);
    },
    check: () => {
      tone(740, 0.12, 'sawtooth', 0.14);
      tone(980, 0.18, 'sawtooth', 0.14, 0.1);
    },
    tick: () => tone(880, 0.04, 'sine', 0.07),
    coin: () => {
      tone(987.77, 0.09, 'sine', 0.15, 0);
      tone(1318.51, 0.18, 'sine', 0.15, 0.08);
    },
    win: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        tone(f, 0.22, 'triangle', 0.16, idx * 0.11);
      });
    },
    lose: () => {
      [392.0, 349.23, 311.13, 261.63].forEach((f, idx) => {
        tone(f, 0.22, 'sawtooth', 0.1, idx * 0.13);
      });
    }
  };
})();