# Prompt 3-A · Chat pipeline, safety checks, backup replies, budget

**Role:** BE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `backend-patterns`, `security-review`, `tdd-workflow`, agent `security-reviewer`

**Read first**

- `docs/BOBO PRD v3.1.md` §10 (decision table, system prompt rules, emote tag), §12
- `docs/BOBO TRD v1.md` §6.2–§6.6
- `docs/BOBO Backend Schema v1.1.md` messages, ai_budget, ai_calls

**Build**

1. `POST /api/chat` exactly as TRD §6.2: rate limit → crisis keywords → budget check → context + RAG → **guard input ∥ chat (4 s)** → emote tag split → post-check → **guard output (2 s)** → decision table. No streaming.
2. Fixed replies (backup by intent, decline, safe reply, safety fallback, slow down) in one reviewed file; backup replies labelled.
3. RAG: 5 knowledge files in `knowledge/`, split at `##`, keyword-overlap top 3 (TRD §6.4). Write the 5 files from PRD §10 content (simple, non-medical).
4. Budget tracker + kill switch at US$18 (TRD §6.6) with the row locked; daily cap; warm-up route (throttled); `ai_calls` timings only.
5. Save every message with `kind`, `emote`, `safety_input`, `safety_output` on every exit path.
6. Day-1 check **V8** (moved here): a human uploads the 5 knowledge files to Santai Knowledge Base (showcase) once they exist.

**Rules you must not break**

- **An unchecked AI reply is never shown.**
- Never medical advice, shaming, or death threats; BOBO feels with, never at.
- Keys on the server only.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] 10/10 risky → safety mode; 0/20 false alarms (`eval/safety.json`).
- [ ] Forced guard timeout / unreadable guard / unsafe output → fixed reply; check `messages.kind`.
- [ ] Unknown emote tag → `none`; the tag is never shown to the user.
- [ ] Budget at 17.99 + one call → AI off → backup replies.
- [ ] 5 "missed logs, sorry" prompts → `calm` / `happy` only.
- [ ] 50 warm chats p95 < 5 s.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
