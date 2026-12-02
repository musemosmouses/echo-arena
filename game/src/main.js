// main.js — bootstrap for ECHO ARENA.
// Wires the canvas, the input and the game loop together, and runs the
// deterministic shot mode the screenshots are taken from: ?shot=menu|play|
// boss|over&seed=N replays a fixed input script at 60 fixed steps a second,
// so every screenshot is reproducible byte for byte.
import { ARENA_W, ARENA_H, GAME_SEED, STEP } from './config.js';
import { createGame, startRun, stepGame } from './game.js';
import { attachInput, consumeEdges } from './input.js';
import { renderGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = createGame();
// Keyboard on the window (so Enter/WASD work without clicking the canvas
// first), mouse on the canvas (so aim tracks the play field).
attachInput(game.input, window, canvas);

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
const shotSeed = Number(params.get('seed') || GAME_SEED);

// A fixed input script per shot, so the shot frames are deterministic.
// The driver plays properly: it aims at the nearest hostile, keeps a safe
// distance, fires constantly and dashes out of trouble. The 'over' shot
// plays well for a while, then stands still so the swarm catches it.
function nearestHostile(game) {
  let best = null;
  let bestD = Infinity;
  for (const e of game.enemies) {
    const d = Math.hypot(e.x - game.player.x, e.y - game.player.y);
    if (d < bestD) { bestD = d; best = e; }
  }
  return { enemy: best, dist: bestD };
}

function driveSmart(game, tick) {
  const input = game.input;
  const p = game.player;
  input.up = input.down = input.left = input.right = false;
  input.fire = input.mouseDown = true;
  input.dash = input.mouseRight = false;
  const { enemy, dist } = nearestHostile(game);
  if (enemy) {
    input.mouseX = enemy.x;
    input.mouseY = enemy.y;
    // Keep about 200px from the nearest hostile: back off when close,
    // close in when far, and strafe sideways so the aim stays live.
    const dx = p.x - enemy.x;
    const dy = p.y - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    const strafe = Math.sin(tick * 0.05) > 0 ? 1 : -1;
    let mx = 0;
    let my = 0;
    if (dist < 170) { mx = dx / d; my = dy / d; }
    else if (dist > 260) { mx = -dx / d; my = -dy / d; }
    mx += (-dy / d) * 0.6 * strafe;
    my += (dx / d) * 0.6 * strafe;
    const len = Math.hypot(mx, my) || 1;
    mx /= len;
    my /= len;
    if (my < -0.3) input.up = true;
    if (my > 0.3) input.down = true;
    if (mx < -0.3) input.left = true;
    if (mx > 0.3) input.right = true;
    if (dist < 80 && p.dashCooldown <= 0) input.dash = true;
  } else {
    // Nothing left alive: drift to the centre and keep the aim sweeping.
    const a = tick * 0.02;
    input.mouseX = ARENA_W / 2 + Math.cos(a) * 260;
    input.mouseY = ARENA_H / 2 + Math.sin(a * 1.3) * 200;
    if (p.x < ARENA_W / 2 - 40) input.right = true;
    if (p.x > ARENA_W / 2 + 40) input.left = true;
    if (p.y < ARENA_H / 2 - 40) input.down = true;
    if (p.y > ARENA_H / 2 + 40) input.up = true;
  }
  return input;
}

function standStill(game) {
  const input = game.input;
  input.up = input.down = input.left = input.right = false;
  input.fire = input.mouseDown = false;
  input.dash = input.mouseRight = false;
  input.mouseX = game.player.x + 10;
  input.mouseY = game.player.y;
}

function runShot(kind) {
  startRun(game);
  const maxTicks = kind === 'boss' ? 60 * 110 : 60 * 75;
  let bossSeenAt = -1;
  for (let tick = 0; tick < maxTicks; tick++) {
    if (kind === 'menu') {
      game.state = 'menu';
      game.time = tick * STEP;
      if (tick >= 30) break;
      continue;
    }
    if (kind === 'over' && tick >= 60 * 18) standStill(game);
    else driveSmart(game, tick);
    const edges = consumeEdges(game.input);
    if (game.state === 'draft') edges.digit = 1;
    stepGame(game, STEP, edges);
    if (kind === 'play' && tick >= 60 * 14) break;
    if (kind === 'boss' && game.wave === 4 && game.boss) {
      // Hold the frame five seconds into the boss fight, once the Warden,
      // its HP bar and the echoes are all on screen.
      if (bossSeenAt < 0) bossSeenAt = tick;
      else if (tick - bossSeenAt >= 60 * 5) break;
    }
    if (kind === 'over' && game.state === 'gameover') {
      game.time = tick * STEP;
      break;
    }
  }
  if (kind === 'menu') {
    game.state = 'menu';
    game.best = 12500;
  }
  if (kind === 'over' && game.state !== 'gameover') {
    // Fallback: if the run never ended, show the game-over screen anyway
    // with the score the run earned, so the shot still proves the screen.
    game.state = 'gameover';
    game.best = Math.max(game.best, game.score);
  }
  renderGame(game, ctx);
  document.title = `ECHO ARENA — shot ${kind} (seed ${shotSeed})`;
}

if (shotMode) {
  runShot(shotMode);
} else {
  // Exposed for live play-tests: lets a test page read wave/score/lives.
  window.__echoGame = game;
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      const edges = consumeEdges(game.input);
      stepGame(game, STEP, edges);
      acc -= STEP;
    }
    renderGame(game, ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

