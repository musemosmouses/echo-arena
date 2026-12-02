// config.js — every tunable number of ECHO ARENA in one place.
// Wave compositions are fixed tables (mastery through repetition); endless
// waves after 12 scale the same tables up instead of inventing new ones.
export const ARENA_W = 960;
export const ARENA_H = 640;
export const GAME_SEED = 777;
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 13,
  speed: 265,
  fireInterval: 0.16,
  bulletSpeed: 560,
  bulletDamage: 1,
  dashSpeed: 720,
  dashTime: 0.16,
  dashCooldown: 1.6,
  maxLives: 3,
  invulnTime: 1.6,
};

export const ECHO = {
  maxEchoes: 3,
  bulletDamage: 0.5,
  fireInterval: 0.34,
  ghostAlpha: 0.45,
  recordEveryTick: true,
};

// Enemy kinds: hp, speed, radius, score, colour, behaviour tag.
export const ENEMIES = {
  mote: { hp: 1, speed: 105, radius: 11, score: 100, color: '#ff5d73', kind: 'chase' },
  wisp: { hp: 2, speed: 85, radius: 12, score: 150, color: '#c58cff', kind: 'sine' },
  spitter: { hp: 2, speed: 62, radius: 13, score: 200, color: '#ffb347', kind: 'shooter' },
  splitter: { hp: 3, speed: 78, radius: 15, score: 250, color: '#4dd8ff', kind: 'split' },
  bulwark: { hp: 8, speed: 42, radius: 21, score: 400, color: '#9fb2c8', kind: 'tank' },
  lurker: { hp: 2, speed: 70, radius: 12, score: 300, color: '#7dffb0', kind: 'blink' },
};

export const BOSS = {
  name: 'ECHO WARDEN',
  hp: 90,
  speed: 58,
  radius: 42,
  score: 5000,
  color: '#ff2e88',
  burstInterval: 2.4,
  cloneInterval: 7,
};

// Fixed wave table: [mote, wisp, spitter, splitter, bulwark, lurker].
// Wave 4, 8, 12 add the boss on top of the table.
export const WAVE_TABLE = [
  [6, 0, 0, 0, 0, 0],
  [8, 3, 0, 0, 0, 0],
  [9, 4, 3, 0, 0, 0],
  [8, 4, 3, 2, 0, 0],
  [10, 5, 4, 2, 1, 0],
  [11, 6, 4, 3, 1, 1],
  [12, 6, 5, 3, 2, 2],
  [12, 7, 5, 4, 2, 2],
  [13, 8, 6, 4, 3, 3],
  [14, 8, 6, 5, 3, 3],
  [15, 9, 7, 5, 4, 4],
  [16, 10, 8, 6, 4, 4],
];
export const TOTAL_WAVES = 12;

// Pickup kinds: colour, label, duration in seconds (0 = instant).
export const PICKUPS = {
  rapid: { color: '#ffe14d', label: 'RAPID', duration: 10 },
  spread: { color: '#ff9de2', label: 'SPREAD', duration: 10 },
  shield: { color: '#4dd8ff', label: 'SHIELD', duration: 12 },
  nova: { color: '#ffffff', label: 'NOVA', duration: 0 },
  life: { color: '#ff5d73', label: '1UP', duration: 0 },
  magnet: { color: '#c58cff', label: 'MAGNET', duration: 12 },
  resonance: { color: '#7dffb0', label: 'RESONANCE', duration: 0 },
};

// Draft upgrades offered after every cleared wave (id, name, blurb).
export const UPGRADE_POOL = [
  { id: 'damage', name: 'HEAVY ROUNDS', blurb: '+1 bullet damage' },
  { id: 'firerate', name: 'OVERDRIVE TRIGGER', blurb: 'Fire 15% faster' },
  { id: 'echoDamage', name: 'LOUD ECHOES', blurb: 'Echo bullets +50% damage' },
  { id: 'maxEcho', name: 'DEEP MEMORY', blurb: '+1 echo ghost (max 5)' },
  { id: 'shield', name: 'AEGIS SHELL', blurb: 'Start next wave shielded' },
  { id: 'magnet', name: 'ECHO MAGNET', blurb: 'Pickups fly to you' },
  { id: 'life', name: 'SECOND HEART', blurb: '+1 life (max 5)' },
  { id: 'dash', name: 'PHASE DASH', blurb: 'Dash recharges 30% faster' },
  { id: 'resonance', name: 'FEEDBACK LOOP', blurb: 'Resonance builds 50% faster' },
  { id: 'pierce', name: 'PHASE ROUNDS', blurb: 'Bullets pierce +1 enemy' },
  { id: 'multishot', name: 'TRIPLE ECHO', blurb: '+1 bullet per shot' },
];

export const SCORING = {
  comboMax: 8,
  comboWindow: 3.0,
  extraLifeEvery: 25000,
  waveClearBonus: 500,
  perfectWaveBonus: 500,
  echoKillFactor: 0.5,
  lowHpResonanceFactor: 2,
};

export const RESONANCE = {
  max: 100,
  perKill: 6,
  burstDuration: 5,
  burstDamageFactor: 2,
  slowFactor: 0.55,
};

export const STORM = {
  firstWave: 5,
  radius: 110,
  damagePerSecond: 12,
  driftSpeed: 26,
};

export const RIFT = {
  cooldown: 2,
  padRadius: 26,
};

