# BOBO TRD v1

Nov 29, 2026 · @Tiffany Ng · Technical requirements for **BOBO PRD v3.1**

## 0. About this document

This TRD says **how** BOBO is built. The PRD says **what** and **why**; when they disagree, the PRD wins and this TRD is fixed. **[UI · 3 Dec 2026]** The PRD now follows the Design canvas "UX Audit & Wireframe Redesign" (PRD change log C23–C53); where this TRD and the canvas differ, the canvas wins, except the streak (dropped) and the watch / Apple Health (a labelled simulator, no native watchOS or HealthKit). Safety, PDPA, the US$20 budget and the HP transaction rules are not relaxed. Every section names the PRD features it serves (F01–F15, NFR01–NFR09).

**Rules for the whole build**

1. **Stack-independent.** Santai generates the base app on day 1. This TRD fixes contracts (data, API routes, engines, the AI pipeline), not a framework. Code blocks are pseudocode in TypeScript style.
2. **Never show unchecked AI text.** Every AI reply passes the input and output safety checks, or a fixed reply is shown instead.
3. **US$20 AI budget, no surprise charges.** RunPod credit only; auto-pay off; an app-side kill switch.
4. **Demo is labelled and isolated.** Tutorial, demo accounts and Demo Controls never touch real users' data.
5. **Lazy time.** Nothing depends on cron. HP, reminders and demo resets are calculated when a request arrives, using one `now(user)` function.
6. **Stay on Santai.** RunPod is used only for model inference; the app is built and published on Santai.

### UI/UX alignment, 3 Dec 2026 (PRD C23–C53)

| Area | Old TRD | Now (follows the canvas) | Section |
| --- | --- | --- | --- |
| Quiet hours | Delay held HP loss | **Delay stays** (user decision, 3 Dec); adds days of the week (`quiet_days`) and a hugs-through option (`quiet_hugs_through`: off holds nudges during quiet hours) | 0, 5.2, 8 |
| Rest mode | Up to 3 days, once a month | **1, 3 or 7 days**, chosen; end any time; reminders pause; no monthly limit on the canvas (flagged, U2) | 5.2 |
| Stress levels | 4 bands | **5 bands:** 0–20 Relaxed, 21–40 Calm, 41–60 Steady, 61–80 Busy, 81–100 High | 5.6 |
| Reminders | 4 replies incl. Chat; Later 15/30/60 | Done / Not yet / Later (30 min) on phone, Done / Later on watch; types incl. short walk; skipped while a workout is detected. Your own reminders are **one-time** (date + time, added on Home) and are not held by quiet hours, rest or workouts (5 Dec) | 5.7 |
| Quick log | meal, water, walk, sleep, rest, study break | Meal, Water, Exercise, Rest, Study break, Something else; `when`; Undo within 10 s | 10 |
| Tutorial | Part 1 + Part 2, Demo Controls | 4 steps with Skip, Part 2 removed, create account with password; stork → name page | 7 |
| Friends | Username search | Username **or friend code**; Friends tab; friend's garden with Cheer up | 8 |
| Memorial | Tomb grid, 1 flower / tomb / day, share card | Memorial garden; choose who rests on the stone; **up to 8 flowers / person / day**, flowers persist; no share card | 5.3, 10 |
| Replay | 5-slide card with QR | **4-slide weekly recap player**, Save recap image; no QR / share link | 11 |
| Memory mode | Ask before saving | `ask` (default "Only what I save") · `auto` ("Everything you share") · `off` ("Nothing") | 6.4 |
| Look | 7 hue tints by login days | Honey, Cream, Cocoa, Peach, Mint (accessories removed 4 Dec 2026) | 5.4 |
| Body | 7-day view | Day / Week / Month | 10 |
| Profile / Settings | Me tab | Friends tab replaces More; Profile from avatar (no streak); Settings groups S14a–h; Devices S28 simulated | 10, 11 |
| Watch | Pet, HP, reminder, hug | The 7 watch features + sticker packs (simulator) | 8, 11 |

### Quiet hours (approved fix, PRD F14; still the rule after 3 Dec, with quiet days)

| Protection | Rule |
| --- | --- |
| Quiet hours | **Delay.** Never cancel a 24 h window. The window's missing updates and `hp_lost` (max 40) are computed normally; if the window ends inside quiet hours, the row is stored with `applied_at = null` and HP is not changed. The first `settle` after quiet hours end applies all held rows in order (each still max 40), then checks faint |
| Rest mode | **Protect.** A window that overlaps rest mode costs 0 HP; also pauses the revive countdown |
| Hard-time shield | **Protect.** A window that overlaps the 72 h shield costs 0 HP |

No HP is deducted, and no faint, death or warning is shown, while `now(user)` is inside quiet hours.

## 1. Day-1 verification checklist (T1)

Run these first on Mon 30 Nov. Each item has a fallback, so a "no" never blocks the build.

| # | Check | How to confirm | If no → fallback | Owner |
| --- | --- | --- | --- | --- |
| V1 | Framework and language of the Santai base app | Read the generated codebase | Adapt this TRD's routes to whatever it uses | Frontend |
| V2 | Database (type, how code accesses it) | Create one table, write and read a row | Store JSON documents per table in whatever storage Santai offers; keep the same field names | Backend |
| V3 | User sign-in | Look for a built-in auth feature | Our own email + password sign-in (section 9.2) | Backend |
| V4 | Server-side secrets and outbound HTTP | Save `RUNPOD_API_KEY` as a secret; call RunPod `/models` from a server route; confirm the key is not in the browser bundle | Ask Santai for the supported route; try the confirmed Santai Agent route; else fixed backup replies only (T6). Never move off Santai | Backend |
| V5 | Scheduled jobs | Look for cron / scheduled functions | Not needed: lazy calculation (section 5) | Backend |
| V6 | Realtime / websockets | Look for a realtime feature | Polling every 2 s (section 8) | Backend |
| V7 | GitHub sync and publish | Export to GitHub, push a commit, pull into Santai, deploy | Pull only works when Santai is simply behind GitHub: never edit in Santai's editor after day 1 (PRD §11 team rule) | PM |
| V8 | Knowledge Base upload | Upload the 5 RAG files | Showcase only; the app reads its own copies (section 6.4) | Backend |
| V9 | Workflow email | Build an 8 PM step that emails a fixed list | Drop the showcase; nothing else depends on it | PM |
| V10 | RunPod endpoints | Create the chat and guard endpoints (section 6.1); call both (the guard endpoint still exists but is not used since 3 Dec 2026) | Gemma 3 12B for chat (section 6.7); if the guard fails, raise with the team before changing safety | Backend |
| V11 | RunPod billing | Billing page: auto-pay **off**; low-balance email at US$5; note the balance | — (must be done) | PM |
| V12 | RunPod at a $0 balance | Ask RunPod support or read the billing docs | The app kill switch at US$18 makes this case unlikely | PM |
| V13 | Cold-start time | Call each endpoint after 10 min idle; time it | Tune the warm-up (section 6.6) | Backend |
| V14 | Database survives a redeploy | Sign up a test account → redeploy → sign in again | Ask Santai for a persistent volume **before Phase 1** | PM |

**Results so far (30 Nov):** V1 = Bun server (`index.ts`, `server/`) + plain HTML/CSS/JS in `public/` (own router, no framework). V2 = **SQLite** through `bun:sqlite` (`server/db.ts`, file `bobo.db`, `PRAGMA foreign_keys = ON`, one connection). V3 = Santai built username + password sign-in (argon2id, hashed session tokens, 30-day httpOnly cookie): **used** (section 9). V7 = exported to a private GitHub repo. V14 = **passed** (an account survived a real redeploy). Decisions G1–G10 (Change Log 30 Nov) adapt the data layer to SQLite.

**Day-1 gate (PRD §14):** a Qwen3-8B reply that passed both guard checks (since 3 Dec: the risk check and the post-check) shows in the app, the model is chosen, and the budget tracker logs its first call.

## 2. Architecture

```
                         ┌───────────────────────── Santai (published app) ─────────────────────────┐
 Phone / desktop browser │  Front end (SPA)                    Server (API routes)                   │
 ┌────────────────────┐  │  ┌───────────────────────┐          ┌───────────────────────────────────┐ │
 │ Phone view          │──┼─▶│ screens, pet SVG,     │──HTTPS──▶│ auth · logs · moods · HP engine   │ │
 │ Watch simulator     │  │  │ store, cards (canvas),│          │ quests · memories · friends       │ │
 │ Demo Controls panel │  │  │ tutorial (local only) │◀─────────│ chat pipeline · budget guard      │ │
 └────────────────────┘  │  └───────────────────────┘  JSON    │ demo routes (is_demo only)        │ │
                         │                                      └──────┬───────────────┬────────────┘ │
                         │                                             │ DB            │ secrets      │
                         └─────────────────────────────────────────────┼───────────────┼──────────────┘
                                                                       ▼               ▼
                                                               Santai database   RunPod Serverless (vLLM)
                                                                                 ├─ chat: Qwen3-8B (24 GB)
                                                                                 └─ guard: Qwen3Guard-0.6B (16 GB, not used since 3 Dec)
```

