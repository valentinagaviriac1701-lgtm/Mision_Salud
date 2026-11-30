// Main Game Controller for MISIÓN SALUD
(() => {
  const STORAGE_KEY = 'mision_salud_save_v1';

  const defaultState = {
    created: false,
    profile: {
      gender: 'male',
      name: 'Alejandro',
      skinColor: GAME_DATA.skinTones[2].hex,
      hairColor: GAME_DATA.hairColors[0].hex,
      hairStyle: 'short_straight',
      accessories: ['stethoscope'],
    },
    totalPoints: 0,
    highScore: 0,
    completedMissions: {}, // missionId: { stars, bestScore }
    earnedMedals: [],
  };

  let state = loadState();
  let currentStation = null;
  let currentMission = null;
  let alertTimeout = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(defaultState),
        ...parsed,
        profile: { ...defaultState.profile, ...(parsed.profile || {}) },
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getTotalStars() {
    return Object.values(state.completedMissions).reduce((sum, m) => sum + (m.stars || 0), 0);
  }

  function getDoctorTitle() {
    const prefix = state.profile.gender === 'female' ? 'Doctora' : 'Doctor';
    const cleanName = (state.profile.name || '').trim() || (state.profile.gender === 'female' ? 'Valeria' : 'Alejandro');
    return `${prefix} ${cleanName}`;
  }

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Animated Start Mascot & Creator Preview Loop
  function startAmbientAnimations() {
    const startCanvas = document.getElementById('start-mascot-canvas');
    const creatorCanvas = document.getElementById('creator-preview-canvas');
    const tick = (ts) => {
      const sec = ts * 0.001;
      if (document.getElementById('screen-start').classList.contains('active')) {
        AvatarRenderer.drawDoctor(startCanvas, state.profile, sec);
      }
      if (document.getElementById('screen-creator').classList.contains('active')) {
        AvatarRenderer.drawDoctor(creatorCanvas, state.profile, sec);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // 1. START SCREEN
  function syncStartScreenUI() {
    document.querySelectorAll('.start-role-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.gender === state.profile.gender);
    });
    const startInput = document.getElementById('input-start-name');
    if (startInput && startInput.value !== state.profile.name) {
      startInput.value = state.profile.name;
    }
    const startBadge = document.getElementById('start-dynamic-title');
    if (startBadge) {
      startBadge.textContent = getDoctorTitle();
    }
  }

  function setGender(gender) {
    state.profile.gender = gender;
    const femaleStyles = ['long_straight', 'long_wavy', 'long_curly', 'bob_cut', 'bun_updo'];
    if (gender === 'male') {
      if (state.profile.name === 'Valeria') state.profile.name = 'Alejandro';
      if (femaleStyles.includes(state.profile.hairStyle)) {
        state.profile.hairStyle = 'short_straight';
      }
    } else {
      if (state.profile.name === 'Alejandro') state.profile.name = 'Valeria';
      if (state.profile.hairStyle === 'short_straight') {
        state.profile.hairStyle = 'long_wavy';
      }
    }
  }

  function initStartScreen() {
    const btnStart = document.getElementById('btn-start-game');
    const btnCont = document.getElementById('btn-continue-game');
    const startInput = document.getElementById('input-start-name');

    syncStartScreenUI();

    document.querySelectorAll('.start-role-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioMgr.init();
        AudioMgr.click();
        setGender(btn.dataset.gender);
        syncStartScreenUI();
      });
    });

    if (startInput) {
      startInput.addEventListener('input', (e) => {
        state.profile.name = e.target.value;
        document.getElementById('start-dynamic-title').textContent = getDoctorTitle();
      });
    }

    btnStart.addEventListener('click', () => {
      AudioMgr.init();
      AudioMgr.click();
      openCreator();
    });

    btnCont.addEventListener('click', () => {
      AudioMgr.init();
      AudioMgr.click();
      state.created = true;
      saveState();
      openHub();
    });
  }

  // 2. CHARACTER CREATOR
  function openCreator() {
    showScreen('screen-creator');
    renderCreatorControls();
  }

  function renderCreatorControls() {
    const totalStars = getTotalStars();

    // Gender buttons
    document.querySelectorAll('.role-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.gender === state.profile.gender);
    });

    // Name input & dynamic title
    const nameInput = document.getElementById('input-doctor-name');
    nameInput.value = state.profile.name;
    document.getElementById('creator-dynamic-title').textContent = getDoctorTitle();

    // Skin swatches
    const skinWrap = document.getElementById('picker-skin');
    skinWrap.innerHTML = GAME_DATA.skinTones
      .map(
        (s) => `
      <button type="button" class="swatch-btn ${state.profile.skinColor === s.hex ? 'active' : ''}"
        style="background:${s.hex}" title="${s.name}" data-skin="${s.hex}"></button>
    `
      )
      .join('');
    skinWrap.querySelectorAll('.swatch-btn').forEach((b) =>
      b.addEventListener('click', () => {
        AudioMgr.click();
        state.profile.skinColor = b.dataset.skin;
        renderCreatorControls();
      })
    );

    // Hair colors
    const hcWrap = document.getElementById('picker-hair-color');
    hcWrap.innerHTML = GAME_DATA.hairColors
      .map(
        (c) => `
      <button type="button" class="swatch-btn ${state.profile.hairColor === c.hex ? 'active' : ''}"
        style="background:${c.hex}" title="${c.name}" data-hc="${c.hex}"></button>
    `
      )
      .join('');
    hcWrap.querySelectorAll('.swatch-btn').forEach((b) =>
      b.addEventListener('click', () => {
        AudioMgr.click();
        state.profile.hairColor = b.dataset.hc;
        renderCreatorControls();
      })
    );

    // Hair styles
    const hsWrap = document.getElementById('picker-hair-style');
    hsWrap.innerHTML = GAME_DATA.hairStyles
      .map(
        (st) => `
      <button type="button" class="chip-btn ${state.profile.hairStyle === st.id ? 'active' : ''}"
        data-hs="${st.id}">${st.label}</button>
    `
      )
      .join('');
    hsWrap.querySelectorAll('.chip-btn').forEach((b) =>
      b.addEventListener('click', () => {
        AudioMgr.click();
        state.profile.hairStyle = b.dataset.hs;
        renderCreatorControls();
      })
    );

    // Accessories
    const accWrap = document.getElementById('picker-accessories');
    accWrap.innerHTML = GAME_DATA.accessories
      .map((acc) => {
        const unlocked = totalStars >= acc.unlockStars;
        const active = state.profile.accessories.includes(acc.id);
        return `
        <button type="button" class="chip-btn ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}"
          data-acc="${acc.id}" data-unlocked="${unlocked}">
          ${acc.label} ${unlocked ? '' : `(🔒 ${acc.unlockStars}⭐)`}
        </button>
      `;
      })
      .join('');
    accWrap.querySelectorAll('.chip-btn').forEach((b) =>
      b.addEventListener('click', () => {
        if (b.dataset.unlocked !== 'true') {
          AudioMgr.error();
          return;
        }
        AudioMgr.click();
        const id = b.dataset.acc;
        const idx = state.profile.accessories.indexOf(id);
        if (idx >= 0) state.profile.accessories.splice(idx, 1);
        else state.profile.accessories.push(id);
        renderCreatorControls();
      })
    );
  }

  function bindCreatorEvents() {
    document.querySelectorAll('#screen-creator .role-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioMgr.click();
        setGender(btn.dataset.gender);
        renderCreatorControls();
      });
    });

    document.getElementById('input-doctor-name').addEventListener('input', (e) => {
      state.profile.name = e.target.value;
      document.getElementById('creator-dynamic-title').textContent = getDoctorTitle();
    });

    document.getElementById('btn-creator-back').addEventListener('click', () => {
      AudioMgr.click();
      syncStartScreenUI();
      showScreen('screen-start');
    });

    document.getElementById('btn-save-character').addEventListener('click', () => {
      AudioMgr.click();
      state.created = true;
      saveState();
      openHub();
    });
  }

  // 3. STATIONS HUB
  function openHub() {
    showScreen('screen-hub');
    const totalStars = getTotalStars();
    const totalMissionsCount = GAME_DATA.stations.reduce((s, st) => s + st.missions.length, 0);
    const doneCount = Object.keys(state.completedMissions).length;
    const pct = Math.round((doneCount / totalMissionsCount) * 100);

    document.getElementById('hub-doctor-title').textContent = getDoctorTitle();
    document.getElementById('hub-progress-fill').style.width = `${pct}%`;
    document.getElementById('hub-progress-text').textContent = `${pct}% completado (${doneCount}/${totalMissionsCount})`;
    document.getElementById('stat-total-points').textContent = state.totalPoints;
    document.getElementById('stat-total-stars').textContent = totalStars;
    document.getElementById('stat-high-score').textContent = state.highScore;
    document.getElementById('stat-medal-count').textContent = state.earnedMedals.length;

    AvatarRenderer.drawDoctor(document.getElementById('hub-avatar-canvas'), state.profile, 0);

    const grid = document.getElementById('stations-grid');
    grid.innerHTML = GAME_DATA.stations
      .map((st) => {
        const unlocked = totalStars >= st.unlockStars;
        const stDone = st.missions.filter((m) => state.completedMissions[m.id]).length;
        return `
        <div class="station-card ${unlocked ? '' : 'locked'}" data-station="${st.id}" style="${unlocked ? '' : 'opacity:0.7;'}">
          <div class="station-card-top">
            <div class="station-icon-box" style="background:${st.gradient}">${st.icon}</div>
            <div>
              <h3>${st.name}</h3>
              ${st.specialMode ? '<span class="special-tag">✨ Incluye reto interactivo</span>' : ''}
            </div>
          </div>
          <p>${st.description}</p>
          <div class="station-card-footer">
            <span>Misiones: ${stDone}/${st.missions.length}</span>
            <span>${unlocked ? 'Entrar ▶' : `🔒 Requiere ${st.unlockStars} ⭐`}</span>
          </div>
        </div>
      `;
      })
      .join('');

    grid.querySelectorAll('.station-card').forEach((card) => {
      card.addEventListener('click', () => {
        const st = GAME_DATA.stations.find((s) => s.id === card.dataset.station);
        if (totalStars < st.unlockStars) {
          AudioMgr.error();
          alert(`Esta estación se desbloquea con ${st.unlockStars} estrellas. ¡Completa misiones anteriores!`);
          return;
        }
        AudioMgr.click();
        openStationBriefing(st, 0);
      });
    });
  }

  // 4. MISSION BRIEFING
  function openStationBriefing(station, missionIdx = 0) {
    currentStation = station;
    currentMission = station.missions[missionIdx];
    showScreen('screen-briefing');

    document.getElementById('briefing-station-title').textContent = `${station.icon} ${station.name}`;
    document.getElementById('briefing-station-desc').textContent = station.description;

    const tabsEl = document.getElementById('mission-selector-tabs');
    tabsEl.innerHTML = station.missions
      .map((m, idx) => {
        const done = state.completedMissions[m.id];
        const starsStr = done ? ` (${'⭐'.repeat(done.stars)})` : '';
        return `<button class="mission-tab ${idx === missionIdx ? 'active' : ''}" data-idx="${idx}">${m.title}${starsStr}</button>`;
      })
      .join('');

    tabsEl.querySelectorAll('.mission-tab').forEach((t) =>
      t.addEventListener('click', () => {
        AudioMgr.click();
        openStationBriefing(station, Number(t.dataset.idx));
      })
    );

    const m = currentMission;
    document.getElementById('brief-patient-name').textContent = `${m.patient.name} (${m.patient.age} años)`;
    document.getElementById('brief-case-desc').textContent = m.story;
    document.getElementById('brief-symptoms').textContent = m.symptoms;
    document.getElementById('brief-objective').textContent = m.objective;
    document.getElementById('brief-time-goal').textContent = `${m.duration}s • Meta: ${m.targetCount} objetos`;
    document.getElementById('brief-reward').textContent = m.rewardText;

    AvatarRenderer.drawPatient(document.getElementById('briefing-patient-canvas'), m.patient, 'sick', 0);

    document.getElementById('brief-collect-list').innerHTML = m.collect
      .map((k) => {
        const it = GAME_DATA.itemsCatalog[k];
        return `<span class="item-pill">${it.emoji} ${it.name}</span>`;
      })
      .join('');

    document.getElementById('brief-avoid-list').innerHTML = m.avoid
      .map((k) => {
        const it = GAME_DATA.itemsCatalog[k];
        return `<span class="item-pill">${it.emoji} ${it.name}</span>`;
      })
      .join('');
  }

  // 5. LAUNCH MISSION
  function launchMission() {
    showScreen('screen-game');
    document.getElementById('hud-doctor-name').textContent = getDoctorTitle();
    document.getElementById('hud-station-badge').textContent = `${currentStation.icon} ${currentStation.name}`;
    document.getElementById('hud-patient-name').textContent = currentMission.patient.name;
    document.getElementById('game-alert-banner').classList.add('hidden');

    document.getElementById('hud-targets-bar').innerHTML =
      '<span>Recolecta:</span> ' +
      currentMission.collect
        .map((k) => {
          const it = GAME_DATA.itemsCatalog[k];
          return `<span class="item-pill">${it.emoji} ${it.name}</span>`;
        })
        .join('');

    updateHudStats({
      score: 0,
      collected: 0,
      targetCount: currentMission.targetCount,
      hearts: 3,
      timeLeft: currentMission.duration,
      mistakes: 0,
    });

    GameEngine.start(document.getElementById('game-canvas'), currentStation, currentMission, state.profile, {
      onTick: updateHudStats,
      onProgress: updateHudStats,
      onAlert: showGameAlert,
      onFinish: (won, stats) => {
        if (stats.collected > 0) {
          showScreen('screen-procedure');
          ProcedureSim.start({
            mission: currentMission,
            profile: state.profile,
            doctorTitle: getDoctorTitle(),
            runnerStats: stats,
            onDone: (simRes) => {
              const combinedStats = {
                ...stats,
                score: stats.score + simRes.simBonus,
                partial: simRes.partial,
                missingNames: simRes.missingNames,
              };
              if (simRes.fullyCured && currentStation.specialMode) {
                showScreen('screen-special');
                SpecialMinigames.start(currentStation.specialMode, (bonusPts, specialMistakes) => {
                  showResult(true, {
                    ...combinedStats,
                    score: combinedStats.score + bonusPts,
                    mistakes: combinedStats.mistakes + specialMistakes,
                  });
                });
              } else {
                showResult(simRes.fullyCured, combinedStats);
              }
            },
          });
        } else {
          showResult(false, stats);
        }
      },
    });
  }

  function showGameAlert(msg, isSuccess) {
    const banner = document.getElementById('game-alert-banner');
    banner.textContent = msg;
    banner.className = `game-alert ${isSuccess ? 'success' : ''}`;
    banner.classList.remove('hidden');
    clearTimeout(alertTimeout);
    alertTimeout = setTimeout(() => banner.classList.add('hidden'), 2400);
  }

  function updateHudStats(stats) {
    document.getElementById('hud-score').textContent = stats.score;
    document.getElementById('hud-progress').textContent = `${stats.collected} / ${stats.targetCount}`;
    document.getElementById('hud-timer').textContent = `${stats.timeLeft}s`;
    document.getElementById('hud-hearts').textContent = '❤️'.repeat(Math.max(0, stats.hearts)) + '🤍'.repeat(Math.max(0, 3 - stats.hearts));

    // Patient Visual Evolution during mission!
    const ratio = stats.collected / stats.targetCount;
    let evo = 'sick';
    let label = 'Con síntomas';
    if (stats.hearts <= 1 && stats.mistakes > 1) {
      evo = 'needs_eval';
      label = 'Requiere cuidado';
    } else if (ratio >= 0.85) {
      evo = 'recovered';
      label = '¡Casi recuperado!';
    } else if (ratio >= 0.4) {
      evo = 'improving';
      label = 'Mejorando';
    }
    const badge = document.getElementById('hud-patient-state');
    badge.textContent = label;
    badge.className = `evo-badge ${evo}`;
    AvatarRenderer.drawPatient(document.getElementById('hud-patient-canvas'), currentMission.patient, evo, performance.now() * 0.001);
  }

  // 6. RESULT & REWARDS
  function showResult(won, stats) {
    showScreen('screen-result');
    const badge = document.getElementById('result-badge');
    const title = document.getElementById('result-title');
    const evoText = document.getElementById('result-patient-evolution-text');
    const errBox = document.getElementById('result-error-details');
    const unlockBox = document.getElementById('result-unlock-banner');

    document.getElementById('result-patient-name').textContent = currentMission.patient.name;
    document.getElementById('result-score').textContent = stats.score;
    document.getElementById('result-correct').textContent = `${stats.collected}/${stats.targetCount}`;
    document.getElementById('result-mistakes').textContent = stats.mistakes;

    unlockBox.classList.add('hidden');
    errBox.classList.add('hidden');

    if (won) {
      AudioMgr.victory();
      badge.textContent = '¡MISIÓN COMPLETADA!';
      badge.className = 'result-badge';
      title.textContent = `¡Gran trabajo, ${getDoctorTitle()}!`;

      const stars = stats.mistakes === 0 ? 3 : stats.mistakes === 1 ? 2 : 1;
      document.getElementById('result-stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
      evoText.textContent = `${currentMission.patient.name} muestra una recuperación exitosa gracias a tu atención. 💡 Dato educativo: ${currentMission.eduTip}`;
      AvatarRenderer.drawPatient(document.getElementById('result-patient-canvas'), currentMission.patient, 'recovered', 1);

      // Update saved progression
      const prev = state.completedMissions[currentMission.id];
      const prevStars = prev ? prev.stars : 0;
      const newStars = Math.max(prevStars, stars);
      state.completedMissions[currentMission.id] = {
        stars: newStars,
        bestScore: Math.max(prev ? prev.bestScore : 0, stats.score),
      };
      state.totalPoints += stats.score;
      if (stats.score > state.highScore) state.highScore = stats.score;

      const unlockedMsgs = [];
      if (currentMission.medalId && !state.earnedMedals.includes(currentMission.medalId)) {
        state.earnedMedals.push(currentMission.medalId);
        const mInfo = GAME_DATA.medals.find((md) => md.id === currentMission.medalId);
        if (mInfo) unlockedMsgs.push(`🏅 Nueva medalla: ${mInfo.name}`);
      }
      if (stars === 3 && !state.earnedMedals.includes('medal_perfect')) {
        state.earnedMedals.push('medal_perfect');
        unlockedMsgs.push('🌟 Medalla: Excelencia Médica');
      }
      if (unlockedMsgs.length) {
        unlockBox.textContent = unlockedMsgs.join(' • ');
        unlockBox.classList.remove('hidden');
      }
      saveState();
    } else {
      AudioMgr.defeat();
      if (stats.partial) {
        badge.textContent = 'ATENCIÓN PARCIAL — NO QUEDÓ TOTALMENTE CURADO';
        badge.className = 'result-badge fail';
        title.textContent = 'El paciente mejoró, pero faltaron insumos';
        document.getElementById('result-stars').textContent = '⭐☆☆';
        evoText.textContent = `${currentMission.patient.name} recibió atención con lo que recolectaste, pero no quedó totalmente curado. ¡Vuelve a intentarlo para reunir todos los elementos!`;
        AvatarRenderer.drawPatient(document.getElementById('result-patient-canvas'), currentMission.patient, 'improving', 0);
      } else {
        badge.textContent = 'NECESITA NUEVA EVALUACIÓN';
        badge.className = 'result-badge fail';
        title.textContent = '¡No te rindas, puedes corregirlo!';
        document.getElementById('result-stars').textContent = '☆☆☆';
        evoText.textContent = `${currentMission.patient.name} aún presenta síntomas y necesita una nueva evaluación. Revisa los objetivos e inténtalo de nuevo.`;
        AvatarRenderer.drawPatient(document.getElementById('result-patient-canvas'), currentMission.patient, 'needs_eval', 0);
      }

      const reasons = [];
      if (stats.collected < stats.targetCount) {
        reasons.push(`Faltaron ${stats.targetCount - stats.collected} objetos requeridos.`);
      }
      if (stats.missingNames && stats.missingNames.length) {
        reasons.push(`Sin recolectar: ${stats.missingNames.join(', ')}.`);
      }
      if (stats.mistakeLog && stats.mistakeLog.length) {
        reasons.push(`Errores: ${stats.mistakeLog.slice(0, 3).join(', ')}.`);
      }
      errBox.textContent = reasons.join(' ');
      errBox.classList.remove('hidden');
    }
  }

  // Rewards Modal
  function openRewardsModal() {
    const modal = document.getElementById('modal-rewards');
    const grid = document.getElementById('rewards-grid');
    grid.innerHTML = GAME_DATA.medals
      .map((md) => {
        const earned = state.earnedMedals.includes(md.id);
        return `
        <div class="reward-item ${earned ? 'earned' : 'locked'}">
          <span class="reward-emoji">${md.emoji}</span>
          <strong>${md.name}</strong>
          <p style="font-size:0.8rem;color:#475569;margin-top:4px;">${md.desc}</p>
          <small style="display:block;margin-top:6px;font-weight:800;">${earned ? '✅ Desbloqueada' : '🔒 Pendiente'}</small>
        </div>
      `;
      })
      .join('');
    modal.classList.remove('hidden');
  }

  // Global & Navigation Events
  function bindNavigationEvents() {
    document.getElementById('btn-toggle-sfx').addEventListener('click', (e) => {
      const on = AudioMgr.toggleSfx();
      e.currentTarget.classList.toggle('muted', !on);
    });

    document.getElementById('btn-toggle-music').addEventListener('click', (e) => {
      const on = AudioMgr.toggleMusic();
      e.currentTarget.classList.toggle('muted', !on);
    });

    document.getElementById('btn-edit-character').addEventListener('click', () => {
      AudioMgr.click();
      openCreator();
    });

    document.getElementById('btn-briefing-back').addEventListener('click', () => {
      AudioMgr.click();
      openHub();
    });

    document.getElementById('btn-launch-mission').addEventListener('click', () => {
      AudioMgr.click();
      launchMission();
    });

    document.getElementById('btn-quit-mission').addEventListener('click', () => {
      AudioMgr.click();
      GameEngine.stop();
      openStationBriefing(currentStation, currentStation.missions.indexOf(currentMission));
    });

    document.getElementById('btn-special-back').addEventListener('click', () => {
      AudioMgr.click();
      SpecialMinigames.stop();
      openHub();
    });

    document.getElementById('btn-procedure-back').addEventListener('click', () => {
      AudioMgr.click();
      ProcedureSim.stop();
      openHub();
    });

    document.getElementById('btn-result-retry').addEventListener('click', () => {
      AudioMgr.click();
      launchMission();
    });

    document.getElementById('btn-result-hub').addEventListener('click', () => {
      AudioMgr.click();
      openHub();
    });

    document.getElementById('btn-open-rewards').addEventListener('click', () => {
      AudioMgr.click();
      openRewardsModal();
    });

    document.getElementById('btn-close-rewards').addEventListener('click', () => {
      AudioMgr.click();
      document.getElementById('modal-rewards').classList.add('hidden');
    });

    // Touch / On-screen Controls
    const bindHold = (id, fn) => {
      const el = document.getElementById(id);
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(true); });
      el.addEventListener('pointerup', () => fn(false));
      el.addEventListener('pointerleave', () => fn(false));
    };
    bindHold('ctrl-left', (a) => GameEngine.setMoveLeft(a));
    bindHold('ctrl-right', (a) => GameEngine.setMoveRight(a));
    document.getElementById('ctrl-jump').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      GameEngine.jump();
    });
  }

  // Boot
  initStartScreen();
  bindCreatorEvents();
  bindNavigationEvents();
  startAmbientAnimations();
})();
