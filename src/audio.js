// Healthy Quest RPG — 32-Bit Chiptune Music & Combat/Mob Sound Engine (Pure Web Audio API, 0 external files)

const PREFS_KEY = 'hq_audio_prefs_v1';

let ctx = null;
let bgmTimer = null;
let currentMode = 'explore'; // 'explore' | 'battle' | 'boss'
let stepIdx = 0;

function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
    return {
      sfx: p?.sfx !== false,
      music: p?.music !== false
    };
  } catch {
    return { sfx: true, music: true };
  }
}

let prefs = loadPrefs();

function savePrefs() {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {}
}

export function getAudioPrefs() {
  return { ...prefs };
}

export function setAudioPrefs(next) {
  prefs = { ...prefs, ...next };
  savePrefs();
  if (!prefs.music) stopBgm();
  else startBgm(currentMode);
  return { ...prefs };
}

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function unlockAudio() {
  const c = ensureCtx();
  if (c && prefs.music && !bgmTimer) startBgm(currentMode);
}

function playTone(freq, dur, { type = 'square', vol = 0.08, delay = 0, slideTo = null } = {}) {
  const c = ensureCtx();
  if (!c || !freq) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function playNoise(dur, { vol = 0.08, delay = 0, highpass = 600 } = {}) {
  const c = ensureCtx();
  if (!c) return;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = highpass;
  const gain = c.createGain();
  const t0 = c.currentTime + delay;
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

// ===== 32-Bit Chiptune Looping Melodies =====
const MELODIES = {
  explore: {
    tempoMs: 210,
    lead: [330, 0, 392, 440, 494, 0, 440, 392, 330, 0, 294, 330, 392, 0, 0, 0, 440, 0, 494, 523, 587, 0, 523, 494, 440, 392, 330, 294, 330, 0, 0, 0],
    bass: [165, 0, 165, 0, 196, 0, 196, 0, 147, 0, 147, 0, 196, 0, 147, 0, 220, 0, 220, 0, 196, 0, 196, 0, 147, 0, 165, 0, 165, 0, 123, 0]
  },
  battle: {
    tempoMs: 145,
    lead: [330, 330, 392, 440, 330, 0, 494, 440, 392, 349, 330, 294, 330, 392, 440, 0, 523, 523, 494, 440, 392, 0, 440, 494, 523, 587, 659, 587, 523, 494, 440, 0],
    bass: [110, 110, 165, 110, 131, 131, 196, 131, 147, 147, 220, 147, 165, 165, 247, 165, 110, 110, 165, 110, 131, 131, 196, 131, 147, 147, 220, 147, 165, 196, 220, 165]
  },
  boss: {
    tempoMs: 125,
    lead: [220, 233, 220, 0, 262, 247, 220, 196, 220, 294, 330, 311, 294, 262, 233, 0, 440, 466, 440, 392, 349, 330, 294, 262, 294, 330, 349, 392, 440, 0, 330, 0],
    bass: [82, 82, 110, 82, 87, 87, 117, 87, 98, 98, 131, 98, 110, 110, 147, 110, 82, 82, 110, 82, 87, 87, 117, 87, 98, 98, 131, 98, 110, 98, 87, 82]
  }
};

export function startBgm(mode = 'explore') {
  currentMode = MELODIES[mode] ? mode : 'explore';
  stopBgm();
  if (!prefs.music) return;
  const c = ensureCtx();
  if (!c || c.state !== 'running') return;
  const track = MELODIES[currentMode];
  bgmTimer = setInterval(() => {
    if (!prefs.music || document.hidden) return;
    if (!ctx || ctx.state !== 'running') return;
    const i = stepIdx % track.lead.length;
    const lNote = track.lead[i];
    const bNote = track.bass[i];
    if (lNote) playTone(lNote, track.tempoMs / 1000 * 0.85, { type: 'square', vol: 0.028 });
    if (bNote) playTone(bNote, track.tempoMs / 1000 * 0.9, { type: 'triangle', vol: 0.042 });
    stepIdx += 1;
  }, track.tempoMs);
}

export function stopBgm() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

export function setBgmMode(mode) {
  if (currentMode === mode && bgmTimer) return;
  currentMode = MELODIES[mode] ? mode : 'explore';
  if (prefs.music && ctx && ctx.state === 'running') startBgm(currentMode);
}

// ===== Combat, Mob & UI SFX =====
export function playHeroAttack(isCrit = false) {
  if (!prefs.sfx) return;
  playNoise(0.09, { vol: 0.09, highpass: 1400 });
  playTone(isCrit ? 620 : 420, 0.11, { type: 'sawtooth', vol: 0.08, slideTo: 180 });
  if (isCrit) {
    playTone(880, 0.12, { type: 'square', vol: 0.08, delay: 0.05, slideTo: 1320 });
  }
}

export function playSpecialAttack() {
  if (!prefs.sfx) return;
  playTone(260, 0.16, { type: 'square', vol: 0.07, slideTo: 780 });
  playNoise(0.24, { vol: 0.13, delay: 0.14, highpass: 350 });
  playTone(540, 0.24, { type: 'sawtooth', vol: 0.1, delay: 0.14, slideTo: 75 });
}

export function playHeroHurt() {
  if (!prefs.sfx) return;
  playNoise(0.12, { vol: 0.1, highpass: 240 });
  playTone(210, 0.16, { type: 'sawtooth', vol: 0.11, slideTo: 72 });
  playTone(150, 0.14, { type: 'square', vol: 0.08, delay: 0.06, slideTo: 58 });
}

export function playMobSound(spriteType = 'slime', isBoss = false) {
  if (!prefs.sfx) return;
  if (spriteType === 'hydra3' || spriteType === 'dragon') {
    // Deep fierce dragon roar
    playTone(isBoss ? 120 : 155, 0.35, { type: 'sawtooth', vol: 0.11, slideTo: 52 });
    playNoise(0.32, { vol: 0.08, delay: 0.04, highpass: 180 });
    playTone(185, 0.22, { type: 'square', vol: 0.06, delay: 0.08, slideTo: 68 });
    return;
  }
  if (spriteType === 'slime') {
    playTone(240, 0.09, { type: 'sine', vol: 0.09, slideTo: 480 });
    playTone(460, 0.11, { type: 'sine', vol: 0.07, delay: 0.07, slideTo: 190 });
    return;
  }
  if (spriteType === 'bat' || spriteType === 'spider' || spriteType === 'scorpion') {
    playTone(920, 0.06, { type: 'square', vol: 0.06, slideTo: 560 });
    playTone(1120, 0.07, { type: 'square', vol: 0.05, delay: 0.06, slideTo: 640 });
    return;
  }
  if (spriteType === 'snake' || spriteType === 'croc') {
    playNoise(0.22, { vol: 0.09, highpass: 2200 });
    playTone(170, 0.16, { type: 'sawtooth', vol: 0.07, slideTo: 95 });
    return;
  }
  if (spriteType === 'golem') {
    playTone(95, 0.25, { type: 'triangle', vol: 0.13, slideTo: 42 });
    playNoise(0.18, { vol: 0.08, highpass: 140 });
    return;
  }
  // wolf, lion, tiger, bear, boar — fierce beast growl
  playTone(isBoss ? 150 : 190, 0.24, { type: 'sawtooth', vol: 0.09, slideTo: 78 });
  playNoise(0.16, { vol: 0.06, delay: 0.03, highpass: 350 });
}

export function playHeal() {
  if (!prefs.sfx) return;
  [523, 659, 784, 1047].forEach((f, i) => playTone(f, 0.12, { type: 'triangle', vol: 0.09, delay: i * 0.06 }));
}

export function playVictory(kind = 'mob') {
  if (!prefs.sfx) return;
  const notes = kind === 'royal'
    ? [523, 659, 784, 1047, 784, 1047, 1318]
    : kind === 'boss'
      ? [440, 554, 659, 880, 1109]
      : [523, 659, 784, 1047];
  notes.forEach((f, i) => playTone(f, i === notes.length - 1 ? 0.38 : 0.11, { type: 'square', vol: 0.08, delay: i * 0.09 }));
}

export function playDefeat() {
  if (!prefs.sfx) return;
  [330, 294, 262, 196].forEach((f, i) => playTone(f, 0.22, { type: 'sawtooth', vol: 0.07, delay: i * 0.14 }));
}

export function playLevelUp() {
  if (!prefs.sfx) return;
  [523, 587, 659, 784, 1047].forEach((f, i) => playTone(f, 0.14, { type: 'square', vol: 0.08, delay: i * 0.07 }));
}

export function playWater() {
  if (!prefs.sfx) return;
  playTone(360, 0.08, { type: 'sine', vol: 0.08, slideTo: 720 });
  playTone(540, 0.09, { type: 'sine', vol: 0.07, delay: 0.06, slideTo: 920 });
}

export function playWorkout() {
  if (!prefs.sfx) return;
  [392, 494, 587, 784].forEach((f, i) => playTone(f, 0.11, { type: 'square', vol: 0.07, delay: i * 0.06 }));
}

export function playJump() {
  if (!prefs.sfx) return;
  playTone(260, 0.12, { type: 'square', vol: 0.06, slideTo: 640 });
}

export function playCountdownSlam() {
  if (!prefs.sfx) return;
  playNoise(0.2, { vol: 0.12, highpass: 180 });
  playTone(130, 0.3, { type: 'sawtooth', vol: 0.12, slideTo: 42 });
}
