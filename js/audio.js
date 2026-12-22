// G0860: Bonsai Spectroscope — Procedural Web Audio Engine
window.GameAudio = (() => {
  let ctx = null;
  let enabled = true;
  let volume = 0.65;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration = 0.14, type = "sine", gainScale = 0.25, slideTo = null) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    const peak = Math.max(0.001, volume * gainScale);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    setEnabled(val) {
      enabled = Boolean(val);
    },
    setVolume(val) {
      volume = Math.max(0, Math.min(1, val));
    },
    unlock() {
      ensureContext();
    },
    click() {
      playTone(540, 0.06, "triangle", 0.14, 680);
    },
    beat(accent = false) {
      playTone(accent ? 220 : 165, 0.09, "sine", accent ? 0.08 : 0.045, accent ? 110 : 95);
    },
    switchBand(index) {
      const notes = [329.63, 392.0, 440.0, 523.25];
      playTone(notes[index % notes.length], 0.11, "triangle", 0.14);
    },
    prune() {
      playTone(900, 0.08, "sawtooth", 0.09, 260);
      playTone(620, 0.12, "triangle", 0.12, 410);
    },
    pulse(hit = false) {
      if (hit) {
        playTone(587.33, 0.18, "sine", 0.2, 880);
      } else {
        playTone(260, 0.1, "sine", 0.1, 210);
      }
    },
    unlockElement() {
      playTone(523.25, 0.18, "triangle", 0.2);
      setTimeout(() => playTone(659.25, 0.22, "triangle", 0.2), 70);
      setTimeout(() => playTone(783.99, 0.3, "sine", 0.22), 140);
    },
    victory() {
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((n, i) => {
        setTimeout(() => playTone(n, 0.45, "sine", 0.18), i * 110);
      });
    },
    fail() {
      playTone(300, 0.25, "triangle", 0.18, 170);
      setTimeout(() => playTone(210, 0.38, "sine", 0.18, 120), 160);
    },
  };
})();
