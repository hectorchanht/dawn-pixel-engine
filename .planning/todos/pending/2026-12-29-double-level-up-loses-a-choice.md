---
created: 2026-12-29
title: 'Two level-ups in one tick give only one upgrade'
area: drift-audit
severity: low
files:
  - src/sim.hot.js
---

## Problem

Rare with the current curve: xp is 0 after a level-up, so it takes at least 7 more gems in the same tick. Someone tuning the xp curve (README step 3) can make it common. Todo test on branch `worktree-coverage-burn` (tests/sim.test.mjs:180).

Evidence: src/sim.hot.js:106 sets the boolean `pendingLevel`; src/sim.hot.js:117 clears it

## Solution

Make it a counter that applyUpgrade decrements.

Source: `.planning/audits/drift-2026-12-29.md`, finding 11.
