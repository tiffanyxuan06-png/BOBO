# Prompt 4-C · Faint, revive, death, Memorial, flowers

**Role:** BE + FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `backend-patterns`, `bun-runtime`, `postgres-patterns` (general SQL only), `tdd-workflow`

**Read first**

- `docs/BOBO PRD v3.1.md` F14
- `docs/BOBO TRD v1.md` §5.3
- `docs/BOBO App Flow v1.md` S21, S21b, S22, S23, Journey 6
- `docs/BOBO Backend Schema v1.1.md` transaction rules 1–3

**Build**

1. Revive: uses a star before `revive_deadline`; one care action wakes BOBO at 60 HP; **rest mode pauses the countdown and resumes the time left**.
2. Death: no care in time or no stars → dead, cause from missing days, memorial (best memory, items, revives used); "Welcome a new BOBO" sets the old pet dead first (one transaction).
3. S21 faint sheet (Revive (n left), countdown or "paused", care tiles, rest mode), S21b death screen ("How are you doing?" → okay / check-in / Need help), S22 Memorial grid, S23 tomb (Send flowers once a day, share card that **never** shows the cause; friends never see the cause).

**Rules you must not break**

- No faint or death shown in quiet hours.
- Tomb text describes the pet, never blames the user.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Faint → revive + water → 60%.
- [ ] No care for 24 h → dead with the right cause (meal-only, sleep-only, quiet cases).
- [ ] Rest mode for 1 day while fainted → countdown paused, then resumes.
- [ ] Flowers twice in a day → one.
- [ ] New BOBO after death → works (no unique-rule error).

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
