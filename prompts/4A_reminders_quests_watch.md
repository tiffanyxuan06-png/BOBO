# Prompt 4-A · Reminders, quests, room unlocks, watch simulator

**Role:** BE + FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `backend-patterns`, `frontend-patterns`, `tdd-workflow`

**Read first**

- `docs/BOBO PRD v3.1.md` F03, F06, F09, F10
- `docs/BOBO TRD v1.md` §5.5, §5.7
- `docs/BOBO App Flow v1.md` S7, S15, Journey 3

**Build**

1. Reminders: due logic from `GET /api/me` (enabled, time passed, not answered today via `reminders.last_response_at`, snooze passed, not quiet hours); S7 with 4 replies; "Not yet" follow-up; snooze 15 / 30 / 60; settings per type.
2. Quests: 3 a day, skip, room unlocks (picnic blanket, cozy bedroom) via reward_events.
3. S15 watch simulator (P0-lite): BOBO, HP, one reminder (Done / Later), nudges (Send hug); shares the phone's state store; desktop beside the phone, toggle on mobile; labelled "simulated".

**Rules you must not break**

- No shaming words in any reminder text.
- Disabled types never fire.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Each reply does the right thing.
- [ ] A disabled water reminder never appears after fast-forward.
- [ ] Done on the watch updates the phone instantly and back.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
