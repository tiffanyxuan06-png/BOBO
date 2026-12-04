# Prompt C1 · Chat voice modules + pattern lines (behind `CHAT_VOICE`, off by default)

**Role:** BE · **Needs:** C0 merged into your branch (timeouts 3 s / 4 s) · **Decision:** yj, 3 Dec 2026, agreed: rule-picked voice modules, no extra AI call, `CHAT_VOICE` off until the A/B test passes; English modules first; no `messages.voice` column; dev-time skills are not installed into the repo.

> Paste this whole prompt into Claude Code in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review, then read the `SKILL.md` of each skill under **Skills** **before** coding. If an installed skill is missing, stop and tell me.
3. Read the sections under **Read first**.
4. `git pull` / check your branch: C0 must be in (`DEFAULT_TIMEOUTS` = 3 000 / 4 000 / 15 000 in `server/chat.ts`). If not, stop and tell me.
5. Tell me your plan in a few lines (files, tests). Then **write the tests first** (`tdd-workflow`), run them and show them failing, then build.

**Skills**

- Installed (required): `tdd-workflow`, `backend-patterns`, `security-review`; agent `security-reviewer` on the finished prompt changes; `/ecc:code-review` (agent `code-reviewer`) at the end.
- Reference reading, **not installed** (team decision 3 Dec: don't run `npx skills add`, don't add `.agents/skills/` or `skills-lock.json`). Open these pages and read them. If you can't fetch a page, say so in the report and carry on with the summary given here:
  - prompt-engineering-patterns: https://skills.sh/wshobson/agents/prompt-engineering-patterns ("show, don't tell", few-shot examples, modular prompt assembly)
  - humanizer: https://skills.sh/blader/humanizer/humanizer (AI tells: dashes everywhere, "not X but Y", staged openers like "Honestly?", lists of three, one-line motto at the end)
  - ai-prompt-engineering-safety-review: https://skills.sh/github/awesome-copilot/ai-prompt-engineering-safety-review (use its checklist to review the new prompt text **after** writing it)

**Read first**

- `docs/chat-report-plan/01_chat_voice_modules.md`: the whole design (Chinese, with English module text). This prompt repeats what you need; if the two disagree, stop and ask.
- `docs/BOBO PRD v3.3.md` F04 detail, §10 "How one reply is made" and "System prompt rules" (updated by D0)
- `docs/BOBO TRD v1.md` §3 (`CHAT_VOICE`), §6.2, §6.5 (voice modules, pattern lines), §14 (updated by D0)
- Code: `server/chat.ts` (`buildContext`, `buildAskContext`, `comfort`, `decide`, `runChat`, `runAsk`), `server/prompts.ts` (`systemPrompt`, `comfortPrompt`), `server/replies.ts` (`INTENT_WORDS`, `checkReply`), `server/body.ts` (`dayView`, `stressLevel`, `addDays`, `loadProfile`), `server/clock.ts` (`now`, `localDate`, `localMinutes`), `server/report.ts` (`LIGHTER`, how check-ins are read), `server/chat.test.ts`, `server/replies.test.ts`

**Checked against the code (3 Dec, fbd1365). The plan said one thing; the code has another:**

- `INTENT_WORDS` in `server/replies.ts` is a **private array of `[intent, RegExp]` pairs**, not an exported object. Export it (no behaviour change) and look entries up by intent name. There is **no "sad" list**: use the one below.
- There is no `server/config`: settings are read straight from `process.env`. Read `process.env.CHAT_VOICE === "on"` **at call time** (not once at import), so tests and `eval/run_pipeline.ts` can switch it.
- `buildContext()` reads moods without a `source` filter. For the new rules, use only the user's own check-ins (`source = 'user'`), like `server/report.ts`. Leave the existing "Last check-ins" context line exactly as it is (byte-identical rule below).
- `decide()` is shared by Chat and Ask BOBO. Only `runChat`'s context gets a voice module; `buildAskContext` and `comfort` don't change.

## Build

### 1. `server/voice.ts` (new, pure functions only, no database)

**`VOICES`**: five constants, English, each **≤ 700 characters**, in this format (copy the text exactly):

```
Voice for this message: quick
- Reply in 1–2 sentences, under 25 words. Match their energy. At most one question.
Examples (for style only; never copy them):
User: hi bobo
BOBO: Hi! I was just fluffing up my bed. How's your day going so far?
User: so bored
BOBO: Bored days happen to hamsters too. Want to tell me one small thing you did today?
```