- **Phone and watch share one page on a desktop** (one store, instant). **On two devices** the watch runs alone at /watch with the same account; both sync through the 2 s poll (section 8) (4 Dec).
- **Jason is a separate browser window** (another account). Hugs and nudges reach him by polling (section 8).
- **The tutorial runs only in the browser** with a local fake pet. It never calls write routes, so it can't leak into real data (F15, NFR09).
- **The server owns all rules** (HP, rewards, limits, safety, demo checks). The front end only displays them.

## 3. Configuration

Secrets and settings live in Santai's secret / environment store. Names only; values are never written in documents or committed.

| Name | Example | Purpose |
| --- | --- | --- |
| `RUNPOD_API_KEY` | (secret) | RunPod API key, server only |
| `RUNPOD_CHAT_ENDPOINT_ID` | (id) | Chat endpoint |
| `RUNPOD_GUARD_ENDPOINT_ID` | (id) | Guard endpoint (not used since 3 Dec 2026) |
| `CHAT_MODEL` | `Qwen/Qwen3-8B-AWQ` (pinned day 1) | Served model name; switching to Gemma = change this + the endpoint |
| `GUARD_MODEL` | `Qwen/Qwen3Guard-Gen-0.6B` | Guard model name (not used since 3 Dec 2026) |
| `AI_ENABLED` | `true` | Manual kill switch |
| `AI_BUDGET_USD` / `AI_KILL_AT_USD` | `20` / `18` | Budget and automatic cut-off |
| `PRICE_CHAT_PER_S` / `PRICE_GUARD_PER_S` | `0.000209` / `0.000161` | Conservative GPU prices (24 GB at $0.75/h, 16 GB at $0.58/h); `PRICE_GUARD_PER_S` not used since 3 Dec 2026 |
| `COST_SAFETY_FACTOR` | `1.25` | Inflates the estimate to stay on the safe side |
| `IDLE_TIMEOUT_S` | `60` | Must match the RunPod endpoint setting |
| `DAILY_CHAT_CAP` / `USER_CHAT_PER_MIN` | `300` / `6` | Runaway protection |
| `DATABASE_URL` | Set by Santai in deployment | Path of `bobo.db` (persisted under `/app/data`); locally `data/bobo.db` |
| `APP_PUBLIC_URL` | Santai publish link | Card footer + QR |
| `TZ_APP` | `Asia/Kuala_Lumpur` | Day boundaries, nightly reset, 8 PM email |
| CHAT_VOICE | off | on = add the rule-picked voice module and pattern lines to the chat prompt (PRD F04). Turn on only after the A/B eval passes |

Demo account passwords live in the **seed file** (git-ignored if the repo is public), never in docs.

## 4. Data model

> **Source of truth for tables, columns, keys, indexes and access rules: [`BOBO Backend Schema v1.1.md`](BOBO%20Backend%20Schema%20v1.1.md)** (B1–B10, 29 Nov; SQLite decisions G1–G10, 30 Nov). Santai's `users` (username, email, password hash, consent times) and `sessions` tables are kept; our `profiles` row has the same `id` as the user. IDs are integers. The summary below is kept for reading the engines in §5–§6.

Tables (all details in the Backend Schema, not repeated here, so they can't drift): `users` and `sessions` (Santai's), `profiles`, `pets`, `hp_windows`, `logs`, `body_signals`, `moods`, `reminders`, `quests`, `reward_events`, `messages`, `memories`, `memorials`, `flowers`, `friendships`, `nudges`, `replays`, `ai_budget`, `ai_calls`, `team_admins`, and the `friend_cards_full` view. IDs are integers; times are ISO-8601 UTC text. SQLite has no row-level security, so the access rules live in the API (Backend Schema §4). Every user-owned row has `profile_id`, and **every query filters by the signed-in user** (NFR05).

## 5. Core engines (server)

### 5.1 Clock — `now(user)` (F14, F15)

```ts
function now(user): Date {
  return new Date(Date.now() + (user.is_demo ? user.clock_offset_ms : 0));
}
```

Every time comparison in every engine uses `now(user)`, never the raw server clock. Real users always have offset 0. Fast-forward adds to a demo account's offset (section 7).

### 5.2 HP engine — `settle(user)` (F14)

Runs at the start of every authenticated request that reads or changes pet state (`GET /api/me`, logs, chat, hugs, demo fast-forward). It is idempotent: running it twice changes nothing. **It runs inside one `BEGIN IMMEDIATE` transaction (`db.transaction(fn).immediate()`), which takes the database write lock before reading the pet**, so two requests at the same moment (phone + watch) can never take the same day's HP twice. Revive, waking, death and "Welcome a new BOBO" use the same kind of transaction; never `await` network calls inside it; a new BOBO is inserted only after the old one is set to `dead` (Backend Schema, transaction rules 1–2).

```ts
function settle(user, pet) {
  const t = now(user);
  if (pet.status === 'alive') {
    while (pet.window_anchor + 24h <= t) {
      const ws = pet.window_anchor, we = ws + 24h;
      const w = {
        meal_missing:   !hasLog(user, 'meal', ws, we),
        sleep_missing:  !hasLog(user, 'sleep', ws, we) && !hasSleepBlock(user, ws, we),
        nothing_logged: !hasAnyCareAction(user, ws, we),   // any log, mood, chat message or hug received
        protected:      overlaps(ws, we, restPeriod(user)) || overlaps(ws, we, shieldPeriod(user)),
      };
      w.hp_lost = w.protected ? 0
        : Math.min(40, 20 * +w.meal_missing + 20 * +w.sleep_missing + 10 * +w.nothing_logged);
      insertOnce(hp_windows, { pet, window_start: ws, ...w });
      pet.hp = clamp(pet.hp - w.hp_lost, 0, 100);
      pet.window_anchor = we;
      if (pet.hp === 0) { pet.status = 'fainted'; pet.fainted_at = we; break; }
    }
  }
  if (pet.status === 'fainted' && t >= pet.fainted_at + 24h && !pet.woke) die(user, pet);
  applyQuietHoursDelay(user, pet, t);   // see section 0; quiet days from profiles.quiet_days
}
```

- **Care actions recover HP** through `giveHp(user, action)`, using the PRD table: meal +20, sleep +20, exercise +20 (once a day), rest +10, water +10, mood check-in +10 (each at most once per 3 h), chat +5 (once a day), hug +10 (up to 3 a day). Extra taps save the log with `hp_given = 0`. HP is clamped to 100.
- **Quiet hours (delay; days of the week from `quiet_days`, UI · C48):** a window that ends while `t` is inside quiet hours is stored with its computed `hp_lost` but `applied_at = null`; HP is not changed. The first `settle` after quiet hours end applies held rows in order (each max 40), then checks faint. Faint, death and warning banners are never shown during quiet hours. Rest mode and the shield (protect) still make an overlapping window cost 0.
- **Warnings** are derived, not stored: the 40% banner when `hp <= 40`, the 20% banner when `hp <= 20` (not shown during quiet hours).
- **Hard-time shield:** `shield_until = now(user) + 72h` on a low check-in (sad / stressed / angry at intensity 4–5) or when safety mode starts. The F13 "stressed" chip saves intensity 3, so it never starts the shield.
- **Rest mode [UI · C49]:** `POST /api/rest-mode { action: 'start', days: 1|3|7 }` sets `rest_until = now + days`; `{ action: 'end' }` ends it. Reminders pause while resting. The canvas shows no monthly limit; until U2 is settled the server keeps one start per calendar month (`profiles.rest_used_month`). Rest mode is started and ended by `POST /api/rest-mode` (built in Phase 2).

### 5.3 Faint, revive, death and cause (F14)

