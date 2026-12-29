---
created: 2026-12-29
title: 'The hot-path lint passes code that allocates every tick, and its own fixture hides this'
area: drift-audit
severity: medium
files:
  - tests/engine.test.mjs
  - tools/lint-hot.mjs
---

## Problem

README:42 admits object literals are unchecked, but not array literals, copying methods, `function` expressions or typed arrays outside `create*`. `Date.now()` breaks determinism the same way `Math.random` does. The fixture contains an array literal, a push and Math.random together, so any single rule makes it pass.

Evidence: tools/lint-hot.mjs:5-12; tests/engine.test.mjs:30-34. Reproduced: a fixture with `[1,2]` and `{a:1}` exits 0; one with `.slice()`, `.concat()`, `Array.from()`, `new Float32Array(9)`, `function(){}` and `Date.now()` also exits 0

## Solution

Extend BANNED, with one fixture per rule (branch `worktree-coverage-burn` already has per-rule tests for the existing rules in tests/gates.test.mjs; build on those). If a pattern stays unchecked, list it in the README row.

Source: `.planning/audits/drift-2026-12-29.md`, finding 2.
