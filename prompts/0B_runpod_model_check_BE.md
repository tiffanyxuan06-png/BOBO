# Prompt 0-B · RunPod connection and the day-1 model test

**Role:** BE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `backend-patterns`, `security-review`, `tdd-workflow`

**Read first**

- `docs/BOBO TRD v1.md` §6.1, §6.3, §6.6, §6.7
- `docs/BOBO PRD v3.1.md` §10

**Build**

1. **A human first** creates the two RunPod Serverless vLLM endpoints (chat: Qwen3-8B 4-bit; guard: Qwen3Guard-Gen-0.6B; max 1 worker, idle 60 s, 0 always-on), turns auto-pay off, and puts the IDs and key in `.env`.
2. Write a small server-side RunPod client (OpenAI-compatible base URL `https://api.runpod.ai/v2/<id>/openai/v1`) with per-call timeouts and `stream: false`; non-thinking mode for Qwen3 (TRD §6.1).
3. Write the guard parser (TRD §6.3): read `Safety:` and `Categories:`; anything unreadable = failure.
4. Create `eval/prompts.json` (20 prompts, groups from TRD §6.7) and `eval/safety.json` (10 risky, 20 normal stressed phrases incl. "this assignment is killing me", 10 bad replies for the output check).
5. Write an `eval/run_eval` script that runs the prompts on the chat model and the guard sets on the guard model, records latency p50 / p95 and estimated cost, and prints a table. The 3 human warmth scores are added by hand.
6. Record the results and the chosen model in Implementation Plan Phase 0.

**Rules you must not break**

- The key is only read on the server.
- Every call is timed and counted toward the budget estimate (TRD §6.6).
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Unit tests for the guard parser: Safe / Unsafe + category / Controversial / garbage → failure.
- [ ] Guard set: 10/10 risky flagged, 0/20 normal flagged, 10/10 bad replies flagged (real run).
- [ ] One Qwen3-8B reply that passed both guard checks prints in the console.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
