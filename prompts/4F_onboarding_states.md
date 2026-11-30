# Prompt 4-F · Onboarding tutorial, banners, empty and error states

**Role:** FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `frontend-patterns`, `tdd-workflow`

**Read first**

- `docs/BOBO PRD v3.1.md` F15
- `docs/BOBO App Flow v1.md` S25, §4 (loading / empty / error), §7
- `docs/BOBO TRD v1.md` §7 (tutorial)

**Build**

1. S25 tutorial **in the browser only**: Part 1 (no skip: reminder → log a meal → HP refills), Part 2 notice + Skip anytime (neglect → faint → revive → tomb with flowers); cleared after sign-up.
2. Home banner priority (App Flow §7) and the "where hidden items show" places (red dot on 👥, 🔔 list, Memories banner, dot on Me > Colours).
3. Loading, empty and error states for Home, Body, Chat, Memories, Memorial, Replay, Care Circle with App Flow §4 wording; offline banner and queued logs.

**Rules you must not break**

- The tutorial never calls a write route.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Part 1 has no skip; Part 2 can be skipped anywhere.
- [ ] After sign-up, no tutorial rows exist.
- [ ] Each main screen shows its empty and error state (test with no data and a failed request).

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
