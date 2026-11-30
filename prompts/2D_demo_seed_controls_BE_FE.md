# Prompt 2-D · Demo week seed, nightly reset, Demo Controls, stress looks

**Role:** BE + FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `backend-patterns`, `security-review`, `frontend-patterns`

**Read first**

- `docs/BOBO TRD v1.md` §7
- `docs/BOBO PRD v3.1.md` F13, F15
- `docs/BOBO App Flow v1.md` Journey 2, Journey 12, S27

**Build**

1. `seed/demo.json`: 7 days of labelled watch data (stress every 15 min, HRV, sleep blocks, steps, workouts), logs, moods, memories, a past pet + memorial (cause loneliness), growth 70, Aina ↔ Jason friends; dates shifted to end today.
2. Lazy nightly reset (first request after midnight MYT) in **one transaction**; `POST /api/demo/reset`, `/api/demo/stress`, `/api/demo/fast-forward` (all `is_demo` checked) and `/api/demo/load-week` (real accounts, labelled demo).
3. S27 Demo Controls panel (desktop, demo accounts only): stress slider, +1 day, +3 days, "demo" label.
4. F13 stress looks on Home: emote + coloured ring + word (03 / 02 / 18 / 13 / 28).

**Rules you must not break**

- Demo data always labelled "demo".
- Real accounts can never reach demo routes (server check, not just hidden UI).
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Aina's Home shows the demo week; the next day the data is reloaded.
- [ ] Stress slider changes BOBO within 1 s.
- [ ] Fast-forward 3 days from 100% → fainted.
- [ ] Real account → 403 on every `/api/demo/*` route except load-week.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
