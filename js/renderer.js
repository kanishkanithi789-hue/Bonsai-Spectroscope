// G0860: Bonsai Spectroscope — 2D HTML5 Canvas Renderer
window.GameRenderer = (() => {
  const { WORLD, ELEMENTS, ELEMENT_ORDER } = window.GameConfig;

  let transform = { scale: 1, offsetX: 0, offsetY: 0 };

  function resize(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const scaleX = w / WORLD.width;
    const scaleY = h / WORLD.height;
    const scale = Math.min(scaleX, scaleY);
    transform = {
      scale,
      offsetX: (w - WORLD.width * scale) / 2,
      offsetY: (h - WORLD.height * scale) / 2,
      dpr,
      cssW: w,
      cssH: h,
    };
  }

  function screenToWorld(clientX, clientY) {
    return {
      x: (clientX - transform.offsetX) / transform.scale,
      y: (clientY - transform.offsetY) / transform.scale,
    };
  }

  function drawBackground(ctx, state) {
    // Deep conservatory twilight gradient
    const bg = ctx.createLinearGradient(0, 0, 0, WORLD.height);
    bg.addColorStop(0, "#10211c");
    bg.addColorStop(0.55, "#193028");
    bg.addColorStop(1, "#0d1614");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);

    // Moonlit shoji arch window behind the bonsai
    ctx.save();
    const archGrad = ctx.createRadialGradient(640, 220, 40, 640, 240, 390);
    archGrad.addColorStop(0, "rgba(235, 225, 190, 0.24)");
    archGrad.addColorStop(0.55, "rgba(104, 174, 146, 0.12)");
    archGrad.addColorStop(1, "rgba(16, 33, 28, 0)");
    ctx.fillStyle = archGrad;
    ctx.beginPath();
    ctx.arc(640, 310, 340, Math.PI, 0, false);
    ctx.lineTo(980, WORLD.groundY);
    ctx.lineTo(300, WORLD.groundY);
    ctx.closePath();
    ctx.fill();

    // Subtle shoji lattice lines
    ctx.strokeStyle = "rgba(228, 196, 130, 0.08)";
    ctx.lineWidth = 2;
    for (let x = 360; x <= 920; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, WORLD.groundY);
      ctx.stroke();
    }
    for (let y = 140; y <= 520; y += 90) {
      ctx.beginPath();
      ctx.moveTo(300, y);
      ctx.lineTo(980, y);
      ctx.stroke();
    }
    ctx.restore();

    // Ambient sunbeams drifting diagonally
    ctx.save();
    const beamAlpha = 0.045 + Math.sin(state.elapsed * 0.4) * 0.015;
    ctx.fillStyle = `rgba(246, 229, 177, ${beamAlpha})`;
    ctx.beginPath();
    ctx.moveTo(220, 0);
    ctx.lineTo(430, 0);
    ctx.lineTo(680, WORLD.groundY);
    ctx.lineTo(420, WORLD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBonsaiGarden(ctx, state) {
    // Wooden display table
    const tableGrad = ctx.createLinearGradient(0, WORLD.groundY - 12, 0, WORLD.height);
    tableGrad.addColorStop(0, "#4c3222");
    tableGrad.addColorStop(0.25, "#321f15");
    tableGrad.addColorStop(1, "#180f0a");
    ctx.fillStyle = tableGrad;
    ctx.fillRect(0, WORLD.groundY - 10, WORLD.width, WORLD.height - WORLD.groundY + 10);

    // Brass table trim
    ctx.fillStyle = "rgba(218, 179, 108, 0.32)";
    ctx.fillRect(0, WORLD.groundY - 10, WORLD.width, 3);

    // Ceramic bonsai pot
    ctx.save();
    ctx.translate(640, WORLD.groundY - 10);
    const potGrad = ctx.createLinearGradient(-150, -40, 150, 10);
    potGrad.addColorStop(0, "#1d3533");
    potGrad.addColorStop(0.5, "#2f5752");
    potGrad.addColorStop(1, "#182b2a");
    ctx.fillStyle = potGrad;
    ctx.beginPath();
    ctx.moveTo(-148, -42);
    ctx.lineTo(148, -42);
    ctx.lineTo(118, 4);
    ctx.lineTo(-118, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(228, 185, 104, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Moss mound
    const mossGrad = ctx.createRadialGradient(0, -44, 15, 0, -40, 145);
    mossGrad.addColorStop(0, "#5da862");
    mossGrad.addColorStop(1, "#2a5d3b");
    ctx.fillStyle = mossGrad;
    ctx.beginPath();
    ctx.ellipse(0, -42, 136, 18, 0, Math.PI, 0, true);
    ctx.fill();
    ctx.restore();

    // Gnarled bonsai trunk (background structural silhouette)
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#4b3629";
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(640, 540);
    ctx.bezierCurveTo(615, 450, 705, 415, 650, 320);
    ctx.bezierCurveTo(620, 265, 580, 235, 525, 200);
    ctx.stroke();

    // Main secondary boughs
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(652, 345);
    ctx.quadraticCurveTo(750, 315, 860, 270);
    ctx.stroke();

    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(628, 375);
    ctx.quadraticCurveTo(500, 355, 385, 295);
    ctx.stroke();

    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(648, 310);
    ctx.quadraticCurveTo(705, 240, 755, 195);
    ctx.stroke();

    // Foliage canopy clusters (soft jade + blossom highlights)
    const clusters = [
      { x: 345, y: 265, rx: 95, ry: 48, c: "#2b6b4d" },
      { x: 525, y: 175, rx: 112, ry: 54, c: "#347d57" },
      { x: 755, y: 175, rx: 108, ry: 50, c: "#2f7450" },
      { x: 920, y: 265, rx: 98, ry: 48, c: "#286145" },
      { x: 640, y: 135, rx: 120, ry: 46, c: "#3f8e60" },
    ];
    for (const cl of clusters) {
      const sway = Math.sin(state.elapsed * 0.9 + cl.x * 0.01) * 4;
      ctx.fillStyle = cl.c;
      ctx.beginPath();
      ctx.ellipse(cl.x + sway, cl.y, cl.rx, cl.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(130, 218, 152, 0.22)";
      ctx.beginPath();
      ctx.ellipse(cl.x + sway - 14, cl.y - 12, cl.rx * 0.65, cl.ry * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBranches(ctx, state) {
    for (const b of state.branches) {
      if (b.pruned && b.pruneAnim <= 0) continue;
      const isHovered = state.hoveredBranchId === b.id;
      ctx.save();
      ctx.globalAlpha = b.pruned ? b.pruneAnim : 1;
      ctx.lineCap = "round";

      // Outer glow if hovered for snipping
      if (isHovered && !b.pruned) {
        ctx.strokeStyle = "rgba(255, 224, 130, 0.7)";
        ctx.lineWidth = b.thickness + 10;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      }

      // Obstructing dark twig
      ctx.strokeStyle = isHovered ? "#8d6b43" : "#2c1d14";
      ctx.lineWidth = b.thickness;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      // Tiny bright buds marking it as prunable
      if (!b.pruned) {
        const mx = (b.x1 + b.x2) / 2;
        const my = (b.y1 + b.y2) / 2;
        ctx.fillStyle = isHovered ? "#ffe28a" : "#d9829b";
        ctx.beginPath();
        ctx.arc(mx, my, isHovered ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fill();

        if (isHovered) {
          ctx.fillStyle = "#fff4cf";
          ctx.font = "600 12px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("CLICK TO PRUNE", mx, my - 14);
        }
      }
      ctx.restore();
    }
  }

  function drawChutes(ctx, state) {
    const unlockedAll = window.GameEngine.allLocksUnlocked();
    const sides = [
      { key: "left", label: "LEFT CHUTE", data: state.chutes.left },
      { key: "right", label: "RIGHT CHUTE", data: state.chutes.right },
    ];

    for (const s of sides) {
      const c = s.data;
      ctx.save();

      // Glass vessel frame (pulses crimson when overloaded)
      ctx.fillStyle = "rgba(10, 22, 19, 0.72)";
      ctx.strokeStyle = c.overload
        ? `rgba(255, 86, 86, ${0.65 + Math.sin(state.elapsed * 14) * 0.3})`
        : unlockedAll
        ? "rgba(228, 185, 104, 0.85)"
        : "rgba(180, 200, 190, 0.35)";
      ctx.lineWidth = c.overload ? 4.5 : 3;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.width, c.height, 12);
      ctx.fill();
      ctx.stroke();

      // Liquid/light supply fill
      const fillH = Math.max(0, c.fill * (c.height - 10));
      if (fillH > 0) {
        const grad = ctx.createLinearGradient(c.x, c.y + c.height, c.x, c.y + c.height - fillH);
        if (c.overload) {
          grad.addColorStop(0, "#d93b3b");
          grad.addColorStop(1, "#ff9e7a");
        } else {
          grad.addColorStop(0, "#3db89f");
          grad.addColorStop(0.55, "#87e8b3");
          grad.addColorStop(1, "#fff0a8");
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(c.x + 5, c.y + c.height - 5 - fillH, c.width - 10, fillH, 8);
        ctx.fill();
      }

      // Demand marker line
      const demand = c.demand || state.mechanics.targetMin || 0.62;
      const demandY = c.y + c.height * (1 - demand);
      ctx.strokeStyle = "rgba(240, 202, 125, 0.9)";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c.x - 6, demandY);
      ctx.lineTo(c.x + c.width + 6, demandY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label + Supply/Demand readout + Overload warning
      ctx.fillStyle = c.overload ? "#ff8282" : unlockedAll ? "#f5d78e" : "#9db0a6";
      ctx.font = "700 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(c.overload ? "OVERLOAD!" : s.label, c.x + c.width / 2, c.y + c.height + 18);
      ctx.fillText(`${Math.round(c.fill * 100)}% / ${Math.round(demand * 100)}%`, c.x + c.width / 2, c.y - 10);
      ctx.restore();
    }

    // Supply Distribution bar beneath the spectroscope when locks are unlocked
    if (unlockedAll) {
      ctx.save();
      const bx = 540, by = 602, bw = 200, bh = 8;
      ctx.fillStyle = "rgba(10, 18, 16, 0.85)";
      ctx.strokeStyle = "rgba(228, 185, 104, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 4);
      ctx.fill();
      ctx.stroke();

      const knobX = bx + state.supplySplit * bw;
      ctx.fillStyle = "#e4b968";
      ctx.beginPath();
      ctx.arc(knobX, by + bh / 2, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f4efe3";
      ctx.font = "600 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`SUPPLY SPLIT [Z/C]: ${Math.round((1 - state.supplySplit) * 100)}% L  |  ${Math.round(state.supplySplit * 100)}% R`, bx + bw / 2, by + 22);
      ctx.restore();
    }
  }

  function drawLocks(ctx, state) {
    for (const l of state.locks) {
      const def = ELEMENTS[l.element];
      const pulse = 1 + state.beatPulse * 0.08 + l.flash * 0.15;
      ctx.save();
      ctx.translate(l.x, l.y);

      if (!state.reducedGlow) {
        ctx.shadowColor = l.unlocked ? "#fff0a8" : def.color;
        ctx.shadowBlur = l.unlocked ? 24 : 18 + state.beatPulse * 10;
      }

      // Outer ring
      ctx.beginPath();
      ctx.arc(0, 0, l.radius * pulse, 0, Math.PI * 2);
      ctx.fillStyle = l.unlocked ? "rgba(255, 244, 198, 0.25)" : "rgba(12, 22, 19, 0.86)";
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = l.unlocked ? "#ffe89e" : def.color;
      ctx.stroke();

    // Individual elemental aura animation
      if (!l.unlocked) {
        ctx.save();
        ctx.strokeStyle = def.color;
        ctx.lineWidth = 1.6;
        if (l.element === "fire") {
          ctx.globalAlpha = 0.4 + Math.sin(state.elapsed * 9 + l.x) * 0.25;
          ctx.beginPath();
          ctx.arc(0, 0, l.radius + 9 + Math.sin(state.elapsed * 12) * 3, 0, Math.PI * 2);
          ctx.stroke();
        } else if (l.element === "water") {
          const r = l.radius + ((state.elapsed * 22) % 16);
          ctx.globalAlpha = 1 - ((r - l.radius) / 16);
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (l.element === "nature") {
          ctx.rotate(state.elapsed * 1.4);
          for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI * 2) / 3;
            ctx.fillStyle = def.color;
            ctx.globalAlpha = 0.55;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * (l.radius + 9), Math.sin(a) * (l.radius + 9), 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (l.element === "crystal") {
          ctx.rotate(-state.elapsed * 1.1);
          ctx.globalAlpha = 0.55;
          const s = l.radius + 8;
          ctx.strokeRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44);
        }
        ctx.restore();
      }

      // Charge arc
      if (!l.unlocked && l.charge > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, l.radius + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * l.charge);
        ctx.strokeStyle = def.core;
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // Elemental symbol
      ctx.shadowBlur = 0;
      ctx.fillStyle = l.unlocked ? "#fff4c9" : def.core;
      ctx.font = "700 20px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(l.unlocked ? "✓" : def.symbol, 0, 1);

      // Name label
      ctx.fillStyle = l.unlocked ? "#f5d78e" : def.core;
      ctx.font = "600 11px Segoe UI, sans-serif";
      ctx.fillText(def.name.toUpperCase(), 0, l.radius + 20);
      ctx.restore();
    }
  }

  function drawSpectralBeam(ctx, state) {
    const elemId = ELEMENT_ORDER[state.player.bandIndex];
    const elem = ELEMENTS[elemId];
    const b = state.beam;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    if (!state.reducedGlow) {
      // Wide outer glow beam
      ctx.strokeStyle = elem.glow;
      ctx.lineWidth = 18 + state.beatPulse * 6 + state.player.pulseFlash * 12;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    }

    // Mid spectral band
    ctx.strokeStyle = elem.color;
    ctx.lineWidth = 7 + state.player.pulseFlash * 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();

    // Hot white-tinted core
    ctx.strokeStyle = elem.core;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();

    // Impact spark at endpoint
    ctx.fillStyle = elem.core;
    ctx.beginPath();
    ctx.arc(b.x2, b.y2, b.matched ? 9 + state.beatPulse * 4 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSpectroscope(ctx, state) {
    const p = state.player;
    const elem = ELEMENTS[ELEMENT_ORDER[p.bandIndex]];

    // Incoming white light beam feeding the spectroscope
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const wx1 = p.x;
    const wy1 = WORLD.height + 10;
    const wy2 = p.y - 10;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 10 + state.beatPulse * 4;
    ctx.beginPath();
    ctx.moveTo(wx1, wy1);
    ctx.lineTo(wx1, wy2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 253, 240, 0.85)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx1, wy1);
    ctx.lineTo(wx1, wy2);
    ctx.stroke();

    // Spectral dispersion fan from the prism lens (red, blue, green, violet)
    ctx.translate(p.x, p.y - 16);
    ctx.rotate(p.angle);
    ELEMENT_ORDER.forEach((id, i) => {
      const spread = (i - 1.5) * 0.14;
      ctx.strokeStyle = ELEMENTS[id].color;
      ctx.globalAlpha = i === p.bandIndex ? 0.9 : 0.28;
      ctx.lineWidth = i === p.bandIndex ? 3.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(28, 0);
      ctx.lineTo(28 + Math.cos(spread) * 44, Math.sin(spread) * 44);
      ctx.stroke();
    });
    ctx.restore();

    ctx.save();
    ctx.translate(p.x, p.y);

    // Beat sync timing ring around the spectroscope
    if (state.mode === "playing") {
      const ringR = 40 + (1 - state.beatPhase) * 24;
      ctx.strokeStyle = `rgba(228, 185, 104, ${0.15 + state.beatPulse * 0.4})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -16, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Timing judgment indicator
    if (state.lastTimingTimer > 0 && state.lastTimingLabel) {
      ctx.fillStyle = state.lastTimingLabel === "PERFECT" ? "#fff3a0" : state.lastTimingLabel === "GOOD" ? "#87e8b3" : "#ff8a8a";
      ctx.font = "800 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.globalAlpha = Math.min(1, state.lastTimingTimer * 2);
      ctx.fillText(state.lastTimingLabel, 0, -68);
      ctx.globalAlpha = 1;
    }

    // Sliding brass track
    ctx.fillStyle = "rgba(218, 179, 108, 0.35)";
    ctx.fillRect(-20, 32, 40, 6);

    // Pedestal base
    const baseGrad = ctx.createLinearGradient(-34, 0, 34, 34);
    baseGrad.addColorStop(0, "#7a5b2c");
    baseGrad.addColorStop(0.5, "#e2bc72");
    baseGrad.addColorStop(1, "#5c421e");
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.moveTo(-30, 32);
    ctx.lineTo(-18, -6);
    ctx.lineTo(18, -6);
    ctx.lineTo(30, 32);
    ctx.closePath();
    ctx.fill();

    // Rotating spectroscope tube + crystal prism
    ctx.save();
    ctx.translate(0, -16);
    ctx.rotate(p.angle);

    ctx.fillStyle = "#2b3b36";
    ctx.strokeStyle = "#e2bc72";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-14, -10, 36, 20, 6);
    ctx.fill();
    ctx.stroke();

    // Glowing prism lens at nozzle
    if (!state.reducedGlow) {
      ctx.shadowColor = elem.color;
      ctx.shadowBlur = 16 + state.beatPulse * 8;
    }
    ctx.fillStyle = elem.color;
    ctx.beginPath();
    ctx.moveTo(22, -9);
    ctx.lineTo(34, 0);
    ctx.lineTo(22, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Spectral band indicator pips underneath
    ELEMENT_ORDER.forEach((id, i) => {
      const px = -24 + i * 16;
      ctx.fillStyle = ELEMENTS[id].color;
      ctx.globalAlpha = i === p.bandIndex ? 1 : 0.35;
      ctx.beginPath();
      ctx.arc(px, 46, i === p.bandIndex ? 5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawPetalsAndParticles(ctx, state) {
    // Drifting blossom petals & spirit motes
    for (const p of state.petals) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.hue === "blossom") {
        ctx.fillStyle = "rgba(255, 198, 214, 0.55)";
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(235, 240, 175, 0.5)";
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Burst particles
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score texts
    for (const ft of state.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = "700 15px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function render(ctx, state) {
    ctx.save();
    ctx.setTransform(transform.dpr, 0, 0, transform.dpr, 0, 0);
    ctx.fillStyle = "#0b1311";
    ctx.fillRect(0, 0, transform.cssW, transform.cssH);

    ctx.translate(transform.offsetX, transform.offsetY);
    ctx.scale(transform.scale, transform.scale);

    drawBackground(ctx, state);
    drawBonsaiGarden(ctx, state);
    drawChutes(ctx, state);
    drawBranches(ctx, state);
    drawSpectralBeam(ctx, state);
    drawLocks(ctx, state);
    drawSpectroscope(ctx, state);
    drawPetalsAndParticles(ctx, state);

    ctx.restore();
  }

  return {
    resize,
    screenToWorld,
    render,
  };
})();
