// Procedural Web Audio API sound effects & background music for MISIÓN SALUD
const AudioMgr = (() => {
  let ctx = null;
  let sfxEnabled = true;
  let musicEnabled = false;
  let musicTimer = null;
  let stepIdx = 0;

  const ensureCtx = () => {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const playTone = (freq, duration = 0.12, type = 'sine', vol = 0.14, delay = 0) => {
    if (!sfxEnabled) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  };

  const playMusicNote = (freq, duration = 0.24) => {
    if (!musicEnabled) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  };

  // Upbeat cheerful medical adventure arpeggio
  const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99];

  const startMusicLoop = () => {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (!musicEnabled) return;
      playMusicNote(melody[stepIdx % melody.length], 0.26);
      stepIdx++;
    }, 320);
  };

  return {
    init() {
      ensureCtx();
    },
    click() {
      playTone(620, 0.07, 'sine', 0.1);
    },
    jump() {
      if (!sfxEnabled) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(560, now + 0.16);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    },
    collect() {
      playTone(587.33, 0.09, 'triangle', 0.14, 0);
      playTone(880.0, 0.14, 'triangle', 0.14, 0.06);
    },
    error() {
      playTone(220, 0.14, 'sawtooth', 0.11, 0);
      playTone(165, 0.22, 'sawtooth', 0.11, 0.1);
    },
    victory() {
      playTone(523.25, 0.12, 'triangle', 0.16, 0);
      playTone(659.25, 0.12, 'triangle', 0.16, 0.11);
      playTone(783.99, 0.12, 'triangle', 0.16, 0.22);
      playTone(1046.5, 0.35, 'triangle', 0.18, 0.33);
    },
    defeat() {
      playTone(392, 0.16, 'sine', 0.14, 0);
      playTone(349.23, 0.16, 'sine', 0.14, 0.16);
      playTone(293.66, 0.32, 'sine', 0.14, 0.32);
    },
    toggleSfx() {
      sfxEnabled = !sfxEnabled;
      if (sfxEnabled) this.click();
      return sfxEnabled;
    },
    toggleMusic() {
      musicEnabled = !musicEnabled;
      if (musicEnabled) {
        ensureCtx();
        startMusicLoop();
      }
      return musicEnabled;
    },
    isSfxOn: () => sfxEnabled,
    isMusicOn: () => musicEnabled,
  };
})();
