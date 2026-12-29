---
created: 2026-12-29
title: 'Documented or shipped parts that nothing uses'
area: drift-audit
severity: low
files:
  - CHECKLIST.md
  - README.en.md
  - src/audio.js
  - src/main.js
  - src/rng.js
---

## Problem

README describes four streams, but three are live. Gem pickup is silent although its sound exists.

Evidence: src/rng.js:21 `event` stream (state unchanged after 3600 ticks; advertised in README.en.md:23 and CHECKLIST.md:3); src/audio.js:47 `gem` sound never triggered (only calls: src/main.js:78-79); src/audio.js:50 `stop()` never called

## Solution

Trigger the gem sound on pickup. Mark `event` as reserved in the README, or remove it. Keep or drop `stop()` deliberately.

Source: `.planning/audits/drift-2026-12-29.md`, finding 10.
