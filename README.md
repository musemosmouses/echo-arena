# ECHO ARENA — Make the best arcade game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/musemosmouses/echo-arena/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/musemosmouses/echo-arena/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A complete, original arcade game for the [best-arcade-game-20261201-2000](https://make.fun/c/best-arcade-game-20261201-2000) bounty on make.fun.

**ECHO ARENA — 12 waves, 6 enemies, 3 echo ghosts, 11 upgrades, Warden boss every 4th wave, combo x8, synth SFX**

Twin-stick arena shooter. Every wave you play is recorded — next wave, a ghost echo of your previous wave replays beside you and shoots. Up to 3 echoes stack. After each cleared wave, pick 1 of 3 upgrades (damage, fire rate, echo damage, pierce, multishot, extra life, and more). Build resonance on kills; at full, press Q for a Resonance Burst (slow-mo + double damage). Rift gates teleport you across the arena; static storms drift through from wave 5 and hurt everyone inside. Boss every 4th wave: the ECHO WARDEN mirrors your movement and spawns echo-clones.

## Play

`node serve.ts`, then open http://localhost:8080.

- WASD / arrows — move, mouse — aim, hold click / Space — fire
- Shift / right-click — dash, Q — resonance burst (when the meter is full)
- 1 / 2 / 3 — pick a draft upgrade, P — pause, M — mute, R — restart

Deterministic: fixed seed 777, fixed-step simulation. Screenshots are reproducible via `?shot=menu|play|boss|over&seed=777`.

## Files

- `game/index.html` — page + canvas
- `game/src/config.js` — constants, wave table, upgrade pool, scoring
- `game/src/rng.js` — seeded RNG
- `game/src/audio.js` — WebAudio synth SFX + music
- `game/src/input.js` — keyboard + mouse state
- `game/src/entities.js` — player, bullets, enemies, pickups, particles, gates, storm
- `game/src/echoes.js` — input recording + ghost replay
- `game/src/upgrades.js` — draft choices + derived stats
- `game/src/waves.js` — wave spawn + boss behaviour
- `game/src/game.js` — state machine, update loop, score/combo/lives/resonance
- `game/src/render.js` — canvas render, HUD, screens
- `game/src/main.js` — bootstrap + shot mode
- `main.ts` — hands the game in (copies game/ + screenshots/, writes dossier.json)
