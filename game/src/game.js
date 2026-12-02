// game.js — the state machine and update loop of ECHO ARENA.
// States: menu -> playing -> draft -> playing ... -> gameover, with pause and
// wave banners between. Score, combo, lives, resonance, echoes, rift gates
// and the static storm are all updated here, one fixed step at a time.
import {
  ARENA_W, ARENA_H, GAME_SEED, STEP, PLAYER, ECHO, SCORING, RESONANCE,
  STORM, RIFT, PICKUPS,
} from './config.js';
import { makeRng, intInRange } from './rng.js';
import { createInput, consumeEdges } from './input.js';
import {
  createAudio, ensureAudio, updateMusic, playShoot, playEchoShoot,
  playExplosion, playPickup, playPowerup, playHurt, playWaveClear,
  playGameOver, playDash, playEchoSpawn, playBurst, playBoss, playRift, playDraft,
} from './audio.js';
import {
  makePlayer, makeBullet, makeEnemy, makePickup, makeParticle, burstParticles,
  makeRiftGates, makeStorm, clampToArena, circlesHit,
} from './entities.js';
import {
  createEchoRecorder, startRecording, recordTick, stopRecording,
  spawnEcho, stepEcho, keepRecentEchoes,
} from './echoes.js';
import { createUpgrades, drawDraft, applyUpgrade, derivedStats } from './upgrades.js';
import {
  buildWave, isBossWave, spawnBoss, stepBoss, stepEnemy, splitOffspring,
} from './waves.js';

export function createGame() {
  const rng = makeRng(GAME_SEED);
  return {
    rng,
    input: createInput(),
    audio: createAudio(),
    state: 'menu',
    time: 0,
    wave: 1,
    score: 0,
    best: 0,
    kills: 0,
    combo: 0,
    comboTimer: 0,
    comboMax: 0,
    lives: PLAYER.maxLives,
    resonance: 0,
    burstTimer: 0,
    burstActive: false,
    player: makePlayer(ARENA_W / 2, ARENA_H - 90),
    bullets: [],
    enemyBullets: [],
    enemies: [],
    pickups: [],
    particles: [],
    echoes: [],
    recordings: [],
    recorder: createEchoRecorder(),
    upgrades: createUpgrades(),
    draft: [],
    draftIndex: 0,
    riftGates: makeRiftGates(),
    riftCooldown: 0,
    storm: makeStorm(1),
    boss: null,
    waveBanner: 0,
    waveClearTimer: 0,
    damageTakenThisWave: 0,
    echoesSummoned: 0,
    spawnQueue: [],
    spawnTimer: 0,
    shake: 0,
    flashRed: 0,
    message: '',
    messageTimer: 0,
    stats: derivedStats(createUpgrades()),
    nextExtraLifeAt: SCORING.extraLifeEvery,
  };
}

export function startRun(game) {
  game.rng = makeRng(GAME_SEED);
  game.state = 'playing';
  game.time = 0;
  game.wave = 1;
  game.score = 0;
  game.kills = 0;
  game.combo = 0;
  game.comboTimer = 0;
  game.comboMax = 0;
  game.lives = PLAYER.maxLives;
  game.resonance = 0;
  game.burstTimer = 0;
  game.burstActive = false;
  game.player = makePlayer(ARENA_W / 2, ARENA_H - 90);
  game.bullets = [];
  game.enemyBullets = [];
  game.enemies = [];
  game.pickups = [];
  game.particles = [];
  game.echoes = [];
  game.recordings = [];
  game.upgrades = createUpgrades();
  game.stats = derivedStats(game.upgrades);
  game.riftGates = makeRiftGates();
  game.riftCooldown = 0;
  game.storm = makeStorm(1);
  game.boss = null;
  game.damageTakenThisWave = 0;
  game.echoesSummoned = 0;
  game.nextExtraLifeAt = SCORING.extraLifeEvery;
  startWave(game);
}

