---
created: 2026-12-29
title: '`npm run bot` prints nothing and exits 0 when the folder path contains a space'
area: drift-audit
severity: medium
files:
  - tools/bot.mjs
---

## Problem

import.meta.url is percent-encoded and argv is not. README step 1 is "copy this folder, rename", so a name like `My Game` hits this. An exit 0 with no output looks like a pass.

Evidence: tools/bot.mjs:42 compares `import.meta.url` with `file://${process.argv[1]}`. Reproduced in a copy at `<scratch>/my game`: no output, exit 0

## Solution

Compare with `pathToFileURL(process.argv[1]).href` from `node:url`.

Source: `.planning/audits/drift-2026-12-29.md`, finding 3.