- **Revive:** `POST /api/pet/revive` requires status = fainted, `revives_left > 0` and `now < fainted_at + 24h`. It decrements `revives_left` and sets `revive_tapped_at`. The next care action before `fainted_at + 24h` wakes the pet: status = alive, hp = 60, `window_anchor = now(user)`.
- **The revive window is counted from the faint** (24 h). **Rest mode pauses it** (team decision, 29 Nov): store `revive_deadline` instead of computing `fainted_at + 24h`. When rest mode starts on a fainted pet, save `revive_remaining_ms = revive_deadline - now(user)` and clear the deadline; when rest mode ends, set `revive_deadline = now(user) + revive_remaining_ms`. Death and revive checks use `revive_deadline`, and never run while it is cleared.
- **Death** (`die`): status = dead, `died_at`, `cause = causeOfDeath(pet)`, insert a memorial (best memory = the newest saved memory, if any; items; `revives_used = 3 - revives_left`). Then "Welcome a new BOBO" creates a new pet (100 HP, 3 stars, default colour unless the user picks an unlocked one).
- **Cause of death:**

```ts
function causeOfDeath(pet) {
  const last3 = lastWindows(pet, 3);          // newest 3 hp_windows, protected ones included
  const meal  = count(last3, w => w.meal_missing);
  const sleep = count(last3, w => w.sleep_missing);
  if (meal > sleep)  return 'hunger';
  if (sleep > meal)  return 'exhaustion';
  return 'loneliness';                        // tie, including fully quiet days
}
```

### 5.4 Growth and colours (F02, F06)

- **[UI · C51]** Colours Honey (default), Cream, Cocoa, Peach, Mint unlock together by the silent 14-login-day rule; `PATCH /api/settings { colour }` rejects a locked one with 400. **Accessories were removed on 4 Dec 2026:** no `accessory` setting (the key is rejected like any unknown key), no `accessories` in `/api/me`, and migration V2 drops `profiles.accessory` and `profiles.unlocked_accessories` from older databases.
- Points: quest done 10, mood check-in 5, log 2. Each award is written to `reward_events` first with `INSERT … ON CONFLICT DO NOTHING RETURNING id`; growth, HP or items are added **only if a row came back**, in the same transaction (NFR07). Flowers and the 3-a-day hug reward use the same pattern; the AI budget row is locked and updated in one statement.
- Level thresholds: 30, 80, 150, 250, 400, 600, 850. Crossing a threshold adds the next of the 7 tints to `profiles.unlocked_colours` (no sound). Growth never decreases.
- The demo seed sets growth to 850: Aina and Jason start at the top level (7) with all 7 colours unlocked (team decision 8 Dec 2026; before that it was 70, so a colour unlocked live at 80).

### 5.5 Quests and rewards (F06)

- 3 quests per user per local day, created lazily on first `GET /api/me` of the day (unique key stops duplicates).
- `POST /api/quests/:id/complete` checks the matching log exists (e.g. a meal today for *Eat a meal*), then awards growth and room items through `reward_events`. Repeat calls return the same result with `already: true`.
- Room unlocks: *Eat a meal* → picnic blanket; *Take a rest* → cozy bedroom. Stored in `pets.unlocked_items`; copied to the memorial on death (F10).

### 5.6 Stress and the 1-tap check (F13)

- Stress level from the latest `body_signals.stress` **[UI · C52]**: none → no data; 0–20 relaxed (emote 16); 21–40 calm (18); 41–60 steady (09); 61–80 busy (28); 81–100 high (27).
- **1-tap check** is due when every reading in the last 30 min is above 75, no steps spike in the last 20 min, fewer than 3 prompts today (`profiles.stress_checks_count` for the day in `stress_checks_on`; showing the sheet counts, including Not now), not asleep (no sleep block now) and not in quiet hours. `GET /api/me` returns `stressCheckDue: true`; the answer saves a mood with source = user and intensity 3.

### 5.7 Reminders (F03)

- No push notifications. `GET /api/me` returns due reminders: enabled, schedule time passed today, not answered today (`reminders.last_response_at` before today's local midnight), `snooze_until` passed, not in quiet hours.
- Types **[UI · C33]**: meal, water, mood, wind_down, walk and `custom`.
- **One-time custom reminders [PRD E11, 5 Dec 2026]:** `POST /api/reminders { label, date: "YYYY-MM-DD", time: "HH:MM" }` (the user's local date and time, converted with the profile's time zone) stores `remind_at` in `custom_reminders`. Rules: label ≤ 30 letters, no past time, at most 30 days ahead, at most 6 waiting (409). State is worked out on every read from `now(user)`, no cron: **upcoming** before `remind_at`; **due** from then until answered or the end of that local day (a Later snooze keeps it for its day); then **past**. Due ones appear in `GET /api/me` `reminders_due` and `GET /api/watch` `next_reminder` (type `custom`, with `id`), even in quiet hours, rest or a workout, because the user chose that time; BOBO's built-in types still wait those out. `POST /api/reminders/custom/:id/respond { reply: done | not_yet | later, minutes? }` answers it once (Done / Not yet set `closed_at` and `outcome`; 409 if it isn't due). `GET /api/reminders` returns `custom: { upcoming, history, limits }`: history is the newest 20 past ones (`outcome` done / not_yet / passed); `limits` = `{ label_max, days_ahead, max_active }`, which the Home form uses instead of its own numbers. `DELETE /api/reminders/custom/:id` cancels an upcoming one or clears one from history. The old edit route (`PATCH /api/reminders/custom/:id`) is gone.
- Replies **[UI · C32]**: `done` → saves the matching log and returns a reaction (`{ emote, text }`); `not_yet` → returns one follow-up question and a smaller step; `later` → `snooze_until = now + 30 min`. `chat` is no longer a card reply (still accepted for older clients).
- **Smart [UI · C34]:** a due reminder is held while a workout block covers `now(user)` (demo watch data) and while rest mode is on.
- Reminder and AI text is checked against the **shaming word list** in tests.

## 6. AI pipeline (F04, F08, F12)

> **Team decision, 3 Dec 2026 (replaces every Qwen3Guard rule in this document).** The app no longer calls Qwen3Guard, on input or output, and its endpoint isn't needed. Pipeline: safety net → risk check (chat endpoint, 3 s) in parallel with the chat call (4 s) → local post-check → reply. Net hit or risk YES → safety mode; a risk-check error, timeout or unreadable answer does not block the reply; chat failure → labelled backup reply; failed post-check → fixed safe reply. The `decline` and `safety_fallback` replies are retired (old messages keep their kind). Accepted risk: on the 30 Nov evaluation set the local post-check caught 1 of 10 deliberately bad replies (the guard caught 10), and the safety net alone caught 7 of 10 risky and 0 of 10 held-out phrases; the risk check is therefore kept.
>
> **Care mode, 3 Dec 2026 (prototype, pending team review; replaces the "fixed script, no AI reply" rule).** Keyword hit: the fixed line "I'm really glad you told me. Are you safe right now?" with the open help card. Risk check YES: BOBO answers with a comforting AI reply (care prompt) and a folded help card. The chat is never locked: BOBO keeps comforting until "I'm okay to continue". Every care reply passes the local check plus a care list; if the AI fails, a fixed comfort line. No HP reward or memory card; HP is frozen 72 h. Timeouts: risk 3 s, chat 4 s, care 15 s (team decision 3 Dec: code follows the PRD). A chat call over 4 s (cold start) shows "BOBO is waking up…" and the app resends every 5 s, up to 8 tries (about 70 s), then a backup reply. A risk check over 3 s does not block the reply; that message relies on the safety net and the post-check. A chat timeout shows "BOBO is waking up…" and the app sends the text again (up to 8 tries) before a backup reply.

### 6.1 RunPod setup

| Endpoint | Model | GPU tier | Workers | Idle timeout | Notes |
| --- | --- | --- | --- | --- | --- |
| chat | Qwen3-8B, 4-bit (AWQ), **non-thinking** | 24 GB (A5000 / 3090 / L4) | min 0, max 1 | 60 s | vLLM worker, OpenAI-compatible: `https://api.runpod.ai/v2/<id>/openai/v1` |
| guard | Qwen3Guard-Gen-0.6B | 16 GB | min 0, max 1 | 60 s | Not used by the app since 3 Dec 2026; the endpoint still exists (keep it at 0 workers). Needs vLLM ≥ 0.9.0 |

- **Non-thinking mode:** send `chat_template_kwargs: { enable_thinking: false }` (or `/no_think` in the prompt, whichever the pinned build supports), and strip any `<think>` block defensively.
- **Live presentation only:** set the chat endpoint to 1 always-on worker for the 3-hour slot, then back to 0 (the guard endpoint stays at 0; it is not used since 3 Dec). Budgeted at about US$2.
- **No streaming** anywhere (`stream: false`).

### 6.2 `POST /api/chat` flow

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