export function startWave(game) {
  game.spawnQueue = buildWave(game.rng, game.wave, ARENA_W, ARENA_H);
  game.spawnTimer = 0.4;
  game.waveBanner = 2.2;
  game.damageTakenThisWave = 0;
  game.storm = makeStorm(game.wave);
  game.boss = null;
  if (isBossWave(game.wave)) {
    game.boss = spawnBoss(game.rng, game.wave, ARENA_W, ARENA_H);
    game.enemies.push(game.boss);
    playBoss(game.audio);
  }
  // Echoes of the last waves join the fight, newest first.
  const recent = keepRecentEchoes(game.recordings, game.stats.maxEchoes);
  game.echoes = recent.map((frames, i) => spawnEcho(frames, i));
  if (game.echoes.length > 0) {
    playEchoSpawn(game.audio);
    game.echoesSummoned += game.echoes.length;
    game.message = `${game.echoes.length} ECHO${game.echoes.length > 1 ? 'ES' : ''} JOIN THE FIGHT`;
    game.messageTimer = 2;
  }
  if (game.stats.startShield) game.player.shield = 12;
  startRecording(game.recorder);
}

function endWave(game) {
  stopRecording(game.recorder);
  game.recordings.push(game.recorder.frames);
  game.recordings = keepRecentEchoes(game.recordings, 5);
  const clearBonus = SCORING.waveClearBonus * game.wave;
  const perfect = game.damageTakenThisWave === 0 ? SCORING.perfectWaveBonus : 0;
  game.score += clearBonus + perfect;
  playWaveClear(game.audio);
  game.draft = drawDraft(game.rng, game.upgrades);
  game.draftIndex = 0;
  game.state = 'draft';
  playDraft(game.audio);
}

function applyDraftChoice(game, index) {
  const choice = game.draft[index];
  if (!choice) return;
  applyUpgrade(game.upgrades, choice.id);
  game.stats = derivedStats(game.upgrades);
  if (choice.id === 'life') game.lives = Math.min(5, game.lives + 1);
  game.message = `UPGRADE: ${choice.name}`;
  game.messageTimer = 2;
  game.wave++;
  game.state = 'playing';
  startWave(game);
}

function addScore(game, base, echoKill) {
  const mult = Math.max(1, game.combo);
  const pts = Math.round(base * mult * (echoKill ? SCORING.echoKillFactor : 1));
  game.score += pts;
  game.combo = Math.min(SCORING.comboMax, game.combo + 1);
  game.comboTimer = SCORING.comboWindow;
  game.comboMax = Math.max(game.comboMax, game.combo);
  if (game.score >= game.nextExtraLifeAt) {
    game.nextExtraLifeAt += SCORING.extraLifeEvery;
    game.lives = Math.min(5, game.lives + 1);
    game.message = 'EXTRA LIFE!';
    game.messageTimer = 2;
  }
}

function gainResonance(game, amount) {
  if (game.burstActive) return;
  const gain = amount * game.stats.resonanceGain * (game.lives === 1 ? SCORING.lowHpResonanceFactor : 1);
  game.resonance = Math.min(RESONANCE.max, game.resonance + gain);
}

function hurtPlayer(game) {
  const p = game.player;
  if (p.invuln > 0 || p.dead || game.state !== 'playing') return;
  if (p.shield > 0) {
    p.shield = 0;
    p.invuln = 1.2;
    game.message = 'SHIELD DOWN';
    game.messageTimer = 1.2;
    playHurt(game.audio);
    return;
  }
  game.lives--;
  game.damageTakenThisWave++;
  game.combo = 0;
  game.comboTimer = 0;
  game.resonance = Math.max(0, game.resonance - 25);
  game.shake = 0.35;
  game.flashRed = 0.4;
  burstParticles(game.particles, p.x, p.y, '#ff5d73', 22, 260, game.rng);
  playHurt(game.audio);
  if (game.lives <= 0) {
    p.dead = true;
    game.state = 'gameover';
    game.best = Math.max(game.best, game.score);
    playGameOver(game.audio);
  } else {
    p.invuln = PLAYER.invulnTime;
  }
}

