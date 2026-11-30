# Prompt 2-C · Stork + name, Home, Quick log, Mood check-in (screens)

**Role:** FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `frontend-patterns`, `tdd-workflow`

**Read first**

- `docs/BOBO PRD v3.1.md` F02 (emote table, feeling-with sequence), F08 (mood tiles), F13 (stress looks)
- `docs/BOBO App Flow v1.md` S2, S4, S5, S6, Journey 1 step 5, Journey 3, §7 banner order
- `docs/BOBO TRD v1.md` §11

**Build**

1. S2: stork delivery (still image + skip for now; the final animation is the design teammate's), name field (default "BOBO"), 7 locked colour swatches.
2. S4 Home: status header (name, HP bar **with number**, revive stars, growth bar, 🔔, 👥, Need help), **one** banner slot using App Flow §7 order, BOBO image, 3 quest rows with Skip, **Check in** and **Log**, 5-tab bar.
3. `emoteFor(state)` map from PRD F02 using `assets/emotes/*.png` with `image-rendering: pixelated`; low HP 23 / 06 (never 25 / 26); fainted 04.
4. S6 Quick log (reaction emote 11 / 12 / 17); S5 Mood check-in (6 BOBO-face tiles, intensity, note, tags) and the "feel with, then comfort" sequence (25→15, 26→15 for Sad 4–5, 27→09, 28→09; about 1.5 s).
5. 3 micro-animations as CSS transforms (breathe, bounce on tap, celebrate hop); reduced motion = still.
6. Optimistic UI (tap response < 100 ms), then reconcile with the server.
7. S3 Preferences after S2 (reminders, quiet hours, memory mode, music) via `PATCH /api/settings`; Me > Colours & accessories picker (unlocked items only, no sound).
8. Basic S10 crisis card (Malaysian numbers, `tel:` links) behind **Need help** in the top bar, so Need help works from now on (Phase 5 completes safety mode).
9. In S5, keep the hard-day nudge offer hidden until 4-D builds S19.

**Rules you must not break**

- Only tokens from the shared tokens file; no styling decisions.
- Every state: loading, empty ("No watch data. Load demo week or log something."), error, offline banner.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Logging a meal updates HP, growth and BOBO's face within 1 s (manual + test).
- [ ] Sad 4 shows 26 then 15; low HP never shows 25 / 26 (test).
- [ ] Only one Home banner at a time, in the §7 order (test).
- [ ] 360 px: no sideways scroll; reduced motion stops animation.
- [ ] Need help opens the crisis card from Home.
- [ ] S3 saves quiet hours and memory mode.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
