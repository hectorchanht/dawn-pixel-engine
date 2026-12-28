# Dawn Pixel Engine Template v1

Clean-room template following the publicly described architecture of Lauren Tan's
tibo.dog (deterministic sim, zero binary assets, synthesized audio, budget gate,
lint-encoded constraints). No code copied; all Dawn code, MIT licensed.
Canon: Dawn-Poteto-Standard.md.

## Start a new game
1. Copy this folder, rename, edit `index.html` title/meta/og.
2. Define sprites in `src/sprites.js` (shared palette, 8x8 rows as text).
3. Tune sim constants in `src/sim.hot.js` (spawn, damage, xp curve).
4. Write your song as text patterns in `src/audio.js`.
5. Run gates: `npm test` (lint-hot + budget + determinism + bot balance).
6. Deploy the folder as static files (Cloudflare Pages). Seed challenge links
   work via `?seed=XXXX` automatically.

## Architecture
```
input ─> fixed-timestep sim (src/sim.hot.js, deterministic, pooled entities)
              │  seeded RNG streams: map / spawn / loot / event (src/rng.js)
              ├─> canvas renderer (src/main.js) + code atlas (src/sprites.js)
              └─> chip synth audio (src/audio.js, pulse/wave/noise, text song)
tools/bot.mjs  headless bot: balance + perf + replay hash
```

Rendering choice: Canvas 2D, not three.js. Pixel survivors are 2D; canvas
drawImage from one atlas handles 500+ sprites easily, adds 0 KB dependency and
no license surface. If a Dawn game needs real 2.5D/3D, three.js (MIT) is the
approved swap at the renderer layer only; sim stays untouched.

## Mechanism → enforcer
| Mechanism | Enforcer |
|---|---|
| First download ≤200KB gz (stretch 124), total ≤300 | `tools/budget.mjs`, build fails over |
| No allocation / Math.random / comments in hot path | `tools/lint-hot.mjs` on `*.hot.js` |
| Deterministic seed + replay | `tests/engine.test.mjs` same-seed hash equality |
| Balance / survival curve | `tools/bot.mjs` headless bot stats |
| Zero binary assets | No asset files in repo; sprites/audio are code (review + budget) |
| Seed in URL, challenge link | `src/main.js` writes `?seed=` on start, share button |

## Demo
Survivors-like: WASD/arrows/drag to move, auto-attack, gems, level-up choices,
seed challenge link. `npm run serve` then open localhost.
