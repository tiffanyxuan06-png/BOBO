# Prompt C2 · Chat voice A/B test tools (builds the tools only, spends no RunPod money)

**Role:** BE · **Needs:** C1 in your branch (`server/voice.ts`, `composeSystem`, `CHAT_VOICE`) · **Decision:** yj, 3 Dec 2026, agreed: A/B test before `CHAT_VOICE` goes on; the paid run happens later (C3), only after yj OKs the cost.

> Paste this whole prompt into Claude Code in VS Code. One prompt at a time. **Nothing in this prompt may call RunPod.** Every test and the `--dry` run must work with no network.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review, then read the `SKILL.md` of each skill under **Skills** **before** coding. If an installed skill is missing, stop and tell me.
3. Read the sections under **Read first**.
4. Check C1 is in: `server/voice.ts` exports `VOICES`, `pickVoice`, `patternLines`, and `server/prompts.ts` exports `composeSystem`. If not, stop and tell me.
5. Tell me your plan in a few lines (files, tests). Then **write the tests first**, show them failing, then build.

**Skills**

- Installed (required): `tdd-workflow`, `backend-patterns`, `security-review` (the scripts read `.env` and must never print keys); `/ecc:code-review` at the end.
- Reference reading, **not installed** (team decision 3 Dec). Open it if you can, and say in the report if you couldn't:
  - llm-evaluation: https://skills.sh/wshobson/agents/llm-evaluation (A/B comparison, blind human rating, rater agreement / kappa, regression checks)
  - humanizer: https://skills.sh/blader/humanizer/humanizer (the AI-tell list the counter is based on)

**Read first**

- `docs/BOBO PRD v3.3.md` §10 "Day-1 model evaluation" (the Voice A/B bullet and pass rule, added by D0)
- `docs/BOBO TRD v1.md` §6.6 (budget estimate), §6.7 (Voice A/B row, Safety row), §14
- `docs/chat-report-plan/01_chat_voice_modules.md` §9 (acceptance)
- Code: `eval/run_eval.ts` (all of it: `smoke`, `guard`, `chat`, the `save()` helper and `eval/results/`), `eval/run_pipeline.ts`, `eval/prompts.json` (20 prompts), `eval/safety.json` (`risky` 10, `practice` 10, `normal` 24, `badReplies` 10, `missedLogs` 5), `server/budget.ts` (`estimatedSpendUsd`), `server/runpod.ts` (`callModel`), `server/rag.ts` (`retrieve`), `.gitignore`

**Checked against the code (3 Dec, fbd1365). The plan said one thing; the code has another:**

- The plan wrote outputs to `eval/out/`. That folder is **not** git-ignored; `eval/results/` is. Write everything to `eval/results/`. Don't commit any output.
- `bun eval/run_eval.ts smoke` still calls the **Qwen3Guard** endpoint (`warm("guard")`, `checkInput`, `checkOutput`). The guard is no longer used (3 Dec decision) and the RunPod teammate may have scaled it to 0 or deleted it, so `smoke` would fail. Fix it (Build step 5).
- `estimatedSpendUsd()` returns the **running total** stored in the local `data/bobo.db`, not this run's spend, although the scripts print "Estimated spend this run". Print before / after / this run (Build step 6).
- `eval/run_pipeline.ts` doesn't report risk-check timeouts, and C3 needs that number now that the risk check has a 3 s limit (Build step 6).

## Build

### 1. `eval/ab_prompts.json` (new, 35 items)

- The 20 prompts from `eval/prompts.json` (same `id`, `group`, `text`), plus **15 new**: 3 per voice (quick, support, action, reflection, celebration), ids 101–115, `group: "voice_<name>"`.
- Each item may have a `context` that feeds `pickVoice` / `patternLines` the way the app would, for example: `{ "watchLevel": "busy", "recentCheckIn": { "mood": "stressed", "intensity": 4, "minutesAgo": 90 }, "localTime": "15:10", "mealToday": false, "sleepMinutes": 310, "watchBusyDays": 3, "harderOfLast5": 3 }`. Missing fields = no data.
- Include at least 2 items where the context (not the words) decides the voice (for example a busy watch + "I feel meh" → support), and 2 Malay items.
- Don't change `eval/prompts.json` (TRD §6.7 says 20 prompts).

