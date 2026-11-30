# Prompt 7-A · Pre-launch checks (Phase 6 UI polish is the design teammate's)

**Role:** PM + BE + FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `security-review`, `/ecc:code-review` (command), agents `database-reviewer`, `security-reviewer`, `code-reviewer`

**Read first**

- `docs/BOBO Implementation Plan v1.md` Phase 7
- `docs/BOBO TRD v1.md` §13, §14
- `docs/BOBO PRD v3.1.md` §4 (demo script), §14 (submission checklist)

**Build**

1. Run `/ecc:code-review` on the whole app and the agents `security-reviewer` and `database-reviewer`; fix real findings; list the rest with reasons.
2. Secrets scan: `git grep` for key-like strings; search the built JS bundle for `RUNPOD` and any key; confirm `.env` is not committed.
3. Write or run end-to-end checks of demo script scenes 1–10 on the stage accounts (TRD §14 rows).
4. Measure: screen load on throttled 4G, tap response, AI p95; with AI switched off, every screen still works.
5. Help the PM fill the submission write-up checklist (PRD §14) from the real state of the app.

**Rules you must not break**

- Do not change scope at the last minute.
- Report every failing test honestly.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Every TRD §14 row: pass / fail with evidence.
- [ ] 10 clean demo runs in a row (manual, PM).
- [ ] No key found in the code, the git history head or the bundle.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
