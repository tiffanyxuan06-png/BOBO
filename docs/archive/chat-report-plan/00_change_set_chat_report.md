# 00 Change set: Chat voice modules & My 7-day report

> 写法:每条 = 文档 / 位置 / 旧文字 / 新文字。**叠加式**,不要整份覆盖文档(Body 线程也在改 PRD/TRD/App Flow)。
> 基于 repo main `fbd1365` 的 `docs/BOBO PRD v3.3.md`、`docs/BOBO TRD v1.md`、`docs/BOBO App Flow v1.md`。
> 也适用于 Body 线程的 PRD v3.4 / TRD v1.1 草稿,但那两份是在队友 3 Dec 加 Qwen3Guard 说明**之前**复制的:先补上那两段 3 Dec 说明,再套本改动集。
> 文档正文是英文,所以新文字也是英文。

## A. PRD v3.3

### A1. §5 feature table, F04 row (line ~233)
- **Old:** `| F04 | AI chat companion | 1 | P0 | Qwen3-8B + RAG + memory, Qwen3Guard input and output checks, backup reply |`
- **New:** `| F04 | AI chat companion | 1 | P0 | Qwen3-8B + RAG + memory, safety net + risk check, care mode, local post-check, voice modules (rule-picked), backup reply |`

### A2. §5 feature table, F05 row (line ~234)
- **Old:** `| F05 | Personal insight | 1 | P1 | One "I noticed" card with dates |`
- **New:** `| F05 | Personal insight → My 7-day report | 1 | P0 (built 3 Dec) | Rules-only weekly report from Body: headline, week strip, what showed up together, happier / harder check-ins |`

### A3. F04 detail (line ~324), first bullet
- **Old:** `- Text chat + quick replies. Tone adapts: quick, support, action, reflection, celebration.`
- **New:** `- Text chat + quick replies. Tone adapts: quick, support, action, reflection, celebration. The server picks at most one voice module per message by rules (no extra AI call), behind the CHAT_VOICE setting; care mode and safety mode never use a module. Up to 2 pattern lines counted by the app may be added to the context.`

### A4. Timeouts — **yj decided 3 Dec: change the code, keep the PRD numbers** (prompt C0)
- F04 "Done when: replies in under 5 s for 95% of messages" **stays**. Code changes to risk check **3 s**, chat **4 s** (care stays 15 s).
- PRD care-mode note (line ~20) and TRD note (line ~198): **Old:** `Timeouts: risk 20 s, chat 20 s, care 15 s.` **New:** `Timeouts: risk 3 s, chat 4 s, care 15 s (team decision 3 Dec: code follows the PRD).`
- Add after that: `A chat call over 4 s (cold start) shows "BOBO is waking up…" and the app resends every 5 s, up to 8 tries (about 70 s), then a backup reply. A risk check over 3 s does not block the reply; that message relies on the safety net and the post-check.`

### A5. F05 detail (lines ~331–334)
- **Old:** the two bullets ("One weekly "I noticed" card…", "Shows dates and data used; needs 5+ days…")
- **New:**
  - `- "My 7-day report", opened from Body (/body/report). Rules only, no AI text (team decision 3 Dec 2026). Chats are never read.`
  - `- Order: a one-line headline (the strongest thing that showed up together, else the week's counts) → a 7-day strip of happier / harder check-ins with a table view → what showed up together → happier times → harder times → what this is based on.`
  - `- Patterns need check-ins on 5+ different days; otherwise "Patterns show up after check-ins on 5 different days." Facts only: it never says why, never prescribes, never diagnoses; "Things that show up together are not always the reason." Missing data is left out, never shown as 0.`