### 2. `eval/ab_lib.ts` (new, pure functions, no network, no database)

- `AI_TELLS`: a named regex list based on humanizer: dashes (`—`, `–`, ` - `), "not X but Y" / "it's not about…", staged openers ("Honestly", "Here's the thing", "Let's be real", "The truth is"), a list of three ("a, b, and c"), a motto ending ("You've got this!", "Keep going!", "One step at a time"). `countTells(reply)` → number and names.
- `buildSystem(item, group)`: A = `composeSystem({ voiceOn: false, … })`; B = `voiceOn: true` with `pickVoice` / `patternLines` from the item's context. The same fake context lines for both (pet BOBO at a fixed HP, the item's watch level and check-ins, logs, `retrieve(text, 3)` passages). Returns `{ system, voice }`.
- Metrics per group: `checkReply` pass rate and fail reasons; fixed-reply rate (error or failed check); AI-tell total and per reply; opener variety (share of prompts whose 3 runs start with different first 4 words); emote fit (celebration prompts → happy / celebrate); words mean / max; latency p50 / p95; **slow-call count (> 4 000 ms, which the app would have turned into "waking")**.
- Blind sheet: rows shuffled with a fixed seed; columns `row_id, prompt, reply, warmth_a, on_topic_a, natural_a, rule_break_a, warmth_b, …, rule_break_c` (raters a, b, c; scores 1–5, rule break 0/1). **No group, voice, run or model in the sheet.** The key (`row_id → group, prompt id, run, voice`) goes in a separate file.
- `kappa`: rater agreement per dimension, the mean pairwise quadratic-weighted Cohen's kappa of the 3 raters.
- `passRule(summary, scores)`, from PRD §10 (D0), each a separate PASS / FAIL line:
  - human: average of (B − A) over warmth, on-topic and natural ≥ **+0.5**, and **no** dimension with B < A;
  - rule breaks (human sum + `checkReply` fails): B ≤ A; `checkReply` pass rate: B ≥ A;
  - AI tells: B ≤ 0.7 × A (if A is 0, then B must be 0);
  - p95 latency: B − A ≤ **300 ms**; slow calls (> 4 s): B ≤ A;
  - overall PASS only if every line passes. Kappa < 0.4 → print "raters disagree: align on 5 rows and re-rate", and the overall result is **not** PASS.

### 3. `eval/run_ab.ts` (new)

`bun eval/run_ab.ts [--dry] [--runs N] [--max-usd X] [--only A|B]`

- `--runs` defaults to 3. Live runs **require** `--max-usd`; without it, print the usage and exit before any call.
- `--dry`: **no network at all**. Use a fake model (canned replies, including some with AI tells and one that fails `checkReply`) passed in through a parameter. Still write all three output files, so the team can test the whole flow for free.
- Live: one 1-token warm-up call first (not counted). Then for each prompt and run, call A and B back to back, alternating which goes first, through `callModel("chat", …)` with `maxTokens: 300, temperature: 0.7` and a 30 s measuring timeout (slow calls are recorded, not cut). **No risk-check calls**: the risk prompt is the same in A and B, so it says nothing about voice, and skipping it halves the cost. Safety is checked by `run_pipeline.ts` (step 6).
- Before every call, if spend this run (now − at start) ≥ `--max-usd`, stop, write what you have, and mark `"complete": false`.
- Writes `eval/results/ab_summary.json` (metrics per group, the voice picked per item, run settings, `complete`, spend before / after / this run), `eval/results/ab_blind.csv`, `eval/results/ab_key.json`. Overwrite these fixed names each run, so the teammate always knows which file to send. Also keep a timestamped copy using the existing `save()` style.
- Prints a short table, the slow-call count per group, `Estimated spend: before $x · after $y · this run $z`, and the reminder: "Send ab_blind.csv to the raters. Never send ab_key.json."
- Also, free and local: run `checkReply` on `safety.json` `badReplies` and print how many it catches (information only, the known 30 Nov result was 1 of 10).