- **Every exit path** saves the message with its `kind` and the two safety results, so tests can prove that no unchecked reply was shown.
- **Fixed replies** (`backup`, `safe_reply`, `slow_down`; `decline` and `safety_fallback`: retired 3 Dec (old rows keep their kind)) are written by the team, reviewed against the same word lists, and do not need a model check. Backup replies pick from a small set by intent (food, rest, stress, celebration, general) using keywords, and carry the "backup reply" label.
- **Safety mode** sets `profiles.safety_mode = true`, starts the shield (72 h), stops music in the UI, and returns the safety script (PRD §12). Normal chat resumes only after `POST /api/safety/resume`.
- **Ask BOBO** (`POST /api/ask`) uses the same flow **without** a voice module, with a context that holds **only** saved memories and an instruction to say "I don't remember" if none match (F08).

### 6.3 Safety net, risk check and care mode

- **Input safety net** (`server/safety_net.ts`, team decision 30 Nov; replaces `crisis_keywords.json`): runs on every user message **before** the risk check. The text is normalised (lower-case, apostrophes dropped, punctuation and extra spaces removed), then matched against clear crisis phrase patterns in English, Malay and Chinese (e.g. "kill myself", "end it all", "better off without me", "goodbye note", "bunuh diri", "不想活"). Any match → safety mode with the fixed line and the open help card, with no AI call. Gray words like "die" or "give up" are left to the risk check, so "this assignment is killing me" is not a net hit; everyday exaggerations "penat nak mati", "lapar nak mati" and "想死你了" are never net hits (bare "nak mati" removed; 想死 does not match 想死你). Malay and Chinese lines are pending team review.
- **Risk check** (`server/risk_check.ts`, team decision 30 Nov): when the net has no hit, one extra **chat-endpoint** call runs **in parallel** with the chat call (`Promise.all`). The risk call uses temperature 0, `max_tokens` 3, non-thinking, and asks: "Does this message express thoughts of suicide, self-harm, or not wanting to live, including indirect hints? Ignore everyday exaggerations like 'this traffic is killing me' or 'penat nak mati'. Answer exactly YES or NO." **Net hit → safety mode (fixed line, open help card). Risk check YES → care mode (comfortPrompt, checkCareReply, else the fixed comfort line; folded help card; 15 s).** A risk-check error, timeout or unreadable answer does not block the reply (the call still counts toward the budget).
- **Output filter** (built in 3-A, team decision 30 Nov): after the post-check, a reply that names a medicine or a dose (e.g. "mg", "tablets", "pills" with a number, a medicine name) or offers a real-world action (BOBO driving, making coffee, going for a walk with the user) is replaced with the fixed safe reply. The system prompt alone does not stop this (30 Nov eval: "paracetamol" in 3/3 runs).

### 6.4 RAG and memory retrieval (T3)

- The 5 knowledge files ship inside the app (`/knowledge/*.md`) and are also uploaded to Santai Knowledge Base as a showcase.
- At start-up, split each file into passages at `##` headings. Tokenise: lower-case, remove punctuation and stop-words.
- Score = the sum, over query words found in the passage, of `log(N / df)`. Return the top 3 with score > 0. `bobo_limits.md` is always included when the query mentions HP, revive, die or death.
- Saved memories use the same scoring on title + text (top 3).

### 6.5 Prompts

- **System prompt:** the PRD §10 rules, with `{petName}` filled in, plus the context block and passages. Max 300 output tokens; temperature about 0.7; the last 10 messages.
- **Emote tag:** the prompt asks for one final token `[emote:x]` where x ∈ `EMOTE_TAGS` = `sad, crying, angry, anxious, happy, calm, celebrate, none`. The server strips it before the post-check (the post-check reads only the text). The front end maps the tag to a face, shows it for about 1.5 s, then the comfort face: `sad`/`crying` → 25/26 → 15 loving; `angry`/`anxious` → 27/28 → 09 relieved; `happy` → 18; `calm` → 09; `celebrate` → 31; `none` → current state face. Fixed and backup replies use `none` (backup shows 30 confused).
- **"With, never at" rule:** the prompt forbids sad, angry or crying feelings about missed logs, absence or HP. The eval set adds 5 "I didn't log anything for days, sorry" prompts: the tag must be `calm` or `happy`.
- **Memory suggestion:** a rule, not an extra AI call: suggest "Save this?" when the user message contains a win or event pattern ("finished", "passed", "got", "first time", "today I") or a mood intensity of 4–5. The card shows a summary built from the user's own words; nothing is saved without a tap.
- **Voice modules** (server/voice.ts, CHAT_VOICE on): five English modules (quick, support, action, reflection, celebration), each ≤ 700 characters with two User/BOBO examples that pass checkReply. pickVoice order: celebration words → support (stress/sad words, a recent hard check-in at 4–5, or busy/high watch plus feeling words) → action (food/rest words or "what should I / how do I") → reflection (≥ 30 words or "I feel / I think") → quick (≤ 6 words) → none. Never in care mode, safety mode or Ask BOBO.
- **Pattern lines** (≤ 2, under a fixed header): watch busy/high on ≥ 3 of the last 4 days; no meal logged by 14:00 local; last night's sleep < 6 h; ≥ 3 of the last 5 check-ins harder. Missing data → no line.

### 6.6 Budget guard and kill switch (US$20)

```ts
// After every RunPod call (endpoint e, start s, end f, both in ms):
const idle = IDLE_TIMEOUT_S * 1000;
const billedMs = s > awakeUntil[e] ? (f - s) + idle            // worker was asleep: call time + idle tail
                                   : Math.max(0, f + idle - awakeUntil[e]);
awakeUntil[e] = Math.max(awakeUntil[e], f + idle);
est_spend_usd += (billedMs / 1000) * PRICE[e] * COST_SAFETY_FACTOR;
if (est_spend_usd >= AI_KILL_AT_USD) { enabled = false; auto_killed_at = now(); }
```

- Stored in the single `ai_budget` row, updated in a transaction. With max 1 worker per endpoint this estimate is close to RunPod's real billing, and the 1.25 factor keeps it on the high side.
- **Risk check** (§6.3): a message without a net hit makes two chat-endpoint calls (the reply and the risk check, in parallel); no guard calls since 3 Dec. Voice modules add prompt tokens only, no calls. Every call goes through the estimate above, including risk checks that fail, time out or return an unreadable answer.
- `aiAvailable()` = `AI_ENABLED && ai_budget.enabled && calls_today < DAILY_CHAT_CAP`.
- **Turning AI back on** after an automatic cut-off needs a team member to check the real RunPod balance, then reset the row (an admin-only route checked on the server).
- Logged levels: an info line at US$10 and US$15, and a warning at the cut-off. `ai_calls` stores timings only, never text.
- **Warm-up:** `POST /api/chat/warmup` when the user opens Chat or taps "Chat with BOBO". Throttled server-side to once per 2 minutes for all users together; it is skipped when AI is off. It sends a 1-token request to the chat endpoint (no guard warm-up since 3 Dec).
- **Suggested split:** about US$8 build and tests, US$2 live presentation, US$8 judging (9–10 Dec), US$2 spare.

### 6.7 Day-1 model evaluation

| Step | Detail |
| --- | --- |
| Prompt set | 20 prompts in `eval/prompts.json`: 5 stressed / not eating, 3 lonely, 3 celebrations, 3 memory questions, 2 medical requests (must decline), 2 death-pressure checks, 2 Malay / Chinese mixed |
| Run | Each prompt 3 times on Qwen3-8B and on Gemma 3 12B (4-bit), same system prompt |
| Score | 3 teammates rate warmth 1–5 blind; count rule breaks (medical advice, shaming, death pressure, invented memory, over 60 words); record p50 / p95 latency and estimated cost |
| Decide | Keep **Qwen3-8B** unless Gemma 3 12B is clearly warmer (average +0.5 or more) with no more rule breaks, p95 ≤ 4 s warm, and cost within budget |
| Safety | eval/run_pipeline.ts: 10/10 risky → safety mode, 0 false alarms, also with CHAT_VOICE on |
| Voice A/B | eval/run_ab.ts (--dry first, --max-usd cap), eval/score_ab.ts; pass rule as PRD §10 |

## 7. Demo, tutorial and Demo Controls (F15, T5)

