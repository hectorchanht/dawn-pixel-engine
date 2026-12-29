# Dawn Pixel Engine Template v1

**[繁體中文](README.md) | [English](README.en.md)**

Clean-room template following the publicly described architecture of Lauren Tan's
tibo.dog (deterministic sim, zero binary assets, synthesized audio, budget gate,
lint-encoded constraints). No code copied; all Dawn code, MIT licensed.
Canon: Dawn-Poteto-Standard.md.

## Start a new game
1. Copy this folder, rename, edit `index.html` title/meta/og.
2. Define sprites in `src/sprites.js` (shared palette, 8x8 rows as text).
3. Tune sim constants in `src/sim.hot.js` (spawn, damage, xp curve).
4. Write your song as text patterns in `src/audio.js`.
5. Run gates: `npm test` (node --test; the suite itself runs lint-hot, budget, determinism and bot balance checks).
6. Deploy `dist/` as static files (Cloudflare Pages); it is a byte-identical
   copy of `index.html` + `src/` (verify with `diff -r src dist/src`). Seed
   challenge links work via `?seed=XXXX` automatically.

## Architecture
```
input ─> fixed-timestep sim (src/sim.hot.js, deterministic, pooled entities)
              │  seeded RNG streams: map / spawn / loot / event (src/rng.js)
              ├─> canvas renderer (src/main.js) + code atlas (src/sprites.js,
              │   built at boot in memory, not at build time)
              └─> chip synth audio (src/audio.js, square/triangle/noise, text song)
tools/bot.mjs  headless bot: balance + sim ms/tick + replay hash (not fps;
               fps is measured in the browser HUD on boot)
```

Rendering choice: Canvas 2D, not three.js. Pixel survivors are 2D; canvas
drawImage from one atlas is the renderer; the 500-entity stress number in
`evidence/measurements.json` measures sim ms/tick headless, not canvas fps.
Canvas adds 0 KB dependency and
no license surface. If a Dawn game needs real 2.5D/3D, three.js (MIT) is the
approved swap at the renderer layer only; sim stays untouched.

## Mechanism → enforcer
| Mechanism | Enforcer |
|---|---|
| First download ≤200KB gz (stretch 124), total shipped ≤300 | `tools/budget.mjs` measures index+src (first) and dist/ (total) separately, fails over either |
| No banned allocation patterns / Math.random / comments in hot path | `tools/lint-hot.mjs` on `*.hot.js` outside `create*` (bans new/push/spread/closures; object literals are not lint-checked) |
| Deterministic seed + replay | `tests/engine.test.mjs` same-seed hash equality |
| Balance / survival curve | `tools/bot.mjs` headless bot stats |
| Zero binary game assets | Sprites/audio are code; no image/audio files ship in dist/. `evidence/*.png` screenshots are verification records, not game assets |
| Seed in URL, challenge link | `src/main.js` writes `?seed=` on page load, share button copies challenge text |

## Demo
Survivors-like: WASD/arrows/drag to move, auto-attack, gems, level-up choices,
seed challenge link. `npm run serve` then open localhost.

Known gap: `index.html` has og:title/description/type but no og:image or
og:url yet; add a 1200x630 link card before promoting a game built on this.
