---
created: 2026-12-29
title: 'The live demo still has no link card, and the README never links to the demo'
area: drift-audit
severity: medium
files:
  - README.en.md
  - README.md
  - index.html
---

## Problem

Known pitfall repeated: Dawn-Name-Canon rule 26 is "LINK MEDIA CARD FROM DAY ONE", and the product's main sharing feature is a seed link. README says only "open localhost".

Evidence: index.html:8-10 (no og:image, og:url or canonical); README.en.md:52-53 admits the gap; https://dawn-pixel-engine.pages.dev serves this exact index.html (compared 2026-12-29); no pages.dev URL in README.md or README.en.md

## Solution

Add a 1200x630 card, og:image, og:url and canonical, and link the demo. The image must be excluded from or counted in the "zero binary game assets" claim and the budget.

Source: `.planning/audits/drift-2026-12-29.md`, finding 7.
