# Prompt 2-A · Time, HP engine and pets (server)

**Role:** BE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `tdd-workflow`, `backend-patterns`, `bun-runtime`, `postgres-patterns` (general SQL only)

**Read first**

- `docs/BOBO PRD v3.1.md` F14 (HP, protections, revive countdown)
- `docs/BOBO TRD v1.md` §0 (quiet hours), §5.1–§5.3
- `docs/BOBO Backend Schema v1.1.md` pets, hp_windows, transaction rules 1–2

**Build**

1. **Tests first**, on a fake clock: write the F14 tests from TRD §14 before the engine.
2. `now(user)`: real time + `clock_offset_ms` only for demo profiles.
3. `settle(user)` in **one `BEGIN IMMEDIATE` transaction** (`db.transaction(fn).immediate()`; SQLite has no `FOR UPDATE`), with no `await` inside it: 24 h windows from `window_anchor`; −20 sleep missing (watch sleep blocks count), −20 meal missing, −10 nothing logged, **max 40**; rest mode or shield overlap → 0; **quiet hours: store the row with `applied_at = null` and apply it when quiet hours end**; faint at 0 → `revive_deadline = fainted_at + 24h`.
4. Revive / wake / death helpers (used fully in 4-C): rest mode pauses the revive countdown (`revive_remaining_ms`) and resumes the time left.
5. `POST /api/pet/name` and pet creation when S2 **Next** is tapped (one living pet).
6. `POST /api/rest-mode` (start / end; once a month, up to 3 days): pauses HP and a fainted BOBO's revive countdown (needed by the Phase 2 and 4 tests; the Me screen comes in 5-A).

**Rules you must not break**

- No faint, death or warning during quiet hours.
- Cause of death counts missing days over the last 3 windows; ties = loneliness.
- HP 0–100; daily loss never above 40.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Unit: each missing combination → −20 / −20 / −40 (cap).
- [ ] Unit: 3 quiet days from 100 → 60 → 20 → 0 → fainted.
- [ ] Unit: rest-mode and shield windows cost 0.
- [ ] Unit: a window ending in quiet hours changes nothing until quiet hours end, then applies.
- [ ] Unit: running settle twice changes nothing (idempotent).
- [ ] Integration: two settle calls at once deduct once (row lock).
- [ ] `POST /api/rest-mode` twice in one month → the second is refused.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
