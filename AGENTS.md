# BOBO: instructions for AI coding agents

Read this file before every task. It is also saved as `AGENTS.md` (same text) for Copilot / Codex.

## What BOBO is

A mobile-first web app (built and published on **Santai**) where a pixel-art hamster called BOBO lives or dies by how you care for yourself. Santai Hackathon #1: build Mon 30 Nov – Tue 8 Dec 2026, submit by Wed 9 Dec, 10:00 AM MYT (team target; the hard deadline is 12:59 PM MYT).

## Documents (source of truth, in this order)

| Need | Read |
| --- | --- |
| What and why, every feature and rule | `docs/BOBO PRD v3.3.md` (v3.1 kept for history) |
| How: engines, AI pipeline, API routes, tests (§14) | `docs/BOBO TRD v1.md` |
| Every screen, button, journey, empty / error state | `docs/BOBO App Flow v1.md` |
| Tables, keys, access rules, starter SQL, transaction rules | `docs/BOBO Backend Schema v1.1.md` (SQLite) |
| Phases, tasks, tests, approval gates | `docs/BOBO Implementation Plan v1.md` |
| Product summary | `docs/PRODUCT.md` |
| Coding prompts, one per task | `prompts/` |

If two documents disagree: PRD > Backend Schema (for data) > TRD > App Flow. **Never resolve a disagreement by guessing: stop and ask.**

## Stack (fill in during prompt 0-A)

- Framework / language: **Bun** + TypeScript on the server (`index.ts`, `server/`); **plain HTML / CSS / JavaScript** in `public/` (own router `public/js/routes.js`, helpers `public/js/dom.js`, API calls `public/js/api.js`, screens in `public/js/views/`). **No React, no build step.**
- Database: **SQLite** via `bun:sqlite` (`server/db.ts`, one connection, `PRAGMA foreign_keys = ON`). File `data/bobo.db` locally, `DATABASE_URL` in deployment (kept across redeploys). No row-level security: every access rule is enforced in the API (Backend Schema v1.1 §4)
- Sign-in: **Santai's** routes (`server/auth.ts`, `server/api.ts`), hashed session tokens, cookie `bobo_session`. Since 7 Dec **Supabase Auth checks passwords and runs Google sign-in and password reset** (`server/supabase.ts`, server only; all data stays in SQLite). Old accounts and the demo stage copies keep argon2id (TRD §9.1)
- Test runner: **`bun test`** (built in); schema check: `node db/schema_test.mjs "docs/BOBO Backend Schema v1.1.md"`
- Commands: install Bun (https://bun.sh), then run app `bun run dev` (http://localhost:3000), run tests `bun test`, lint: none set up
- Skills for this stack: also read ECC `bun-runtime`. `postgres-patterns` applies only for general SQL and indexing ideas; SQLite rules come from Backend Schema v1.1

Follow the existing codebase's framework, folders and conventions. **Do not add a new framework.** Add a dependency only if the task needs it and nothing installed does the job.

## Rules that must never break

1. **Scope is fixed.** Build only what the prompt and the docs say. P1 items only after the Phase 4 gate. Never add friend invite links / QR, streak pressure (visible streak counters, penalties, guilt), push notifications, payments. The only login-based reward allowed is the silent 14-day colour unlock (PRD v3.3 C4 / C16). Google sign-in and password reset / change are allowed, through Supabase on the server only (team decision 7 Dec 2026).
2. **Check AI text before showing it.** Crisis messages (keyword safety net, or a YES from the risk check) always get safety mode with the help card. A keyword hit's first reply is the fixed script; after that only care-mode AI replies that passed `checkCareReply`, else the fixed comfort line (team decision 3 Dec, pending review). Every AI reply passes the local post-check (`checkReply`), or a fixed reply is shown. Qwen3Guard is not used (team decision 3 Dec 2026). No token streaming (TRD §6).
3. **US$20 AI budget.** RunPod only; the app's kill switch turns AI off at US$18; no other paid APIs.
4. **Secrets stay on the server.** Never put keys in code, the browser bundle, logs or docs. Use `.env` (git-ignored); `.env.example` has names only.
5. **Privacy (PDPA).** Users read and change only their own rows; friends see only `friend_cards_full`; no one, including admins, reads others' chats, moods, memories or logs. Logs never contain message text, moods, memories or passwords.
6. **The browser never talks to the database.** All writes go through server API routes (Backend Schema §4, E1).
7. **HP and rewards are transactional.** Every HP change runs in one `BEGIN IMMEDIATE` transaction; give rewards only when the `reward_events` insert returned a row (Backend Schema transaction rules).
8. **Time comes from `now(user)`** (TRD §5.1). Nothing depends on cron.
9. **Demo is labelled and isolated.** Demo routes check `is_demo` on the server; the tutorial never writes to the server.
10. **BOBO feels with, never at** (PRD D23): no guilt or shaming words anywhere; low HP looks tired, never sad.
11. **UI styling belongs to the design teammate.** Build working, accessible, unstyled screens: semantic HTML, every state (loading, empty, error, disabled), labels, 44 px targets. Use only the CSS variables in the shared tokens file (prompt 1-C); never hard-code colours or fonts.

## How to work

- Do **one prompt at a time**. Finish it, run its tests, report, then **stop**. A human approves before the next prompt.
- Write tests first where the prompt says so (`tdd-workflow`). Use a fake clock for anything about time.
- Keep changes small and in the existing structure. No "for later" code.
- When something in the docs is unclear or seems wrong, **stop and ask**; do not invent a rule.
- End every task with the report in the format below.

### Report format (end of every task)

```
## Done: <prompt id>
Files changed: …
What was built: …
Tests: <command> → <result> (list each test and pass/fail)
Docs rules checked: …
Open questions / risks: …
Skills discovered: …
Skills actually used: …
How each skill influenced the work: …
```

## Mandatory skills usage policy

All AI coding agents MUST use relevant installed skills before performing implementation work.

1. **Discover first:** before starting each task, inspect the available skills and identify relevant ones.
2. **Read the instructions:** read the complete `SKILL.md` and any relevant bundled reference files before writing code.
3. **ECC is mandatory:** use the appropriate Everything Claude Code (ECC) skills and agents whenever relevant, especially:
   - `postgres-patterns` (skill): database schema, SQL, migrations and PostgreSQL.
   - `security-review` (skill): authentication, authorization, RLS, secrets and security-sensitive code.
   - `backend-patterns` (skill): API architecture and backend implementation.
   - `frontend-patterns` (skill): frontend architecture and components.
   - `tdd-workflow` (skill): test-first development and regression testing.
   - `code-review`: reviewing completed implementation. In ECC this is the **`/ecc:code-review` command** (backed by the `code-reviewer` agent), not a skill folder.
   - Agents worth calling: `database-reviewer` (SQL), `security-reviewer` (auth, secrets), `code-reviewer` (finished work).
4. **Task-specific skills:** also use relevant skills from other installed packages when they give better guidance.
5. **No pretending:** never claim a skill was used unless its instructions were actually read and applied.
6. **Unavailable skills:** if a required skill is missing or inaccessible, stop and report it. Do not silently pretend to have used it.
7. **Report usage:** at the end of every task, list:
   - skills discovered;
   - skills actually used;
   - how each skill influenced the implementation;
   - tests performed and their results.

**Priority rule:** project requirements, approved PRD / TRD decisions and security constraints take precedence over generic skill recommendations. Skills must not silently override approved BOBO decisions.

**No implementation before skill review.**
