---
created: 2026-12-29
title: 'Loading placeholder text and disabled zoom contradict the UI rules'
area: drift-audit
severity: low
files:
  - index.html
---

## Problem

The canon rule is "LOADING = SKELETON, NOT SPINNER", and never placeholder text. It shows only until the first frame, or for good if the script fails. The viewport setting asks browsers to block pinch zoom, an accessibility problem; `touch-action:none` on the canvas already protects the drag control.

Evidence: index.html:27 (HUD starts as a text placeholder); index.html:5 (`maximum-scale=1,user-scalable=no`)

## Solution

Use a skeleton pill in the HUD and drop the zoom lock.

Source: `.planning/audits/drift-2026-12-29.md`, finding 12.
