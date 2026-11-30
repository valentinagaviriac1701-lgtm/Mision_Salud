// 3D-Perspective Adventure Runner Engine for MISIÓN SALUD
const GameEngine = (() => {
  let canvas, ctx;
  let rafId = null;
  let running = false;
  let lastTs = 0;

  let station = null;
  let mission = null;
  let profile = null;
  let callbacks = {};

  // Player state
  let playerX = 0; // -0.75 to 0.75
  let targetX = null; // For left-click steering
  let jumpY = 0;
  let jumpVel = 0;
  let runCycle = 0;
  let keys = { left: false, right: false };

  // Mission state
  let score = 0;
  let collected = 0;
  let collectedItems = {};
  let mistakes = 0;
  let hearts = 3;
  let timeLeft = 45;
  let combo = 0;
  let scrollZ = 0;
  let spawnTimer = 0;
  let shakeTime = 0;
  let entities = [];
  let particles = [];
  let floatTexts = [];
  let mistakeLog = [];

  const LANES = [-0.62, 0, 0.62];

  function project(xNorm, z) {
    // z: 0 (horizon) -> 1 (foreground)
    const w = canvas.width;
    const h = canvas.height;
    const horizonY = h * 0.28;
    const floorH = h - horizonY;
    const persp = 0.28 + 0.72 * Math.pow(z, 1.3);
    const py = horizonY + floorH * Math.pow(z, 1.35);
    const halfWidth = w * 0.44 * persp;
    const px = w * 0.5 + xNorm * halfWidth;
    return { x: px, y: py, scale: persp * 1.18 };
  }

  function triggerJump() {
    if (jumpY <= 1) {
      jumpVel = 520;
      AudioMgr.jump();
    }
  }

  function spawnEntity() {
    const lane = LANES[Math.floor(Math.random() * LANES.length)];
    const isGood = Math.random() < 0.62;
    const pool = isGood ? mission.collect : mission.avoid;
    const itemKey = pool[Math.floor(Math.random() * pool.length)];
    const itemInfo = GAME_DATA.itemsCatalog[itemKey];
    entities.push({
      x: lane,
      z: 0.03,
      good: isGood,
      key: itemKey,
      emoji: itemInfo.emoji,
      name: itemInfo.name,
      hit: false,
      wobble: Math.random() * Math.PI * 2,
    });
  }

  function addParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 140;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.55,
        maxLife: 0.55,
        color,
        r: 4 + Math.random() * 4,
      });
    }
  }

  function addFloatText(x, y, text, color) {
    floatTexts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  function update(dt) {
    // Timer
    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      finish(collected >= mission.targetCount);
      return;
    }

    // Horizontal movement (Keyboard + Left Mouse Steering)
    const moveSpeed = 1.65;
    if (keys.left) {
      playerX -= moveSpeed * dt;
      targetX = null;
    } else if (keys.right) {
      playerX += moveSpeed * dt;
      targetX = null;
    } else if (targetX !== null) {
      const diff = targetX - playerX;
      if (Math.abs(diff) < 0.03) {
        playerX = targetX;
        targetX = null;
      } else {
        playerX += Math.sign(diff) * Math.min(Math.abs(diff), moveSpeed * 1.3 * dt);
      }
    }
    playerX = Math.max(-0.74, Math.min(0.74, playerX));

    // Jump physics
    if (jumpY > 0 || jumpVel > 0) {
      jumpY += jumpVel * dt;
      jumpVel -= 1350 * dt;
      if (jumpY <= 0) {
        jumpY = 0;
        jumpVel = 0;
      }
    }

    runCycle += dt * 13;
    scrollZ = (scrollZ + dt * 0.65) % 0.2;
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);

    // Spawn entities
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnEntity();
      spawnTimer = 0.72 + Math.random() * 0.42;
    }

    // Move entities & check collisions
    const speedZ = 0.44;
    for (const ent of entities) {
      ent.z += speedZ * dt;
      ent.wobble += dt * 5;

      if (!ent.hit && ent.z >= 0.83 && ent.z <= 0.94) {
        const dx = Math.abs(ent.x - playerX);
        if (dx < 0.27 && jumpY < 46) {
          ent.hit = true;
          const pos = project(ent.x, ent.z);
          if (ent.good) {
            combo++;
            const pts = 100 + Math.min(combo, 5) * 15;
            score += pts;
            collected++;
            collectedItems[ent.key] = (collectedItems[ent.key] || 0) + 1;
            AudioMgr.collect();
            addParticles(pos.x, pos.y - 30, '#10b981', 14);
            addFloatText(pos.x, pos.y - 50, `+${pts} ${ent.emoji}`, '#047857');
            if (callbacks.onProgress) callbacks.onProgress(getStats());
            if (collected >= mission.targetCount) {
              finish(true);
              return;
            }
          } else {
            combo = 0;
            score = Math.max(0, score - 50);
            mistakes++;
            hearts--;
            shakeTime = 0.28;
            AudioMgr.error();
            mistakeLog.push(`Tocaste ${ent.name}`);
            addParticles(pos.x, pos.y - 25, '#ef4444', 16);
            addFloatText(pos.x, pos.y - 50, `¡Evita ${ent.name}!`, '#dc2626');
            if (callbacks.onAlert) {
              callbacks.onAlert(`⚠️ ¡Cuidado! Evita: ${ent.name}. Salta con ⬆️ o esquiva lateralmente.`, false);
            }
            if (callbacks.onProgress) callbacks.onProgress(getStats());
            if (hearts <= 0) {
              finish(false);
              return;
            }
          }
        }
      }
    }
    entities = entities.filter((e) => !e.hit && e.z < 1.08);

    // Particles & floating texts
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
    }
    particles = particles.filter((p) => p.life > 0);

    for (const ft of floatTexts) {
      ft.y -= 45 * dt;
      ft.life -= dt;
    }
    floatTexts = floatTexts.filter((ft) => ft.life > 0);

    if (callbacks.onTick) callbacks.onTick(getStats());
  }

  function drawCorridor() {
    const w = canvas.width;
    const h = canvas.height;
    const horizonY = h * 0.28;

    // Sky / Ceiling
    const ceilGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    ceilGrad.addColorStop(0, '#0b1b3a');
    ceilGrad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = ceilGrad;
    ctx.fillRect(0, 0, w, horizonY);

    // Ceiling Lights
    for (let i = 0; i < 4; i++) {
      const z = ((i * 0.25 + scrollZ) % 1);
      const p = project(0, z);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.fillRect(p.x - 45 * p.scale, horizonY * (0.2 + 0.7 * (1 - z)), 90 * p.scale, 8 * p.scale);
    }

    // Side Walls
    ctx.fillStyle = station.wallColor || '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.5 - w * 0.08, horizonY);
    ctx.lineTo(w * 0.5 - w * 0.44, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w * 0.5 + w * 0.08, horizonY);
    ctx.lineTo(w * 0.5 + w * 0.44, h);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Wall Shelves / Props (Pharmacy & Lab details)
    for (let i = 0; i < 5; i++) {
      const z = ((i * 0.2 + scrollZ) % 1);
      const leftP = project(-1.05, z);
      const rightP = project(1.05, z);
      ctx.fillStyle = station.accentColor;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(leftP.x - 18 * leftP.scale, leftP.y - 70 * leftP.scale, 18 * leftP.scale, 65 * leftP.scale);
      ctx.fillRect(rightP.x, rightP.y - 70 * rightP.scale, 18 * rightP.scale, 65 * rightP.scale);
      ctx.globalAlpha = 1;
    }

    // Floor Trapezoid
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    floorGrad.addColorStop(0, '#94a3b8');
    floorGrad.addColorStop(1, station.floorColor || '#e2e8f0');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - w * 0.08, horizonY);
    ctx.lineTo(w * 0.5 + w * 0.08, horizonY);
    ctx.lineTo(w * 0.5 + w * 0.44, h);
    ctx.lineTo(w * 0.5 - w * 0.44, h);
    ctx.closePath();
    ctx.fill();

    // Perspective Horizontal Floor Lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const z = (i * 0.2 + scrollZ) % 1;
      const lp = project(-1, z);
      const rp = project(1, z);
      ctx.beginPath();
      ctx.moveTo(lp.x, lp.y);
      ctx.lineTo(rp.x, rp.y);
      ctx.stroke();
    }

    // 3 Lane Divider Lines
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.32)';
    ctx.setLineDash([12, 10]);
    for (const divX of [-0.31, 0.31]) {
      const topP = project(divX, 0);
      const botP = project(divX, 1);
      ctx.beginPath();
      ctx.moveTo(topP.x, topP.y);
      ctx.lineTo(botP.x, botP.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Horizon Station Sign
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(w * 0.5 - 110, horizonY - 46, 220, 34);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.5 - 110, horizonY - 46, 220, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${station.icon} ${station.name.toUpperCase()}`, w * 0.5, horizonY - 24);
  }

  function render() {
    ctx.save();
    if (shakeTime > 0) {
      ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
    }

    drawCorridor();

    // Sort entities back-to-front by z
    const sorted = [...entities].sort((a, b) => a.z - b.z);
    for (const ent of sorted) {
      const p = project(ent.x, ent.z);
      const bob = Math.sin(ent.wobble) * 6 * p.scale;
      const itemY = p.y - 34 * p.scale + bob;
      const radius = 32 * p.scale;

      // Ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 26 * p.scale, 8 * p.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Outer pulsing halo
      const pulse = 1 + Math.sin(ent.wobble * 1.5) * 0.08;
      ctx.fillStyle = ent.good ? 'rgba(16, 185, 129, 0.28)' : 'rgba(239, 68, 68, 0.30)';
      ctx.beginPath();
      ctx.arc(p.x, itemY, radius * 1.24 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // High-contrast 3D-style circular badge
      ctx.fillStyle = ent.good ? '#ffffff' : '#fef2f2';
      ctx.beginPath();
      ctx.arc(p.x, itemY, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = Math.max(2, 3.8 * p.scale);
      ctx.strokeStyle = ent.good ? '#10b981' : '#ef4444';
      ctx.stroke();

      // Crisp Emoji / Icon
      ctx.font = `${Math.round(42 * p.scale)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ent.emoji, p.x, itemY + 1 * p.scale);

      // Clear readable label pill when close enough
      if (ent.z > 0.26) {
        const shortName = ent.name.split('/')[0].split('(')[0].trim();
        const tagText = ent.good ? `✓ ${shortName}` : `✕ ${shortName}`;
        ctx.font = `800 ${Math.max(10, Math.round(13 * p.scale))}px Nunito, sans-serif`;
        const textW = ctx.measureText(tagText).width + 14 * p.scale;
        const tagH = 20 * p.scale;
        const tagY = itemY - radius - 14 * p.scale;

        ctx.fillStyle = ent.good ? '#047857' : '#b91c1c';
        ctx.beginPath();
        ctx.roundRect(p.x - textW / 2, tagY - tagH / 2, textW, tagH, 8 * p.scale);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.fillText(tagText, p.x, tagY + 0.5 * p.scale);
      }
    }

    // Draw Player Doctor at z = 0.88
    const playerProj = project(playerX, 0.88);
    AvatarRenderer.drawRunnerDoctor(
      ctx,
      playerProj.x,
      playerProj.y,
      jumpY,
      playerProj.scale * 0.88,
      profile,
      runCycle
    );

    // Particles
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating texts
    for (const ft of floatTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = 'bold 20px Fredoka, sans-serif';
      ctx.fillStyle = ft.color;
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    if (running) {
      render();
      rafId = requestAnimationFrame(loop);
    }
  }

  function getStats() {
    return {
      score,
      collected,
      collectedItems: { ...collectedItems },
      targetCount: mission ? mission.targetCount : 8,
      mistakes,
      hearts,
      timeLeft: Math.ceil(timeLeft),
      mistakeLog: [...mistakeLog],
    };
  }

  function finish(won) {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (callbacks.onFinish) {
      callbacks.onFinish(won, getStats());
    }
  }

  // Input Handlers (Arrow Keys + Left Mouse Click)
  function onKeyDown(e) {
    if (!running) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      if (!keys.left) {
        playerX = Math.max(-0.74, playerX - 0.12);
      }
      keys.left = true;
      targetX = null;
      e.preventDefault();
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      if (!keys.right) {
        playerX = Math.min(0.74, playerX + 0.12);
      }
      keys.right = true;
      targetX = null;
      e.preventDefault();
    } else if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'w' || e.key === 'W') {
      triggerJump();
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  }

  function onCanvasLeftClick(e) {
    if (!running) return;
    if (e.button !== undefined && e.button !== 0) return; // Left click only
    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const clickY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const playerScreen = project(playerX, 0.88);

    // Click in upper area or right on the doctor -> jump
    if (clickY < canvas.height * 0.48 || Math.abs(clickX - playerScreen.x) < 38) {
      triggerJump();
    }
    // Steer horizontally toward clicked position
    const norm = (clickX - canvas.width * 0.5) / (canvas.width * 0.36);
    targetX = Math.max(-0.74, Math.min(0.74, norm));
  }

  let initialized = false;
  function bindEvents() {
    if (initialized) return;
    initialized = true;
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('mousedown', onCanvasLeftClick);
  }

  return {
    start(canvasEl, st, mis, prof, cbs) {
      canvas = canvasEl;
      ctx = canvas.getContext('2d');
      station = st;
      mission = mis;
      profile = prof;
      callbacks = cbs || {};

      playerX = 0;
      targetX = null;
      jumpY = 0;
      jumpVel = 0;
      score = 0;
      collected = 0;
      collectedItems = {};
      mistakes = 0;
      hearts = 3;
      timeLeft = mis.duration || 45;
      combo = 0;
      entities = [];
      particles = [];
      floatTexts = [];
      mistakeLog = [];
      spawnTimer = 0.4;
      lastTs = 0;
      running = true;

      bindEvents();
      rafId = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
    },
    setMoveLeft(active) { keys.left = active; },
    setMoveRight(active) { keys.right = active; },
    jump: triggerJump,
  };
})();
