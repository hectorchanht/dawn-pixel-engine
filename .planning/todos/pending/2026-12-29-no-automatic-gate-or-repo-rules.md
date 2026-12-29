---
created: 2026-12-29
title: 'Gates run only when someone remembers, and there is no CLAUDE.md or .gitignore'
area: drift-audit
severity: medium
files:
  - package.json
---

## Problem

README's "Mechanism -> enforcer" table reads as enforced, but nothing runs `npm test` on push. Agents have no repo rules (integration branch, gates, evidence policy), and `git add -A` would stage agent worktrees.

Evidence: `git ls-files` has no CLAUDE.md, AGENTS.md, .github/ or .gitignore; package.json:1 has no hook; `git status` in the main checkout shows `?? .claude/`

## Solution

Add a CI workflow running `npm test`, a short CLAUDE.md (gates, `main` is the integration branch, sim rules), and a .gitignore for `.claude/worktrees/` and `dist/`.

Source: `.planning/audits/drift-2026-12-29.md`, finding 6.
