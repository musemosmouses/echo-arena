// upgrades.js — the draft between waves in ECHO ARENA.
// After every cleared wave the player picks 1 of 3 upgrades, drawn from a
// seeded pool so a fixed seed always offers the same three choices. Upgrades
// stack across the run and shape the build: damage, echoes, fire rate, pierce.
import { UPGRADE_POOL } from './config.js';
import { shuffled } from './rng.js';

export function createUpgrades() {
  return {
    damage: 0,
    fireRate: 0,
    echoDamage: 0,
    maxEcho: 0,
    shield: 0,
    magnet: 0,
    life: 0,
    dash: 0,
    resonance: 0,
    pierce: 0,
    multishot: 0,
  };
}

// Draw three distinct upgrades for the draft screen.
export function drawDraft(rng, owned) {
  const pool = shuffled(rng, UPGRADE_POOL);
  const picked = [];
  for (const up of pool) {
    if (picked.length >= 3) break;
    if (up.id === 'life' && owned.life >= 2) continue;
    if (up.id === 'maxEcho' && owned.maxEcho >= 2) continue;
    if (up.id === 'multishot' && owned.multishot >= 2) continue;
    if (up.id === 'pierce' && owned.pierce >= 2) continue;
    picked.push(up);
  }
  return picked;
}

export function applyUpgrade(owned, id) {
  owned[id] = (owned[id] || 0) + 1;
}

// Derived stats: base values plus every stacked upgrade.
export function derivedStats(owned) {
  return {
    bulletDamage: 1 + owned.damage,
    fireInterval: 0.16 * Math.pow(0.85, owned.fireRate),
    echoDamage: 0.5 * Math.pow(1.5, owned.echoDamage),
    maxEchoes: 3 + owned.maxEcho,
    dashCooldown: 1.6 * Math.pow(0.7, owned.dash),
    resonanceGain: 1 + 0.5 * owned.resonance,
    pierce: owned.pierce,
    shots: 1 + owned.multishot,
    magnet: owned.magnet > 0,
    startShield: owned.shield > 0,
  };
}

// Human-readable list of owned upgrades for the HUD and game-over screen.
export function ownedSummary(owned) {
  const names = [];
  for (const up of UPGRADE_POOL) {
    if (owned[up.id] > 0) names.push(`${up.name} x${owned[up.id]}`);
  }
  return names;
}

