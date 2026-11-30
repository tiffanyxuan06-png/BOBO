# Prompt 4-B · Body tab and 1-tap stress check

**Role:** BE + FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `frontend-patterns`, `backend-patterns`, `tdd-workflow`

**Read first**

- `docs/BOBO PRD v3.1.md` F13
- `docs/BOBO TRD v1.md` §5.6
- `docs/BOBO App Flow v1.md` S16, S17, Journey 5

**Build**

1. `GET /api/body?date=`: 96 bars (15 min), sleep blocks, mood dots, 7-day HRV, summary; missing data = gap, never 0.
2. S16: square bars coloured by level (plus word / icon in the detail), stepped HRV line, summary card, source label.
3. Stress check due rule (> 75 for 30 min, no steps spike in 20 min, max 3 a day, not asleep, not quiet hours); S17 chips save intensity 3; "stressed" offers S19; Breathe with BOBO (1 min); every shown sheet (incl. Not now) increments `profiles.stress_checks_count` for the day (max 3).

**Rules you must not break**

- Wording: "your watch's stress score is high", never "you are stressed".
- High stress alone never triggers safety mode.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Seeded 30 min above 75 → due; with a steps spike → not due.
- [ ] Both graphs readable at 360 px.
- [ ] Chips save intensity 3 and never start the shield.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
