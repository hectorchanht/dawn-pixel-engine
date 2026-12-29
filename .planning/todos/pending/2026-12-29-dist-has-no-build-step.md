---
created: 2026-12-29
title: 'README tells you to deploy `dist/`, but nothing in the repo creates it'
area: drift-audit
severity: medium
files:
  - README.en.md
  - README.md
  - package.json
  - tools/budget.mjs
---

## Problem

Anyone following "Start a new game" step 6 has no `dist/` and no command for it. The "total shipped" gate also silently measures `index.html` + `src/` again when `dist/` is absent, so in a clean checkout the 300KB limit can never fail before the 200KB one.

Evidence: README.en.md:16-18 (README.md:15-16); package.json:1 (scripts: bot, budget, lint, serve, test; no build); tools/budget.mjs:18-21; `git log --all -- dist` is empty

## Solution

Add a `build` script that copies `index.html` + `src/` to `dist/`, gitignore `dist/`, and make budget.mjs say when `dist/` was not measured. Or drop `dist/` from the docs and the gate.

Source: `.planning/audits/drift-2026-12-29.md`, finding 1.
