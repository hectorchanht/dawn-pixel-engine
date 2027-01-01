---
created: 2027-01-01
title: 'lint-hot never looks at .hot files in subfolders'
area: coverage-audit
severity: low
files:
  - tools/lint-hot.mjs
---

## Problem

`readdirSync(dir)` is not recursive, so a game that puts a hot file in `src/world/` gets a lint PASS without that file being read. `src/` is flat today, so nothing is missed yet.

Evidence: tools/lint-hot.mjs:14; reproduced by the todo test 'lint-hot checks hot files in subfolders' in tests/gates.test.mjs.

## Solution

Pass `{ recursive: true }` to readdirSync. tools/budget.mjs also lists `src` one level deep, but there a subfolder crashes the gate, so it fails loudly.

Source: `.planning/audits/coverage-2027-01-01.md`, gap B2.
