// waves.js — fixed wave compositions and the ECHO WARDEN boss.
// Waves are tables, not random draws, so a run can be mastered by repetition;
// waves past 12 scale the same table instead of inventing new content.
import { WAVE_TABLE, TOTAL_WAVES, ENEMIES, BOSS } from './config.js';
import { makeEnemy, makeBoss } from './entities.js';
import { intInRange, pickFrom } from './rng.js';

const ENEMY_ORDER = ['mote', 'wisp', 'spitter', 'splitter', 'bulwark', 'lurker'];

// How many of each enemy a wave holds (fixed table, scaled past wave 12).
export function waveComposition(wave) {
  if (wave <= TOTAL_WAVES) return WAVE_TABLE[wave - 1].slice();
  const base = WAVE_TABLE[TOTAL_WAVES - 1].slice();
  const extra = wave - TOTAL_WAVES;
  return base.map((n) => n + extra);
}

// Spawn positions ring the arena edges, away from the player start.
export function spawnPoint(rng, width, height) {
  const edge = intInRange(rng, 0, 3);
  const m = 46;
  if (edge === 0) return { x: intInRange(rng, m, width - m), y: m };
  if (edge === 1) return { x: intInRange(rng, 0, width - m), y: height - m };
  if (edge === 2) return { x: m, y: intInRange(rng, m, height - m) };
  return { x: width - m, y: intInRange(rng, m, height - m) };
}

export function buildWave(rng, wave, width, height) {
  const comp = waveComposition(wave);
  const hpScale = 1 + Math.max(0, wave - TOTAL_WAVES) * 0.25 + (wave - 1) * 0.04;
  const enemies = [];
  for (let k = 0; k < comp.length; k++) {
    for (let i = 0; i < comp[k]; i++) {
      const p = spawnPoint(rng, width, height);
      enemies.push(makeEnemy(ENEMY_ORDER[k], p.x, p.y, hpScale, rng));
    }
  }
  return enemies;
}

export function isBossWave(wave) {
  return wave % 4 === 0;
}

export function spawnBoss(rng, wave, width, height) {
  const hpScale = 1 + (wave / 4 - 1) * 0.5;
  return makeBoss(width / 2, 90, hpScale, rng);
}

// Boss behaviour: drift toward the player, mirror-dash sideways, radial
// bursts on a timer, and spawn echo-clones of itself on a longer timer.
export function stepBoss(boss, dt, player, rng, spawnClone) {
  boss.burstTimer -= dt;
  boss.cloneTimer -= dt;
  const dx = player.x - boss.x;
  const dy = player.y - boss.y;
  const d = Math.hypot(dx, dy) || 1;
  const mirror = Math.sin(boss.phase) > 0 ? 1 : -1;
  boss.x += (dx / d) * boss.speed * dt + mirror * 30 * dt;
  boss.y += (dy / d) * boss.speed * dt;
  boss.phase += dt * 1.4;
  if (boss.burstTimer <= 0) {
    boss.burstTimer = BOSS.burstInterval;
    return 'burst';
  }
  if (boss.cloneTimer <= 0) {
    boss.cloneTimer = BOSS.cloneInterval;
    spawnClone(boss);
    return 'clone';
  }
  return null;
}

// Enemy steering per behaviour tag. Returns nothing; mutates velocities.
export function stepEnemy(e, dt, player, rng, time) {
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  if (e.behavior === 'chase' || e.behavior === 'tank') {
    e.vx = (dx / d) * e.speed;
    e.vy = (dy / d) * e.speed;
  } else if (e.behavior === 'sine') {
    const px = -dy / d;
    const py = dx / d;
    const wobble = Math.sin(time * 3 + e.phase) * 90;
    e.vx = (dx / d) * e.speed + px * wobble;
    e.vy = (dy / d) * e.speed + py * wobble;
  } else if (e.behavior === 'shooter') {
    if (d > 260) {
      e.vx = (dx / d) * e.speed;
      e.vy = (dy / d) * e.speed;
    } else if (d < 180) {
      e.vx = -(dx / d) * e.speed * 0.7;
      e.vy = -(dy / d) * e.speed * 0.7;
    } else {
      e.vx = 0;
      e.vy = 0;
    }
    e.fireTimer -= dt;
  } else if (e.behavior === 'split') {
    e.vx = (dx / d) * e.speed;
    e.vy = (dy / d) * e.speed;
  } else if (e.behavior === 'blink') {
    e.blinkTimer -= dt;
    if (e.blinkTimer <= 0) {
      e.blinkTimer = 2.5 + rng() * 2;
      const a = rng() * Math.PI * 2;
      const jump = 120 + rng() * 120;
      e.x = Math.max(30, Math.min(930, e.x + Math.cos(a) * jump));
      e.y = Math.max(30, Math.min(610, e.y + Math.sin(a) * jump));
    }
    e.vx = (dx / d) * e.speed * 0.6;
    e.vy = (dy / d) * e.speed * 0.6;
  }
  e.x += e.vx * dt;
  e.y += e.vy * dt;
}

// A splitter pops into two fast minis when it dies.
export function splitOffspring(e, rng) {
  return [
    makeEnemy('mote', e.x - 14, e.y, 1, rng),
    makeEnemy('mote', e.x + 14, e.y, 1, rng),
  ];
}

