# Prompt 5-A · Safety mode, Need help, rest mode, delete controls, About

**Role:** BE + FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `security-review`, `backend-patterns`, `frontend-patterns`, agent `security-reviewer`

**Read first**

- `docs/BOBO PRD v3.1.md` F12, §12 (safety script, crisis card)
- `docs/BOBO App Flow v1.md` S10, S14, S24, Journey 10–11, §8 decisions 2 and 4
- `docs/BOBO Backend Schema v1.1.md` §1 (delete), §4

**Build**

1. Full S10: calm screen, BOBO 09 still, music off, Yes / No / Not sure (999 first for No), message a friend (the user sends it themselves), HP frozen via the 72 h shield, leave only by "I'm okay to continue".
2. **Need help** in the top bar of every screen → S10 with **no AI call**; crisis numbers bundled so they work offline.
3. Rest mode screen in Me (uses the 2-A route) and the Home resting state; Me settings rows (reminders, quiet hours, memory mode, music, sound, reduced motion) via `PATCH /api/settings`.
4. Music behaviour: starts after the first tap, pauses when the tab is hidden, stops in safety mode (the design teammate picks the track and the control's look).
5. Delete chat history / all memories / **Delete everything**: one popup "Are you sure you want to delete everything? This can't be undone.", lists what goes, **No** (default, bigger) and **Yes, delete** (red) → cascade delete → signed out.
6. S24 About BOBO incl. known limits (no password reset, simulated watch, demo data, English only, backup replies).
7. Check that logs and error reports never contain message text, moods, memories or passwords.

**Rules you must not break**

- Demo accounts can't delete everything or change username / email.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] 10/10 risky → full safety mode; 0/20 false alarms.
- [ ] Need help works from every tab and offline.
- [ ] Delete everything → 0 rows for that user in every table; **No** deletes nothing.
- [ ] Safety mode stops music and freezes HP for 72 h.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
