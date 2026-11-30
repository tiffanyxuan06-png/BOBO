# Prompt 00 · Master set-up (run once per person, no coding)

**Role:** All · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** (discover only) list every installed skill; read the ECC ones named in CLAUDE.md

**Read first**

- `CLAUDE.md` (all)
- `docs/PRODUCT.md`
- `docs/BOBO PRD v3.1.md` §0–§1 (summary and decisions log)
- `docs/BOBO Implementation Plan v1.md` (how this plan works)

**Build**

1. Do **not** write code in this prompt.
2. Read the documents above and the codebase as it is now.
3. Write back, in under 20 lines: what BOBO is, the 3 pillars, the 11 rules in CLAUDE.md in your own words, and which phase we are in.
4. List every skill you can see, and confirm these ECC items exist: `postgres-patterns`, `security-review`, `backend-patterns`, `frontend-patterns`, `tdd-workflow`, `bun-runtime` (skills) and `/ecc:code-review`, `database-reviewer`, `security-reviewer`, `code-reviewer` (command / agents). Report anything missing.
5. List anything in the docs that looks contradictory or unclear. Do not fix it; just list it.

**Rules you must not break**

- Nothing is created or changed.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Your summary matches the PRD (a human checks it).
- [ ] The skills list is complete and honest.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
