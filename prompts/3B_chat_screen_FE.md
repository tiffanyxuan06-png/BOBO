# Prompt 3-B · Chat screen and basic crisis card

**Role:** FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `frontend-patterns`, `tdd-workflow`

**Read first**

- `docs/BOBO App Flow v1.md` S8, Journey 4, S10
- `docs/BOBO PRD v3.1.md` F04, F12, crisis card table

**Build**

1. S8 Chat: BOBO's replies with BOBO's face from the emote tag (feeling face ~1.5 s, then comfort face), user messages, typing dots, quick replies, "backup reply" label + Retry, warm-up call on open.
2. Show the crisis card built in 2-C whenever the server returns safety mode; Phase 5 completes safety mode.
3. 30-minute continuous chat → gentle break suggestion.

**Rules you must not break**

- The chat header always says BOBO is an AI, not a therapist.
- Message text kept if sending fails.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] A safety-mode response shows the crisis card with working `tel:` links.
- [ ] Backup replies show the label and Retry.
- [ ] Long replies and long user messages don't break the layout at 360 px.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
