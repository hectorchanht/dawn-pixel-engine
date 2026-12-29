---
created: 2026-12-29
title: 'A seed with special characters breaks the challenge link'
area: drift-audit
severity: low
files:
  - src/main.js
---

## Problem

Random seeds are safe, but a hand-typed one (`?seed=A%26B`) shares a link to a different run, contradicting "same seed, same run". Todo test on branch `worktree-coverage-burn` (tests/main.test.mjs:150).

Evidence: src/main.js:53 concatenates `seed` raw into the URL. `?seed=A&B#1` parses back as `A`

## Solution

Use encodeURIComponent(seed).

Source: `.planning/audits/drift-2026-12-29.md`, finding 8.
