---
created: 2026-12-29
title: 'The song plays 9 semitones sharp, and lead and bass drift apart'
area: drift-audit
severity: medium
files:
  - src/audio.js
---

## Problem

The template's text song is what people copy, so every game inherits wrong note names. The two parts slip one step further apart each loop.

Evidence: src/audio.js:9 (440 Hz assigned to C4: A2 gives 185 Hz instead of 110; A4 gives 740 instead of 440); src/audio.js:3-4 (lead has 33 steps, bass 32); indexed separately at src/audio.js:37

## Solution

Use `semi - 9` in freq(), and make both patterns 32 steps, ideally with a length test. Todo tests exist on branch `worktree-coverage-burn` (tests/audio.test.mjs:73,79).

Source: `.planning/audits/drift-2026-12-29.md`, finding 4.
