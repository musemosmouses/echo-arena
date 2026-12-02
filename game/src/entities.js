// entities.js — everything that moves, shoots or sparkles in ECHO ARENA.
// Factories build plain objects; the game loop owns their updates. Enemies,
// bullets, pickups, particles, rift gates and the storm all live here.
import { ARENA_W, ARENA_H, ENEMIES, PICKUPS } from './config.js';

export function makePlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, radius: 13, angle: -Math.PI / 2,
    lives: 3, invuln: 0, fireTimer: 0, dashTimer: 0, dashCooldown: 0,
    dashDirX: 1, dashDirY: 0, shield: 0, rapid: 0, spread: 0,
    magnet: 0, novaReady: false, dead: false, thrust: 0,
  };
}

export function makeBullet(x, y, angle, speed, damage, friendly, pierce) {
  return {
    x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius: 4, damage, friendly, pierce: pierce || 0, life: 1.6, dead: false,
    ghost: false,
  };
}

export function makeEnemy(kind, x, y, hpScale, rng) {
  const def = ENEMIES[kind];
  const roll = rng || Math.random;
  return {
    kind, x, y, vx: 0, vy: 0, radius: def.radius, hp: def.hp * hpScale,
    maxHp: def.hp * hpScale, speed: def.speed, score: def.score,
    color: def.color, behavior: def.kind, angle: 0, phase: roll() * 6.28,
    fireTimer: 1 + roll() * 2, blinkTimer: 2 + roll() * 2,
    flash: 0, dead: false, isBoss: false, isClone: false,
  };
}

export function makeBoss(x, y, hpScale, rng) {
  const boss = makeEnemy('bulwark', x, y, 1, rng);
  boss.isBoss = true;
  boss.radius = 42;
  boss.hp = 90 * hpScale;
  boss.maxHp = 90 * hpScale;
  boss.speed = 58;
  boss.score = 5000;
  boss.color = '#ff2e88';
  boss.behavior = 'boss';
  boss.burstTimer = 2.4;
  boss.cloneTimer = 7;
  return boss;
}

export function makePickup(kind, x, y) {
  return {
    kind, x, y, vx: 0, vy: 0, radius: 12, color: PICKUPS[kind].color,
    // Bob phase derived from the drop position, so two runs agree exactly.
    label: PICKUPS[kind].label, life: 12, bob: ((x * 0.7 + y * 1.3) % 6.28), dead: false,
  };
}

export function makeParticle(x, y, vx, vy, color, life, size) {
  return { x, y, vx, vy, color, life, maxLife: life, size: size || 3, dead: false };
}

export function burstParticles(list, x, y, color, count, speed, rng) {
  const roll = rng || Math.random;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + roll() * 0.6;
    const s = speed * (0.4 + roll() * 0.8);
    list.push(makeParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, color, 0.5 + roll() * 0.4, 2 + roll() * 3));
  }
}

export function makeRiftGates() {
  return [
    { x: 70, y: ARENA_H / 2, radius: 26, cooldown: 0 },
    { x: ARENA_W - 70, y: ARENA_H / 2, radius: 26, cooldown: 0 },
  ];
}

export function makeStorm(wave) {
  return {
    active: wave >= 5,
    x: ARENA_W / 2, y: ARENA_H / 2, radius: 110,
    vx: 26, vy: 14, angle: 0,
  };
}

// Keep a point inside the arena, bouncing softly off the walls.
export function clampToArena(e, pad) {
  const p = pad || e.radius;
  if (e.x < p) { e.x = p; e.vx = Math.abs(e.vx || 0); }
  if (e.x > ARENA_W - p) { e.x = ARENA_W - p; e.vx = -Math.abs(e.vx || 0); }
  if (e.y < p) { e.y = p; e.vy = Math.abs(e.vy || 0); }
  if (e.y > ARENA_H - p) { e.y = ARENA_H - p; e.vy = -Math.abs(e.vy || 0); }
}

export function distSq(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

export function circlesHit(a, b) {
  const r = a.radius + b.radius;
  return distSq(a, b) < r * r;
}