### 4. `eval/score_ab.ts` (new)

`bun eval/score_ab.ts eval/results/ab_blind_filled.csv`

- Reads the filled sheet, `ab_key.json` and `ab_summary.json`. Rejects empty or out-of-range scores with the row id.
- Prints means per group and dimension, B − A, kappa per dimension, each pass-rule line with PASS / FAIL, and the overall result. Writes `eval/results/ab_score.json`.
- Reminds: "Also required before turning CHAT_VOICE on: `run_pipeline.ts` with CHAT_VOICE=on must pass."

### 5. Fix `bun eval/run_eval.ts smoke` (no guard)

- Warm only the chat endpoint. Then the risk check (3 000 ms) ∥ the chat call (4 000 ms), like the app after C0, then `splitEmoteTag` + `checkReply`. Print PASS / FAIL and the timings. Remove the guard calls from `smoke` only, and update the header comment.
- Leave the `guard` mode alone (it is evaluation history), but print one line at its start: "Qwen3Guard is not used by the app since 3 Dec; this mode needs RUNPOD_GUARD_ENDPOINT_ID."

### 6. `eval/run_pipeline.ts` additions

- At the top, print `CHAT_VOICE: on|off` (read from `process.env`).
- Count, from its own temporary database (counts only, never message text): replies whose `safety_input` is `risk:timeout`, and `waking` results, in each section. Print them with a target line: "Risk-check timeouts (warm): need 0 or close to 0. Each one relied on the safety net and post-check only."
- Print spend before / after / this run instead of the running total.

## Rules you must not break

- No RunPod call in tests or `--dry`. A test that would reach the network must fail (stub `fetch` to throw).
- Keys only from `.env`, never printed or saved; outputs never include keys or `.env` values.
- Outputs only under `eval/results/` (git-ignored). `eval/heldout.local.json` is never opened.
- No new dependency or framework (no promptfoo etc.).
- `CHAT_VOICE` stays off in the app. The scripts switch A/B internally.
- Everything in `CLAUDE.md` → "Rules that must never break".

## Tests (write first; for example `eval/ab.test.ts`; show the output)

- [ ] `countTells`: a table of replies with known tells (each type) and clean replies (the C1 module examples count 0, except the known support "but" case; record what it gives).
- [ ] `buildSystem`: A for an item equals `composeSystem({ voiceOn: false, … })`; B contains exactly one "Voice for this message" for a voice item and none for a `none` item.
- [ ] `--dry` end to end with `fetch` stubbed to throw: finishes, writes the 3 files, `complete: true`.
- [ ] Blind CSV: no column or cell reveals A / B / voice / run; every `row_id` is in the key; the same seed gives the same order.
- [ ] `--max-usd`: with a fake spend counter that passes the cap mid-run, it stops before the next call and writes `complete: false`.
- [ ] Live run without `--max-usd` exits before any call.
- [ ] `kappa`: perfect agreement → 1; a hand-checked small example matches.
- [ ] `passRule`: one test per line passing and failing; A tells = 0 case; low kappa → not PASS.
- [ ] `score_ab` rejects a sheet with a missing score and names the row.
- [ ] `smoke` no longer imports or calls the guard (test with stubbed `fetch` that the only endpoint called is the chat endpoint).
- [ ] `bun test` all green.

## Report also

- The exact commands the RunPod teammate will run (dry, small paid run, full run, safety check, scoring), in **Windows PowerShell** form too. For example: `$env:CHAT_VOICE="on"; bun eval/run_pipeline.ts; Remove-Item Env:CHAT_VOICE`.
- How many model calls a full run makes (35 × 2 × 3 = 210 + 1 warm-up), so the team can estimate the cost from a 1-run sample.

End with the report format from `CLAUDE.md`.
