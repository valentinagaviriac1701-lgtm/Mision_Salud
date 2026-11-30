// Special Interactive Lab Experiences: Bacteriología & Farmacia/Droguería
const SpecialMinigames = (() => {
  let step = 0;
  let bonusScore = 0;
  let mistakes = 0;
  let mode = null;
  let onComplete = null;
  let microbeRaf = null;

  function stopAnim() {
    if (microbeRaf) {
      cancelAnimationFrame(microbeRaf);
      microbeRaf = null;
    }
  }

  function showBanner(msg, ok) {
    const el = document.getElementById('special-alert');
    el.textContent = msg;
    el.className = `game-alert ${ok ? 'success' : ''}`;
    el.classList.remove('hidden');
  }

  function hideBanner() {
    document.getElementById('special-alert').classList.add('hidden');
  }

  function drawMicrobeCanvas(canvas, shape, color) {
    stopAnim();
    const ctx = canvas.getContext('2d');
    const render = (t) => {
      const sec = t * 0.001;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Microscope circular field
      ctx.save();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 88, 0, Math.PI * 2);
      ctx.fillStyle = '#f0fdfa';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#0f766e';
      ctx.stroke();
      ctx.clip();

      // Subtle grid lines
      ctx.strokeStyle = 'rgba(15, 118, 110, 0.1)';
      ctx.lineWidth = 1;
      for (let i = -80; i <= 80; i += 20) {
        ctx.beginPath(); ctx.moveTo(w / 2 + i, 0); ctx.lineTo(w / 2 + i, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, h / 2 + i); ctx.lineTo(w, h / 2 + i); ctx.stroke();
      }

      if (shape === 'cocci_chain') {
        for (let i = 0; i < 6; i++) {
          const x = w / 2 - 52 + i * 21;
          const y = h / 2 + Math.sin(sec * 3 + i) * 9;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x, y, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#1e1b4b';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else if (shape === 'bacilli') {
        for (let i = 0; i < 4; i++) {
          ctx.save();
          const x = w / 2 - 36 + i * 26;
          const y = h / 2 + Math.cos(sec * 2.5 + i * 1.4) * 20;
          ctx.translate(x, y);
          ctx.rotate(0.4 + Math.sin(sec + i) * 0.25);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.roundRect(-18, -7, 36, 14, 7);
          ctx.fill();
          ctx.strokeStyle = '#064e3b';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // Virus with spikes
        const cx = w / 2 + Math.sin(sec * 2) * 8;
        const cy = h / 2 + Math.cos(sec * 2.4) * 6;
        for (let a = 0; a < 10; a++) {
          const ang = (a / 10) * Math.PI * 2 + sec * 0.6;
          ctx.strokeStyle = color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang) * 44, cy + Math.sin(ang) * 44);
          ctx.stroke();
          ctx.fillStyle = '#fca5a5';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang) * 44, cy + Math.sin(ang) * 44, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
      microbeRaf = requestAnimationFrame(render);
    };
    microbeRaf = requestAnimationFrame(render);
  }

  function renderBacteriologyStep() {
    const list = GAME_DATA.bacteriologyChallenges;
    if (step >= list.length) {
      stopAnim();
      onComplete(bonusScore, mistakes);
      return;
    }
    const ch = list[step];
    document.getElementById('special-score').textContent = bonusScore;
    document.getElementById('special-step').textContent = `${step + 1}/${list.length}`;

    const stage = document.getElementById('special-stage');
    stage.innerHTML = `
      <div class="microscope-view">
        <canvas id="microbe-canvas" width="220" height="200"></canvas>
        <p style="margin-top:8px;font-weight:800;color:#0f172a;">🔬 Vista del Microscopio — Muestra #${step + 1}</p>
      </div>
      <h3 style="margin-bottom:8px;color:#0f172a;">${ch.prompt}</h3>
      <div class="petri-grid">
        ${ch.options
          .map(
            (opt, idx) => `
          <button class="petri-card" data-idx="${idx}">
            <span style="font-size:2rem;display:block;margin-bottom:6px;">🧫</span>
            <strong>${opt.label}</strong>
          </button>
        `
          )
          .join('')}
      </div>
    `;

    drawMicrobeCanvas(document.getElementById('microbe-canvas'), ch.shape, ch.color);

    stage.querySelectorAll('.petri-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const chosen = ch.options[idx];
        if (chosen.correct) {
          AudioMgr.collect();
          bonusScore += 150;
          showBanner(`✅ ${ch.explanation}`, true);
          step++;
          setTimeout(() => {
            hideBanner();
            renderBacteriologyStep();
          }, 1400);
        } else {
          AudioMgr.error();
          mistakes++;
          showBanner('⚠️ Esa identificación no coincide con la muestra. ¡Observa de nuevo el microscopio!', false);
        }
      });
    });
  }

  function renderPharmacyStep() {
    const list = GAME_DATA.pharmacyChallenges;
    if (step >= list.length) {
      onComplete(bonusScore, mistakes);
      return;
    }
    const ch = list[step];
    document.getElementById('special-score').textContent = bonusScore;
    document.getElementById('special-step').textContent = `${step + 1}/${list.length}`;

    const stage = document.getElementById('special-stage');
    stage.innerHTML = `
      <h3 style="margin-bottom:8px;color:#0f172a;">🏪 Estantería de la Droguería — Reto ${step + 1}</h3>
      <p style="font-size:1.05rem;font-weight:700;color:#1e3a8a;margin-bottom:10px;">${ch.prompt}</p>
      <div class="pharmacy-shelves">
        ${ch.items
          .map(
            (it, idx) => `
          <button class="shelf-item" data-idx="${idx}">
            <span class="shelf-emoji">${it.emoji}</span>
            <span class="shelf-name">${it.name}</span>
            <span class="shelf-meta">${it.meta}</span>
          </button>
        `
          )
          .join('')}
      </div>
      <div class="disclaimer-box">
        ⚕️ <strong>Educación farmacéutica:</strong> Este juego enseña clasificación y uso responsable. Nunca reemplaza la evaluación de un médico o químico farmacéutico.
      </div>
    `;

    stage.querySelectorAll('.shelf-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const chosen = ch.items[idx];
        if (chosen.correct) {
          AudioMgr.collect();
          bonusScore += 150;
          showBanner(`✅ ${ch.explanation}`, true);
          step++;
          setTimeout(() => {
            hideBanner();
            renderPharmacyStep();
          }, 1450);
        } else {
          AudioMgr.error();
          mistakes++;
          showBanner('⚠️ Esa opción no es segura o no corresponde a la categoría. ¡Intenta nuevamente!', false);
        }
      });
    });
  }

  return {
    start(specialType, doneCb) {
      mode = specialType;
      step = 0;
      bonusScore = 0;
      mistakes = 0;
      onComplete = doneCb;
      hideBanner();

      if (mode === 'bacteriology') {
        document.getElementById('special-title').textContent = '🔬 Laboratorio de Bacteriología';
        document.getElementById('special-subtitle').textContent = 'Identifica bacterias y virus en el microscopio y placas de Petri.';
        renderBacteriologyStep();
      } else {
        document.getElementById('special-title').textContent = '🏪 Droguería y Farmacia';
        document.getElementById('special-subtitle').textContent = 'Aprende sobre categorías, dispositivos médicos y dispensación responsable.';
        renderPharmacyStep();
      }
    },
    stop() {
      stopAnim();
    },
  };
})();

