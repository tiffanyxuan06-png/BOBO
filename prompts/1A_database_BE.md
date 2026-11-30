# Prompt 1-A · Database schema (SQLite, bun:sqlite)

**Role:** BE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `bun-runtime`, `postgres-patterns` (general SQL only), `security-review`, `tdd-workflow`, agent `database-reviewer`

**Read first**

- `docs/BOBO Backend Schema v1.1.md` (all: what changed from v1, tables, §4 API access rules, §6 SQL, transaction rules, test results)
- `server/db.ts` (Santai's `users` and `sessions` tables, `PRAGMA foreign_keys = ON`)

**Build**

1. Save the SQL block from Backend Schema v1.1 §6 **unchanged** as `server/schema.sql`.
2. In `server/db.ts`, after Santai's `CREATE TABLE` block, run it: `db.exec(readFileSync(join(import.meta.dir, "schema.sql"), "utf8"))`. It uses `IF NOT EXISTS`, so it is safe on every start. **Do not change Santai's `users` / `sessions` tables** (G2).
3. Add a small helper in `server/db.ts` for write transactions that HP, rewards and budget code will use: `export const writeTx = <T>(fn: () => T): T => db.transaction(fn).immediate();` (G4, transaction rule 1). No `await` inside `fn`.
4. Write `server/db.test.ts` (`bun test`) that imports the real `server/db.ts` with `DATABASE_URL` pointing to a temp file and checks: every table and the `friend_cards_full` view exist; `PRAGMA foreign_keys` is 1; deleting a user removes their profile and pet (cascade).
5. Ask the `database-reviewer` agent to review `server/schema.sql` and `server/db.ts`; fix real findings that don't break an approved rule, and list the rest.

**Rules you must not break**

- Keep B1–B10, E1–E4 and G1–G10 exactly (Backend Schema v1.1, Change Log 30 Nov).
- Do not loosen any `CHECK`, `UNIQUE` or foreign key. Do not add a second database connection (it would need its own `PRAGMA foreign_keys = ON`).
- No ORM, no migration tool: one `schema.sql` file.
- Never commit `data/` or `bobo.db` (already in `.gitignore`).
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] `node db/schema_test.mjs "docs/BOBO Backend Schema v1.1.md"` → 41/41.
- [ ] `bun test server/db.test.ts` → all pass.
- [ ] `bun run dev` starts with no error, and existing sign-up / sign-in still work.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