function killEnemy(game, e, echoKill) {
  e.dead = true;
  game.kills++;
  addScore(game, e.score, echoKill);
  gainResonance(game, RESONANCE.perKill);
  burstParticles(game.particles, e.x, e.y, e.color, e.isBoss ? 46 : 14, e.isBoss ? 340 : 220, game.rng);
  playExplosion(game.audio, e.isBoss || e.kind === 'bulwark');
  if (e.behavior === 'split') {
    for (const mini of splitOffspring(e, game.rng)) game.enemies.push(mini);
  }
  if (e.isBoss) {
    game.boss = null;
    game.shake = 0.6;
    for (let i = 0; i < 3; i++) {
      game.pickups.push(makePickup('resonance', e.x + (i - 1) * 40, e.y));
    }
  }
  // Drops: 18% chance of a pickup, weighted toward what the run needs.
  if (game.rng() < 0.18) {
    const kinds = ['rapid', 'spread', 'shield', 'nova', 'magnet', 'resonance', 'life'];
    const weights = [3, 3, 2, 1, 2, 2, 0.4];
    let roll = game.rng() * weights.reduce((a, b) => a + b, 0);
    let kind = 'rapid';
    for (let i = 0; i < kinds.length; i++) {
      roll -= weights[i];
      if (roll <= 0) { kind = kinds[i]; break; }
    }
    game.pickups.push(makePickup(kind, e.x, e.y));
  }
}

function applyPickup(game, kind) {
  const p = game.player;
  if (kind === 'rapid') { p.rapid = PICKUPS.rapid.duration; playPowerup(game.audio); }
  else if (kind === 'spread') { p.spread = PICKUPS.spread.duration; playPowerup(game.audio); }
  else if (kind === 'shield') { p.shield = PICKUPS.shield.duration; playPowerup(game.audio); }
  else if (kind === 'nova') {
    for (const e of game.enemies) killEnemy(game, e, false);
    game.shake = 0.5;
    playExplosion(game.audio, true);
  }
  else if (kind === 'life') { game.lives = Math.min(5, game.lives + 1); playPowerup(game.audio); }
  else if (kind === 'magnet') { p.magnet = PICKUPS.magnet.duration; playPowerup(game.audio); }
  else if (kind === 'resonance') { gainResonance(game, 35); playPickup(game.audio); }
  game.message = `PICKUP: ${PICKUPS[kind].label}`;
  game.messageTimer = 1.2;
}

function stepPlayer(game, dt, edges) {
  const p = game.player;
  const input = game.input;
  if (p.dead) return;
  let mx = 0;
  let my = 0;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len;
    my /= len;
    p.thrust = 1;
  } else {
    p.thrust = 0;
  }
  // Dash: a short burst in the current move direction (or aim direction).
  if ((input.dash || input.mouseRight) && p.dashCooldown <= 0 && len > 0) {
    p.dashTimer = PLAYER.dashTime;
    p.dashCooldown = game.stats.dashCooldown;
    p.dashDirX = mx;
    p.dashDirY = my;
    p.invuln = Math.max(p.invuln, PLAYER.dashTime + 0.05);
    playDash(game.audio);
  }
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.x += p.dashDirX * PLAYER.dashSpeed * dt;
    p.y += p.dashDirY * PLAYER.dashSpeed * dt;
  } else {
    p.x += mx * PLAYER.speed * dt;
    p.y += my * PLAYER.speed * dt;
  }
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  clampToArena(p, 16);
  p.angle = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);
  // Fire: spread and multishot come from pickups and upgrades.
  p.fireTimer -= dt;
  const interval = game.stats.fireInterval * (p.rapid > 0 ? 0.55 : 1);
  if ((input.fire || input.mouseDown) && p.fireTimer <= 0) {
    p.fireTimer = interval;
    const shots = game.stats.shots + (p.spread > 0 ? 2 : 0);
    const spreadStep = 0.14;
    for (let i = 0; i < shots; i++) {
      const off = (i - (shots - 1) / 2) * spreadStep;
      game.bullets.push(makeBullet(
        p.x + Math.cos(p.angle) * 18, p.y + Math.sin(p.angle) * 18,
        p.angle + off, PLAYER.bulletSpeed, game.stats.bulletDamage, true, game.stats.pierce,
      ));
    }
    playShoot(game.audio);
  }
  // Resonance burst: slow time, double damage.
  if (edges.burst && game.resonance >= RESONANCE.max && !game.burstActive) {
    game.burstActive = true;
    game.burstTimer = RESONANCE.burstDuration;
    game.resonance = 0;
    playBurst(game.audio);
    game.message = 'RESONANCE BURST!';
    game.messageTimer = 1.6;
  }
  p.invuln = Math.max(0, p.invuln - dt);
  p.rapid = Math.max(0, p.rapid - dt);
  p.spread = Math.max(0, p.spread - dt);
  p.shield = Math.max(0, p.shield - dt);
  p.magnet = Math.max(0, p.magnet - dt);
  // Rift gates: step on one, teleport to the other.
  game.riftCooldown = Math.max(0, game.riftCooldown - dt);
  if (game.riftCooldown <= 0) {
    for (let i = 0; i < game.riftGates.length; i++) {
      const gate = game.riftGates[i];
      const other = game.riftGates[1 - i];
      if (Math.hypot(p.x - gate.x, p.y - gate.y) < gate.radius + p.radius) {
        p.x = other.x;
        p.y = other.y;
        game.riftCooldown = RIFT.cooldown;
        burstParticles(game.particles, other.x, other.y, '#4dd8ff', 16, 200, game.rng);
        playRift(game.audio);
        break;
      }
    }
  }
}

