# Prompt C0 · Chat timeouts back to the PRD numbers (risk 3 s, chat 4 s)

**Role:** BE · **Decision:** yj, 3 Dec 2026: "换代码", meaning change the code to match the PRD, not the PRD to match the code.

> Paste this whole prompt into Claude Code in VS Code. One prompt at a time. Do this after D0 and before C1.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review, then read the `SKILL.md` of each skill named below **before** coding. If one is missing, stop and tell me.
3. Read the sections under **Read first**.
4. `git pull` to the latest `main`. This prompt was written against `fbd1365`, where `server/chat.ts` has `export const TIMEOUTS = { risk: 20_000, chat: 20_000, care: 15_000 };`. If that line changed, stop and tell me.
5. Check that D0 is done: the PRD care-mode note (line ~20) should now say `Timeouts: risk 3 s, chat 4 s, care 15 s`. If it still says 20 s, stop and tell me (run D0 first).
6. Tell me your plan in a few lines, then write or update the tests first, then change the code.

**Skills to read first:** `tdd-workflow`, `backend-patterns`, `security-review`.

**Read first**

- `docs/BOBO PRD v3.3.md` line ~18 (3 Dec team decision: "risk check (chat endpoint, 3 s) in parallel with the chat call (4 s)"), line ~20 (care-mode note), F04 "Done when: replies in under 5 s for 95% of messages", NFR01
- `docs/BOBO TRD v1.md` line ~196–198 (same notes), §6.2, §13
- `server/chat.ts` (`TIMEOUTS`, `decide`, `comfort`, `warmup`, the header comment), `public/js/chat_rules.js` (`WAKE_TRIES`, `WAKE_WAIT_MS`), `public/js/views/chat.js` (waking loop), `server/chat.test.ts`, `server/memories.test.ts`

**The numbers**

| Call | Now (fbd1365) | New | Source |
| --- | --- | --- | --- |
| Risk check (`TIMEOUTS.risk`) | 20 000 ms | **3 000 ms** | PRD / TRD 3 Dec note |
| Chat reply (`TIMEOUTS.chat`) | 20 000 ms | **4 000 ms** | PRD / TRD 3 Dec note; keeps end-to-end under the F04 5 s target |
| Care reply (`TIMEOUTS.care`) | 15 000 ms | 15 000 ms (unchanged) | Care mode is rare; a full reply matters more than speed |
| Warm-up call | 180 000 ms | unchanged | It only wakes the worker |

**Checked against the code (3 Dec, fbd1365)**

- `server/chat.test.ts` (line ~36) and `server/memories.test.ts` (line ~38) run `Object.assign(TIMEOUTS, { risk: 150, chat: 250, care: 250 })` in `beforeEach` and never put the values back. A new test that reads `TIMEOUTS` would therefore see the shortened test values, depending on file order. So, as below, test a frozen default instead.
- The comment above `TIMEOUTS` says "risk matches chat: a shorter one could miss a crisis". That reasoning is replaced by the 3 Dec decision: update the comment (see the trade-off below).
- The header comment of `server/chat.ts` says `risk check ∥ chat (20 s)`: update it to 3 s / 4 s.

**Build**

1. `server/chat.ts`:
   - add `export const DEFAULT_TIMEOUTS = Object.freeze({ risk: 3_000, chat: 4_000, care: 15_000 });`
   - change `TIMEOUTS` to `export const TIMEOUTS = { ...DEFAULT_TIMEOUTS };` (still mutable, because the tests shorten it);
   - update the comments that say 20 s.
2. Keep the existing behaviour, now with the shorter numbers:
   - chat call times out and it is not the last try → `kind: "waking"`, nothing saved; the app sends the same text again (`WAKE_TRIES` 8, `WAKE_WAIT_MS` 5 s, so about 70 s in total before a labelled backup reply);
   - risk check times out or errors → it does not block the reply (PRD 3 Dec note), and the message is saved with `safety_input` = `risk:timeout`;
   - the safety net still runs first on every message, so clear crisis words never depend on the risk check.
3. Do **not** change `WAKE_TRIES` or `WAKE_WAIT_MS` here. The RunPod teammate measures the real cold-start time in C3; if it is longer than about 70 s, a later small change raises `WAKE_TRIES`.
4. No API, database or frontend change. No docs change (D0 did it).

**Rules you must not break**

- The safety order is unchanged: safety net → rate limit → risk check ∥ chat → care mode on YES → post-check.
- An unchecked AI reply is never shown.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (update first, run them, show the output)**

- [ ] A test expecting `DEFAULT_TIMEOUTS` to equal `{ risk: 3000, chat: 4000, care: 15000 }` and to be frozen.
- [ ] A test that a fresh import's `TIMEOUTS` starts equal to `DEFAULT_TIMEOUTS`. If that can't be made reliable, because other files change `TIMEOUTS` first, add an `afterEach` that restores `Object.assign(TIMEOUTS, DEFAULT_TIMEOUTS)` in `server/chat.test.ts` and `server/memories.test.ts`, and explain in the report.
- [ ] Existing `server/chat.test.ts` cases still pass: chat timeout → waking, last try → labelled backup; risk timeout → reply still shown, `safety_input` records `risk:timeout`; risk YES → care mode.
- [ ] `server/memories.test.ts`, `test/chat_screen.test.ts` green; `bun test` all green.

**Report also:** name the safety trade-off in your report. With a 3 s risk check, a slow risk call means that message is shown with only the safety net and the post-check. C3 measures how often that happens (risk-timeout rate); the team decides if it is acceptable.

End with the report format from `CLAUDE.md`.