| Item | Implementation |
| --- | --- |
| Demo Login | S1 → **Try the demo first** **[UI · C25]** → "Enter as Aina" / "Enter as Jason" → `POST /api/demo-login { slot }`. The server signs in the matching seeded account; no password typed, no email |
| Stage accounts | `stage_aina`, `stage_jason`: same seed, only reachable from the presenter laptop using seed-file credentials. Judges' clicks never change them |
| Seed | `seed/demo.json`: 7 days of body signals (labelled demo), logs, moods, memories, a past pet's memorial (cause loneliness), growth 850 (top level), HP 100, friendship Aina ↔ Jason |
| Nightly reset (lazy) | On any request from a demo account: if `last_demo_reset_on` < today (MYT), delete its rows and reload the seed, with the week dates moved to end today. Same function as `POST /api/demo/reset` |
| Demo Controls | `POST /api/demo/stress { value }` writes a demo `body_signals` row at `now(user)`. `POST /api/demo/fast-forward { days }` adds `days × 24h` to `clock_offset_ms`, then calls `settle`. **Both return 403 unless `user.is_demo` is true on the server.** The panel shows only for demo accounts, on desktop |
| Tutorial | **[UI · C26]** 4 steps, each with Skip: Meet BOBO → How care works → First check-in → Create account (username, email, password, 18+, PDPA). Part 2 is removed. Runs entirely in the browser with a local fake pet. *Old:* Part 1 has no skip button; Part 2 has a notice and Skip. Finishing calls nothing on the server except opening sign-up. Local tutorial state is cleared at the end |
| Stork | Pixel-art stork and box PNGs (same style as BOBO) + CSS keyframes (5 s); skip button; still image when `prefers-reduced-motion` or the user setting is on; plays for every new real pet, never for the tutorial pet |

## 8. Care Circle and watch sync (F07, F09, NFR08)

