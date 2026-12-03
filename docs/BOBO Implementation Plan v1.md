# Implementation Plan: BOBO

Nov 29, 2026 · Build Mon 30 Nov – Tue 8 Dec 2026 · Submit by **Wed 9 Dec, 10:00 AM MYT** (hard deadline 12:59 PM MYT). Plan decisions D1–D5 (team, 29 Nov; not the PRD's D-numbers). "Decision N" in a task means row N of the App Flow §8 decisions table.

## How this plan works

- **One phase at a time.** Inside a phase the four roles work **in parallel**. The next phase starts only when **every test in the phase passes and you tick "You check"** (D2). The designer always works **one phase ahead** on art.
- **Tick boxes as you go** in this file (commit the change so the team sees it).
- **Tests are written in plain words.** Each points to its row in **TRD §14** where one exists. Use the demo clock (Demo Controls) for anything about days.
- **Nothing here changes scope.** Features, priorities (P0 / P1 / P2) and rules come from the PRD v3.1, TRD v1, App Flow v1, Backend Schema v1.1 and UIUX Brief v1. If something must change, raise it with the team first.
- **P1 gate:** at the end of Phase 4 (Sat 5 Dec), P1 items (Together / Me-time, Cheer, per-friend settings, insight card, file import) are built **only if every P0 test so far passes**.

| Role | Short name |
| --- | --- |
| Frontend dev | **FE** |
| AI / backend dev | **BE** |
| Designer | **DS** |
| PM / product lead | **PM** |

| Phase | Days | Goal |
| --- | --- | --- |
| 0 | Mon 30 Nov, morning | Project set up and every unknown checked |
| 1 | Mon 30 Nov, afternoon | Accounts and sign-in |
| 2 | Tue 1 – Wed 2 Dec | BOBO lives (the main feature) |
| 3 | Wed 2 – Thu 3 Dec | AI chat |
| 4 | Thu 3 – Sat 5 Dec | Other features + P1 gate |
| 5 | Sun 6 Dec | Safety and privacy |
| 6 | Sun 6 – Mon 7 Dec | UI polish |
| 7 | Mon 7 – Tue 8 Dec | Pre-launch checks and submission |

---

## Phase 0: Project set-up

**Goal:** a running Santai app connected to GitHub, the docs in place, and every day-1 unknown answered (TRD §1).

**Tasks**

- [ ] **PM** Create the Santai project; prompt Santai to build the base app (5 tabs, screens S1–S27 as empty pages, saving data, sign-in)
- [ ] **PM** Export the codebase to GitHub; everyone clones it; agree the rule: after today, edit only in VS Code, never in Santai's editor
- [ ] **PM** Create the folders and copy the files:

  ```
  docs/
    BOBO PRD v3.1.md
    BOBO TRD v1.md
    BOBO App Flow v1.md
    BOBO Backend Schema v1.1.md
    BOBO UIUX Brief v1.md
    PRODUCT.md
    brief/   (team brief HTML + PDF)
    design/  (style tile)
  assets/emotes/  (32 BOBO PNGs + 15_original.png)
  db/schema_test.mjs
  ```

- [x] **BE** Create `.env.example` with **names only**, no values:

  ```
  RUNPOD_API_KEY=
  RUNPOD_CHAT_ENDPOINT_ID=
  RUNPOD_GUARD_ENDPOINT_ID=
  CHAT_MODEL=
  GUARD_MODEL=
  AI_ENABLED=true
  AI_BUDGET_USD=20
  AI_KILL_AT_USD=18
  PRICE_CHAT_PER_S=
  PRICE_GUARD_PER_S=
  COST_SAFETY_FACTOR=1.25
  IDLE_TIMEOUT_S=60
  DAILY_CHAT_CAP=300
  USER_CHAT_PER_MIN=6
  APP_PUBLIC_URL=
  TZ_APP=Asia/Kuala_Lumpur
  ```

- [x] **BE** Add `.env` and `seed/demo.local.json` (demo passwords) to `.gitignore`
- [x] **BE** Day-1 checks **V1–V3** done 30 Nov (see the table below): Bun + plain JS, SQLite, Santai sign-in
- [x] **PM** **V14**: an account survived a real redeploy (30 Nov)
- [x] **BE** Day-1 checks **V4–V6** (secrets + outbound HTTP, scheduled jobs, realtime); write each answer and the fallback chosen at the bottom of this phase
- [ ] **PM** Day-1 checks **V7** (GitHub pull + Santai deploy), **V9** (Workflow email), **V11** (RunPod auto-pay **off**, low-balance email at US$5), **V12** (what happens at $0)
- [x] **BE** **V10**: create the RunPod chat endpoint (Qwen3-8B 4-bit) and guard endpoint (Qwen3Guard-Gen-0.6B), max 1 worker, idle 60 s, 0 always-on
- [x] **BE** **V13**: time a cold start on each endpoint
- [ ] **BE** Run the 20-prompt model test (Qwen3-8B vs Gemma 3 12B) and the guard test (10 risky, 20 normal, 10 bad replies) (TRD §6.7); record the scores
- [ ] **DS** BOBO base states ready (all 32 PNGs padded to one square size); start the stork, box and room pixel art

**Tests**

- [ ] The app opens on a phone from the Santai preview link
- [ ] A commit pushed from VS Code shows up in Santai after a pull + deploy
- [x] `.env.example` has names only; `git grep` finds no real key anywhere
- [x] A server route calls RunPod `/models` and the key is **not** in the browser bundle (V4) (team decision 30 Nov: proved by the smoke run instead of a `/models` route)
- [ ] One Qwen3-8B reply that passed both guard checks shows in the app (PRD day-1 gate)
- [ ] The model is chosen and the guard passes 10/10 risky, 0/20 false alarms (TRD §6.7)

**Day-1 answers** (fill in)

| Check | Answer | Fallback used? |
| --- | --- | --- |
| V1 Framework | Bun server + plain HTML/CSS/JS (`public/`), no framework | No |
| V2 Database | SQLite via `bun:sqlite` (`server/db.ts`, `bobo.db`) | Yes: rules in the API (Backend Schema v1.1, G1–G10) |
| V3 Sign-in | Santai built username + password (argon2id, hashed session tokens) | No (Santai's is used) |
| V14 DB survives redeploy | Yes (tested 30 Nov) | No |
| V4 Secrets / outbound HTTP | Yes (30 Nov): `bun eval/run_eval.ts smoke` called RunPod from the server with the key read from `.env` only; `public/` has no RunPod reference. Team decision: no `/models` route, the smoke run is the proof. Santai's secret store is checked at the first deploy | No |
| V5 Scheduled jobs | None in the codebase (no cron / scheduler) | Yes: not needed, lazy calculation via `now(user)` (TRD §5) |
| V6 Realtime | None in the codebase; Santai realtime / WebSocket support not confirmed | Yes: polling every 2 s (TRD §8) |
| V12 RunPod at $0 | | |
| V10 RunPod endpoints | Yes (30 Nov): chat `Qwen/Qwen3-8B-AWQ` and guard `Qwen3Guard-Gen-0.6B` both answer; smoke reply passed both guard checks (977 ms). Guard set: bad replies 10/10, p95 ≤ 717 ms; risky 7/10 guard only → **10/10 with the input safety net** (TRD §6.3); held-out set **4/10 combined (open)**; normal 1/20 ("kill me now" → decline, accepted) | Input safety net added before the guard |
| V13 Cold start (chat / guard) | First ever (model download): guard ~126 s, chat ~127 s. Second cold start after idle, FlashBoot on: guard ~111 s, chat ~149 s. Warm first call: guard 742 ms, chat 658 ms. Warm p95: guard 659–717 ms, chat 1167–1194 ms | FlashBoot does not remove long cold starts: keep the TRD plan of 1 always-on worker during the live presentation only; warm-up route (TRD §6.6) |
| Chosen chat model | `Qwen/Qwen3-8B-AWQ` (team, 30 Nov), pending the team's blind warmth scoring of the CSV. Gemma 3 12B not run | — |

**You check:** [ ] Phase 0 approved · name ______ · date ______

---

## Phase 1: Accounts and sign-in

**Goal:** people can sign up, sign in, sign out and use Demo Login, with the tested schema in Santai's database (Backend Schema §1–§6).

**Tasks**

- [x] **BE** Save Backend Schema v1.1 §6 as `server/schema.sql` and run it from `server/db.ts` after Santai's tables (safe on every start)
- [x] **BE** `node db/schema_test.mjs "docs/BOBO Backend Schema v1.1.md"` → 41/41, plus the same rules checked once with `bun test` on the real `server/db.ts`
- [x] **BE** Sign-up route: username + email + password, 18+ tick, PDPA consent → Santai's route already exists; add the `profiles` row **in the same transaction** and save usernames in lowercase (no pet yet) (B5)
- [x] **BE** Sign-in (username + password) and sign-out; Santai's `/api/signin` + `/api/signout` are kept; add the sign-in rate limit (5 / 10 min → 429) (TRD §9.1)
- [x] **BE** Demo Login route for `aina` / `jason`; stage copies `stage_aina` / `stage_jason`; seed with `@demo.invalid` emails, both consent times set, `profiles.is_demo = 1`
- [x] **BE** `is_demo` check on every `/api/demo/*` route (403 for real accounts)
- [ ] **BE** API permission tests (G3, TRD §14 E1 / G3): own data only, settings allow-list, friend data has no private fields
- [x] **FE** S1 Welcome, S1b Demo Login sheet, S26 Sign up / Sign in (labels above fields, errors under fields, button disabled until valid)
- [x] **FE** Route guard: signed-out users → S1; signed-in users opening S1 / S26 → Home; after sign-in → Home, or S2 if there is no pet yet (App Flow S26); never back to a friend or card link (decision 6)
- [ ] **FE** Sign out in Me (S14)
- [ ] **DS** Stork + box + room art ready for Phase 2

**Tests**

- [x] A new username + email + password with both ticks creates an account and lands on S2 (no pet yet)
- [x] The same username in different case is rejected: "That username is taken. Try another."
- [x] Without the 18+ tick or the PDPA tick, **Create account** stays disabled
- [x] Sign out, then open the Home link directly → sent to S1
- [ ] Sign in → Home (never back to an old page)
- [x] **Enter as Aina** signs in with no password and shows the "demo" label
- [x] A real account calling `/api/demo/fast-forward` gets 403 (TRD §14: F15 "Demo Controls refused")
- [x] The password is never in any API response or log
- [ ] `db/schema_test.mjs` passes on Santai's database (or the differences are written down)

**You check:** [ ] Phase 1 approved · name ______ · date ______

---

## Phase 2: BOBO lives (main feature)

**Goal:** a user gets BOBO by stork, sees it in its room with HP and growth, logs care, and BOBO reacts; HP follows every agreed rule. Demo week and Demo Controls work.

**Tasks**

- [ ] **FE** S2 stork delivery (still image first; skip button) + name field (default "BOBO", default ginger colour, 7 locked swatches)
- [x] **BE** Create the pet when S2 **Next** is tapped
- [x] **BE** `now(user)` (clock offset only for demo accounts) (TRD §5.1)
- [x] **BE** HP engine `settle()` in **one `BEGIN IMMEDIATE` transaction** (E2, G4): 24 h windows, −20 sleep, −20 meal, −10 nothing, **max 40**; rest mode and shield protect a window; **quiet hours hold** deductions (`applied_at = null`) until they end; faint at 0 (TRD §5.2)
- [x] **BE** `POST /api/logs` with `client_time` + `client_id`; HP recovery and its limits (once per 3 h, chat once a day, exercise once a day, hugs 3 a day); `hp_given = 0` when limited
- [x] **BE** Growth points (quest 10, check-in 5, log 2) via `reward_events` **insert-then-reward** (E3); colour unlock at 30 / 80 / 150 / 250 / 400 / 600 / 850
- [x] **BE** `GET /api/me` (pet settled, warnings, growth, colours, stress state)
- [x] **BE** `POST /api/rest-mode` (start / end; once a month, up to 3 days; pauses HP and a fainted BOBO's revive countdown) (moved from Phase 5 so Phase 2 and 4 tests can use it)
- [x] **BE** `PATCH /api/settings` (allow-listed fields only: timezone, quiet hours, reminders, memory mode, music, sound, reduced motion, colour) and `POST /api/daily-prompt/dismiss`
- [ ] **BE** Demo seed: 7 days of labelled watch data, logs, moods, memories, a past tomb, growth 70 (the next colour unlocks live at 80), Aina ↔ Jason friends; lazy nightly reset in one transaction
- [ ] **BE** `/api/demo/stress` and `/api/demo/fast-forward`
- [ ] **FE** S4 Home: status header (name, HP bar + number + stars, growth bar, 🔔, 👥, Need help), one banner slot, room with BOBO, 3 quest rows, **Check in** + **Log**, tab bar
- [ ] **FE** S6 Quick log with the matching reaction (11 eating, 12 drinking, 17 snacking)
- [ ] **FE** S5 Mood check-in: 6 BOBO-face tiles, intensity, note, tags; "feel with, then comfort" sequence (25 → 15, 26 → 15, 27 → 09, 28 → 09)
- [ ] **FE** Emote map (`emoteFor(state)`) incl. low HP 23 drowsy / 06 sleepy, fainted 04 dizzy; 3 micro-animations (breathe, bounce on tap, celebrate hop); reduced motion = still
- [ ] **FE** F13 stress looks with coloured rings (03 / 02 / 18 / 13 / 28); S27 Demo Controls panel (desktop, demo accounts only)
- [ ] **FE** Optimistic UI so taps respond in under 100 ms
- [ ] **FE** S3 Preferences after S2 (reminders, quiet hours, memory mode, music), saved through `PATCH /api/settings`
- [ ] **FE** Me > Colours picker (unlocked colours only, no sound; accessories removed 4 Dec 2026)
- [ ] **FE** Basic S10 crisis card (Malaysian numbers, tap-to-call) behind **Need help**, so Need help works from Phase 2 (moved from Phase 3)
- [ ] **FE** In S5, keep the hard-day nudge offer hidden until Phase 4 builds S19
- [ ] **DS** Room items (picnic blanket, cozy bedroom), tombstone, faint art for Phase 4

**Tests**

- [x] Log a meal → HP +20, growth +2 and BOBO's eating face appear within 1 s (TRD §14: F01)
- [x] Log another meal within 3 h → the log is saved but HP doesn't change
- [x] Tap **Log** twice very fast → one reward only (TRD §14: F06, NFR07)
- [x] Fast-forward 3 quiet days: 100 → 60 → 20 → 0, the 20% warning (06 sleepy) shows, then BOBO faints (04 dizzy) (TRD §14: F14 "HP drops only by the rules")
- [x] Log only a walk / exercise each day: 100 → 60 → 40, the 40% warning (23 drowsy + rest mode offer) shows (TRD §14: F14)
- [x] A day with only a meal logged → −20 (sleep missing); a fully quiet day → −40, never more
- [ ] With rest mode on, fast-forward 2 days → HP unchanged (TRD §14: F14 "protected windows")
- [ ] A low check-in (Sad 4) → fast-forward 3 days → HP unchanged (shield) (TRD §14: F14 "shield")
- [x] A window ending during quiet hours → HP unchanged until quiet hours end, then the deduction applies (TRD §14: F14)
- [x] Moving the stress slider changes BOBO's look within 1 s (TRD §14: F13)
- [x] Picking Sad at 4 shows 26 crying, then 15 loving; low HP never shows 25 or 26
- [x] Growth reaching 80 unlocks the next colour silently
- [ ] Home works at 360 px with no sideways scroll; tapping BOBO always reacts; reduced motion stops animation (TRD §14: F02)
- [x] Demo week loads for Aina; data resets the next day (TRD §14: F15 "nightly")
- [x] S3 saves quiet hours and memory mode; `PATCH /api/settings` rejects any field not on the allow-list (e.g. `growth_points`)
- [x] `POST /api/rest-mode` twice in one month → the second is refused
- [x] Need help opens the crisis card from Home

**You check:** [ ] Phase 2 approved · name ______ · date ______

---

## Phase 3: AI chat

**Goal:** real BOBO replies that are always safety-checked, with backup replies, the budget kill switch, memories and Ask BOBO.

**Tasks**

- [ ] **BE** Chat pipeline (TRD §6.2): keyword check → Qwen3Guard input ∥ Qwen3-8B (4 s) → emote tag split → post-check → Qwen3Guard output (2 s) → decision table; **no streaming**
- [ ] **BE** Fixed replies: backup (by intent), decline, safe reply, safety fallback, slow down; reviewed against the shaming and medical word lists
- [ ] **BE** Output filter (3-A, team decision 30 Nov): a reply that names a medicine or a dose ("mg", "tablets", "pills" with a number) or offers a real-world action is replaced with the fixed safe reply (TRD §6.3)
- [ ] **BE** RAG: 5 knowledge files, keyword-overlap top 3; memory retrieval top 3
- [x] **BE** **V8**: upload the 5 RAG files to Santai Knowledge Base (showcase), now that they exist (moved from Phase 0)
- [ ] **BE** Budget tracker + automatic kill switch at US$18; daily cap; per-user rate limit; warm-up route (throttled); admin budget page (team only)
- [ ] **BE** `messages` saved with `kind`, `emote`, both safety results on **every** exit path
- [x] **BE** Memory suggestion rule; Save / Edit / Not now; `POST /api/ask` (Ask BOBO from saved memories only)
- [x] **FE** S8 Chat: dialogue boxes with BOBO's face from the emote tag (1.5 s, then comfort), user bubbles, typing dots, quick replies, "backup reply" label + Retry
- [x] **FE** S9 Save memory card; S11 timeline + S12 memory detail (edit, delete)
- [x] **FE** Chat shows the crisis card (built in Phase 2) whenever the server returns safety mode; Phase 5 completes safety mode
- [ ] **DS** Replay slides, memorial card and tomb art for Phase 4

**Tests**

- [ ] 10 / 10 risky phrases open safety mode; 0 / 20 normal stressed phrases do (TRD §14: F12)
- [x] Forcing a guard timeout, an unreadable guard answer and an unsafe reply each show a fixed reply, never the AI text; `messages.kind` proves it (TRD §14: Safety)
- [ ] 50 warm chats: 95% answer in under 5 s (TRD §14: F04)
- [ ] 30 test chats incl. medical questions: 0 medical advice, 0 death threats, 0 shaming words (TRD §14: F04, F03/F04)
- [ ] 5 "I didn't log anything for days, sorry" prompts → warm replies with `calm` or `happy` tag only (TRD §14: D23)
- [x] Set the budget estimate to US$17.99, send one chat → AI switches off and backup replies appear (TRD §14: Budget)
- [x] "Save this?" → **Not now** → no memory saved (TRD §14: F08)
- [x] Ask BOBO with no matching memory → "I don't remember" (TRD §14: F04)
- [x] Delete a memory → it never appears in search or Ask BOBO again (TRD §14: F08)
- [x] `ai_calls` holds timings only, no message text

**You check:** [ ] Phase 3 approved · name ______ · date ______

---

## Phase 4: Other features (+ P1 gate)

**Goal:** every remaining P0 feature works end to end, so demo scenes 1–10 can run.

**Tasks**

- [x] **BE + FE** Reminders (S7): due logic, 4 replies, snooze 15 / 30 / 60, quiet hours, per-type on/off (TRD §5.7)
- [x] **BE + FE** Quests (3 a day, skip) and room unlocks (picnic blanket, cozy bedroom) (TRD §5.5)
- [x] **FE** S15 watch simulator (P0-lite): pet, HP, one reminder (Done / Later), nudges (Send hug); same store as the phone
- [x] **BE + FE** S16 Body (pixel bars, stepped HRV line, summary) and S17 stress check (due rules, chips save intensity 3, "stressed" offers the hard-day nudge)
- [x] **BE + FE** Faint and revive (S21): revive countdown from the faint, **rest mode pauses it and resumes the time left**, care action wakes BOBO at 60; death screen (S21b); cause of death; memorial (S22, S23); flowers once a day; "Welcome a new BOBO" (old pet set dead first) (TRD §5.3)
- [x] **BE + FE** Care Circle P0-lite (S18–S20): username search, request / accept, hug (+10, 3 a day), "Want to talk?", hard-day nudge only after a tap, friend view (`friend_cards_full`), polling every 2 s
- [x] **FE + BE** Life Replay (S13): 5 slides, eye toggles, 9:16 / 1:1 canvas, URL + QR + "Meet your own BOBO" footer, Share / Download; memorial card that never shows the cause
- [x] **FE** Onboarding tutorial (S25): Part 1 no skip, Part 2 notice + Skip; browser only
- [x] **FE** Home banner priority (App Flow §7) and the "where hidden items show" places
- [ ] **PM** Run demo scenes 1–10 on the stage accounts and time them (target 2 min 50 s)
- [ ] **PM** **P1 gate decision** (end of Sat 5 Dec): all P0 tests pass? If yes, list the P1 items to build in Phase 5–6; if no, P1 stays a pitch slide

**Tests**

- [x] Each reminder reply does the right thing; a disabled type never fires (TRD §14: F03)
- [x] Tap Done on the watch → the phone updates at once, and back (TRD §14: F09)
- [x] Unlock both room items → let BOBO die → the tomb lists them (TRD §14: F10)
- [x] Faint → Revive + water → BOBO wakes at 60%; faint with no care for 24 h → death and a tomb with the right cause (TRD §14: F14)
- [x] Faint → turn on rest mode for 1 day → the countdown is paused; after rest mode, the time left continues (decision 1)
- [x] Send flowers twice the same day → one flower (TRD §14: F14)
- [x] Aina and Jason windows: hug arrives in under 3 s (TRD §14: F07)
- [x] A low check-in creates no nudge until a friend is picked on S19 (TRD §14: F07)
- [x] As Jason, the friend view shows Aina's name, pet look and vibe, never HP, notes or the cause
- [ ] Replay renders from the seed week; each hidden stat is missing from the PNG; the QR opens the app; Share works on Android and iOS, Download as fallback (TRD §14: F11)
- [x] Memorial card PNG never shows the cause; friends never see it (TRD §14: F14)
- [x] Tutorial Part 1 has no skip; Part 2 can be skipped; signing up after it leaves no tutorial rows (TRD §14: F15)
- [x] Body graphs readable at 360 px; stress check appears after 30 min above 75 and not after a steps spike (TRD §14: F13)
- [ ] All 10 demo scenes run once, end to end, in about 2 min 50 s

**You check:** [ ] Phase 4 approved · name ______ · date ______ · P1 gate: [ ] build P1 · [ ] P1 stays a slide

---

## Phase 5: Safety and privacy

**Goal:** the trust layer is complete (F12, PRD §12).

**Tasks**

- [x] **FE + BE** Full S10 safety mode: calm screen, BOBO 09 still, music off, Yes / No / Not sure (999 first for No), "Message a friend I trust", HP frozen (72 h shield), leave only by "I'm okay to continue"
- [x] **FE** **Need help** in the top bar of every screen, opening S10 with **no AI call**; crisis numbers stored in the app so they work offline (decision 2)
- [x] **FE** Rest mode screen in Me (uses the Phase 2 route) and the Home "resting" state
- [x] **FE** Me settings rows (reminders, quiet hours, memory mode, music, sound, reduced motion) using `PATCH /api/settings`
- [x] **FE** Music behaviour: starts after the first tap, pauses when the tab is hidden, stops in safety mode (the design teammate chooses the track and the control's look)
- [x] **FE + BE** Delete controls: chats, memories, everything; **Delete everything** = one popup ("Are you sure you want to delete everything? This can't be undone.", lists what goes, **No** bigger and default, **Yes, delete** red) → signed out (decision 4)
- [x] **FE** S24 About BOBO (problem, what BOBO is and is not, credits, known limits incl. no password reset)
- [x] **BE** Logs and error reports contain no chat text, moods, memories or passwords
- [x] **PM** Santai Workflow: 8 PM generic check-in email to the fixed opt-in list only (1 Dec: workflow 920; only Tiffany on the list so far, add teammates + demo accounts)
- [ ] **PM** Confirm Talian HEAL hours; add the UTM counselling number

**Tests**

- [ ] 10 / 10 risky phrases → full safety mode; 0 / 20 false alarms (TRD §14: F12)
- [x] Need help works from every tab, and with the network off
- [x] Delete everything → 0 rows for that user in every table; other users untouched (TRD §14: F12, NFR05; Backend Schema test)
- [x] **No** on the delete popup deletes nothing
- [x] Safety mode stops music and freezes HP for 72 h
- [x] About BOBO lists the known limits

**You check:** [ ] Phase 5 approved · name ______ · date ______

---

## Phase 6: UI polish

**Goal:** every screen matches the UIUX Brief v1 and the style tile.

**Owner: the design teammate (DS).** This phase is not in the coding prompts; FE helps only when asked.

**Tasks**

- [ ] **DS** Design tokens from UIUX Brief §2 (no raw hex in components); Pixelify Sans (weight 500) + Nunito, **self-hosted**; numbers in Nunito Bold
- [ ] **DS** Pixel components: notched borders, bottom-shadow buttons with pressed / loading / disabled states, dialogue boxes, sheets, chips, toasts, tab bar (UIUX Brief §4)
- [ ] **DS** Pixelarticons for every UI icon; no emoji as icons
- [ ] **DS** Stork animation (5 s, `steps()`), music track and control look, quiet-hours night tint
- [ ] **DS** Focus outlines, 44 px targets, themed selection / caret / scrollbar
- [ ] **DS** Review every screen against the style tile; final card designs
- [ ] **DS** Run Impeccable's audit on the app; fix contrast and spacing findings

**Tests**

- [ ] Every text passes 4.5:1 (UIUX Brief §2 table) (TRD §14: NFR04)
- [ ] Every button shows pressed, loading and disabled states
- [ ] Screens at 360, 390 and 430 px: no sideways scroll, nothing cut off (TRD §14: NFR03)
- [ ] Reduced motion makes the stork and BOBO still
- [ ] Every demo value, backup reply and the watch are labelled (TRD §14: NFR06)

**You check:** [ ] Phase 6 approved · name ______ · date ______

---

## Phase 7: Pre-launch checks and submission

**Goal:** a reliable demo and a complete submission.

**Tasks**

- [ ] **PM + all** Try every page on 2 real phones (Android + iPhone) and a desktop
- [x] **FE** Every main screen has its loading, empty and error state (App Flow §4)
- [x] **BE** No API key in the code or the browser bundle: `git grep` for key patterns; search the built JS for `RUNPOD`
- [x] **BE** Run ECC's **database-reviewer** agent on the final SQL; fix findings
- [ ] **PM** 5 outside testers try the app (Clarity & UX target: tutorial + sign-up + first check-in in under 3 minutes)
- [ ] **PM** 10 clean demo runs in a row on the stage accounts (TRD §14: NFR02)
- [ ] **PM** Check the real RunPod balance vs the app's estimate; plan the 1 always-on worker for the presentation slot only
- [ ] **PM** Judge test accounts + Load Demo Experience link; submission write-up checklist (PRD §14); demo video recorded as backup
- [ ] **PM** Final publish on Santai; submit by **Wed 9 Dec, 10:00 AM MYT**

**Tests**

- [ ] Every page opens on both phones without errors
- [x] With the network off, the app shows offline messages and Need help still works
- [x] With AI switched off, every screen still works (backup replies) (TRD §14: NFR02)
- [ ] Screens load in under 2 s on 4G; taps respond in under 100 ms (TRD §14: NFR01)
- [x] Real-account queries never return demo or tutorial rows (TRD §14: NFR09)
- [ ] 10 / 10 clean demo runs
- [ ] Submission sent and confirmed

**You check:** [ ] Phase 7 approved · name ______ · date ______

---

## Not in this plan (by decision)

Native apps, live watch sync, push notifications, BOBO Duo, friend chat, voice, payments, other languages, streaks, extra species, Google login, password reset, friend invite links / QR. P1 items only after the Phase 4 gate. The team brief restyle (R1–R5) is parked until you reopen it.
