// rng.js — a tiny seeded random source for ECHO ARENA.
// Every run of the game draws from one mulberry32 stream, so a fixed seed
// replays the exact same waves, drafts and enemy behaviour every time.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick an integer in [min, max] from the stream.
export function intInRange(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// Pick one element of a list from the stream.
export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Shuffle a copy of a list with the stream (Fisher-Yates).
export function shuffled(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

