// echoes.js — the signature system of ECHO ARENA.
// Every wave records the player's control snapshot each tick. The next wave,
// a translucent ghost replays that recording beside the player, moving and
// shooting exactly as the player did. Up to three ghosts stack (the last
// three waves); ghosts deal half damage and cannot be hurt.
import { snapshotControls } from './input.js';
import { ARENA_W, ARENA_H, PLAYER, ECHO } from './config.js';
import { makeBullet, clampToArena } from './entities.js';

export function createEchoRecorder() {
  return { frames: [], recording: false };
}

export function startRecording(recorder) {
  recorder.frames = [];
  recorder.recording = true;
}

export function recordTick(recorder, input) {
  if (!recorder.recording) return;
  recorder.frames.push(snapshotControls(input));
}

export function stopRecording(recorder) {
  recorder.recording = false;
  return recorder.frames.slice();
}

// A ghost is a replay of one recorded wave: same start spot, same inputs.
export function spawnEcho(frames, index) {
  return {
    frames,
    tick: 0,
    x: ARENA_W / 2,
    y: ARENA_H - 90,
    angle: -Math.PI / 2,
    fireTimer: 0,
    index,
    done: false,
    hue: index === 0 ? '#4dd8ff' : index === 1 ? '#c58cff' : '#7dffb0',
  };
}

// Step one ghost: replay its recorded frame, move, aim, and fire like the player did.
export function stepEcho(echo, dt, bullets, echoDamage, fireInterval) {
  if (echo.done) return;
  const frame = echo.frames[echo.tick];
  if (!frame) { echo.done = true; return; }
  echo.tick++;
  let mx = 0;
  let my = 0;
  if (frame.up) my -= 1;
  if (frame.down) my += 1;
  if (frame.left) mx -= 1;
  if (frame.right) mx += 1;
  const len = Math.hypot(mx, my) || 1;
  echo.x += (mx / len) * PLAYER.speed * 0.85 * dt;
  echo.y += (my / len) * PLAYER.speed * 0.85 * dt;
  echo.x = Math.max(14, Math.min(ARENA_W - 14, echo.x));
  echo.y = Math.max(14, Math.min(ARENA_H - 14, echo.y));
  echo.angle = Math.atan2(frame.my - echo.y, frame.mx - echo.x);
  echo.fireTimer -= dt;
  if (frame.fire && echo.fireTimer <= 0) {
    echo.fireTimer = fireInterval;
    const b = makeBullet(
      echo.x + Math.cos(echo.angle) * 18,
      echo.y + Math.sin(echo.angle) * 18,
      echo.angle, PLAYER.bulletSpeed, echoDamage, true, 0,
    );
    b.ghost = true;
    bullets.push(b);
  }
}

// Keep only the newest N recordings; older ghosts fade from memory.
export function keepRecentEchoes(recordings, maxCount) {
  if (recordings.length <= maxCount) return recordings;
  return recordings.slice(recordings.length - maxCount);
}