| Voice | Instructions | Example 1 | Example 2 |
| --- | --- | --- | --- |
| quick | Reply in 1–2 sentences, under 25 words. Match their energy. At most one question. | hi bobo → Hi! I was just fluffing up my bed. How's your day going so far? | so bored → Bored days happen to hamsters too. Want to tell me one small thing you did today? |
| support | Name the feeling you hear. Don't rush to fix it. At most one tiny, optional step, and only if it fits. | I failed my quiz again → Oof, that quiz really stung. One bad result can make everything feel heavy, but it doesn't measure all of you. Want to tell me what happened? | everything is too much tonight → That sounds like a lot to carry tonight. I'm right here with you. Which part feels the heaviest? |
| action | Give exactly one small, concrete step they can do in the next 10 minutes. No lists. | I've been writing my essay for 4 hours → Essays are easier with a bit of fuel. Could you grab a small snack and a glass of water before the next paragraph? I'll be cheering from my wheel. | my eyes hurt from the screen → Your eyes have been working hard. How about resting them for five minutes, maybe looking out a window? Rest counts as progress too. |
| reflection | Reflect back what you heard in your own words, then ask one open question. No advice unless they ask. | I always say yes to everyone and then I'm exhausted → Saying yes to everyone sounds like it leaves very little room for you. What would change if you said no to just one thing this week? | moving here felt exciting but now evenings feel long → So the move felt exciting at first, and now the quiet evenings feel long. What do you miss most from home? |
| celebration | Celebrate the specific thing and the effort behind it, then ask one question about it. | I passed my driving test!! → You passed! All those practice hours paid off. How did it feel when the examiner told you? | went for my first run in months → Your first run in months! Getting out the door is the hardest part, and you did it. How do your legs feel? |

Known: support example 1 uses "…heavy, but it doesn't measure all of you", close to the "not X but Y" tell. Keep it for v1. If the A/B shows high AI-tell counts, the planned replacement is: "One bad result can make everything feel heavy. It's one quiz, not all of you." Don't switch it now.

**`pickVoice(text, ctx)`** returns `"quick" | "support" | "action" | "reflection" | "celebration" | "none"`. Rules in order, first match wins (text lowercased, `’` → `'`):

| # | Condition | Result |
| --- | --- | --- |
| 1 | `INTENT_WORDS` celebration regex matches | `celebration` |
| 2 | `INTENT_WORDS` stress regex, **or** the SAD regex below; **or** `ctx.recentCheckIn` is tired / stressed / sad / angry with intensity ≥ 4 and ≤ 3 h old; **or** `ctx.watchLevel` is busy / high **and** the FEELING regex matches | `support` |
| 3 | `INTENT_WORDS` food or rest regex; **or** the ASK regex | `action` |
| 4 | ≥ 30 words; **or** the THINK regex | `reflection` |
| 5 | ≤ 6 words | `quick` |
| 6 | anything else | `none` |

Word lists (new, in `voice.ts`; whole words, case-insensitive):

- SAD: `sad, down, upset, lonely, alone, cry, crying, cried, hurt, hurts, miserable, awful, heartbroken, too much, sedih, sunyi, nangis, kecewa`
- FEELING (only for the watch rule): `feel, feeling, felt, rasa`
- ASK: `what should i, how do i, how can i, any tips, should i, macam mana, patut ke`
- THINK: `i feel, i think, i keep, why do i, aku rasa, saya rasa`

Words are counted by splitting on whitespace. Known limit: Chinese text without spaces counts as very few words. Note it in the report; don't add a rule for it.

`ctx` shape: `{ recentCheckIn: { mood: string; intensity: number; minutesAgo: number } | null; watchLevel: "no data" | "relaxed" | "steady" | "busy" | "high" }`.

**`patternLines(facts)`** returns up to **2** strings. Check in this order, take the first 2 that hold, and never write a line when its data is missing (never "0"):

1. The watch's stress level was busy or high (a reading > 50) on ≥ 3 of the last 4 local days (today + the 3 days before) → `- The watch's stress score was busy or high on 3 of the last 4 days.` (use the real count, for example "4 of the last 4")
2. Local time is 14:00 or later and no `meal` log today → `- No meal logged yet today.`
3. Last night's sleep is known and < 6 h → `- Last night's sleep: about 5 h 10 min.` (use the same minutes text as Body). For "last night", use the same number the Body screen shows as today's sleep (`dayView(today).summary.sleep_minutes`), so Chat never disagrees with Body. If you find Body defines it differently, stop and ask.
4. ≥ 3 of the user's last 5 own check-ins (`source = 'user'`) were harder (mood not happy / calm) → `- 3 of the last 5 check-ins were harder ones.`

