// Expressive 2.5D/3D-Cartoon Renderer for Doctor/Doctora & Evolving Patients
const AvatarRenderer = (() => {
  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawHairBack(ctx, cx, cy, r, style, color, gender) {
    ctx.fillStyle = color;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;

    if (style === 'long_straight') {
      drawRoundedRect(ctx, cx - r * 1.12, cy - r * 0.3, r * 2.24, r * 2.1, 18);
      ctx.fill();
      ctx.stroke();
    } else if (style === 'long_wavy') {
      ctx.beginPath();
      ctx.moveTo(cx - r * 1.15, cy - r * 0.2);
      ctx.bezierCurveTo(cx - r * 1.35, cy + r * 0.8, cx - r * 0.9, cy + r * 1.4, cx - r * 1.15, cy + r * 1.9);
      ctx.lineTo(cx + r * 1.15, cy + r * 1.9);
      ctx.bezierCurveTo(cx + r * 0.9, cy + r * 1.4, cx + r * 1.35, cy + r * 0.8, cx + r * 1.15, cy - r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'long_curly') {
      for (let i = 0; i < 9; i++) {
        const angle = Math.PI * 0.1 + (i / 8) * Math.PI * 0.8;
        const bx = cx + Math.cos(angle) * (r * 1.05);
        const by = cy + r * 0.45 + Math.sin(angle) * (r * 1.1);
        ctx.beginPath();
        ctx.arc(bx, by, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (style === 'bob_cut') {
      drawRoundedRect(ctx, cx - r * 1.15, cy - r * 0.3, r * 2.3, r * 1.45, 22);
      ctx.fill();
      ctx.stroke();
    } else if (style === 'bun_updo') {
      ctx.beginPath();
      ctx.arc(cx, cy - r * 1.18, r * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (gender === 'female' && style.startsWith('short')) {
      drawRoundedRect(ctx, cx - r * 1.08, cy - r * 0.3, r * 2.16, r * 1.05, 16);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawHairFront(ctx, cx, cy, r, style, color) {
    ctx.fillStyle = color;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;

    if (style.includes('curly')) {
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx + i * (r * 0.28), cy - r * 0.78 + Math.abs(i) * 3, r * 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (style.includes('wavy')) {
      ctx.beginPath();
      ctx.moveTo(cx - r * 1.02, cy - r * 0.25);
      ctx.quadraticCurveTo(cx - r * 0.5, cy - r * 1.25, cx, cy - r * 0.95);
      ctx.quadraticCurveTo(cx + r * 0.65, cy - r * 1.25, cx + r * 1.02, cy - r * 0.25);
      ctx.quadraticCurveTo(cx + r * 0.3, cy - r * 0.55, cx - r * 0.25, cy - r * 0.45);
      ctx.quadraticCurveTo(cx - r * 0.75, cy - r * 0.55, cx - r * 1.02, cy - r * 0.25);
      ctx.fill();
      ctx.stroke();
    } else if (style === 'bun_updo') {
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.25, r * 1.02, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(cx, cy - r * 0.55, cx - r * 1.02, cy - r * 0.25);
      ctx.fill();
      ctx.stroke();
    } else {
      // Straight / Bob
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.18, r * 1.02, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(cx + r * 0.3, cy - r * 0.5, cx - r * 1.02, cy - r * 0.22);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawDoctor(canvas, profile, timeSec = 0) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bob = Math.sin(timeSec * 3) * 3.5;
    const cx = w / 2;
    const scale = Math.min(w / 240, h / 280);
    const headY = 92 * scale + bob;
    const headR = 44 * scale;

    ctx.save();

    // Soft ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, h - 18 * scale, 54 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hair Back
    drawHairBack(ctx, cx, headY, headR, profile.hairStyle, profile.hairColor, profile.gender);

    // Legs / Trousers
    ctx.fillStyle = '#1e3a8a';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, cx - 28 * scale, headY + 115 * scale, 22 * scale, 48 * scale, 8 * scale);
    ctx.fill(); ctx.stroke();
    drawRoundedRect(ctx, cx + 6 * scale, headY + 115 * scale, 22 * scale, 48 * scale, 8 * scale);
    ctx.fill(); ctx.stroke();

    // White Medical Coat (always present!)
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, cx - 44 * scale, headY + 38 * scale, 88 * scale, 96 * scale, 18 * scale);
    ctx.fill();
    ctx.stroke();

    // Inner Scrub Shirt / Tie for Doctor
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(cx - 16 * scale, headY + 38 * scale);
    ctx.lineTo(cx + 16 * scale, headY + 38 * scale);
    ctx.lineTo(cx, headY + 86 * scale);
    ctx.closePath();
    ctx.fill();

    if (profile.gender === 'male') {
      // Dark blue medical tie
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.moveTo(cx - 4 * scale, headY + 42 * scale);
      ctx.lineTo(cx + 4 * scale, headY + 42 * scale);
      ctx.lineTo(cx + 6 * scale, headY + 68 * scale);
      ctx.lineTo(cx, headY + 76 * scale);
      ctx.lineTo(cx - 6 * scale, headY + 68 * scale);
      ctx.closePath();
      ctx.fill();
    }

    // Coat Lapels
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 18 * scale, headY + 40 * scale);
    ctx.lineTo(cx, headY + 86 * scale);
    ctx.lineTo(cx + 18 * scale, headY + 40 * scale);
    ctx.stroke();

    // Medical Cross Badge on Coat
    ctx.fillStyle = '#ef4444';
    drawRoundedRect(ctx, cx + 16 * scale, headY + 62 * scale, 14 * scale, 14 * scale, 3 * scale);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(cx + 21.5 * scale, headY + 64.5 * scale, 3 * scale, 9 * scale);
    ctx.fillRect(cx + 18.5 * scale, headY + 67.5 * scale, 9 * scale, 3 * scale);

    // Arms (waving gently)
    const wave = Math.sin(timeSec * 3.5) * 6;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    // Left arm
    drawRoundedRect(ctx, cx - 60 * scale, headY + 44 * scale, 18 * scale, 56 * scale, 9 * scale);
    ctx.fill(); ctx.stroke();
    // Right arm
    ctx.save();
    ctx.translate(cx + 46 * scale, headY + 48 * scale);
    ctx.rotate((-0.18 + wave * 0.02));
    drawRoundedRect(ctx, 0, 0, 18 * scale, 54 * scale, 9 * scale);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // Stethoscope Accessory
    const hasGoldSteth = profile.accessories.includes('gold_stethoscope');
    const hasSteth = hasGoldSteth || profile.accessories.includes('stethoscope');
    if (hasSteth) {
      ctx.strokeStyle = hasGoldSteth ? '#f59e0b' : '#0f172a';
      ctx.lineWidth = 4.5 * scale;
      ctx.beginPath();
      ctx.arc(cx, headY + 42 * scale, 26 * scale, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.fillStyle = hasGoldSteth ? '#fbbf24' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(cx + 18 * scale, headY + 64 * scale, 6 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Neck & Head
    ctx.fillStyle = profile.skinColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.fillRect(cx - 10 * scale, headY + 26 * scale, 20 * scale, 18 * scale);

    // Ears
    ctx.beginPath();
    ctx.arc(cx - headR, headY + 4 * scale, 8 * scale, 0, Math.PI * 2);
    ctx.arc(cx + headR, headY + 4 * scale, 8 * scale, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Head circle
    ctx.beginPath();
    ctx.arc(cx, headY, headR, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Cheeks
    ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx - 22 * scale, headY + 12 * scale, 7 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 22 * scale, headY + 12 * scale, 7 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx - 15 * scale, headY - 2 * scale, 4.5 * scale, 0, Math.PI * 2);
    ctx.arc(cx + 15 * scale, headY - 2 * scale, 4.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    // Eye highlights
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx - 16.5 * scale, headY - 3.5 * scale, 1.6 * scale, 0, Math.PI * 2);
    ctx.arc(cx + 13.5 * scale, headY - 3.5 * scale, 1.6 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrows & Eyelashes
    if (profile.gender === 'female') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 19 * scale, headY - 6 * scale);
      ctx.lineTo(cx - 23 * scale, headY - 9 * scale);
      ctx.moveTo(cx + 19 * scale, headY - 6 * scale);
      ctx.lineTo(cx + 23 * scale, headY - 9 * scale);
      ctx.stroke();
    } else {
      // Distinct masculine eyebrows for Doctor
      ctx.strokeStyle = profile.hairColor || '#1e293b';
      ctx.lineWidth = 3.2 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 22 * scale, headY - 10 * scale);
      ctx.lineTo(cx - 9 * scale, headY - 11 * scale);
      ctx.moveTo(cx + 9 * scale, headY - 11 * scale);
      ctx.lineTo(cx + 22 * scale, headY - 10 * scale);
      ctx.stroke();
    }

    // Smile
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6 * scale;
    ctx.beginPath();
    ctx.arc(cx, headY + 10 * scale, 12 * scale, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Glasses / Smart Glasses
    const hasSmart = profile.accessories.includes('smart_glasses');
    const hasGlasses = hasSmart || profile.accessories.includes('glasses');
    if (hasGlasses) {
      ctx.strokeStyle = hasSmart ? '#0284c7' : '#1e293b';
      ctx.fillStyle = hasSmart ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 2.5 * scale;
      drawRoundedRect(ctx, cx - 28 * scale, headY - 11 * scale, 22 * scale, 16 * scale, 5 * scale);
      ctx.fill(); ctx.stroke();
      drawRoundedRect(ctx, cx + 6 * scale, headY - 11 * scale, 22 * scale, 16 * scale, 5 * scale);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 6 * scale, headY - 4 * scale);
      ctx.lineTo(cx + 6 * scale, headY - 4 * scale);
      ctx.stroke();
    }

    // Hair Front
    drawHairFront(ctx, cx, headY, headR, profile.hairStyle, profile.hairColor);

    ctx.restore();
  }

  // 3rd-person Runner Doctor (viewed from behind / 3/4 back angle)
  function drawRunnerDoctor(ctx, x, groundY, jumpY, scale, profile, runCycle) {
    const y = groundY - jumpY;
    // Shadow on floor
    const shadowScale = Math.max(0.45, 1 - jumpY / 180);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, groundY + 4, 34 * scale * shadowScale, 10 * scale * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    const legSwing = Math.sin(runCycle) * 12 * scale;
    const bounce = Math.abs(Math.cos(runCycle)) * 4 * scale;

    ctx.save();
    ctx.translate(x, y - bounce);

    // Legs
    ctx.fillStyle = '#1e3a8a';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -18 * scale, -34 * scale + legSwing * 0.5, 14 * scale, 32 * scale, 6 * scale);
    ctx.fill(); ctx.stroke();
    drawRoundedRect(ctx, 4 * scale, -34 * scale - legSwing * 0.5, 14 * scale, 32 * scale, 6 * scale);
    ctx.fill(); ctx.stroke();

    // White Medical Coat (back view)
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, -28 * scale, -96 * scale, 56 * scale, 68 * scale, 14 * scale);
    ctx.fill(); ctx.stroke();

    // Coat center seam & belt
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -90 * scale);
    ctx.lineTo(0, -32 * scale);
    ctx.stroke();

    // Coat back cross emblem
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-4 * scale, -76 * scale, 8 * scale, 22 * scale);
    ctx.fillRect(-11 * scale, -69 * scale, 22 * scale, 8 * scale);

    // Arms swinging
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -40 * scale, -92 * scale - legSwing * 0.4, 13 * scale, 38 * scale, 6 * scale);
    ctx.fill(); ctx.stroke();
    drawRoundedRect(ctx, 27 * scale, -92 * scale + legSwing * 0.4, 13 * scale, 38 * scale, 6 * scale);
    ctx.fill(); ctx.stroke();

    // Head (back/side)
    ctx.fillStyle = profile.skinColor;
    ctx.beginPath();
    ctx.arc(0, -118 * scale, 24 * scale, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Hair covering back of head
    ctx.fillStyle = profile.hairColor;
    if (profile.hairStyle.startsWith('long')) {
      drawRoundedRect(ctx, -25 * scale, -142 * scale, 50 * scale, 58 * scale, 16 * scale);
      ctx.fill(); ctx.stroke();
    } else if (profile.hairStyle === 'bun_updo') {
      ctx.beginPath();
      ctx.arc(0, -120 * scale, 24 * scale, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -146 * scale, 11 * scale, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, -121 * scale, 24.5 * scale, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }

  // Expressive Patient Renderer with Health Evolution
  function drawPatient(canvas, patient, healthState = 'sick', timeSec = 0) {
    if (!canvas || !patient) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const scale = Math.min(w / 180, h / 200);
    const bob = healthState === 'recovered' ? Math.sin(timeSec * 4) * 4 : Math.sin(timeSec * 1.8) * 1.5;
    const headY = 68 * scale + bob;
    const headR = 34 * scale;

    ctx.save();

    // Torso (hospital gown or casual shirt)
    ctx.fillStyle = healthState === 'recovered' ? '#10b981' : '#60a5fa';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, cx - 32 * scale, headY + 30 * scale, 64 * scale, 64 * scale, 14 * scale);
    ctx.fill(); ctx.stroke();

    // Head
    ctx.fillStyle = patient.skin || '#f5cfa8';
    ctx.beginPath();
    ctx.arc(cx, headY, headR, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Hair
    ctx.fillStyle = patient.hair || '#4a2c18';
    ctx.beginPath();
    ctx.arc(cx, headY - 6 * scale, headR * 1.02, Math.PI, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Facial Expression by healthState
    ctx.strokeStyle = '#0f172a';
    ctx.fillStyle = '#0f172a';
    ctx.lineWidth = 2.2 * scale;

    if (healthState === 'sick' || healthState === 'needs_eval') {
      // Worried eyebrows & tired eyes
      ctx.beginPath();
      ctx.arc(cx - 12 * scale, headY - 2 * scale, 3.2 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 12 * scale, headY - 2 * scale, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
      // Sad/wavy mouth
      ctx.beginPath();
      ctx.arc(cx, headY + 18 * scale, 9 * scale, Math.PI + 0.3, Math.PI * 2 - 0.3);
      ctx.stroke();
      // Sweat drop
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx + 25 * scale, headY - 12 * scale, 4 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (healthState === 'improving') {
      // Calm eyes & gentle smile
      ctx.beginPath();
      ctx.arc(cx - 12 * scale, headY - 2 * scale, 3.5 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 12 * scale, headY - 2 * scale, 3.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 8 * scale, headY + 12 * scale);
      ctx.quadraticCurveTo(cx, headY + 16 * scale, cx + 8 * scale, headY + 12 * scale);
      ctx.stroke();
    } else {
      // Recovered: joyful eyes, big smile, sparkles!
      ctx.beginPath();
      ctx.arc(cx - 12 * scale, headY - 2 * scale, 3.8 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 12 * scale, headY - 2 * scale, 3.8 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
      ctx.beginPath();
      ctx.arc(cx - 18 * scale, headY + 8 * scale, 5 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 18 * scale, headY + 8 * scale, 5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, headY + 8 * scale, 11 * scale, 0.15, Math.PI - 0.15);
      ctx.stroke();

      // Recovery sparkles
      ctx.font = `${Math.round(16 * scale)}px sans-serif`;
      ctx.fillText('✨', cx - 44 * scale, headY - 20 * scale);
      ctx.fillText('💚', cx + 28 * scale, headY - 22 * scale);
    }

    ctx.restore();
  }

  return { drawDoctor, drawRunnerDoctor, drawPatient };
})();
