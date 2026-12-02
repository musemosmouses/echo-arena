// audio.js — every sound in ECHO ARENA is synthesized with WebAudio.
// No audio files are shipped: oscillators + noise buffers make the shots,
// booms, pickups, echo chimes and the bassline loop.
export function createAudio() {
  return {
    ctx: null,
    muted: false,
    musicTimer: 0,
    musicStep: 0,
    enabled: false,
  };
}

export function ensureAudio(audio) {
  if (audio.ctx || typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio.ctx = new AC();
    audio.enabled = true;
  } catch {
    audio.enabled = false;
  }
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (!audio.enabled || audio.muted || !audio.ctx) return;
  const now = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const gain = audio.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain).connect(audio.ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function noiseBurst(audio, dur, vol, lowpass) {
  if (!audio.enabled || audio.muted || !audio.ctx) return;
  const now = audio.ctx.currentTime;
  const len = Math.max(1, Math.floor(audio.ctx.sampleRate * dur));
  const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.ctx.createBufferSource();
  src.buffer = buffer;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = audio.ctx.createGain();
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(filter).connect(gain).connect(audio.ctx.destination);
  src.start(now);
}

export function playShoot(audio) { tone(audio, 740, 0.07, 'square', 0.05, 320); }
export function playEchoShoot(audio) { tone(audio, 1180, 0.05, 'sine', 0.025, 700); }
export function playExplosion(audio, big) {
  noiseBurst(audio, big ? 0.5 : 0.25, big ? 0.28 : 0.16, big ? 900 : 1400);
  tone(audio, big ? 120 : 180, big ? 0.4 : 0.22, 'sawtooth', 0.12, 40);
}
export function playPickup(audio) { tone(audio, 880, 0.09, 'sine', 0.09, 1320); }
export function playPowerup(audio) {
  tone(audio, 523, 0.1, 'triangle', 0.1);
  setTimeout(() => tone(audio, 784, 0.12, 'triangle', 0.1), 90);
  setTimeout(() => tone(audio, 1046, 0.16, 'triangle', 0.1), 180);
}
export function playHurt(audio) {
  tone(audio, 220, 0.3, 'sawtooth', 0.16, 55);
  noiseBurst(audio, 0.2, 0.12, 700);
}
export function playWaveClear(audio) {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(audio, f, 0.14, 'triangle', 0.1), i * 100));
}
export function playGameOver(audio) {
  [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(audio, f, 0.3, 'triangle', 0.12), i * 170));
}
export function playDash(audio) { noiseBurst(audio, 0.12, 0.08, 2400); }
export function playEchoSpawn(audio) {
  tone(audio, 1568, 0.18, 'sine', 0.07, 2093);
  setTimeout(() => tone(audio, 2093, 0.22, 'sine', 0.06, 2637), 120);
}
export function playBurst(audio) {
  tone(audio, 98, 0.5, 'sawtooth', 0.14, 392);
  noiseBurst(audio, 0.4, 0.1, 3000);
}
export function playBoss(audio) {
  tone(audio, 65, 0.7, 'sawtooth', 0.18, 49);
  setTimeout(() => tone(audio, 98, 0.5, 'sawtooth', 0.14, 65), 350);
}
export function playRift(audio) { tone(audio, 1200, 0.16, 'sine', 0.07, 300); }
export function playDraft(audio) { tone(audio, 660, 0.1, 'triangle', 0.08, 990); }

// A slow bassline loop, stepped by the game clock so it stays deterministic.
const BASSLINE = [55, 0, 55, 65.4, 0, 49, 55, 73.4, 55, 0, 55, 65.4, 82.4, 73.4, 65.4, 49];
export function updateMusic(audio, dt) {
  if (!audio.enabled || audio.muted) return;
  audio.musicTimer += dt;
  if (audio.musicTimer < 0.22) return;
  audio.musicTimer = 0;
  const note = BASSLINE[audio.musicStep % BASSLINE.length];
  audio.musicStep++;
  if (note > 0) tone(audio, note, 0.2, 'triangle', 0.05);
}