// Interactive Clinical Procedure Simulation (Simulacro post-recolección)
const ProcedureSim = (() => {
  let animRaf = null;
  let usedKeys = new Set();
  let simBonus = 0;

  function stopAnim() {
    if (animRaf) {
      cancelAnimationFrame(animRaf);
      animRaf = null;
    }
  }

  return {
    start({ mission, profile, doctorTitle, runnerStats, onDone }) {
      stopAnim();
      usedKeys = new Set();
      simBonus = 0;

      const doctorCanvas = document.getElementById('proc-doctor-canvas');
      const patientCanvas = document.getElementById('proc-patient-canvas');
      const trayEl = document.getElementById('procedure-tray');
      const fxEl = document.getElementById('proc-action-fx');
      const narrativeEl = document.getElementById('proc-narrative');
      const healthFill = document.getElementById('proc-health-fill');
      const healthLabel = document.getElementById('proc-health-label');
      const pctEl = document.getElementById('procedure-pct');
      const finishBtn = document.getElementById('btn-procedure-finish');

      document.getElementById('proc-doctor-label').textContent = doctorTitle;
      document.getElementById('proc-patient-label').textContent = mission.patient.name;

      const collectedMap = runnerStats.collectedItems || {};
      const requiredKeys = mission.collect || [];
      const collectedAllTarget = runnerStats.collected >= mission.targetCount;
      const availableKeys = requiredKeys.filter((k) => (collectedMap[k] || 0) > 0);
      const missingKeys = requiredKeys.filter((k) => !(collectedMap[k] > 0));

      let patientState = 'sick';
      let recoveryPct = 15;

      const updateHealthUI = () => {
        const usedRatio = availableKeys.length > 0 ? usedKeys.size / availableKeys.length : 0;
        const maxPossible = collectedAllTarget && missingKeys.length === 0 ? 100 : Math.min(75, Math.round(25 + (runnerStats.collected / mission.targetCount) * 50));
        recoveryPct = Math.round(15 + (maxPossible - 15) * usedRatio);

        if (recoveryPct >= 95) {
          patientState = 'recovered';
          healthLabel.textContent = '¡Paciente totalmente recuperado!';
        } else if (recoveryPct >= 45) {
          patientState = 'improving';
          healthLabel.textContent = missingKeys.length > 0 || !collectedAllTarget
            ? 'Mejorando parcialmente (faltaron insumos)'
            : 'Mejorando progresivamente...';
        } else {
          patientState = 'sick';
          healthLabel.textContent = 'Esperando atención...';
        }

        healthFill.style.width = `${recoveryPct}%`;
        pctEl.textContent = `${recoveryPct}%`;
      };

      const renderTray = () => {
        trayEl.innerHTML = requiredKeys
          .map((k) => {
            const info = GAME_DATA.itemsCatalog[k];
            const qty = collectedMap[k] || 0;
            const isUsed = usedKeys.has(k);
            if (qty <= 0) {
              return `
                <button class="proc-item-btn missing" disabled>
                  <span style="font-size:2rem;">${info.emoji}</span>
                  <strong>${info.name}</strong>
                  <small style="color:#b91c1c;font-weight:800;">❌ No recolectado (0)</small>
                </button>
              `;
            }
            return `
              <button class="proc-item-btn ${isUsed ? 'used' : ''}" data-key="${k}" ${isUsed ? 'disabled' : ''}>
                <span style="font-size:2rem;">${info.emoji}</span>
                <strong>${info.actionLabel || info.name}</strong>
                <small style="color:${isUsed ? '#047857' : '#0284c7'};font-weight:800;">
                  ${isUsed ? '✅ Aplicado al paciente' : `Recolectado: ${qty} — Toca para usar`}
                </small>
              </button>
            `;
          })
          .join('');

        trayEl.querySelectorAll('.proc-item-btn[data-key]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const k = btn.dataset.key;
            if (usedKeys.has(k)) return;
            usedKeys.add(k);
            simBonus += 80;
            const info = GAME_DATA.itemsCatalog[k];
            AudioMgr.collect();
            fxEl.textContent = info.emoji;
            narrativeEl.textContent = `${doctorTitle} ${info.actionFeedback || `aplicó ${info.name}.`}`;
            updateHealthUI();
            renderTray();
          });
        });
      };

      if (availableKeys.length === 0) {
        narrativeEl.textContent = 'No lograste recolectar los insumos necesarios para atender al paciente.';
      } else if (missingKeys.length > 0 || !collectedAllTarget) {
        narrativeEl.textContent = `Recolectaste ${runnerStats.collected}/${mission.targetCount} insumos. Aplica lo que tienes en la bandeja; al faltar elementos, el paciente no quedará totalmente curado.`;
      } else {
        narrativeEl.textContent = `¡Excelente recolección! Usa cada elemento de la bandeja para completar el procedimiento con ${mission.patient.name}.`;
      }

      fxEl.textContent = '🩺';
      updateHealthUI();
      renderTray();

      const animateChars = (ts) => {
        const sec = ts * 0.001;
        AvatarRenderer.drawDoctor(doctorCanvas, profile, sec);
        AvatarRenderer.drawPatient(patientCanvas, mission.patient, patientState, sec);
        animRaf = requestAnimationFrame(animateChars);
      };
      animRaf = requestAnimationFrame(animateChars);

      finishBtn.onclick = () => {
        AudioMgr.click();
        stopAnim();
        const usedAllAvailable = usedKeys.size >= availableKeys.length;
        const fullyCured = collectedAllTarget && missingKeys.length === 0 && usedAllAvailable;
        const missingNames = missingKeys.map((k) => GAME_DATA.itemsCatalog[k].name);
        onDone({
          fullyCured,
          partial: !fullyCured && runnerStats.collected > 0,
          simBonus,
          missingNames,
          usedCount: usedKeys.size,
        });
      };
    },
    stop() {
      stopAnim();
    },
  };
})();
