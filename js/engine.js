// G0860: Bonsai Spectroscope — Simulation, Physics, Progression & Collision Engine
window.GameEngine = (() => {
  const { WORLD, ELEMENTS, ELEMENT_ORDER, LEVELS } = window.GameConfig;
  const STORAGE_KEY = "g0860_bonsai_progress_v1";

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.unlockedPhase === "number") {
          return {
            unlockedPhase: clamp(parsed.unlockedPhase, 1, LEVELS.length),
            completedPhases: Array.isArray(parsed.completedPhases) ? parsed.completedPhases : [],
            bestScores: parsed.bestScores && typeof parsed.bestScores === "object" ? parsed.bestScores : {},
            bestStars: parsed.bestStars && typeof parsed.bestStars === "object" ? parsed.bestStars : {},
          };
        }
      }
    } catch (_) {}
    return { unlockedPhase: 1, completedPhases: [], bestScores: {}, bestStars: {} };
  }

  function saveProgress(prog) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
    } catch (_) {}
  }

  const progress = loadProgress();

  // Distance from point (px, py) to segment (x1, y1)-(x2, y2)
  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = clamp(t, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  // Ray-segment intersection
  function raySegmentHit(ox, oy, dx, dy, x1, y1, x2, y2) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-6) return null;
    const qpx = x1 - ox;
    const qpy = y1 - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;
    if (t >= 0 && u >= 0 && u <= 1) {
      return { t, x: ox + dx * t, y: oy + dy * t };
    }
    return null;
  }

  // Ray-circle intersection
  function rayCircleHit(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    let disc = b * b - 4 * c;
    if (disc < 0) return null;
    disc = Math.sqrt(disc);
    const t = (-b - disc) / 2;
    if (t >= 0) {
      return { t, x: ox + dx * t, y: oy + dy * t };
    }
    return null;
  }

  // Ray-AABB intersection
  function rayRectHit(ox, oy, dx, dy, rect) {
    const invX = dx !== 0 ? 1 / dx : 1e9;
    const invY = dy !== 0 ? 1 / dy : 1e9;
    const t1 = (rect.x - ox) * invX;
    const t2 = (rect.x + rect.width - ox) * invX;
    const t3 = (rect.y - oy) * invY;
    const t4 = (rect.y + rect.height - oy) * invY;
    const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
    const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));
    if (tmax >= 0 && tmin <= tmax && tmin >= 0) {
      return { t: tmin, x: ox + dx * tmin, y: oy + dy * tmin };
    }
    return null;
  }

  const state = {
    mode: "menu", // menu | playing | paused | victory | gameover
    levelIndex: 0,
    score: 0,
    combo: 1,
    timeLeft: 150,
    elapsed: 0,

    // Rhythm pulse
    bpm: 84,
    rhythmPattern: [1, 0, 1, 0],
    beatPhase: 0,
    beatPulse: 0,
    beatIndex: 0,
    beatAssist: true,
    reducedGlow: false,

    // Current phase mechanics
    mechanics: {
      targetMin: 0.5,
      maxDiff: 0.25,
      holdDuration: 0.8,
      chuteDrain: 0,
      lockDecay: 0.02,
      movingBranches: false,
      regrowInterval: 0,
    },

    // Player-controlled spectroscope
    player: {
      x: WORLD.width / 2,
      y: 525,
      angle: -Math.PI / 2,
      bandIndex: 0,
      speed: 390,
      aimSpeed: 2.2,
      pulseFlash: 0,
    },

    beam: {
      x1: WORLD.width / 2,
      y1: 500,
      x2: WORLD.width / 2,
      y2: 120,
      hitType: "none",
      hitId: null,
      matched: false,
    },

    locks: [],
    branches: [],
    chutes: {
      left: { x: 145, y: 410, width: 76, height: 150, fill: 0, demand: 0.65, overload: false },
      right: { x: 1059, y: 410, width: 76, height: 150, fill: 0, demand: 0.65, overload: false },
    },
    supplySplit: 0.5, // 0 = all left, 0.5 = balanced, 1 = all right
    balanceHold: 0,
    lastTimingLabel: "",
    lastTimingTimer: 0,
    mismatchFlash: 0,
    rhythmTotal: 0,
    rhythmHits: 0,
    lastStars: 0,

    petals: [],
    particles: [],
    floatingTexts: [],
    hoveredBranchId: null,

    keys: {},
    pointer: { x: WORLD.width / 2, y: 260, active: false },
  };

  function seedPetals() {
    state.petals = [];
    for (let i = 0; i < 28; i++) {
      state.petals.push({
        x: Math.random() * WORLD.width,
        y: Math.random() * WORLD.height,
        vx: 14 + Math.random() * 20,
        vy: 12 + Math.random() * 18,
        size: 3 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 2.2,
        hue: Math.random() > 0.35 ? "blossom" : "mote",
      });
    }
  }

  function spawnParticles(x, y, color, count = 12, speed = 110) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.8);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85,
        color,
        size: 2 + Math.random() * 3.5,
      });
    }
  }

  function addFloatingText(x, y, text, color = "#f5d78e") {
    state.floatingTexts.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
  }

  function loadLevel(index = 0) {
    const safeIdx = clamp(index, 0, LEVELS.length - 1);
    const def = LEVELS[safeIdx];
    state.levelIndex = safeIdx;
    state.score = 0;
    state.combo = 1;
    state.timeLeft = def.timeLimit || 150;
    state.bpm = def.bpm || 88;
    state.rhythmPattern = def.rhythmPattern || [1, 0, 1, 0];
    state.mechanics = {
      targetMin: 0.62,
      maxDiff: 0.16,
      holdDuration: 1.2,
      chuteDrain: 0,
      lockDecay: 0.04,
      movingBranches: false,
      regrowInterval: 0,
      ...(def.mechanics || {}),
    };
    state.beatPhase = 0;
    state.beatPulse = 0;
    state.beatIndex = 0;
    state.balanceHold = 0;

    state.player.x = WORLD.width / 2;
    state.player.y = 525;
    state.player.angle = -Math.PI / 2;
    state.player.bandIndex = 0;
    state.player.pulseFlash = 0;

    state.locks = (def.locks || []).map((l) => ({
      ...l,
      charge: 0,
      unlocked: false,
      flash: 0,
    }));

    state.branches = (def.branches || []).map((b, i) => ({
      ...b,
      baseX1: b.x1,
      baseX2: b.x2,
      sway: b.sway || 0,
      speed: b.speed || 1.4,
      phaseOffset: i * 1.1,
      pruned: false,
      pruneAnim: 0,
      regrowTimer: 0,
    }));

    state.chutes = {
      left: { ...def.chutes.left, fill: 0, demand: state.mechanics.targetMin, overload: false },
      right: { ...def.chutes.right, fill: 0, demand: state.mechanics.targetMin, overload: false },
    };
    state.supplySplit = 0.5;
    state.lastTimingLabel = "";
    state.lastTimingTimer = 0;
    state.mismatchFlash = 0;
    state.rhythmTotal = 0;
    state.rhythmHits = 0;

    state.particles = [];
    state.floatingTexts = [];
    state.hoveredBranchId = null;
  }

  function isPhaseUnlocked(phaseNumber) {
    return phaseNumber <= progress.unlockedPhase;
  }

  function isPhaseCompleted(phaseNumber) {
    return progress.completedPhases.includes(phaseNumber);
  }

  function calculateStars() {
    const def = LEVELS[state.levelIndex] || LEVELS[0];
    const acc = state.rhythmTotal > 0 ? state.rhythmHits / state.rhythmTotal : 1;
    const timeRatio = state.timeLeft / (def.timeLimit || 120);
    let stars = 1;
    if (acc >= 0.55 || timeRatio >= 0.25) stars = 2;
    if (acc >= 0.78 && timeRatio >= 0.3) stars = 3;
    return stars;
  }

  function markPhaseCompleted(phaseNumber, score, stars) {
    if (!progress.completedPhases.includes(phaseNumber)) {
      progress.completedPhases.push(phaseNumber);
    }
    const prevScore = progress.bestScores[phaseNumber] || 0;
    if (score > prevScore) progress.bestScores[phaseNumber] = score;
    const prevStars = progress.bestStars[phaseNumber] || 0;
    if (stars > prevStars) progress.bestStars[phaseNumber] = stars;
    if (phaseNumber >= progress.unlockedPhase && phaseNumber < LEVELS.length) {
      progress.unlockedPhase = phaseNumber + 1;
    }
    saveProgress(progress);
  }

  function getBestScore(phaseNumber) {
    return progress.bestScores[phaseNumber] || 0;
  }

  function getBestStars(phaseNumber) {
    return progress.bestStars[phaseNumber] || 0;
  }

  function getOverallProgress() {
    const totalStars = Object.values(progress.bestStars).reduce((a, b) => a + b, 0);
    return {
      completed: progress.completedPhases.length,
      totalPhases: LEVELS.length,
      totalStars,
      maxStars: LEVELS.length * 3,
      unlockedPhase: progress.unlockedPhase,
    };
  }

  function allLocksUnlocked() {
    return state.locks.every((l) => l.unlocked);
  }

  function getTimingGrade() {
    const dist = Math.min(state.beatPhase, 1 - state.beatPhase);
    if (dist <= 0.11) return "PERFECT";
    if (dist <= 0.23) return "GOOD";
    return "MISS";
  }

  function isOnBeat() {
    return getTimingGrade() !== "MISS";
  }

  function adjustSupplySplit(delta) {
    state.supplySplit = clamp(state.supplySplit + delta, 0.1, 0.9);
  }

  function setBand(index) {
    const wrapped = (index + ELEMENT_ORDER.length) % ELEMENT_ORDER.length;
    if (wrapped !== state.player.bandIndex) {
      state.player.bandIndex = wrapped;
      window.GameAudio.switchBand(wrapped);
    }
  }

  function triggerPulse() {
    if (state.mode !== "playing") return;
    state.player.pulseFlash = 1.0;
    const grade = !state.beatAssist ? "PERFECT" : getTimingGrade();
    state.lastTimingLabel = grade;
    state.lastTimingTimer = 0.75;
    state.rhythmTotal++;
    if (grade !== "MISS") state.rhythmHits++;
    const elem = ELEMENT_ORDER[state.player.bandIndex];

    if (state.beam.hitType === "lock") {
      const lock = state.locks.find((l) => l.id === state.beam.hitId);
      if (lock && !lock.unlocked) {
        if (lock.element === elem) {
          const boost = grade === "PERFECT" ? 0.42 : grade === "GOOD" ? 0.26 : 0.12;
          lock.charge = clamp(lock.charge + boost, 0, 1);
          lock.flash = 1.0;
          const pts = grade === "PERFECT" ? 80 * state.combo : grade === "GOOD" ? 40 * state.combo : 15;
          state.score += pts;
          if (grade !== "MISS") state.combo = Math.min(10, state.combo + 1);
          else state.combo = 1;
          spawnParticles(lock.x, lock.y, ELEMENTS[elem].color, 16, 150);
          addFloatingText(lock.x, lock.y - 36, `${grade} +${pts}`, grade === "PERFECT" ? "#fff3b0" : ELEMENTS[elem].core);
          if (grade === "PERFECT") window.GameAudio.perfect();
          else window.GameAudio.pulse(grade !== "MISS");

          if (lock.charge >= 1 && !lock.unlocked) {
            lock.unlocked = true;
            state.score += 200;
            addFloatingText(lock.x, lock.y - 58, `${ELEMENTS[elem].name.toUpperCase()} UNLOCKED!`, "#fff3be");
            spawnParticles(lock.x, lock.y, "#fff3be", 26, 200);
            window.GameAudio.unlockElement(elem);
          }
          return;
        } else {
          // Failed elemental match feedback
          state.combo = 1;
          state.mismatchFlash = 1.0;
          state.score = Math.max(0, state.score - 15);
          spawnParticles(lock.x, lock.y, "#ff5c5c", 10, 95);
          addFloatingText(lock.x, lock.y - 36, `WRONG BAND (${ELEMENTS[lock.element].name.toUpperCase()})`, "#ff8a8a");
          window.GameAudio.wrongMatch();
          return;
        }
      }
    }

    if (state.beam.hitType === "chute-left" || state.beam.hitType === "chute-right") {
      if (allLocksUnlocked()) {
        const side = state.beam.hitType === "chute-left" ? "left" : "right";
        const other = side === "left" ? "right" : "left";
        const gain = grade === "PERFECT" ? 0.16 : grade === "GOOD" ? 0.1 : 0.05;
        state.chutes[side].fill = clamp(state.chutes[side].fill + gain * (1 - Math.abs(state.supplySplit - (side === "left" ? 0 : 1)) * 0.5), 0, 1);
        state.chutes[other].fill = clamp(state.chutes[other].fill + gain * 0.25, 0, 1);
        const pts = grade === "PERFECT" ? 50 * state.combo : grade === "GOOD" ? 25 * state.combo : 10;
        state.score += pts;
        if (grade !== "MISS") state.combo = Math.min(10, state.combo + 1);
        else state.combo = 1;
        spawnParticles(state.beam.x2, state.beam.y2, "#f2cf7e", 12, 110);
        addFloatingText(state.beam.x2, state.beam.y2 - 20, `${grade} +${pts}`, "#ffe89e");
        window.GameAudio.pulse(grade !== "MISS");
        return;
      }
    }

    state.combo = 1;
    window.GameAudio.pulse(false);
  }

  function tryPruneAt(wx, wy) {
    if (state.mode !== "playing") return false;
    for (const branch of state.branches) {
      if (branch.pruned) continue;
      const dist = pointToSegmentDist(wx, wy, branch.x1, branch.y1, branch.x2, branch.y2);
      if (dist <= branch.thickness + 16) {
        const mx = (branch.x1 + branch.x2) / 2;
        const my = (branch.y1 + branch.y2) / 2;
        // Check if pruning is necessary (blocking beam OR near an unlocked-needed lock)
        const isBlocking = state.beam.hitType === "branch" && state.beam.hitId === branch.id;
        const nearActiveLock = state.locks.some(
          (l) => !l.unlocked && Math.hypot(l.x - mx, l.y - my) < 165
        );
        branch.pruned = true;
        branch.pruneAnim = 1.0;
        branch.regrowTimer = state.mechanics.regrowInterval || 0;

        if (isBlocking || nearActiveLock) {
          const grade = getTimingGrade();
          state.lastTimingLabel = grade;
          state.lastTimingTimer = 0.75;
          const pts = grade === "PERFECT" ? 140 * state.combo : grade === "GOOD" ? 95 * state.combo : 60;
          state.score += pts;
          if (grade !== "MISS") state.combo = Math.min(10, state.combo + 1);
          spawnParticles(mx, my, "#8bd18d", 16, 140);
          addFloatingText(mx, my - 12, `${grade} SNIP +${pts}`, "#d8f5d3");
          window.GameAudio.prune();
        } else {
          // Penalty for unnecessary pruning
          state.score = Math.max(0, state.score - 40);
          state.combo = 1;
          spawnParticles(mx, my, "#ff7b6b", 12, 95);
          addFloatingText(mx, my - 12, "UNNECESSARY -40", "#ff9b8f");
          window.GameAudio.pulse(false);
        }
        return true;
      }
    }
    return false;
  }

  function updateBeam(dt) {
    const ox = state.player.x + Math.cos(state.player.angle) * 26;
    const oy = state.player.y - 16 + Math.sin(state.player.angle) * 26;
    const dx = Math.cos(state.player.angle);
    const dy = Math.sin(state.player.angle);

    let closest = { t: 1100, x: ox + dx * 1100, y: oy + dy * 1100, type: "none", id: null };

    for (const b of state.branches) {
      if (b.pruned) continue;
      const hit = raySegmentHit(ox, oy, dx, dy, b.x1, b.y1, b.x2, b.y2);
      if (hit && hit.t < closest.t) {
        closest = { ...hit, type: "branch", id: b.id };
      }
    }

    for (const l of state.locks) {
      if (l.unlocked) continue;
      const hit = rayCircleHit(ox, oy, dx, dy, l.x, l.y, l.radius);
      if (hit && hit.t < closest.t) {
        closest = { ...hit, type: "lock", id: l.id };
      }
    }

    const leftHit = rayRectHit(ox, oy, dx, dy, state.chutes.left);
    if (leftHit && leftHit.t < closest.t) {
      closest = { ...leftHit, type: "chute-left", id: "left" };
    }
    const rightHit = rayRectHit(ox, oy, dx, dy, state.chutes.right);
    if (rightHit && rightHit.t < closest.t) {
      closest = { ...rightHit, type: "chute-right", id: "right" };
    }

    state.beam.x1 = ox;
    state.beam.y1 = oy;
    state.beam.x2 = closest.x;
    state.beam.y2 = closest.y;
    state.beam.hitType = closest.type;
    state.beam.hitId = closest.id;
    state.beam.matched = false;

    const currentElem = ELEMENT_ORDER[state.player.bandIndex];

    if (closest.type === "lock" && state.mode === "playing") {
      const lock = state.locks.find((l) => l.id === closest.id);
      if (lock && !lock.unlocked && lock.element === currentElem) {
        state.beam.matched = true;
        lock.charge = clamp(lock.charge + dt * 0.44, 0, 1);
        lock.flash = Math.max(lock.flash, 0.35);
        if (lock.charge >= 1) {
          lock.unlocked = true;
          state.score += 200;
          addFloatingText(lock.x, lock.y - 54, `${ELEMENTS[currentElem].name.toUpperCase()} UNLOCKED!`, "#fff3be");
          spawnParticles(lock.x, lock.y, "#fff3be", 24, 190);
          window.GameAudio.unlockElement();
        }
      }
    }

    if (state.mode === "playing" && allLocksUnlocked()) {
      if (closest.type === "chute-left") {
        state.chutes.left.fill = clamp(state.chutes.left.fill + dt * 0.38, 0, 1);
        state.beam.matched = true;
      } else if (closest.type === "chute-right") {
        state.chutes.right.fill = clamp(state.chutes.right.fill + dt * 0.38, 0, 1);
        state.beam.matched = true;
      }
    }
  }

  function update(dt) {
    state.elapsed += dt;

    for (const p of state.petals) {
      p.x += (p.vx + Math.sin(state.elapsed * 0.8 + p.rot) * 14) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      if (p.x > WORLD.width + 20) p.x = -20;
      if (p.y > WORLD.height + 20) {
        p.y = -20;
        p.x = Math.random() * WORLD.width;
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 40 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 32 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    if (state.mode === "menu") {
      state.player.angle = -Math.PI / 2 + Math.sin(state.elapsed * 0.6) * 0.55;
      updateBeam(dt);
      return;
    }

    if (state.mode !== "playing") return;

    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.mode = "gameover";
      window.GameAudio.fail();
      return;
    }

    // Rhythm beat update using per-phase rhythm pattern
    const prevPhase = state.beatPhase;
    state.beatPhase = (state.beatPhase + dt * (state.bpm / 60)) % 1;
    if (state.beatPhase < prevPhase) {
      state.beatIndex++;
      const accent = state.rhythmPattern[state.beatIndex % state.rhythmPattern.length] === 1;
      state.beatPulse = accent ? 1.0 : 0.6;
      window.GameAudio.beat(accent);
    }
    state.beatPulse = Math.max(0, state.beatPulse - dt * 4.5);
    state.player.pulseFlash = Math.max(0, state.player.pulseFlash - dt * 3.5);
    state.mismatchFlash = Math.max(0, state.mismatchFlash - dt * 3.2);
    state.lastTimingTimer = Math.max(0, state.lastTimingTimer - dt);

    // Subtle keyboard supply distribution adjustment (Z / C or [ / ])
    if (state.keys.KeyZ || state.keys.BracketLeft) adjustSupplySplit(-dt * 0.65);
    if (state.keys.KeyC || state.keys.BracketRight) adjustSupplySplit(dt * 0.65);

    // Keyboard movement
    const k = state.keys;
    let moveX = 0;
    if (k.ArrowLeft || k.KeyA) moveX -= 1;
    if (k.ArrowRight || k.KeyD) moveX += 1;
    state.player.x = clamp(state.player.x + moveX * state.player.speed * dt, 250, WORLD.width - 250);

    if (k.KeyQ) state.player.angle -= state.player.aimSpeed * dt;
    if (k.KeyE) state.player.angle += state.player.aimSpeed * dt;
    state.player.angle = clamp(state.player.angle, -Math.PI + 0.14, -0.14);

    // Moving branches & regrowing knots
    for (const b of state.branches) {
      if (state.mechanics.movingBranches && b.sway > 0) {
        const offset = Math.sin(state.elapsed * b.speed + b.phaseOffset) * b.sway;
        b.x1 = b.baseX1 + offset;
        b.x2 = b.baseX2 + offset;
      }
      if (b.pruned) {
        if (b.pruneAnim > 0) b.pruneAnim = Math.max(0, b.pruneAnim - dt * 3.5);
        if (state.mechanics.regrowInterval > 0) {
          b.regrowTimer -= dt;
          if (b.regrowTimer <= 0) {
            b.pruned = false;
            b.pruneAnim = 0;
            const mx = (b.x1 + b.x2) / 2;
            const my = (b.y1 + b.y2) / 2;
            spawnParticles(mx, my, "#5ae07d", 10, 80);
            addFloatingText(mx, my - 10, "REGROWN", "#9ae6a8");
          }
        }
      }
    }

    // Hover branch detection
    state.hoveredBranchId = null;
    if (state.pointer.active) {
      for (const b of state.branches) {
        if (b.pruned) continue;
        if (pointToSegmentDist(state.pointer.x, state.pointer.y, b.x1, b.y1, b.x2, b.y2) <= b.thickness + 16) {
          state.hoveredBranchId = b.id;
          break;
        }
      }
    }

    // Lock flashes & per-phase decay
    for (const l of state.locks) {
      l.flash = Math.max(0, l.flash - dt * 2.5);
      if (!l.unlocked && !(state.beam.hitType === "lock" && state.beam.hitId === l.id && state.beam.matched)) {
        l.charge = Math.max(0, l.charge - dt * state.mechanics.lockDecay);
      }
    }

    // Optional chute drain once all locks are unlocked
    if (allLocksUnlocked() && state.mechanics.chuteDrain > 0) {
      if (state.beam.hitType !== "chute-left") {
        state.chutes.left.fill = Math.max(0, state.chutes.left.fill - dt * state.mechanics.chuteDrain);
      }
      if (state.beam.hitType !== "chute-right") {
        state.chutes.right.fill = Math.max(0, state.chutes.right.fill - dt * state.mechanics.chuteDrain);
      }
    }

    updateBeam(dt);

    // Chute supply distribution & overload checks
    if (allLocksUnlocked()) {
      const leftRatio = 1 - state.supplySplit;
      const rightRatio = state.supplySplit;
      const trickle = 0.08;
      state.chutes.left.fill = clamp(state.chutes.left.fill + dt * trickle * leftRatio, 0, 1);
      state.chutes.right.fill = clamp(state.chutes.right.fill + dt * trickle * rightRatio, 0, 1);

      state.chutes.left.overload = state.chutes.left.fill > 0.92;
      state.chutes.right.overload = state.chutes.right.fill > 0.92;

      const L = state.chutes.left.fill;
      const R = state.chutes.right.fill;
      const balanced =
        L >= state.mechanics.targetMin &&
        R >= state.mechanics.targetMin &&
        Math.abs(L - R) <= state.mechanics.maxDiff &&
        !state.chutes.left.overload &&
        !state.chutes.right.overload;
      if (balanced) {
        state.balanceHold += dt;
        state.score += Math.round(dt * 30 * state.combo);
        if (state.balanceHold >= state.mechanics.holdDuration) {
          state.score += Math.round(state.timeLeft * 10);
          const def = LEVELS[state.levelIndex];
          const stars = calculateStars();
          state.lastStars = stars;
          markPhaseCompleted(def.phase, state.score, stars);
          state.mode = "victory";
          if (state.levelIndex === LEVELS.length - 1) {
            window.GameAudio.finalVictory();
          } else if (def.phase % 4 === 0) {
            window.GameAudio.levelComplete();
          } else {
            window.GameAudio.victory();
          }
        }
      } else {
        state.balanceHold = Math.max(0, state.balanceHold - dt * 0.6);
      }
    }
  }

  function aimAtWorldPoint(wx, wy) {
    state.pointer.x = wx;
    state.pointer.y = wy;
    state.pointer.active = true;
    if (state.mode !== "playing") return;
    const dx = wx - state.player.x;
    const dy = wy - (state.player.y - 16);
    if (dy < 10) {
      state.player.angle = clamp(Math.atan2(dy, dx), -Math.PI + 0.14, -0.14);
    }
  }

  seedPetals();
  loadLevel(0);

  return {
    state,
    loadLevel,
    update,
    setBand,
    triggerPulse,
    tryPruneAt,
    aimAtWorldPoint,
    allLocksUnlocked,
    isOnBeat,
    isPhaseUnlocked,
    isPhaseCompleted,
    getBestScore,
    getBestStars,
    getOverallProgress,
    adjustSupplySplit,
    getTimingGrade,
    progress,
  };
})();