function stepEnemies(game, dt) {
  const p = game.player;
  for (const e of game.enemies) {
    if (e.dead) continue;
    e.flash = Math.max(0, e.flash - dt);
    if (e.isBoss) {
      const action = stepBoss(e, dt, p, game.rng, (boss) => {
        const clone = makeEnemy('lurker', boss.x + 60, boss.y, 1, game.rng);
        clone.isClone = true;
        clone.color = '#ff2e88';
        game.enemies.push(clone);
      });
      if (action === 'burst') {
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          game.enemyBullets.push(makeBullet(e.x, e.y, a, 190, 1, false, 0));
        }
        playExplosion(game.audio, false);
      }
    } else {
      stepEnemy(e, dt, p, game.rng, game.time);
    }
    if (e.behavior === 'shooter' && e.fireTimer <= 0 && !p.dead) {
      e.fireTimer = 2.2 + game.rng() * 1.2;
      const a = Math.atan2(p.y - e.y, p.x - e.x);
      game.enemyBullets.push(makeBullet(e.x, e.y, a, 230, 1, false, 0));
    }
    clampToArena(e, e.radius);
    // Touching the player hurts.
    if (!p.dead && p.invuln <= 0 && circlesHit(e, p)) {
      hurtPlayer(game);
      if (e.behavior !== 'tank' && !e.isBoss) e.dead = true;
    }
  }
  game.enemies = game.enemies.filter((e) => !e.dead);
}

function stepBullets(game, dt) {
  const dmgFactor = game.burstActive ? RESONANCE.burstDamageFactor : 1;
  for (const b of game.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.x < -20 || b.x > ARENA_W + 20 || b.y < -20 || b.y > ARENA_H + 20) b.life = 0;
    if (b.life <= 0) { b.dead = true; continue; }
    for (const e of game.enemies) {
      if (e.dead) continue;
      if (circlesHit(b, e)) {
        e.hp -= b.damage * dmgFactor;
        e.flash = 0.12;
        burstParticles(game.particles, b.x, b.y, e.color, 4, 120, game.rng);
        if (b.pierce > 0) { b.pierce--; } else { b.dead = true; }
        if (e.hp <= 0) killEnemy(game, e, b.ghost === true);
        break;
      }
    }
  }
  game.bullets = game.bullets.filter((b) => !b.dead);
  for (const b of game.enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.x < -20 || b.x > ARENA_W + 20 || b.y < -20 || b.y > ARENA_H + 20) b.life = 0;
    if (b.life <= 0) { b.dead = true; continue; }
    const p = game.player;
    if (!p.dead && p.invuln <= 0 && circlesHit(b, p)) {
      b.dead = true;
      hurtPlayer(game);
    }
  }
  game.enemyBullets = game.enemyBullets.filter((b) => !b.dead);
}

function stepPickups(game, dt) {
  const p = game.player;
  for (const pk of game.pickups) {
    pk.life -= dt;
    pk.bob += dt * 3;
    if (pk.life <= 0) { pk.dead = true; continue; }
    const magnetR = (p.magnet > 0 || game.stats.magnet) ? 190 : 0;
    const d = Math.hypot(p.x - pk.x, p.y - pk.y);
    if (magnetR > 0 && d < magnetR && d > 1) {
      pk.x += ((p.x - pk.x) / d) * 320 * dt;
      pk.y += ((p.y - pk.y) / d) * 320 * dt;
    }
    if (!p.dead && d < p.radius + pk.radius + 6) {
      pk.dead = true;
      applyPickup(game, pk.kind);
    }
  }
  game.pickups = game.pickups.filter((pk) => !pk.dead);
}