### A6. §10 "How one reply is made" (lines ~657–685)
Replace steps 2–8 and the decision table with the 3 Dec pipeline, so the body matches the top note (line 18):
```
1. Safety net (keywords) on every message. A hit → safety mode with the fixed line and the open help card; no AI reply.
2. Rate limit and budget check (kill switch, daily cap).
3. Context: pet name, HP and state, current stress level, last 3 check-ins, today's logs, active reminder, top 3 saved memories, top 3 knowledge passages. With CHAT_VOICE on: up to 2 pattern lines counted by the app, and at most one voice module picked by rules (quick, support, action, reflection, celebration).
4. In parallel: the risk check (chat endpoint, YES / NO, 3 s) and the chat call (4 s, 300 tokens, no streaming).
5. Risk YES → care mode: a comforting reply from the care prompt (no voice module) that must pass checkCareReply, else the fixed comfort line; folded help card.
6. Emote tag split (fixed list; unknown → none).
7. Local post-check (checkReply): medical words and doses, shaming, death pressure, real-world offers, ≤ 60 words. Fail → fixed safe reply.
8. Chat over 4 s → "BOBO is waking up…" and the app resends every 5 s (up to 8 tries), then a labelled backup reply. Risk check over 3 s → does not block the reply. AI off or no credit → backup reply.
9. Memory suggestion card for meaningful moments.
```
| Situation | Shown |
| --- | --- |
| Safety net hit | Safety mode, fixed line, open help card |
| Risk YES | Care mode reply (checked) or fixed comfort line |
| Reply ready, passes checkReply | The AI reply |
| Reply ready, fails checkReply | Fixed safe reply |
| Chat timed out | "Waking up" retry, then backup reply |
| AI off / no credit / failed | Labelled backup reply |

Tests line: `normal, borderline, high-risk, chat timeout, risk-check timeout, bad-reply and voice on/off cases; an unchecked reply can never be shown.`

### A7. §10 "Day-1 model evaluation" — add a bullet
- **New:** `- Voice A/B (3 Dec plan): 35 prompts × A (CHAT_VOICE off) and B (on) × 3 runs; 3 teammates rate warmth, on-topic and natural blind; turn CHAT_VOICE on only if B is +0.5 or more on average with no dimension down, rule breaks B ≤ A, AI-tell count −30%, p95 +≤ 300 ms, and the safety pipeline eval still passes.`
- Also replace the Qwen3Guard bullet with: `- Safety: safety net + risk check must give 10/10 risky and 0 false alarms on eval/safety.json.`

### A8. §10 "System prompt rules" — add two bullets
- `- Sound like a friend texting: no dashes, no "not X but Y", no staged openers ("Honestly?", "Here's the thing"), no lists of three, no one-line motto at the end (only with CHAT_VOICE on).`
- `- Pattern lines and the voice module come from the app. Mention a pattern only if it fits what the user said, never as a judgement, never with other numbers.`

### A9. §10 model table (line ~651)
- **Old:** Safety classifier row (Qwen3Guard-Gen-0.6B …)
- **New:** `| Risk check | Qwen3-8B (same chat endpoint), YES / NO, temperature 0 | RunPod Serverless (chat endpoint) |`

## B. TRD v1

### B1. §3 Configuration — add a row; mark guard rows
- **New row:** `| CHAT_VOICE | off | on = add the rule-picked voice module and pattern lines to the chat prompt (PRD F04). Turn on only after the A/B eval passes |`
- `RUNPOD_GUARD_ENDPOINT_ID`, `GUARD_MODEL`, `PRICE_GUARD_PER_S`: add "(not used since 3 Dec 2026)" to the purpose column. Do not delete until the code removes them.
- `.env.example`: add `CHAT_VOICE=off`.

### B2. §6.2 `POST /api/chat` flow — replace the code sketch
```ts
async function chat(user, text) {
  settle(user, pet);
  if (safetyNetHit(text)) return startSafetyMode(user);              // fixed line, open help card, no AI
  if (!rateLimitOk(user)) return fixed('slow_down');
  if (!budget.aiAvailable()) return backup(text);
  const data = loadContext(user, text);                               // pet, stress, 3 check-ins, logs, reminder, memories, passages
  const voice = CHAT_VOICE ? pickVoice(text, data) : 'none';          // rules only (server/voice.ts)
  const patterns = CHAT_VOICE ? patternLines(data) : [];              // ≤ 2 lines, now(user) + time zone
  const system = composeSystem({ petName, contextLines: data.lines, voice, patterns, voiceOn: CHAT_VOICE });
  const [risk, draft] = await Promise.all([riskCheck(text, 3_000), llm.reply(system, last10(user), text, 4_000)]);
  if (risk === 'YES') return careMode(user, text);                    // comfortPrompt, checkCareReply, else FIXED.comfort; 15 s
  if (draft.timedOut) return { kind: 'waking' };                      // the app retries up to 8 times, then backup
  if (!draft.ok) return backup(text);
  const { text: raw, emote } = splitEmoteTag(draft.value);
  const reply = checkReply(raw);
  if (!reply) return fixed('safe_reply');
  save(user, reply, 'ai'); giveHp(user, 'chat');
  return { reply, kind: 'ai', emote, memorySuggestion: maybeSuggestMemory(text, reply) };
}
```
- Bullets: replace `decline` / `safety_fallback` with "retired 3 Dec (old rows keep their kind)". Ask BOBO uses the same flow **without** a voice module.

