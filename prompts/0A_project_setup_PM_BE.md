# Prompt 0-A · Project set-up and day-1 checks

**Role:** PM + BE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `backend-patterns`, `security-review`

**Read first**

- `docs/BOBO TRD v1.md` §0, §1 (V1–V14 and the 30 Nov results), §3 (configuration)
- `docs/BOBO Implementation Plan v1.md` Phase 0

**Build**

1. Read the Santai-generated codebase and **check the Stack section of `CLAUDE.md` and `AGENTS.md`** (already filled in on 30 Nov: Bun, plain JS, SQLite, Santai sign-in, `bun test`). Correct it only if the code says otherwise, and tell me.
2. Create the folders from Implementation Plan Phase 0 if missing (`docs/`, `assets/emotes/`, `db/`). Keep the existing app structure.
3. Add `.env.example` (copy the one in this handoff). `.gitignore` already has `.env`, `.env.*` and `!.env.example` (added 30 Nov); add `seed/demo.local.json`.
4. Use Bun's built-in `bun test` (no extra test package). Add a `"test": "bun test"` script to `package.json`.
5. Add `GET /api/health` returning `{ ok: true, time }`.
6. Investigate day-1 checks **V4–V6** (V1–V3 are done) in the codebase / Santai docs and write the answers into the table at the bottom of Phase 0 in the Implementation Plan. For each "no", name the fallback from TRD §1.
7. Do **not** create RunPod endpoints or type any key: those are done by a human in the RunPod and Santai dashboards.

**Rules you must not break**

- No secrets in code or git.
- No new framework.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] `GET /api/health` returns 200 (automated test).
- [ ] A secrets scan (`git grep` for key-like strings) finds nothing.
- [ ] The app starts with the documented run command.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
