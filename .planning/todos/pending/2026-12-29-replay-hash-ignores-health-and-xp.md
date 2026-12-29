---
created: 2026-12-29
title: 'The replay hash does not cover health, xp or level'
area: drift-audit
severity: low
files:
  - src/sim.hot.js
---

## Problem

The README row "Deterministic seed + replay" relies on this hash, so a divergence in damage or pickup goes unseen until it changes a kill or position.

Evidence: src/sim.hot.js:45,96,110 are the only mixHash calls. Reproduced: removing 20 health at tick 100 leaves the 600-tick hash identical (767a4e84)

## Solution

Mix php, xp and level in the 30-tick checkpoint, then refresh the recorded hashes (evidence/measurements.json:13,29).

Source: `.planning/audits/drift-2026-12-29.md`, finding 9.
