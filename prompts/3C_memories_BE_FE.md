# Prompt 3-C · Save memory, timeline, memory detail, Ask BOBO

**Role:** BE + FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `backend-patterns`, `frontend-patterns`, `tdd-workflow`

**Read first**

- `docs/BOBO PRD v3.1.md` F08
- `docs/BOBO TRD v1.md` §6.2 (Ask BOBO), §6.5 (memory suggestion)
- `docs/BOBO App Flow v1.md` S9, S11, S12, Journey 9

**Build**

1. Memory suggestion rule (no extra AI call); S9 card **Save / Edit / Not now**; nothing saved without a tap.
2. Memories API: create, list, search (word, mood, week), edit, **hard delete**.
3. `POST /api/ask`: answers only from saved memories; "I don't remember" if none.
4. S11 timeline (search, mood chips, Replay banner placeholder, Memorial link) and S12 detail (edit, delete with confirm).

**Rules you must not break**

- Memory mode `off` → no suggestions.
- Deleted memories never reach search or AI context.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Not now → no row.
- [ ] Delete → gone from search and Ask BOBO.
- [ ] Ask with no memories → "I don't remember".

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