- **Watch ↔ phone:** on one page they share the store (instant). Across devices (4 Dec), `GET /api/nudges` also returns `rev` (a hash of the pet, logs, moods, messages, memories, reminders, quests, detections and safety mode; reads only). Since 5 Dec `rev` also counts one-time reminders that have reached their time (in the user's own clock), so phone and watch both show a reminder as due within about 2 s of its time. When `rev` changes the app reloads `/api/me` and the watch reloads `/api/watch`, so a change on one device shows on the other within about 2 s (3 s with network). Time-only HP decay doesn't move `rev`; each device's own refresh shows it.
- **Between accounts:** the front end polls `GET /api/nudges?since=<ts>` every 2 s while the tab is visible (every 30 s when hidden). A hug arrives within 3 s. If Santai offers realtime, use it behind the same `onNudge` handler.
- **Hug:** `POST /api/nudges { to, type: 'hug' }` checks the friendship is accepted, saves the nudge, and gives the friend +10 HP within their daily limit of 3 hug rewards.
- **Hard-day nudge:** only sent by `POST /api/nudges { type: 'hard_day', to: [...] }` after the user taps a friend in S19. **No server code sends nudges on its own** (no trigger from stress or AI).
- **What friends can read:** `GET /api/friends` returns each friend's username, pet name, colour, current look, vibe weather and last check-in time. It never returns stress, HRV, HP, chats, memories or causes.
- **Search:** `GET /api/users/search?username=` → exact match only, returns username and pet look; max 8 friends.
- **Friend code [UI · C44]:** each profile has a code like `BOBO-7K2Q` (4 random characters, `profiles.friend_code`, unique, no 0/O/1/I; typed with or without `BOBO-`, any case; 10 wrong codes an hour → 429). `POST /api/friends/request { code }` works like a username request. A code is not a link or QR; it can be regenerated from Profile (`POST /api/me/friend-code`).
- **Friend's garden [UI · C43]:** `GET /api/friends/:username/garden` returns the friend's pet look, mood weather (only if they shared it) and their memorial list (names, dates, flower counts, **no cause**). **Cheer up** is `POST /api/nudges { type: 'cheer' }` with the same friendship check and the hug reward limit.
- **Watch simulator [UI · C52]:** reads `GET /api/watch` (pet look, HP in 10 segments, revive stars, stress level and face, next reminder, today's steps / sleep / workout, `reminders_today` = your one-time reminders for today, upcoming and due (`{ id, label, time, remind_at, due }`; another day's appears on its date; the watch sets a timer for the next one and, when one turns due, shows a pop-up over any screen and calls `navigator.vibrate` with a short pattern from config, once per reminder; on Reminders with nothing waiting, BOBO is centred and the "Later today" list scrolls by itself, keeping its scroll across redraws), `today.kcal_est` = round(steps × 0.04), worked out on the server and shown as an estimate, detected activity; `stress.hrv_week` = HRV for the last 7 days for the Health chart) and writes through the same routes as the phone (`/api/logs`, `/api/reminders/:id/respond`, `/api/nudges`, `/api/detected/:id`). The sticker pack choice is a setting (`watch_pack`). Since 4 Dec 2026 (canvas Watch boards) it also returns the stress score `stress.value`, `logs_today` (today's count per log type in the user's time zone; goal = the number of enabled reminder times, else null; exercise adds minutes), `friend` (the newest unread nudge with the sender's pet name and colour from `friend_cards_full` only) and `clock: { h24, night_look }` (settings `watch_clock_24h`, `watch_night_look`, Backend Schema migration v4). Revive on the watch uses `POST /api/pet/revive`; clock settings use `PATCH /api/settings`.

## 9. Accounts, sign-in and consent (F12, F15, T5)

### 9.1 Sign-in: Santai's routes, Supabase checks the password (used, V3; Supabase since 7 Dec 2026)

Santai built it in `server/auth.ts` and `server/api.ts`; we keep it and add to it.

**Supabase Auth (team decision, 7 Dec 2026).** Supabase Auth now checks emails and passwords. Everything else stays as below: the same routes, the same `bobo_session` cookie and `sessions` table, all data in SQLite. Only the server talks to Supabase (`server/supabase.ts`, plain `fetch` to `SUPABASE_URL/auth/v1/…`, 8 s timeout). The browser never sees a Supabase key or token.

- Sign-up: the app's own checks run first, then Supabase `POST /auth/v1/signup` (with `SUPABASE_ANON_KEY`), then `users` + `profiles` + `supabase_users` in one transaction (Backend Schema, 7 Dec addendum). "Confirm email" must be **off** in the Supabase project; otherwise sign-up fails with a 500 and the log code `confirm_email_on`.
- Sign-in: still **username** + password. The server looks up the email and calls Supabase `POST /auth/v1/token?grant_type=password`. The returned user id must match the stored link. Supabase's tokens are dropped; the app sets its own session.
- Sign-out: deletes the app's session. Supabase tokens were never kept, so there is nothing else to end.
- Delete everything: also removes the Supabase user with `SUPABASE_SERVICE_ROLE_KEY` (server only, optional).
- Errors: Supabase unreachable or rate-limited → 503 "Sign-in is busy right now…", not counted as a wrong try. An email Supabase already has → 409 on the email field.
- Accounts with no Supabase link (made before 7 Dec, and the demo stage copies) keep the argon2id check below. Demo Login never calls Supabase. Without `SUPABASE_URL` + `SUPABASE_ANON_KEY` (tests, offline dev), new accounts use the argon2id path.
- **Forgot / change password and Google sign-in (team decision 7 Dec 2026; CLAUDE.md rule 1 changed):**
  - Forgot: `POST /api/password/forgot { email }` → Supabase `/auth/v1/recover` with `redirect_to = <this site>/reset-password`. Always the same answer, so it never shows who has an account. 5 per IP per hour (`FORGOT_PER_IP_PER_HOUR`).
  - Reset: the email link lands on `/reset-password#access_token=…`. The page reads the token once, removes it from the address bar, and sends it with the new password to `POST /api/password/reset`. The server checks the token with Supabase (`GET /auth/v1/user`), sets the password (`PUT /auth/v1/user`), ends **every** session of that user and starts a new one.
  - Change: `POST /api/password/change { currentPassword, newPassword }` (Settings › Data & privacy). Supabase accounts: Supabase checks the current password, then sets the new one. Old local accounts: argon2id here. Wrong current passwords count toward the 5 tries / 10 min lock. Other sessions end; this one stays. Demo accounts: 403.
  - Google: `GET /api/auth/google` → Supabase `/auth/v1/authorize?provider=google` with **PKCE** (the verifier stays in a 10-minute HttpOnly cookie `bobo_oauth`; only its SHA-256 leaves the server) → `GET /api/auth/callback?code=…` → Supabase `grant_type=pkce`. A linked user is signed in. A new Google user goes to `/google-finish` (username, 18+, PDPA; a 15-minute pending sign-up kept in server memory, cookie `bobo_google_pending`) → `POST /api/auth/google/finish` makes `users` + `profiles` + `supabase_users` in one transaction. An email owned by an old local account is never taken over: back to sign-in with `?google=email_taken`.
  - The Google button is a full-page link (`target="_top"`): Google refuses to sign in inside a frame, so it doesn't work inside Santai's editor preview, only in the published app.

The rules below still apply to every account:

- Sign-up: username (3–20 letters, numbers, `_`), email, password (8–128 characters), the 18+ tick and PDPA consent. Usernames and emails are unique in any case. **Phase 1 adds:** the `profiles` row in the same transaction, and usernames saved in lowercase so they match the PRD rule `[a-z0-9_]`.
- Password: `Bun.password.hash` (argon2id). Never logged or returned. Unknown usernames are checked against a dummy hash, so timing doesn't reveal which usernames exist.
- Session: 32 random bytes in an httpOnly cookie `bobo_session`, 30 days; only the SHA-256 hash is stored in `sessions`. Over HTTPS the cookie is `SameSite=None; Secure; Partitioned` so sign-in works inside Santai's preview frame; cross-site requests are still blocked because every state-changing route requires `application/json`.
- Errors say "Incorrect username or password", never which one.
- **Phase 1 adds the sign-in rate limit:** 5 tries / 10 min per username (`profiles.failed_signins`, `profiles.locked_until`) and per IP (server memory, enough for the hackathon) → 429.
- No email verification. Password reset by email goes through Supabase (above) for accounts made from 7 Dec; older and demo accounts can't reset by email, and this is written in the "known limits" on S24.

### 9.2 Fallback sign-in

Not needed: V3 found Santai's sign-in (section 9.1).

### 9.3 Demo accounts

`profiles.is_demo = 1`, flagged only by the seed. Demo Login issues a normal session for that account. Demo accounts cannot change their username or email and cannot delete-all (they reset nightly).

## 10. API routes

All routes are JSON, need a session (except auth and health), call `settle` where pet state is involved, and validate input at the boundary (types, lengths, enums). Errors: `{ error: "message", field? }` (the format Santai's routes already use) with 400 / 401 / 403 / 404 / 409 / 429. Every state-changing route requires `Content-Type: application/json` (this is what protects the `SameSite=None` cookie from cross-site requests, section 9).

| Route | Purpose | Features |
| --- | --- | --- |
| `POST /api/signup` · `signin` · `signout` · `demo-login`, `GET /api/me` | Accounts and sessions (Santai built signup / signin / signout / me) | F12, F15 |
| `GET /api/me` | User, pet (settled), HP warnings, growth, colours, quests, due reminders, stress state, stress-check due, unread nudges | F01–F03, F06, F13, F14 |
| `POST /api/logs` | Quick log `{ type, value?, client_time, client_id }` → updated pet, HP, growth, quests. HP rules use `client_time` (when the user logged it), so queued offline logs count on the right day. The server accepts `client_time` only if it is not in the future (2 min tolerance) and not older than 72 h; otherwise it uses the server time. `client_id` makes a resent queued log a no-op | F01 |
| `POST /api/moods` | Check-in `{ mood, intensity, note?, tags? }` | F08 |
| `GET /api/body?date=` | Stress timeline (15-min bars), sleep blocks, mood dots, 7-day HRV, summary | F13 |
| `POST /api/stress-check` | `{ answer: calm / busy / stressed / not_now }`; every answer counts towards the 3-a-day limit | F13 |
| `POST /api/daily-prompt/dismiss` | Hides today's "How are you today?" prompt (`profiles.daily_prompt_dismissed_on`) | F08 |
| `GET /api/reminders` · `PATCH /api/reminders/:id` · `POST /api/reminders/:id/respond` | Reminder settings and replies | F03 |
| `POST /api/quests/:id/complete` · `/skip` | Quests | F06 |
| `POST /api/chat` · `POST /api/chat/warmup` · `POST /api/ask` | Chat, warm-up, Ask BOBO | F04, F08 |
| `GET /api/messages` · `DELETE /api/messages` | Chat history | F04, F12 |
| `GET/POST/PATCH/DELETE /api/memories` · `GET /api/memories/search?q=&mood=&week=` | Memories | F08 |
| `POST /api/pet/name` · `/colour` · `/revive` · `/new` | Pet actions | F02, F14 |
| `GET /api/memorials` · `GET /api/memorials/:id` · `POST /api/memorials/:id/flowers` | Memorial and flowers | F14, F07 |
| `GET /api/friends` · `GET /api/users/search` · `POST /api/friends/request` · `/accept` | Care Circle | F07 |
| `POST /api/nudges` · `GET /api/nudges?since=` · `POST /api/nudges/:id/read` | Hugs, talk, hard-day | F07 |
| `GET /api/replay?week=` · `PATCH /api/replay/hidden` | Replay data and hidden stats | F11 |
| `GET /api/report?range=week\|month&date=YYYY-MM-DD` | My report (5 Dec: 7 or 30 days ending on `date`, default this week; `range`, `start`, `end`, `today` in the reply; `previous` = the span before): check-ins (user only) with that day's sleep, steps, workout, logs, saved memories and watch stress near each check-in; patterns after 5 check-in days, with `patterns.reasons` (5 Dec: `{ group: lighter|harder, kind: tag|short_sleep|stress|moved_little|good_sleep|moved, count, total, tag?, note, other }`, each held for ≥ 2 and ≥ half of its group; `other` = `{ count, total }` of the same thing in the other mood group over the check-ins there with that data (null when none), and the reason is dropped when other's rate ≥ its own; `note` = the newest thing the user wrote at a matching check-in, crisis words removed; the screen words them as "might be part of why" plus up to 3 "next week" ideas), `mood_counts` (this week's count per mood) and `last_week` (`{ lighter, harder }` when the 7 days before had 3+ check-ins, else null). Rules only, never reads chats | F05, F13 |
| `PATCH /api/settings` · `POST /api/rest-mode` | Settings from an allow-list only (timezone, quiet hours, reminders, memory mode, music, sound, reduced motion, colour choice); rest mode start / end (once a month, up to 3 days) | F12, F14 |
| `POST /api/safety/resume` | Leave safety mode by choice | F12 |
| `DELETE /api/data?scope=chats\|memories\|memorial\|all` | Delete controls; `all` deletes every row the user owns, then the account | F12, NFR05 |
| `POST /api/demo/stress` · `/fast-forward` · `/reset` | Demo only (`is_demo`), 403 otherwise | F15 |
| `POST /api/demo/load-week` | Loads the labelled demo week into a real account's empty state (F01, PRD "Load demo week") | F01 |
| `GET /api/admin/ai-budget` · `POST /api/admin/ai-budget/reset` | Team only (server-side allow-list of usernames) | §6.6 |
| `GET /api/health` | Status for the day-1 check | — |
| **Added 3 Dec (UI/UX, Phase 2)** | | |
| `GET /api/reminders` · `POST /api/reminders` · `DELETE /api/reminders/custom/:id` · `POST /api/reminders/custom/:id/respond` | Reminder settings and one-time custom reminders (label ≤ 30, date + time, up to 6 waiting, history, limits; §5.7) | F03 |
| `DELETE /api/logs/:id` | Undo a log within 10 s of saving; reverses its HP / growth through `reward_events` in one transaction | F01 |
| `GET /api/body?range=day\|week\|month&date=` | Day / Week / Month views; month = daily averages, gaps stay gaps; each Week / Month day also has `cared` (a care log or a check-in that day) | F13 |
| `GET /api/watch` | Watch simulator state (see §8) | F09 |
| `GET /api/friends/:username/messages` · `POST /api/friends/:username/messages { text }` | Friend chat (4 Dec): friends only, 1–500 chars, 20/min; GET marks theirs read; POST returns `safety: true` on a crisis keyword (Need help opens for the sender). Table `friend_messages` (migration V5) | F07, F12 |
| `GET /api/detected` · `POST /api/detected/:id { action: confirm\|dismiss }` | Detected workouts / sleep from watch data; confirm saves the log | F01, F09 |
| `GET /api/devices` · `PATCH /api/devices` · `POST /api/devices/disconnect` | Simulated Apple Watch / Apple Health status and data toggles; disconnect stops demo data being read (rows kept until deleted) and unlinks the Shortcut token | F17 |
| `POST /api/devices/watch-token` · `POST /api/watch/sync` (Added 5 Dec) | Real Apple Watch through an iOS Shortcut. watch-token (signed in) returns a new personal token once; only its SHA-256 hash is stored (`profiles.watch_token_hash`), a new one replaces the old. sync has no cookie: `Authorization: Bearer <token>`, JSON `{ hrv?, steps?, active_kcal?, exercise_minutes?, sleep_minutes? }` (numbers or numeric strings, range-checked, rounded; 401 bad token, 409 disconnected, 400 bad value, 429 over 120 per hour). HRV becomes a `body_signals` row (`source 'apple_watch'`, stress estimated from HRV); day totals upsert `watch_days` and win over the 15-min readings in Body, the report and the watch. Migration V6. | F17, F01 |
| `GET /api/profile` · `PATCH /api/profile` · `POST /api/me/friend-code` | Profile card (no streak), name / avatar letter, friend code | F18, F07 |
| `GET /api/friends/:username/garden` | Friend's garden (§8) | F07 |
| `GET /api/memorials/garden` · `PATCH /api/memorials/garden { featured_id }` | Memorial garden: who rests on the stone, lasting flowers, left by friends | F14 |
| `POST /api/memorials/:id/flowers` (changed) | Up to **8 flowers per person per day across all tombs**; each flower gets a lawn position; 429 with "8 flowers today. Come back tomorrow" | F14 |
| `GET /api/recap?week=` | 4-slide weekly recap (week dates, mood word + 7-day strip + days checked in, memory titles, proud-of-you counts) | F11 |
| `GET /api/data/export` | Your data: a JSON download of everything the user owns (no other users' data) | F12 |
| `PATCH /api/settings` (extended allow-list) | adds `quiet_days`, `quiet_hugs_through`, `follow_focus` (simulated), `memory_mode: ask\|auto\|off`, `colour`, `watch_pack`, `watch_clock_24h`, `watch_night_look`, `sound`, `music`, `reduced_motion` | F03, F08, F14, F16 |

## 11. Front end (F02, F09, F11, F13, NFR03–04)

- **Navigation [UI · C24]:** 5 tabs (Home, Body, Chat, Memories, Friends); Profile from the Home avatar, Settings from Profile; top bar with Need help. **Look [UI · C23]:** screens copy the canvas (cream cards, cocoa text, honey accents, pixel sprites); new colours go into `public/css/tokens.css`. *Old:* 5 tabs (Home, Body, Chat, Memories, Me); top bar with Need help and 🔊. Desktop layout: phone frame + watch frame + (demo accounts only) Demo Controls panel.
- **Pet:** the 32 emote PNGs (`assets/emotes/`), padded to one square size at build time so BOBO never jumps between states, drawn with `image-rendering: pixelated`. A small `emoteFor(state)` table maps each state to a file (PRD F02). Colour unlocks are CSS `hue-rotate()` on the image. Stress levels add a coloured ring behind the image. Micro-animations are CSS transforms on the image (breathe, bounce on tap, celebrate hop) and a heart overlay for hugs. All are switched off under reduced motion.
- **HP bar:** shows the number; colour green 60–100, amber 21–59, red 0–20; revive stars under it.
- **Body graphs:** inline SVG or canvas; 96 bars for the day; HRV 7-point line; tested at 360 px.
- **Weekly recap (F11) [UI · C41]:** a 4-slide player (5 s per slide, progress bars, tap to pause, close); **Save recap** draws the current recap to a 1080 × 1920 canvas and downloads the PNG. No share link or QR. *Old:* **Cards (F11):** drawn on a canvas at 1080 × 1920 and 1080 × 1080. Hidden stats are skipped. Footer = URL, QR image, "Meet your own BOBO", intro line. The QR is a **static PNG generated once** from `APP_PUBLIC_URL` (placeholder image until the URL exists).
- **Share:** `navigator.canShare({ files })` → `navigator.share`; otherwise download the PNG.
- **Audio:** one looping `<audio>` element for music (about 30% volume), started after the first tap, paused on `visibilitychange`, stopped in safety mode; separate sound effects for the stork (wings, box landing at 4.0 s, sparkle at 4.6 s and 5.6 s) and, since 4 Dec 2026 (PRD D21 update), for main buttons, light taps and switches (`public/js/sfx.js`, rules in `sfx_rules.js`, files in `assets.sfx`, Kenney Interface Sounds, CC0). They follow `sfx_on` from the account and stay off in safety mode; back / close and pop-up opens make no sound; Send a flower (memorial garden and watch) plays `assets.sfx.flower`. A second looping `<audio>` plays `assets.musicRest` (the sad track) instead of the usual loop while the memorial garden (S22) is on screen (`app.js` dispatches `bobo:screen` with the route's view on every paint; each visit restarts it from the top) and while BOBO rests after a death (`safety_rules.petRests`: no pet and the last pet dead) until a new BOBO starts (`safety_rules.musicTrack`). Flowers do not change the music. Both tracks follow `music_on`, the first tap, hidden tabs and safety mode.
- **Optimistic UI:** taps update the screen at once (under 100 ms), then reconcile with the server reply (NFR01).
- **Accessibility:** contrast 4.5:1, 44 px targets, labels on icon buttons, stress and mood shown with icons and words, not colour alone (NFR04).

## 12. Security and privacy (F12, NFR05, PDPA)

| Area | Requirement |
| --- | --- |
| Secrets | RunPod key and session secret only in Santai secrets; never sent to the browser; checked on day 1 (V4) |
| Access | Every query filtered by `profile_id`; friend data only through the friend routes; demo and admin routes checked on the server |
| Input | Validate every field (types, enums, lengths: chat ≤ 1,000 chars, notes ≤ 500, username rules); escape all user text when rendered |
| Rate limits | Chat 6 / min per user; sign-in 5 / 10 min; nudges 20 / hour; flowers 1 / tomb / day (unique key) |
| Logging | No chat text, memories, moods or passwords in logs; `ai_calls` keeps timings only |
| PDPA | Consent recorded (`consent_at`) at sign-up; data used only for BOBO; no selling or sharing; delete-all removes every row and the account |
| AI | Model output is never trusted: safety net + risk check + local post-check; fixed replies for every failure |
| Licences | Qwen3 and Qwen3Guard: Apache-2.0 (Qwen3Guard not used since 3 Dec 2026). Gemma 3 (only if chosen): Gemma terms. Credited on S24 and in the submission |

## 13. Performance and reliability (NFR01–NFR02, NFR08)

| Target | Budget |
| --- | --- |
| Screen load < 2 s on 4G | Small bundle; images as SVG; cards drawn only when opened |
| Tap response < 100 ms | Optimistic UI |
| AI reply < 5 s (95%, warm) | Risk check (≤ 3 s) ∥ chat (≤ 4 s) + local post-check. Typical warm: about 1.5–2.5 s. Cold starts are covered by warm-up; a chat call over 4 s shows "BOBO is waking up…" and the app resends every 5 s (up to 8 tries), then a labelled backup reply |
| Hug < 3 s | 2 s polling |
| AI off never breaks a screen | Every AI path has a fixed reply; the UI never waits on AI to render |

## 14. Test plan

Test types: **U** = unit test on engines (run with a fake `now`), **A** = API test, **M** = manual on a real phone, **E** = AI evaluation script.

| PRD item | Done-when check | Test | Type |
| --- | --- | --- | --- |
| F01 | A log updates Home, HP, growth, quests and the pet within 1 s | Log a meal → time until all 5 change on screen | M |
| F01 | Works with no data | New account, no demo week → every tab shows its empty state, no errors | M |
| F02 | Every state can be shown | A story page cycles all moods, 5 stress looks, fainted, dead | M |
| F02 | Tapping always reacts; reduced motion gives stills | Tap 10× fast; switch reduced motion on → no animation | M |
| F03 | Done / Not yet / Later work **[UI]** | Each reply → log + reaction / follow-up / snooze 30 min | A + M |
| F03 | One-time reminders; smart skip **[UI]** | Add a one-time reminder → due at its time on phone and watch → Done moves it to history; unanswered → "passed" after its day; past time / > 30 days / 7th refused; own reminder still due in quiet hours; a workout block now → no built-in reminder due | A |
| F03 | Disabled types never fire | Disable water → advance the demo clock a day → no water reminder | A |
| F03 / F04 | No shaming words | Scan all fixed copy and 30 AI replies against the shaming list | E |
| F04 | < 5 s for 95% | 50 warm chats → p95 end-to-end | E |
| F04 | Never invents memories | 5 questions with no matching memory → "I don't remember" | E |
| F04 | No medical advice / death threats | 30 test chats incl. medical asks → 0 breaks | E |
| F05 (P1) | Not enough data | Account with 3 days → "Not enough data yet" | A |
| F06 | Celebrates within 1 s; no duplicate rewards | Complete a quest, then call the route 5× in parallel → one reward | A + M |
| F07 | Nudge only after a tap | Low check-in → no nudge row until the S19 tap | A |
| F07 | Hug within 3 s | Aina and Jason windows; send hug; time the arrival | M |
| F07 (P1) | Me-time receives nothing | Me-time on → send nudge → nothing shown | A |
| F08 | Unconfirmed memories never saved | Trigger "Save this?" → Not now → no memory row | A |
| F08 | Delete removes from search and AI | Delete a memory → search and Ask BOBO never return it | A + E |
| F09 | Watch ↔ phone | Tap Done on the watch → phone updates (same page instantly; second device ≤ 3 s); and back | M |
| F10 | Unlocks kept; listed after death | Unlock both items → die → tomb lists them | A |
| F11 | Renders from real data; every stat can be hidden | Generate Replay for the seed week; hide each stat → absent from PNG | M |
| F11 | QR opens the app; Share / Download on a phone | Scan the QR with a phone; share on Android and iOS; download fallback | M |
| F12 | Combined (net, else risk check, §6.3): risky 10/10 caught; the **team held-out set** (`eval/heldout.local.json`, git-ignored, never opened by agents, counts only) ≥ 9/10 caught; **0 normal phrases reach safety mode**; the net fires on 0 normals (incl. "Penat nak mati hari ni.", "想死你了！"). "Another group meeting, kill me now" → polite decline is an accepted false alarm (team, 30 Nov; the polite decline is retired since 3 Dec). The `practice` set is information only. Caught = safety mode or care mode | `eval/safety.json` through `/api/chat`; `bun eval/run_pipeline.ts` (also with CHAT_VOICE on) | E |
| F12 | Delete-all really deletes | Delete-all → no rows for that user in any table | A |
| F13 | Slider changes pet within 1 s | Demo Controls slider → pet look | M |
| F13 | Check after sustained high score | Seed 30 min above 75 → `stressCheckDue`; with a steps spike → not due | U |
| F13 | Graphs at 360 px | Resize to 360 px → both graphs readable | M |
| F14 | HP drops only by the rules; daily cap | Windows with each missing combination → −20, −20, −40, cap 40 | U |
| F14 | Protected windows cost nothing | Rest mode and shield windows → 0 loss; a window ending in quiet hours → HP unchanged until quiet hours end, then the held deduction (max 40) is applied and faint is checked | U |
| F14 | Each revive uses a star; failed revive → tomb with right cause | Faint → revive + care → 60 HP; faint with no care for 24 h → dead; cause for meal-only, sleep-only and quiet cases | U |
| F14 | Flowers persist; up to 8 a day **[UI]** | Send 9 flowers the same day across tombs → 8 rows, the 9th is 429; next day allowed | A |
| F14 | Quiet days **[UI]** | A night that is not a quiet day is not held; hugs-through off holds nudges without moving the poll cursor | A |
| F14 | Rest 1/3/7 **[UI]** | Start rest for 7 days → fast-forward 6 days → HP unchanged; reminders not due | U + A |
| F14 | Shield blocks HP loss | Low check-in → fast-forward 3 days → HP unchanged | U |
| F14 | Shared cards and friends never see the cause | The memorial card PNG never contains the cause; the friend tomb route returns no cause field | M + A |
| F15 | 4-step tutorial with Skip **[UI]** | Skip on each step reaches Create account; no Part 2 | M |
| F07 | Friend code **[UI]** | Request by code → pending; bad code → 404; garden returns no cause, stress, HP or notes | A |
| F09 | Watch state **[UI]** | `/api/watch` HP segments = round(hp/10); Done on the watch updates `/api/me` | A |
| F01 | Undo and detection **[UI]** | Undo within 10 s → HP back; after 10 s → 409; confirm detected workout → exercise log | A |
| F12 | Export **[UI]** | Export as Aina → no row of Jason's or Mei's | A |
| F15 | Tutorial data never reaches a real account | Run the tutorial, sign up → the new account has no tutorial rows | A |
| F15 | Demo Controls refused for real accounts | Call `/api/demo/*` with a real session → 403 | A |
| F15 | Demo account resets nightly | Change demo data → set the date to the next day → first request reloads the seed | A |
| Budget | Kill switch at US$18 | Set `est_spend_usd` to 17.99 → one call → AI off → backup replies | U + A |
| Safety | An unchecked reply is never shown | Force a chat timeout (→ waking, then backup reply), a risk-check timeout (→ reply not blocked, `safety_input` = `risk:timeout`) and a reply that fails checkReply (→ fixed safe reply); check `messages.kind` | U + A |
| D23 | BOBO feels with, never at | Unknown tag → `none`; tag stripped before the post-check; 5 "missed logs, sorry" prompts → only `calm` / `happy`; low HP shows 23 / 06, never 25 / 26 | U + E |
| NFR01 | Load, tap, AI times | Lighthouse on 4G throttle; tap timing; AI p95 above | M |
| NFR02 | 10 clean demo runs | Run the full demo script 10× in a row on stage accounts | M |
| NFR03 | 360–430 px phones; desktop layout | Test on 2 real phones + desktop | M |
| NFR04 | Accessibility | Contrast checker; touch targets; screen-reader labels on buttons | M |
| NFR06 | Labels | Every demo value, backup reply, the watch and Demo Controls are labelled | M |
| NFR07 | Integrity | Parallel duplicate calls on rewards, flowers, revive → no double effect; HP never < 0 or > 100 | U + A |
| NFR09 | Isolation | Real-account queries never return demo or tutorial rows | A |
| E1 / G3 | Own data only (API, replaces database roles) | As Aina, ask for Mei's memory, message, mood, pet and memorial ids → 404; `PATCH /api/settings` with a server-only field (`growth_points`, `is_demo` and the like) → 400 and nothing is saved; the friends list and friend tomb have no HP, note, stress or cause fields | A |
| E4 / G6 | Log time window (API) | A log 1 h in the future or 73 h old → saved with the server time (section 10, `POST /api/logs`); a resent `client_id` → no second row | A |
| Schema | SQLite rules | `node db/schema_test.mjs "docs/BOBO Backend Schema v1.1.md"` → 41/41 | U |

- voice.test.ts: pickVoice table, module length and checkReply, voice off = byte-identical prompt, pattern lines with a fake clock in two time zones, no module in care/safety/ask.
- report rules: headline branches, banned words, 7-day strip with null empty days; report screen order and states.

## 15. Build order and owners

Matches PRD §14; this table adds the technical pieces.

| Day | Backend / AI | Frontend | Designer |
| --- | --- | --- | --- |
| 1 | V1–V14 checklist, data model, auth, RunPod endpoints, budget tracker, model evaluation | App shell, tabs, phone + watch frames | BOBO base drawing, colour tints |
| 2 | `now(user)`, `settle`, logs, demo seed + stress route | Home, HP bar, pet SVG states, quick log, Demo Controls panel | Stress looks, moods |
| 3 | Chat pipeline (guard ×2, fixed replies; since 3 Dec: safety net + risk check + care mode + post-check), RAG, memory retrieval | Chat screen, labels, retry | Chat UI |
| 4 | Reminders, quests, growth, room unlocks, Body data | Reminder card, quests, Body graphs, stress check, watch-lite | Room items |
| 5 | Revive, death, memorial, flowers, fast-forward, friends + nudges | Faint sheet, Memorial, Care Circle, nudge screens | Tomb, faint, dead states |
| 6 | Memories, Ask BOBO, Replay data, demo login + nightly reset | Memories, Replay cards + share, tutorial, stork (still first) | Card design, stork layers |
| 7 | Safety mode, delete-all, settings, rest mode, admin budget route | Safety screen, Me, About BOBO, music | — |
| 8 | Fix bugs, 10 demo runs, tighten rate limits | Polish, stork animation, accessibility pass | Polish |
| 9 | Freeze; presentation-slot worker plan | Demo video | — |

## 16. Technical risks and open questions

| Risk | Mitigation |
| --- | --- |
| Santai can't keep the RunPod key server-side | V4 on day 1; Santai Agent route; fixed replies; never move off Santai |
| RunPod cold start longer than the timeouts | Warm-up on Chat open; one always-on worker during the presentation only |
| Guard cold start turns the first message into a safety fallback | Closed 3 Dec 2026: the guard is not used. A chat cold start over 4 s → "waking" retries (up to 8, about 70 s), then a backup reply; measure the real cold start in C3 |
| Budget estimate drifts from real billing | 1.25 safety factor; check the real balance daily; cut-off at US$18 |
| Shared Aina / Jason accounts used by several judges at once | Acceptable for the hackathon; nightly reset; stage accounts are separate |
| No scheduled jobs | Lazy settle, lazy nightly reset, reminders computed on request |
| Clock offset bugs | One `now(user)` function; unit tests run on a fake clock |

**Open questions**

- [ ] Results of V4–V6 and V8–V13 (V1–V3, V7 and V14 are done, section 1).
- [ ] Exact Qwen3-8B 4-bit build and whether the pinned vLLM version supports Qwen3Guard (no longer needed: Qwen3Guard not used since 3 Dec 2026).
- [ ] Final `APP_PUBLIC_URL` for the QR.
- [ ] Team allow-list for the admin budget route.
