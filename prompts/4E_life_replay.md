# Prompt 4-E · Life Replay and share cards

**Role:** BE + FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `frontend-patterns`, `backend-patterns`

**Read first**

- `docs/BOBO PRD v3.1.md` F11
- `docs/BOBO TRD v1.md` §11 (cards, share)
- `docs/BOBO App Flow v1.md` S13, Journey 7

**Build**

1. `GET /api/replay?week=` (stats, mood weather, unlocks, hugs, persona) and `PATCH /api/replay/hidden`.
2. S13: 5 slides + summary; eye toggle per stat (stress, HRV, HP, chat, notes hidden by default); 9:16 (1080×1920) and 1:1 (1080×1080) drawn on a canvas.
3. Footer on every card: short URL, QR (static PNG from `APP_PUBLIC_URL`, placeholder until known), "Meet your own BOBO", one-line intro; no user IDs.
4. Share via `navigator.share` with files, Download PNG fallback; memorial card uses the same footer and never shows the cause.

**Rules you must not break**

- Dates come from the data, never fixed.
- No private data on cards unless the user un-hides it.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] The card renders from the demo week.
- [ ] Each hidden stat is absent from the PNG.
- [ ] Share works on Android and iOS; Download on desktop.
- [ ] The memorial card never shows the cause.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
