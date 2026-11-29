[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/giandisruw/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/giandisruw/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Ember Clash — a two-player fighting game

An original 2D fighting game for the make.fun bounty
`best-two-player-fighting-game-20261129-1200`. Two fighters share one screen in
a sunset arena: **Ember**, Knight of the Last Flame (broad, heavy, hard-hitting),
against **Tide**, Rogue of the Deep Current (slim, fast, long-legged). Best of 3
rounds, 60 seconds a round, first to 2 round wins takes the match.

## How to play

| | Ember (Player 1) | Tide (Player 2) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block (hold) | S | ↓ |
| Punch — fast, short reach | F | K |
| Kick — slower, long reach, big knockback | G | L |
| Special — fireball / wave projectile, costs 50 meter | H | ; |

Mouse: click the title-screen buttons (2-Player Fight / VS CPU / How to Play),
REMATCH and TITLE on the winner screen. P or Esc pauses, M mutes, Enter starts
and rematches. VS CPU puts a simple AI in charge of Tide.

Depth: punch (fast, 6–7 dmg), kick (longer reach, 10 dmg, heavy knockback) and
the special (12 dmg projectile, full-screen reach) each have distinct startup,
active and recovery frames; blocking stops all damage for 1 chip; landing hits
builds meter, taking hits builds half; projectiles cancel each other out. Hits
freeze the action for a few frames (hitstop), shake the screen, burst sparks
and show damage numbers.

## Run it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

No build step, no network: `game/index.html` plus its ES modules under
`game/src/`, all art drawn in code on canvas, all sound synthesized with
WebAudio. `?seed=N` fixes the match randomness; `?shot=title|fight|special|ko`
stages a screenshot scene (see `shots.json`).

## Files

- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `game/index.html` — the page; `game/src/` is the game, one job per file:
  `config.js` (constants), `random.js` (seeded RNG), `audio.js` (synth SFX +
  music), `input.js` (keyboard + mouse), `fighters.js` (the two fighters and
  their moves), `engine.js` (fixed-step fight, rounds, projectiles, CPU),
  `render.js` (stage, fighters, HUD, screens), `shots.js` (staged screenshot
  scenes), `main.js` (boot + loop).
- `screenshots/` — 4 real renders of the game's own code, taken in headless
  Chromium from the `?shot=` scenes: title, mid-fight exchange, special
  projectile, K.O. with the round winner.
- `serve.ts` — tiny static server for local play-testing.

## Testing (done in this session)

Headless Chromium (Playwright cache build) drove the real game over CDP:
loaded with zero console errors and zero non-local requests; simulated keys
moved both fighters, landed punches/kicks that reduced HP, blocked a hit down
to 1 chip damage, fired a special projectile, and forced a KO that showed the
K.O. banner and the winner screen; rematch reset the match. Screenshots were
captured from the `?shot=` scenes at 1280×720 JPEG. `main.ts` was run locally
(`MAKEFUN_OUTPUT_DIR=out node main.ts`) and wrote a valid `dossier.json`.

Originality: every name, fighter, move, stage, sound and line of art is my
own — nothing is copied from any commercial game.
