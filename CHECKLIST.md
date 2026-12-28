# Dawn Pixel Engine Template v1 — Checklist Gate

- [ ] Deterministic sim: fixed timestep, seeded RNG streams (map/spawn/loot/event), seed in URL, replay hash
- [ ] Rendering choice justified + license noted
- [ ] Pixel art all code: shared palette, sprite defs, build-time atlas, zero binary assets
- [ ] Audio synth: pulse/wave/noise chip, text pattern song, zero audio files
- [ ] .hot lint bans allocation (failing fixture proves it) + budget gate fails over budget
- [ ] Headless bot harness: plays demo, measures fps/entities, balance stats
- [ ] Demo game playable: move, enemies, level-up, seed challenge link
- [ ] README: how to start a new game, architecture, enforcer per mechanism
- [ ] Boot evidence: screenshot, first-download gz measured, fps/entities measured
- [ ] Same seed twice = identical hash; different seed differs
- [ ] Push GitHub + deploy demo live-verify (or hash equivalence if VM egress blocked)