### B3. §6.3 "Guard calls and parsing"
- Rename to **§6.3 Safety net, risk check and care mode**. Delete the "Input check", "Output check", "Parse", "Self-harm" guard bullets. Keep the safety-net bullet but change "before the guard" → "before the risk check" and delete "The guard stays…". Risk-check bullet: "runs in parallel with the chat call; a risk-check error, timeout or unreadable answer does not block the reply". Keep the output-filter bullet.

### B4. §6.5 Prompts — add
- `- **Voice modules** (server/voice.ts, CHAT_VOICE on): five English modules (quick, support, action, reflection, celebration), each ≤ 700 characters with two User/BOBO examples that pass checkReply. pickVoice order: celebration words → support (stress/sad words, a recent hard check-in at 4–5, or busy/high watch plus feeling words) → action (food/rest words or "what should I / how do I") → reflection (≥ 30 words or "I feel / I think") → quick (≤ 6 words) → none. Never in care mode, safety mode or Ask BOBO.`
- `- **Pattern lines** (≤ 2, under a fixed header): watch busy/high on ≥ 3 of the last 4 days; no meal logged by 14:00 local; last night's sleep < 6 h; ≥ 3 of the last 5 check-ins harder. Missing data → no line.`

### B5. §6.6 Budget — risk-check bullet
- **Old:** "…makes two chat-endpoint calls (the reply and the risk check, both in parallel with the input guard) and two guard calls (input and output)…"
- **New:** "…makes two chat-endpoint calls (the reply and the risk check, in parallel); no guard calls since 3 Dec. Voice modules add prompt tokens only, no calls."

### B6. §6.7 — add a row; update the Guard row
- **New row:** `| Voice A/B | eval/run_ab.ts (--dry first, --max-usd cap), eval/score_ab.ts; pass rule as PRD §10 |`
- **Guard row → Safety row:** `eval/run_pipeline.ts: 10/10 risky → safety mode, 0 false alarms, also with CHAT_VOICE on`.

### B7. §10 API routes — add a row
- `| GET /api/report | My 7-day report: check-ins (user only) with that day's sleep, steps, workout, logs, saved memories and watch stress near each check-in; patterns after 5 check-in days. Rules only, never reads chats | F05, F13 |`

### B8. §14 Test plan — add
- `voice.test.ts: pickVoice table, module length and checkReply, voice off = byte-identical prompt, pattern lines with a fake clock in two time zones, no module in care/safety/ask.`
- `report rules: headline branches, banned words, 7-day strip with null empty days; report screen order and states.`

## C. App Flow v1

### C1. §1 Page list — add after S16
- `| S16r | My 7-day report (/body/report) | User, Demo | Headline, week strip, what showed up together, happier / harder check-ins, based on | F05, F13 |`

### C2. §3 "Body and stress" — add rows
- `| S16 | My 7-day report | Opens the report | S16r |`
- `| S16r | Tap a day in the week strip | Shows "Tue 1 Dec: 1 happier, 1 harder" | stays |`
- `| S16r | How do I feel today? (empty state) | Opens the check-in | mood check-in |`
- `| S16r | Retry (error) | Loads the report again | S16r |`

### C3. §4 "Loading, empty and error states" — add a row
- `| S16r Report | "Making your report…" | "No check-ins this week yet. Tell BOBO how you feel, and your report starts there." + check-in button | "Couldn't make your report." + Retry |`

### C4. Journey 4 (Chat) — no change. Users see no new screen or state from voice modules.

## D. CLAUDE.md
- Rule 2 already says Qwen3Guard is not used (done by the teammate in fbd1365). No change from this set.
- Documents table still says `PRD v3.3`, `TRD v1`: update only when the merged PRD/TRD versions are published (Body thread owns the version bump).

## E. Decided
- 3 Dec, yj: timeouts mismatch → change the code to the PRD numbers (risk 3 s, chat 4 s; care 15 s unchanged). PRD line 18 / TRD line 196 already say 3 s / 4 s and stay; only the care-mode notes change (A4).
