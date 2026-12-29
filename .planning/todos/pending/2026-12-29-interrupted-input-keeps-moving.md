---
created: 2026-12-29
title: 'The player keeps walking after an interrupted touch or a lost window focus'
area: drift-audit
severity: medium
files:
  - src/main.js
---

## Problem

If the OS takes over the touch (notification, gesture, call), `touch` and `input` stay set. If focus is lost with a key held, its keyup never arrives. The blur case is from reading the code, not reproduced; the pointercancel case is reproduced by the todo test on branch `worktree-coverage-burn` (tests/main.test.mjs:157).

Evidence: src/main.js:36 handles only `pointerup`; src/main.js:24-28 has no `blur` handler; no `pointercancel` anywhere in src/

## Solution

Reset on `pointercancel` as on `pointerup`; clear `keys` on window `blur`.

Source: `.planning/audits/drift-2026-12-29.md`, finding 5.
