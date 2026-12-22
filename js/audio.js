// G0860: Bonsai Spectroscope — Complete Procedural Web Audio Engine
window.GameAudio = (() => {
  let ctx = null;
  let muted = false;
  let sfxEnabled = true;
  let sfxVolume = 0.65;
  let musicVolume = 0.4;
  let musicTimer = null;
  let musicStep = 0;

  // Japanese Hirajoshi-inspired pentatonic scale (soft ambient garden notes)
  const GARDEN_NOTES = [261.63, 293.66, 311.13, 392.0, 415.3, 523.25, 587.33, 622.25];

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration = 0.14, type = "sine", gainScale = 0.25, slideTo = null, isMusic = false) {
    if (muted) return;
    if (!isMusic && !sfxEnabled) return;
    const audio = ensureContext();
    if (!audio) return;
    const vol = isMusic ? musicVolume : sfxVolume;
    if (vol <= 0.001) return;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    const peak = Math.max(0.0005, vol * gainScale);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function startMusic() {
    stopMusic();
    if (muted || musicVolume <= 0.001) return;
    musicTimer = setInterval(() => {
      if (muted || musicVolume <= 0.001) return;
      const n = GARDEN_NOTES[musicStep % GARDEN_NOTES.length];
      playTone(n, 0.9, "sine", 0.09, null, true);
      if (musicStep % 4 === 0) {
        playTone(n / 2, 1.8, "triangle", 0.06, null, true);
      }
      musicStep = (musicStep + 1 + (Math.random() > 0.7 ? 1 : 0)) % GARDEN_NOTES.length;
    }, 950);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    setMuted(val) {
      muted = Boolean(val);
      if (muted) stopMusic();
    },
    setEnabled(val) {
      sfxEnabled = Boolean(val);
    },
    setVolume(val) {
      sfxVolume = Math.max(0, Math.min(1, val));
    },
    setMusicVolume(val) {
      musicVolume = Math.max(0, Math.min(1, val));
      if (musicVolume <= 0.001) stopMusic();
    },
    unlock() {
      ensureContext();
    },
    startMusic,
    stopMusic,
    click() {
      playTone(540, 0.06, "triangle", 0.14, 680);
    },
    activate() {
      playTone(320, 0.2, "triangle", 0.18, 640);
      setTimeout(() => playTone(640, 0.22, "sine", 0.16, 880), 60);
    },
    beat(accent = false) {
      playTone(accent ? 220 : 165, 0.09, "sine", accent ? 0.09 : 0.045, accent ? 110 : 95);
    },
    switchBand(index) {
      const notes = [329.63, 392.0, 440.0, 523.25];
      playTone(notes[index % notes.length], 0.12, "triangle", 0.15, notes[index % notes.length] * 1.06);
    },
    prune() {
      playTone(900, 0.08, "sawtooth", 0.09, 260);
      playTone(620, 0.12, "triangle", 0.12, 410);
    },
    pulse(hit = false) {
      if (hit) playTone(587.33, 0.18, "sine", 0.2, 880);
      else playTone(260, 0.1, "sine", 0.1, 210);
    },
    perfect() {
      playTone(880, 0.16, "sine", 0.18, 1174.66);
      setTimeout(() => playTone(1318.5, 0.22, "triangle", 0.14), 50);
    },
    wrongMatch() {
      playTone(210, 0.16, "sawtooth", 0.13, 140);
    },
    unlockElement(elementId = "crystal") {
      const base = { fire: 392, water: 440, nature: 493.88, crystal: 523.25 }[elementId] || 523.25;
      playTone(base, 0.18, "triangle", 0.2);
      setTimeout(() => playTone(base * 1.25, 0.22, "triangle", 0.2), 70);
      setTimeout(() => playTone(base * 1.5, 0.3, "sine", 0.22), 140);
    },
    victory() {
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((n, i) => setTimeout(() => playTone(n, 0.42, "sine", 0.18), i * 105));
    },
    levelComplete() {
      const fanfare = [392, 493.88, 587.33, 783.99, 987.77];
      fanfare.forEach((n, i) => setTimeout(() => playTone(n, 0.5, "triangle", 0.18), i * 115));
    },
    finalVictory() {
      const grand = [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5];
      grand.forEach((n, i) => setTimeout(() => playTone(n, 0.65, "sine", 0.19), i * 110));
    },
    fail() {
      playTone(300, 0.25, "triangle", 0.18, 170);
      setTimeout(() => playTone(210, 0.38, "sine", 0.18, 120), 160);
    },
  };
})();
