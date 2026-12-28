# Dawn Pixel Engine Template v1 — Checklist Gate

- [x] Deterministic sim: fixed timestep, seeded RNG streams (map/spawn/loot/event), seed in URL, replay hash
- [x] Rendering choice justified + license noted
- [x] Pixel art all code: shared palette, sprite defs, atlas built at boot in memory, zero binary game assets (evidence screenshots do not ship)
- [x] Audio synth: square/triangle/noise chip, text pattern song, zero audio files
- [x] .hot lint bans allocation patterns outside create* (failing fixture proves it) + budget gate measures first and total separately, fails over budget
- [x] Headless bot harness: plays demo, measures sim ms/tick + peak entities, balance stats (fps measured on browser boot)
- [x] Demo game playable: move, enemies, level-up, seed challenge link
- [x] README: how to start a new game, architecture, enforcer per mechanism
- [x] Boot evidence: screenshot, first-download gz measured, fps/entities measured
- [x] Same seed twice = identical hash; different seed differs
- [x] Push GitHub + deploy demo live-verify (or hash equivalence if VM egress blocked)
- [x] Doc sync 2026-12-28 (AB baseline): README/CHECKLIST claims re-verified against code; atlas timing, audio voices, evidence PNG scope, budget total, lint scope, seed-write timing corrected