`facts` is plain data (already counted). `patternLines` itself does no time maths and reads no database.

Header line, fixed text, written only when there is at least one line:
`Patterns (counted by the app; mention one only if it fits what the user said, never as a judgement, never add other numbers):`

### 2. `server/prompts.ts`

- New pure `composeSystem({ petName, contextLines, voice, patterns, voiceOn })`.
  - `voiceOn` false → returns exactly `` `${systemPrompt(petName)}\n\n${contextLines.join("\n")}` ``, **byte-identical** to today's `buildContext` output.
  - `voiceOn` true → in this order: `systemPrompt(petName)`, then the line `- Sound like a friend texting: no dashes, no "not X but Y", no openers like "Honestly?" or "Here's the thing", no lists of three, no one-line motto at the end.`, then a blank line and the context lines, then (if any) the Patterns header and lines, then (if `voice !== "none"`) a blank line and the voice module.
- `systemPrompt()` and `comfortPrompt()` don't change, not one character.

### 3. `server/chat.ts`

- Split `buildContext()` into `loadContext(userId, text)` (all DB reads, as today, plus the facts for `pickVoice` / `patternLines`, all times from `now(p)` and `p.timezone`) and a call to `composeSystem()`.
- `voiceOn = process.env.CHAT_VOICE === "on"`, read inside the call. When off, don't run the extra queries.
- Only `runChat` uses it. `buildAskContext`, `comfort` / `comfortPrompt`, the safety net path and safety mode never get a module.

### 4. Settings

- `.env.example`: add `CHAT_VOICE=off` (name and default only).
- No database, API, frontend or `messages` change.

## Rules you must not break

- Safety order unchanged: safety net → rate limit → risk check ∥ chat → care mode on YES → post-check. An unchecked AI reply is never shown.
- No new AI call, no new dependency, no new paid API (rule 3).
- Pattern lines: no cause ("because"), no judgement, no comparison with others, never "you should eat", nothing about how much they eat or weight, never "the watch proves how you feel".
- Time only from `now(user)` and the user's time zone (rule 8).
- Logs never contain message text, moods or patterns (rule 5).
- Everything in `CLAUDE.md` → "Rules that must never break".

## Tests (write first; `server/voice.test.ts` new; show the output)

- [ ] **Byte-identical regression (write and run this BEFORE touching `chat.ts`):** seed a user with a pet, a stress reading, 2 check-ins, logs and a memory under a fixed clock. Capture the system prompt that today's `buildContext` produces (export a small test-only helper if needed) and store the expected string in the test. It must pass before and after the refactor, with `CHAT_VOICE` unset and with `CHAT_VOICE=off`.
- [ ] `pickVoice` table: each rule ≥ 3 English cases + 1 Malay case; "I passed but I'm so tired" → celebration (order); a 7-word plain message → none; the ctx rules (hard check-in 2 h ago at 4 → support; same at 3 h 1 min → not from that rule; busy watch + "I feel meh" → support; busy watch + "ok" → quick).
- [ ] Every module ≤ 700 characters; every example BOBO line passes `checkReply` and is < 60 words.
- [ ] `voiceOn` true: every line of `systemPrompt()` is still present; exactly one "Voice for this message" (or none for `none`); ≤ 2 pattern lines; header only when lines exist.
- [ ] Pattern lines with a fake clock in `Asia/Kuala_Lumpur` and `Europe/London`: 13:59 local → no meal line, 14:00 → meal line; missing sleep / watch data → no line; never the string " 0 ".
- [ ] With `CHAT_VOICE=on`: Ask BOBO's system prompt, the care-mode prompt and a safety-net message contain no "Voice for this message" (inspect what reaches the stubbed model call in `chat.test.ts` style).
- [ ] Same text + same data → same voice (pure, so a "waking" retry gets the same module).
- [ ] `server/chat.test.ts`, `server/replies.test.ts`, `server/memories.test.ts` green; `bun test` all green.

## Report also

- A short safety review of the new prompt text using the ai-prompt-engineering-safety-review checklist: does any module or pattern line weaken a core rule (medical, shaming, death pressure, real-world offers, streaks, dependency)? What did you check?
- The size of the system prompt with `CHAT_VOICE=on` for the longest module, in characters, compared with off.
- Confirm `CHAT_VOICE` stays **off** everywhere. Turning it on is decided after C3.

End with the report format from `CLAUDE.md`.
