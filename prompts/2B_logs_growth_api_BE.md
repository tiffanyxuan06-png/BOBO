# Prompt 2-B · Logs, moods, HP recovery, growth and /api/me

**Role:** BE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `backend-patterns`, `tdd-workflow`, `bun-runtime`, `postgres-patterns` (general SQL only)

**Read first**

- `docs/BOBO PRD v3.1.md` F01, F02 (growth, colours), F06, F08 (moods), F14 (recovery table)
- `docs/BOBO TRD v1.md` §5.2 (recovery), §5.4, §5.5, §10 (`/api/logs`, `/api/moods`, `/api/me`)
- `docs/BOBO Backend Schema v1.1.md` logs, moods, reward_events, quests, transaction rule 3

**Build**

1. `POST /api/logs` with `type`, `value?`, `client_time`, `client_id`: accept `client_time` only if ≤ 2 min in the future and ≤ 72 h old; duplicate `client_id` = no-op; HP recovery with its limits (once per 3 h; chat once a day; exercise once a day; hugs 3 a day); `hp_given = 0` when limited.
2. `POST /api/moods`: 6 moods, intensity 1–5; low check-in (Sad / Stressed / Angry 4–5) starts the 72 h shield; returns `offerHardDayNudge` when low or stressed.
3. Growth points (quest 10, check-in 5, log 2) via **`INSERT … ON CONFLICT DO NOTHING RETURNING` then reward**; colour unlock at 30 / 80 / 150 / 250 / 400 / 600 / 850 (silent).
4. Daily quests created lazily (3, unique per day); `POST /api/quests/:id/complete` checks the matching log exists.
5. `GET /api/me`: runs `settle`, returns profile settings, pet (HP, stars, status, look), warnings, growth, colours, quests, stress state.
6. `PATCH /api/settings` with an **allow-list** only (timezone, quiet hours, reminders, memory mode, music, sound, reduced motion, colour / accessory); `POST /api/daily-prompt/dismiss` (`profiles.daily_prompt_dismissed_on`). Server-only columns (`growth_points`, `stress_checks_*`, `unlocked_accessories`, `is_demo`, `clock_offset_ms`) can never be set here.

**Rules you must not break**

- Never "you skipped" wording; "No meal logged".
- No double rewards under concurrent calls.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] A meal log → HP +20, growth +2; a second meal within 3 h → log saved, HP unchanged.
- [ ] Same `client_id` twice → one log.
- [ ] Future `client_time` → rejected or replaced by server time as specified.
- [ ] Quest complete called 5 times in parallel → one reward.
- [ ] Growth 79 → +2 → colour unlocked once.
- [ ] `PATCH /api/settings` with `growth_points` → 400.
- [ ] Dismissing the daily prompt hides it until tomorrow.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
