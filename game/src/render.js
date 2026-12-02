// render.js — every pixel of ECHO ARENA, drawn on one canvas.
// The arena is a dark echo-chamber with a glowing grid; the player is a
// bright resonant ship, echoes are translucent ghosts in their own hues,
// enemies are bold shapes with a clear colour per kind. The HUD keeps the
// score big at the top, lives in a corner, and the wave number visible.
import { ARENA_W, ARENA_H, PICKUPS } from './config.js';
import { ownedSummary } from './upgrades.js';

function drawGrid(ctx, time) {
  ctx.strokeStyle = 'rgba(77, 216, 255, 0.07)';
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = 0; x <= ARENA_W; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ARENA_H);
    ctx.stroke();
  }
  for (let y = 0; y <= ARENA_H; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA_W, y);
    ctx.stroke();
  }
  // Pulsing chamber ring.
  ctx.strokeStyle = `rgba(197, 140, 255, ${0.10 + 0.06 * Math.sin(time * 1.2)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(ARENA_W / 2, ARENA_H / 2, ARENA_W / 2 - 8, ARENA_H / 2 - 8, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawRiftGate(ctx, gate, time) {
  const pulse = 1 + 0.12 * Math.sin(time * 4);
  ctx.save();
  ctx.translate(gate.x, gate.y);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = '#4dd8ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, gate.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(77, 216, 255, 0.4)';
  ctx.beginPath();
  ctx.arc(0, 0, gate.radius - 8, time, time + Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#4dd8ff';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('RIFT', 0, 4);
  ctx.restore();
}

function drawStorm(ctx, storm, time) {
  if (!storm.active) return;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 46, 136, 0.10)';
  ctx.beginPath();
  ctx.arc(storm.x, storm.y, storm.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 46, 136, 0.55)';
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -time * 30;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(storm.x, storm.y, storm.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ff2e88';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STATIC STORM', storm.x, storm.y - storm.radius - 8);
  ctx.restore();
}

function drawPlayerShip(ctx, x, y, angle, color, alpha, shield, invuln, time) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (invuln > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = alpha * 0.45;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  if (shield > 0) {
    ctx.strokeStyle = 'rgba(77, 216, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.flash > 0) ctx.globalAlpha = 0.85;
  ctx.fillStyle = e.color;
  ctx.strokeStyle = e.color;
  ctx.lineWidth = 2;
  if (e.isBoss) {
    // The ECHO WARDEN: a big ringed eye that mirrors the player.
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0b2e';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 46, 136, 0.6)';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 8 + 4 * Math.sin(time * 3), 0, Math.PI * 2);
    ctx.stroke();
  } else if (e.kind === 'mote') {
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'wisp') {
    const w = Math.sin(time * 4 + e.phase) * 3;
    ctx.beginPath();
    ctx.moveTo(0, -e.radius - w);
    ctx.lineTo(e.radius, e.radius);
    ctx.lineTo(-e.radius, e.radius);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'spitter') {
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a0b2e';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (e.kind === 'splitter') {
    ctx.rotate(time * 1.5 + e.phase);
    ctx.fillRect(-e.radius, -e.radius, e.radius * 2, e.radius * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -4, 8, 8);
  } else if (e.kind === 'bulwark') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + e.phase;
      const px = Math.cos(a) * e.radius;
      const py = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a0b2e';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'lurker') {
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(time * 6 + e.phase);
    ctx.beginPath();
    ctx.moveTo(0, -e.radius);
    ctx.lineTo(e.radius, 0);
    ctx.lineTo(0, e.radius);
    ctx.lineTo(-e.radius, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Boss and tank HP bar above the sprite.
  if (e.maxHp > 3) {
    const w = e.radius * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w, 5);
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w * Math.max(0, e.hp / e.maxHp), 5);
  }
}

function drawPickup(ctx, pk, time) {
  const bobY = Math.sin(pk.bob) * 3;
  const blink = pk.life < 3 ? (Math.floor(time * 6) % 2 === 0 ? 0.35 : 1) : 1;
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.translate(pk.x, pk.y + bobY);
  ctx.fillStyle = pk.color;
  ctx.beginPath();
  ctx.arc(0, 0, pk.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0b1026';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#0b1026';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(pk.label.slice(0, 4), 0, 3);
  ctx.restore();
}

function drawHud(game, ctx) {
  const p = game.player;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(String(game.score).padStart(6, '0'), ARENA_W / 2, 34);
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#4dd8ff';
  ctx.fillText('SCORE', ARENA_W / 2, 52);
  // Combo bar under the score.
  if (game.combo > 1) {
    const w = 120;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(ARENA_W / 2 - w / 2, 58, w, 6);
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(ARENA_W / 2 - w / 2, 58, w * (game.comboTimer / 3), 6);
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`COMBO x${game.combo}`, ARENA_W / 2, 82);
  }
  // Wave, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`WAVE ${game.wave}/12`, 16, 30);
  ctx.fillStyle = '#c58cff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`KILLS ${game.kills}`, 16, 50);
  ctx.fillText(`ECHOES ${game.echoes.length}/${game.stats.maxEchoes}`, 16, 68);
  // Lives, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  let livesText = '';
  for (let i = 0; i < p.lives; i++) livesText += '▲ ';
  ctx.fillText(livesText + `x${p.lives}`, ARENA_W - 16, 30);
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`BEST ${Math.max(game.best, game.score)}`, ARENA_W - 16, 50);
  // Resonance meter, bottom left.
  ctx.textAlign = 'left';
  ctx.fillStyle = game.resonance >= 100 ? '#7dffb0' : '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(game.resonance >= 100 ? 'RESONANCE READY — PRESS Q' : 'RESONANCE', 16, ARENA_H - 44);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(16, ARENA_H - 38, 170, 10);
  ctx.fillStyle = game.burstActive ? '#ffe14d' : '#7dffb0';
  ctx.fillRect(16, ARENA_H - 38, 170 * (game.resonance / 100), 10);
  if (game.burstActive) {
    ctx.fillStyle = '#ffe14d';
    ctx.fillText(`BURST ${game.burstTimer.toFixed(1)}s`, 16, ARENA_H - 58);
  }
  // Dash cooldown + active timers, bottom right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  const dashLabel = p.dashCooldown <= 0 ? 'DASH READY' : `DASH ${p.dashCooldown.toFixed(1)}s`;
  ctx.fillText(dashLabel, ARENA_W - 16, ARENA_H - 44);
  const timers = [];
  if (p.rapid > 0) timers.push(`RAPID ${p.rapid.toFixed(0)}s`);
  if (p.spread > 0) timers.push(`SPREAD ${p.spread.toFixed(0)}s`);
  if (p.shield > 0) timers.push(`SHIELD ${p.shield.toFixed(0)}s`);
  if (p.magnet > 0) timers.push(`MAGNET ${p.magnet.toFixed(0)}s`);
  if (timers.length > 0) ctx.fillText(timers.join('  '), ARENA_W - 16, ARENA_H - 26);
  // Boss HP bar, top centre under the score.
  if (game.boss && !game.boss.dead) {
    const bw = 420;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff2e88';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('ECHO WARDEN', ARENA_W / 2, 104);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(ARENA_W / 2 - bw / 2, 110, bw, 10);
    ctx.fillStyle = '#ff2e88';
    ctx.fillRect(ARENA_W / 2 - bw / 2, 110, bw * Math.max(0, game.boss.hp / game.boss.maxHp), 10);
  }
  // Transient message.
  if (game.messageTimer > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(game.message, ARENA_W / 2, 140);
  }
}

function drawMenu(game, ctx) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.82)';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4dd8ff';
  ctx.font = 'bold 54px monospace';
  ctx.fillText('ECHO ARENA', ARENA_W / 2, 150);
  ctx.fillStyle = '#c58cff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('YOUR GHOST FIGHTS BESIDE YOU', ARENA_W / 2, 184);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px monospace';
  const lines = [
    'WASD / arrows — move      Mouse — aim      Hold click / Space — fire',
    'Shift / right-click — dash      Q — resonance burst (when full)',
    'Every wave is recorded. Next wave, your echo replays it and shoots.',
    'Clear a wave, then pick 1 of 3 upgrades. Boss every 4th wave.',
    'Rift gates teleport you. Static storms hurt everyone from wave 5.',
    '6 enemies, 7 pickups, 12 waves, combo x8, extra life every 25,000.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, ARENA_W / 2, 240 + i * 28));
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 20px monospace';
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) ctx.fillText('PRESS ENTER TO START', ARENA_W / 2, 440);
  ctx.fillStyle = '#9fb2c8';
  ctx.font = '13px monospace';
  ctx.fillText(`BEST ${game.best}`, ARENA_W / 2, 480);
  ctx.fillText('M mute   P pause   R restart', ARENA_W / 2, 510);
}

function drawDraft(game, ctx) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.78)';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(`WAVE ${game.wave} CLEAR!`, ARENA_W / 2, 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('PICK 1 UPGRADE  —  press 1, 2 or 3', ARENA_W / 2, 160);
  game.draft.forEach((up, i) => {
    const y = 230 + i * 96;
    ctx.fillStyle = 'rgba(77, 216, 255, 0.12)';
    ctx.fillRect(ARENA_W / 2 - 300, y - 34, 600, 68);
    ctx.strokeStyle = '#4dd8ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(ARENA_W / 2 - 300, y - 34, 600, 68);
    ctx.fillStyle = '#4dd8ff';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`[${i + 1}]  ${up.name}`, ARENA_W / 2 - 280, y - 4);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px monospace';
    ctx.fillText(up.blurb, ARENA_W / 2 - 280, y + 20);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fb2c8';
  ctx.font = '13px monospace';
  ctx.fillText(`SCORE ${game.score}   LIVES ${game.player.lives}   ECHOES ${game.echoes.length}`, ARENA_W / 2, 540);
  const owned = ownedSummary(game.upgrades);
  if (owned.length > 0) ctx.fillText(`BUILD: ${owned.join('  ·  ')}`, ARENA_W / 2, 566);
}

function drawPaused(game, ctx) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.7)';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px monospace';
  ctx.fillText('PAUSED', ARENA_W / 2, ARENA_H / 2 - 10);
  ctx.font = '15px monospace';
  ctx.fillText('P to resume   R to restart', ARENA_W / 2, ARENA_H / 2 + 26);
}

function drawGameOver(game, ctx) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.85)';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d73';
  ctx.font = 'bold 44px monospace';
  ctx.fillText('SIGNAL LOST', ARENA_W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(`FINAL SCORE  ${game.score}`, ARENA_W / 2, 210);
  ctx.font = '16px monospace';
  ctx.fillText(`WAVE ${game.wave}   KILLS ${game.kills}   MAX COMBO x${game.comboMax}`, ARENA_W / 2, 250);
  ctx.fillText(`ECHOES SUMMONED ${game.echoesSummoned}   BEST ${game.best}`, ARENA_W / 2, 280);
  const owned = ownedSummary(game.upgrades);
  if (owned.length > 0) {
    ctx.fillStyle = '#c58cff';
    ctx.fillText(`BUILD: ${owned.join('  ·  ')}`, ARENA_W / 2, 316);
  }
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 18px monospace';
  if (Math.floor(game.time * 2) % 2 === 0) ctx.fillText('PRESS R TO RUN IT BACK', ARENA_W / 2, 380);
}

export function renderGame(game, ctx) {
  ctx.save();
  if (game.shake > 0) {
    // Deterministic shake: a wobble of the game clock, not Math.random,
    // so a fixed seed replays the exact same frame.
    const s = game.shake * 14;
    ctx.translate(Math.sin(game.time * 127.1) * s * 0.5, Math.cos(game.time * 149.7) * s * 0.5);
  }
  // Background.
  const bg = ctx.createLinearGradient(0, 0, 0, ARENA_H);
  bg.addColorStop(0, '#0b1026');
  bg.addColorStop(1, '#1a0b2e');
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, ARENA_W + 40, ARENA_H + 40);
  drawGrid(ctx, game.time);
  if (game.state !== 'menu') {
    for (const gate of game.riftGates) drawRiftGate(ctx, gate, game.time);
    drawStorm(ctx, game.storm, game.time);
    for (const pk of game.pickups) drawPickup(ctx, pk, game.time);
    for (const e of game.enemies) drawEnemy(ctx, e, game.time);
    // Echo ghosts first (behind the player), translucent, in their own hue.
    for (const echo of game.echoes) {
      drawPlayerShip(ctx, echo.x, echo.y, echo.angle, echo.hue, 0.45, 0, 0, game.time);
      ctx.fillStyle = echo.hue;
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ECHO', echo.x, echo.y - 22);
    }
    for (const b of game.bullets) {
      ctx.fillStyle = b.ghost ? 'rgba(125, 255, 176, 0.8)' : '#ffe14d';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const b of game.enemyBullets) {
      ctx.fillStyle = '#ff5d73';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    const p = game.player;
    if (!p.dead) drawPlayerShip(ctx, p.x, p.y, p.angle, '#4dd8ff', 1, p.shield, p.invuln, game.time);
    for (const pt of game.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
    drawHud(game, ctx);
    if (game.waveBanner > 0 && game.state === 'playing') {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 40px monospace';
      ctx.fillText(`WAVE ${game.wave}`, ARENA_W / 2, ARENA_H / 2 - 20);
      ctx.fillStyle = '#4dd8ff';
      ctx.font = 'bold 16px monospace';
      const total = game.enemies.length + game.spawnQueue.length;
      ctx.fillText(isBossWaveText(game.wave, total), ARENA_W / 2, ARENA_H / 2 + 12);
    }
    if (game.flashRed > 0) {
      ctx.fillStyle = `rgba(255, 40, 70, ${game.flashRed * 0.5})`;
      ctx.fillRect(-20, -20, ARENA_W + 40, ARENA_H + 40);
    }
    if (game.burstActive) {
      // Resonance burst tints the arena gold while time runs slow.
      ctx.fillStyle = 'rgba(255, 225, 77, 0.06)';
      ctx.fillRect(-20, -20, ARENA_W + 40, ARENA_H + 40);
    }
  }
  if (game.state === 'menu') drawMenu(game, ctx);
  if (game.state === 'draft') drawDraft(game, ctx);
  if (game.state === 'paused') drawPaused(game, ctx);
  if (game.state === 'gameover') drawGameOver(game, ctx);
  ctx.restore();
}

function isBossWaveText(wave, total) {
  if (wave % 4 === 0) return 'ECHO WARDEN APPROACHES';
  return `${total} HOSTILES INBOUND`;
}

