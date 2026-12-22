// G0860: Bonsai Spectroscope — Main Loop & UI Controller
(() => {
  const { LEVELS, LEVEL_TITLES, ELEMENTS, ELEMENT_ORDER } = window.GameConfig;
  const engine = window.GameEngine;
  const renderer = window.GameRenderer;
  const audio = window.GameAudio;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI Elements
  const hud = document.getElementById("hud");
  const objectiveBanner = document.getElementById("objectiveBanner");
  const hudObjective = document.getElementById("hudObjective");
  const controlBar = document.getElementById("controlBar");
  const hudScore = document.getElementById("hudScore");
  const hudTimer = document.getElementById("hudTimer");
  const hudAccuracy = document.getElementById("hudAccuracy");
  const hudLevel = document.getElementById("hudLevel");
  const hudPhase = document.getElementById("hudPhase");
  const hudCombo = document.getElementById("hudCombo");
  const hudChuteL = document.getElementById("hudChuteL");
  const hudChuteR = document.getElementById("hudChuteR");
  const hudSupply = document.getElementById("hudSupply");
  const hudTool = document.getElementById("hudTool");
  const beatDot = document.getElementById("beatDot");

  const mainMenu = document.getElementById("mainMenu");
  const levelSelectOverlay = document.getElementById("levelSelectOverlay");
  const phaseSelectOverlay = document.getElementById("phaseSelectOverlay");
  const phaseSelectTitle = document.getElementById("phaseSelectTitle");
  const phaseGrid = document.getElementById("phaseGrid");
  const creditsOverlay = document.getElementById("creditsOverlay");
  const levelGrid = document.getElementById("levelGrid");
  const howToPlayOverlay = document.getElementById("howToPlayOverlay");
  const settingsOverlay = document.getElementById("settingsOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const resultOverlay = document.getElementById("resultOverlay");

  const resultBadge = document.getElementById("resultBadge");
  const resultTitle = document.getElementById("resultTitle");
  const resultMessage = document.getElementById("resultMessage");
  const resScore = document.getElementById("resScore");
  const resTime = document.getElementById("resTime");
  const resLocks = document.getElementById("resLocks");

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  const LEVEL_DESCS = {
    1: "Peaceful green bonsai terrace — learn spectral dispersion and elemental locks.",
    2: "Colorful spectral garden — split channels, drain pressure, and growing knots.",
    3: "Dense bonsai labyrinth — moving canopies and rapid-decay frequencies.",
    4: "Overgrown magical forest — knot storms, unstable channels, and tight sync.",
    5: "Ancient glowing sanctuary — master all 6 locks and the Final Spectrum.",
  };

  function showOnly(overlay) {
    [mainMenu, levelSelectOverlay, phaseSelectOverlay, howToPlayOverlay, settingsOverlay, creditsOverlay, pauseOverlay, resultOverlay].forEach((el) => {
      el.classList.add("hidden");
    });
    if (overlay) overlay.classList.remove("hidden");
  }

  function setGameplayHud(visible) {
    hud.classList.toggle("hidden", !visible);
    objectiveBanner.classList.toggle("hidden", !visible);
    controlBar.classList.toggle("hidden", !visible);
  }

  function startLevel(index = 0) {
    audio.unlock();
    audio.activate();
    audio.startMusic();
    engine.loadLevel(index);
    engine.state.mode = "playing";
    showOnly(null);
    setGameplayHud(true);
    resultShown = false;
  }

  function openPhaseSelect(levelNum) {
    const grp = LEVEL_TITLES.find((g) => g.level === levelNum) || LEVEL_TITLES[0];
    phaseSelectTitle.textContent = `LEVEL ${grp.level} – ${grp.title}`;
    phaseGrid.innerHTML = "";
    const phases = LEVELS.filter((p) => p.level === levelNum);
    phases.forEach((lvl) => {
      const idx = LEVELS.indexOf(lvl);
      const unlocked = engine.isPhaseUnlocked(lvl.phase);
      const completed = engine.isPhaseCompleted(lvl.phase);
      const bestScore = engine.getBestScore(lvl.phase);
      const bestStars = engine.getBestStars(lvl.phase);
      const starStr = "★".repeat(bestStars) + "☆".repeat(3 - bestStars);
      const card = document.createElement("button");
      card.type = "button";
      card.className = `level-card${unlocked ? "" : " locked"}${completed ? " completed" : ""}`;
      card.disabled = !unlocked;
      card.innerHTML = `
        <div class="phase-card-top">
          <span class="phase-num">Phase ${lvl.phase}</span>
          <span class="phase-status">${completed ? starStr : unlocked ? "PLAY" : "🔒"}</span>
        </div>
        <h4>${lvl.title}</h4>
        <p>${unlocked ? lvl.objective : "Complete previous phase to unlock."}</p>
        <div class="phase-meta">${completed ? `Best: ${bestScore} · ` : ""}${lvl.bpm} BPM · ${lvl.timeLimit}s</div>
      `;
      if (unlocked) {
        card.addEventListener("click", () => startLevel(idx));
      }
      phaseGrid.appendChild(card);
    });
    showOnly(phaseSelectOverlay);
  }

  function buildLevelSelect() {
    levelGrid.innerHTML = "";
    LEVEL_TITLES.forEach((grp) => {
      const phases = LEVELS.filter((p) => p.level === grp.level);
      const firstPhase = phases[0]?.phase || 1;
      const unlocked = engine.isPhaseUnlocked(firstPhase);
      const doneCount = phases.filter((p) => engine.isPhaseCompleted(p.phase)).length;

      const card = document.createElement("button");
      card.type = "button";
      card.className = `level-art-card theme-l${grp.level}${unlocked ? "" : " locked"}`;
      card.disabled = !unlocked;
      card.innerHTML = `
        <div class="level-art-top">
          <span class="level-badge">LEVEL ${grp.level}</span>
          <span class="level-prog">${unlocked ? `${doneCount}/4` : "LOCKED"}</span>
        </div>
        <h3>${grp.title}</h3>
        <p>${LEVEL_DESCS[grp.level]}</p>
      `;
      if (unlocked) {
        card.addEventListener("click", () => {
          audio.click();
          openPhaseSelect(grp.level);
        });
      }
      levelGrid.appendChild(card);
    });
  }

  function updateHud() {
    const st = engine.state;
    const def = LEVELS[st.levelIndex] || LEVELS[0];
    hudScore.textContent = st.score;
    hudTimer.textContent = formatTime(st.timeLeft);
    hudLevel.textContent = def.level;
    hudPhase.textContent = def.phase;
    hudCombo.textContent = `x${st.combo}`;
    const acc = st.rhythmTotal > 0 ? Math.round((st.rhythmHits / st.rhythmTotal) * 100) : 100;
    hudAccuracy.textContent = `${acc}%`;

    hudChuteL.style.width = `${Math.round(st.chutes.left.fill * 100)}%`;
    hudChuteR.style.width = `${Math.round(st.chutes.right.fill * 100)}%`;
    hudChuteL.classList.toggle("overload", st.chutes.left.overload);
    hudChuteR.classList.toggle("overload", st.chutes.right.overload);
    hudSupply.textContent = `${Math.round((1 - st.supplySplit) * 100)}/${Math.round(st.supplySplit * 100)}`;

    const elem = ELEMENTS[ELEMENT_ORDER[st.player.bandIndex]];
    hudTool.textContent = elem.name.toUpperCase();
    hudTool.style.color = elem.color;

    const rem = st.locks.filter((l) => !l.unlocked);
    if (rem.length > 0) {
      const names = [...new Set(rem.map((l) => ELEMENTS[l.element].name))].join(", ");
      hudObjective.textContent = `Locks left (${rem.length}): ${names}`;
    } else {
      hudObjective.textContent = `Balance both chutes ≥ ${Math.round(st.mechanics.targetMin * 100)}% (${Math.round(st.balanceHold * 100 / st.mechanics.holdDuration)}%)`;
    }

    beatDot.classList.toggle("pulse", st.beatPulse > 0.55);
  }

  let resultShown = false;
  function checkResultModal() {
    const st = engine.state;
    if ((st.mode === "victory" || st.mode === "gameover") && !resultShown) {
      resultShown = true;
      audio.stopMusic();
      setGameplayHud(false);
      const unlockedCount = st.locks.filter((l) => l.unlocked).length;
      const curDef = LEVELS[st.levelIndex] || LEVELS[0];
      const hasNext = st.mode === "victory" && st.levelIndex < LEVELS.length - 1;
      const btnNext = document.getElementById("btnNextPhase");
      if (st.mode === "victory") {
        const isFinal = st.levelIndex === LEVELS.length - 1;
        const isLevelComplete = !isFinal && curDef.phase % 4 === 0;
        resultBadge.textContent = isFinal ? "FINAL VICTORY" : isLevelComplete ? "LEVEL COMPLETE" : "PHASE COMPLETE";
        resultTitle.textContent = isFinal
          ? "The Final Spectrum Mastered!"
          : isLevelComplete
          ? `Level ${curDef.level} Complete!`
          : `Phase ${curDef.phase}: ${curDef.title}`;
        resultMessage.textContent = isFinal
          ? "You completed all 5 levels and harmonized every miniature bonsai garden."
          : isLevelComplete
          ? `Level ${curDef.level + 1} is now unlocked! Advance to the next garden.`
          : hasNext
          ? `Phase ${curDef.phase + 1} unlocked! Ready for the next harmonic challenge.`
          : "Garden harmonized!";
        btnNext.textContent = hasNext ? (isLevelComplete ? `Enter Level ${curDef.level + 1}` : `Next: Phase ${curDef.phase + 1}`) : "Replay Final Spectrum";
      } else {
        resultBadge.textContent = "TIME UP";
        resultTitle.textContent = "Twilight Fell";
        resultMessage.textContent = `${curDef.objective}`;
        btnNext.textContent = "Retry Phase";
      }
      const acc = st.rhythmTotal > 0 ? Math.round((st.rhythmHits / st.rhythmTotal) * 100) : 100;
      const starsStr = st.mode === "victory" ? "★".repeat(st.lastStars) + "☆".repeat(3 - st.lastStars) : "☆☆☆";
      resScore.textContent = `${st.score} (Best: ${engine.getBestScore(curDef.phase)})`;
      resTime.textContent = `${formatTime(st.timeLeft)} · ${acc}% Acc`;
      resLocks.textContent = `${unlockedCount}/${st.locks.length} · ${starsStr}`;
      showOnly(resultOverlay);
    }
  }

  // Menu Buttons
  document.getElementById("btnPlay").addEventListener("click", () => startLevel(0));
  document.getElementById("btnLevelSelect").addEventListener("click", () => {
    audio.click();
    buildLevelSelect();
    showOnly(levelSelectOverlay);
  });
  document.getElementById("btnHowToPlay").addEventListener("click", () => {
    audio.click();
    showOnly(howToPlayOverlay);
  });
  document.getElementById("btnSettings").addEventListener("click", () => {
    audio.click();
    showOnly(settingsOverlay);
  });
  document.getElementById("btnCredits").addEventListener("click", () => {
    audio.click();
    showOnly(creditsOverlay);
  });
  document.getElementById("btnBackToLevels").addEventListener("click", () => {
    audio.click();
    buildLevelSelect();
    showOnly(levelSelectOverlay);
  });
  document.getElementById("btnPhaseClose").addEventListener("click", () => {
    audio.click();
    buildLevelSelect();
    showOnly(levelSelectOverlay);
  });

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.click();
      showOnly(mainMenu);
    });
  });

  // Pause & Result Buttons
  document.getElementById("btnPause").addEventListener("click", () => {
    if (engine.state.mode === "playing") {
      audio.click();
      audio.stopMusic();
      engine.state.mode = "paused";
      showOnly(pauseOverlay);
    }
  });
  document.getElementById("btnResume").addEventListener("click", () => {
    audio.click();
    audio.startMusic();
    engine.state.mode = "playing";
    showOnly(null);
  });
  document.getElementById("btnRestart").addEventListener("click", () => startLevel(engine.state.levelIndex));
  document.getElementById("btnQuitToMenu").addEventListener("click", () => {
    audio.click();
    audio.stopMusic();
    engine.state.mode = "menu";
    setGameplayHud(false);
    showOnly(mainMenu);
  });
  document.getElementById("btnNextPhase").addEventListener("click", () => {
    const st = engine.state;
    if (st.mode === "victory" && st.levelIndex < LEVELS.length - 1) {
      startLevel(st.levelIndex + 1);
    } else {
      startLevel(st.levelIndex);
    }
  });
  document.getElementById("btnResultMenu").addEventListener("click", () => {
    audio.click();
    audio.stopMusic();
    engine.state.mode = "menu";
    setGameplayHud(false);
    showOnly(mainMenu);
  });

  // Settings (persisted in localStorage)
  const SETTINGS_KEY = "g0860_bonsai_settings_v1";
  const chkMute = document.getElementById("chkMute");
  const chkSfx = document.getElementById("chkSfx");
  const rngVolume = document.getElementById("rngVolume");
  const rngMusicVolume = document.getElementById("rngMusicVolume");
  const chkBeatAssist = document.getElementById("chkBeatAssist");
  const chkReducedGlow = document.getElementById("chkReducedGlow");

  function saveSettings() {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          muted: chkMute.checked,
          sfx: chkSfx.checked,
          sfxVolume: Number(rngVolume.value),
          musicVolume: Number(rngMusicVolume.value),
          beatAssist: chkBeatAssist.checked,
          reducedGlow: chkReducedGlow.checked,
        })
      );
    } catch (_) {}
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (typeof s.muted === "boolean") chkMute.checked = s.muted;
      if (typeof s.sfx === "boolean") chkSfx.checked = s.sfx;
      if (typeof s.sfxVolume === "number") rngVolume.value = String(s.sfxVolume);
      if (typeof s.musicVolume === "number") rngMusicVolume.value = String(s.musicVolume);
      if (typeof s.beatAssist === "boolean") chkBeatAssist.checked = s.beatAssist;
      if (typeof s.reducedGlow === "boolean") chkReducedGlow.checked = s.reducedGlow;
    } catch (_) {}
    audio.setMuted(chkMute.checked);
    audio.setEnabled(chkSfx.checked);
    audio.setVolume(Number(rngVolume.value) / 100);
    audio.setMusicVolume(Number(rngMusicVolume.value) / 100);
    engine.state.beatAssist = chkBeatAssist.checked;
    engine.state.reducedGlow = chkReducedGlow.checked;
  }

  loadSettings();

  chkMute.addEventListener("change", (e) => {
    audio.setMuted(e.target.checked);
    saveSettings();
    if (!e.target.checked && engine.state.mode === "playing") {
      audio.startMusic();
    }
  });
  chkSfx.addEventListener("change", (e) => {
    audio.setEnabled(e.target.checked);
    saveSettings();
  });
  rngVolume.addEventListener("input", (e) => {
    audio.setVolume(Number(e.target.value) / 100);
    saveSettings();
  });
  rngMusicVolume.addEventListener("input", (e) => {
    audio.setMusicVolume(Number(e.target.value) / 100);
    saveSettings();
  });
  chkBeatAssist.addEventListener("change", (e) => {
    engine.state.beatAssist = e.target.checked;
    saveSettings();
  });
  chkReducedGlow.addEventListener("change", (e) => {
    engine.state.reducedGlow = e.target.checked;
    saveSettings();
  });

  // Keyboard Controls
  window.addEventListener("keydown", (e) => {
    engine.state.keys[e.code] = true;
    if (engine.state.mode === "playing") {
      if (e.code === "Digit1") engine.setBand(0);
      else if (e.code === "Digit2") engine.setBand(1);
      else if (e.code === "Digit3") engine.setBand(2);
      else if (e.code === "Digit4") engine.setBand(3);
      else if (e.code === "Space") {
        e.preventDefault();
        engine.triggerPulse();
      } else if (e.code === "Escape") {
        engine.state.mode = "paused";
        showOnly(pauseOverlay);
      }
    } else if (engine.state.mode === "paused" && e.code === "Escape") {
      engine.state.mode = "playing";
      showOnly(null);
    }
  });

  window.addEventListener("keyup", (e) => {
    engine.state.keys[e.code] = false;
  });

  // Mouse Controls
  canvas.addEventListener("mousemove", (e) => {
    const pt = renderer.screenToWorld(e.clientX, e.clientY);
    engine.aimAtWorldPoint(pt.x, pt.y);
  });

  canvas.addEventListener("mousedown", (e) => {
    if (e.button !== 0 || engine.state.mode !== "playing") return;
    audio.unlock();
    const pt = renderer.screenToWorld(e.clientX, e.clientY);
    engine.aimAtWorldPoint(pt.x, pt.y);
    const pruned = engine.tryPruneAt(pt.x, pt.y);
    if (!pruned) {
      engine.triggerPulse();
    }
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      if (engine.state.mode !== "playing") return;
      e.preventDefault();
      engine.setBand(engine.state.player.bandIndex + (e.deltaY > 0 ? 1 : -1));
    },
    { passive: false }
  );

  // Responsive Resize
  function handleResize() {
    renderer.resize(canvas);
  }
  window.addEventListener("resize", handleResize);
  handleResize();

  // Main requestAnimationFrame Loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    engine.update(dt);
    renderer.render(ctx, engine.state);
    if (engine.state.mode === "playing") {
      updateHud();
    }
    checkResultModal();

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
