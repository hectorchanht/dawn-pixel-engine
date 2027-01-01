---
created: 2027-01-01
title: 'The start overlay never closes when the browser has no Web Audio'
area: coverage-audit
severity: medium
files:
  - src/main.js
---

## Problem

`start()` sets `started`, then calls `chip.start()`, which throws when there is no AudioContext. The overlay is hidden only after that call, and the next click returns early because `started` is already true. The run continues, and the player can die, behind the overlay.

Evidence: src/main.js:38-42; reproduced by the todo test 'the game still starts when the browser has no audio' in tests/main.test.mjs. Seen with a fake DOM, not in a real browser without audio.

## Solution

Hide the overlay before starting the sound, and let a sound failure leave the game silent.

Source: `.planning/audits/coverage-2027-01-01.md`, gap B1.