function stepStorm(game, dt) {
  const s = game.storm;
  if (!s.active) return;
  s.angle += dt * 0.5;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.x < s.radius || s.x > ARENA_W - s.radius) s.vx *= -1;
  if (s.y < s.radius || s.y > ARENA_H - s.radius) s.vy *= -1;
  const p = game.player;
  if (!p.dead && p.invuln <= 0 && Math.hypot(p.x - s.x, p.y - s.y) < s.radius) {
    game.stormHurt = (game.stormHurt || 0) + STORM.damagePerSecond * dt;
    if (game.stormHurt >= 1) {
      game.stormHurt = 0;
      hurtPlayer(game);
    }
  }
  for (const e of game.enemies) {
    if (!e.dead && !e.isBoss && Math.hypot(e.x - s.x, e.y - s.y) < s.radius) {
      e.hp -= STORM.damagePerSecond * dt;
      if (e.hp <= 0) killEnemy(game, e, false);
    }
  }
}

function stepParticles(game, dt) {
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
    pt.life -= dt;
    if (pt.life <= 0) pt.dead = true;
  }
  game.particles = game.particles.filter((pt) => !pt.dead);
}

// One fixed step. `edges` are the consumed one-shot inputs for this tick.
export function stepGame(game, dt, edges) {
  if (edges.mute) {
    game.audio.muted = !game.audio.muted;
  }
  if (game.state === 'menu') {
    if (edges.confirm || edges.restart) {
      ensureAudio(game.audio);
      startRun(game);
    }
    game.time += dt;
    return;
  }
  if (game.state === 'gameover') {
    if (edges.restart || edges.confirm) startRun(game);
    game.time += dt;
    stepParticles(game, dt);
    return;
  }
  if (game.state === 'draft') {
    if (edges.digit >= 1 && edges.digit <= 3) applyDraftChoice(game, edges.digit - 1);
    else if (edges.confirm) applyDraftChoice(game, 0);
    game.time += dt;
    return;
  }
  if (edges.pause) {
    game.state = game.state === 'paused' ? 'playing' : 'paused';
    game.time += dt;
    return;
  }
  if (game.state === 'paused') {
    game.time += dt;
    return;
  }
  // Playing.
  ensureAudio(game.audio);
  const scaledDt = game.burstActive ? dt * RESONANCE.slowFactor : dt;
  game.time += dt;
  game.waveBanner = Math.max(0, game.waveBanner - dt);
  game.messageTimer = Math.max(0, game.messageTimer - dt);
  game.shake = Math.max(0, game.shake - dt);
  game.flashRed = Math.max(0, game.flashRed - dt);
  if (game.burstActive) {
    game.burstTimer -= dt;
    if (game.burstTimer <= 0) game.burstActive = false;
  }
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }
  recordTick(game.recorder, game.input);
  stepPlayer(game, scaledDt, edges);
  // Spawn the queued wave over the first seconds so the arena fills gradually.
  if (game.spawnQueue.length > 0) {
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      game.spawnTimer = 0.25;
      const batch = Math.min(3, game.spawnQueue.length);
      for (let i = 0; i < batch; i++) {
        game.enemies.push(game.spawnQueue.shift());
      }
    }
  }
  for (const echo of game.echoes) {
    stepEcho(echo, scaledDt, game.bullets, game.stats.echoDamage, ECHO.fireInterval);
  }
  game.echoes = game.echoes.filter((e) => !e.done);
  stepEnemies(game, scaledDt);
  stepBullets(game, scaledDt);
  stepPickups(game, scaledDt);
  stepStorm(game, scaledDt);
  stepParticles(game, scaledDt);
  updateMusic(game.audio, dt);
  // Wave clear: queue empty, no enemies left, player alive.
  if (game.spawnQueue.length === 0 && game.enemies.length === 0 && !game.player.dead && game.state === 'playing') {
    endWave(game);
  }
}

export { STEP };

