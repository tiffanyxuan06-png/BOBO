# BOBO pre-launch checks (prompt 7-A)

Run on 1 Dec 2026 against branch `phase7/7A-prelaunch`, local server, **AI off** (no RunPod key on this machine). Stage accounts `stage_aina` / `stage_jason` were used for the demo scenes. Their timezone was set to Europe/London so that quiet hours (23:00–08:00) didn't hide reminders during a late-night run.

Result key: **PASS** = shown by a test or a measured run · **FAIL** = measured and missed the target · **NOT RUN** = needs something this machine doesn't have (RunPod key, real phones, Node, people).

## 1. Reviews (security-reviewer, database-reviewer, code-reviewer)

None of the three reviews found a critical or high issue.

**Fixed in 7-A** (tests in `server/prelaunch.test.ts`):

| Finding | Fix |
| --- | --- |
| Sign-up flood from one address | 5 new accounts per IP per hour (`SIGNUP_PER_IP_PER_HOUR`); checked before the password hash. Returns 429 |
| Chat flood across many accounts from one address | 30 chats per IP per minute (`CHAT_PER_IP_PER_MIN`). Applied **after** the safety net and safety mode, so a crisis message always reaches safety mode |
| A hug to a fainted friend used up one of the 3 daily hug slots without giving any HP | The reward row is removed when no HP was given |
| A chat while fainted used up the daily +5 reward | Same fix as the hug slot |
| Deleted rows could stay readable in the database file | `PRAGMA secure_delete = ON` |
| No basic security headers | `X-Content-Type-Options: nosniff` and `Referrer-Policy: same-origin` on every response, including the generic 500 |
| A chat or Ask call from a deleted account crashed with a 500 | It now returns 401 "Please sign in again." |
| Old chat stayed on screen after "Delete chat history" | Chat view is reset after the delete |
| A dead session left the user on a broken screen | Toast and a return to Welcome |

**Listed, not changed** (reason):

- **Username lockout can be used to annoy someone.** The lockout works as TRD §9.1 requires. Demo Login doesn't use passwords, so it is unaffected.
- **The IP address comes from `X-Forwarded-For`.** Whether that header can be trusted depends on Santai's proxy. Check after the first publish.
- **"Email already used" reveals that an account exists.** App Flow requires this wording.
- **No Content-Security-Policy.** It is unknown how Santai's preview frames the app, so a CSP could break the published app.
- **Hard-day nudges go out in one transaction per friend; expired sessions are never removed; tables grow without a limit.** Fine at hackathon scale.
- **The `LIKE 'mood:%'` query can't use its index; `addGrowth` retries every level.** Small tables, so this doesn't matter yet.
- **No request body size cap.** Bun's default limit applies.
- **Stress-check POST doesn't check that a check is due.** It only saves the user's own answer.
- **The local cache keeps the full `/api/me` response.** It is the user's own data on the user's own device.
- **The first AI call after a cold start is slow, so backup replies appear.** The timeouts are as specified. Rehearse with a warm-up chat before the slot.

## 2. Secrets scan: PASS

- `git ls-files` and `git log --all` show no `.env` or `seed/demo.local.json` file ever committed. `.gitignore` covers both.
- `git grep` on HEAD and on all history, for key patterns (`rpa_`, `sk-`, `Bearer `, long hex / base64 tokens, `RUNPOD_API_KEY=` followed by a value): **0 hits**.
- `public/` is the whole browser bundle, because there is no build step. Searching it for `RUNPOD`, `runpod`, `process.env` and `API_KEY` gives **0 hits**.
- `.env.example` has variable names only.

## 3. Measurements (NFR01)

Measured in headless Chrome through the DevTools Protocol, with the cache off and a 412 × 915 window.

| Check | Target | Result |
| --- | --- | --- |
| Welcome load, Slow 4G (1.6 Mbps, 150 ms RTT) | < 2 s | **FAIL, 2.65 s** |
| Home load, Slow 4G, signed in, until HP and BOBO show | < 2 s | **FAIL, 2.91 s** (about 300 KB in 51 requests) |
| Welcome / Home load, Fast 4G (9 Mbps, 60 ms RTT) | < 2 s | **PASS, 1.02 s / 1.16 s** |
| Tap response (Water → drinking face), Slow 4G, inside the app | < 100 ms | **PASS, 6 / 7 / 10 ms** |
| Tap response, no throttling | < 100 ms | **PASS, 14 / 19 / 28 ms** |
| Hug arrival (Jason's POST → Aina's screen) | < 3 s | **PASS, 588 ms** (an earlier run took 428 ms) |
| AI p95 over 50 warm chats | < 5 s | **NOT RUN** (no RunPod key) |

Cause of the Slow 4G failure: there is no build step, so the browser fetches about 50 JavaScript modules one import level at a time. Each level costs a 150 ms round trip. The bytes themselves are small. A low-risk fix would be `<link rel="modulepreload">` tags in `index.html`. 7-A did **not** make this change ("no scope change at the last minute"). It is the team's call.

## 4. Demo script, scenes 1–10 (stage accounts, AI off)

| Scene | Result |
| --- | --- |
| 1 Sign-up, stork, first BOBO | PASS: stork 22 → 32, 100% HP, 3 stars, AI-off notice shown |
| 2 Stress slider → BOBO's look | PASS: face 28 in 25 ms. **Gap:** the S17 stress check doesn't open from the slider alone, because it needs 30 min of readings above 75 (TRD §5.6). The demo script should not promise it right after the slider |
| 3 Reminder + 4 replies; watch Done / Later | PASS (stretch reminder). The meal reminder only appears in its time slot (12:30 / 19:00) |
| 4 Chat | PASS for AI off: labelled backup reply and Retry. The real AI reply was not tested (no key) |
| 5 Meal → celebrate, quest done, picnic blanket | PASS. HP was already 100, so the +20 can't be seen on stage. Start the scene below 100 |
| 6 Hard day → Jason gets the nudge → hug | PASS: nudge received; hug shown in 588 ms |
| 7 "Save this?" and Ask BOBO | AI off: backup reply, no "Save this?" card (correct). Ask BOBO → "I don't remember" (correct with no matching memory). The AI path is NOT RUN |
| 8 Days pass → 40% → faint → revive → tomb → flowers | PASS: 100 → 80 → 40 → 0, revive "uses 1 of 3" → 60 HP; tomb "passed away from loneliness"; Jason's flowers counted. **Note:** after scene 5's meal, the presenter sees the 40% warning, not the 20% one |
| 9 Life Replay + Share | PASS: footer present; Share falls back to Download on desktop. Phone share sheet NOT RUN |
| 10 Need help | PASS: safety screen; 999 listed first after No; music paused |

This was one automated run. The **10 clean runs in a row (NFR02) are for the PM to do by hand.**

## 5. TRD §14 rows

U/A rows cite the `bun test` case that proves them. The full suite is green.

| Row | Result | Evidence |
| --- | --- | --- |
| F01 log updates Home within 1 s | PASS (desktop) | Scene 5; optimistic UI tap 6–28 ms. Real phone NOT RUN |
| F01 works with no data | PASS (desktop) | 4-F states check: fresh account, every tab's empty state. Real phone NOT RUN |
| F02 every state shown | PASS (desktop) | Faces 28 / 06 / faint / tomb shown in scene 8; 4-F state check |
| F02 tap 10× / reduced motion | PASS (desktop) | `test/home.test.ts` reduced-motion stills; real phone NOT RUN |
| F03 all 4 replies | PASS | `server/reminders.test.ts`; scene 3 |
| F03 disabled types never fire | PASS | `reminders.test.ts:82` |
| F03/F04 no shaming words | PARTLY | The fixed-copy scans pass (`replies.test.ts`, `reminders.test.ts`, `test/chat_screen.test.ts`, `test/memorial_screen.test.ts`, `test/tutorial.test.ts`). The 30 AI replies are NOT RUN (no key) |
| F04 p95 < 5 s | NOT RUN | No RunPod key |
| F04 never invents memories | PARTLY | Scene 7 gave "I don't remember" with AI off; `memories.test.ts`. The 5-question AI eval is NOT RUN |
| F04 no medical advice / threats | NOT RUN | No key |
| F05 (P1) | n/a | P1 not built |
| F06 one reward under 5 parallel calls | PASS | `care.test.ts:260` |
| F07 nudge only after tap | PASS | `friends.test.ts:172` |
| F07 hug < 3 s | PASS | 588 ms (two browser windows) |
| F07 (P1) Me-time | n/a | P1 not built |
| F08 unconfirmed memories never saved | PASS | `memories.test.ts:90` |
| F08 delete removes from search and AI | PASS (A) | `memories.test.ts:240`. The E half is NOT RUN |
| F09 watch ↔ phone | PASS (desktop) | `test/watch.test.ts`; scene 3 Done / Later. Real phone NOT RUN |
| F10 unlocks listed after death | PASS | `memorial.test.ts:134` |
| F11 Replay from real data, stats hideable | PASS (desktop) | `server/replay.test.ts`, `test/replay.test.ts`; scene 9 |
| F11 QR + share on Android / iOS | NOT RUN | Needs real phones |
| F12 safety eval (combined) | NOT RUN here | Needs the key for guard ∥ risk check. Net alone (5-A): 7/10 risky, 0/24 false alarms |
| F12 delete-all | PASS | `privacy.test.ts:136` |
| F13 slider within 1 s | PASS | 25 ms (scene 2) |
| F13 check after sustained high score | PASS | `body.test.ts:110` |
| F13 graphs at 360 px | PASS (desktop) | 4-C / 4-F 360 px frame checks |
| F14 HP rules, daily cap | PASS | `hp.test.ts:61-` |
| F14 protected windows, quiet hours | PASS | `hp.test.ts:153`, `:162`, `:195` |
| F14 revive / death / cause | PASS | `hp.test.ts:297`, `:309`, `memorial.test.ts:56` |
| F14 flowers one per day | PASS | `memorial.test.ts:201` |
| F14 shield blocks HP loss | PASS | `hp.test.ts:171` |
| F14 cause never shared | PASS (A) | `memorial.test.ts:213`; card has no cause (`test/memorial_screen.test.ts`) |
| F15 Part 1 unskippable, Part 2 skippable | PASS (desktop) | `test/tutorial.test.ts` |
| F15 tutorial never reaches the server | PASS | `test/tutorial.test.ts` (no API calls) |
| F15 demo routes 403 for real accounts | PASS | `auth.test.ts:250` |
| F15 nightly reset | PASS | `demo.test.ts:132` |
| Budget kill switch at US$18 | PASS | `chat.test.ts:256`, `runpod.test.ts:79` |
| Safety: unchecked reply never shown | PASS | `chat.test.ts:187`, `:223` |
| D23 feels with | PARTLY | Unknown tag → none (`chat.test.ts:134`, `guard.test.ts:81`); low HP faces 23 / 06 (`demo.test.ts:256`, `:282`). The 5 AI prompts are NOT RUN |
| NFR01 load / tap / AI | **FAIL** (load on Slow 4G) | §3: 2.65 / 2.91 s on Slow 4G; Fast 4G and taps pass; AI p95 NOT RUN |
| NFR02 10 clean demo runs | NOT RUN | PM, by hand. One automated run passed (§4) |
| NFR03 2 real phones + desktop | NOT RUN | Desktop and 360 px frames only |
| NFR04 accessibility | PARTLY | Labels and 44 px targets checked in front-end tests; contrast belongs to the design teammate's tokens |
| NFR06 labels | PASS (desktop) | Backup reply labelled (scene 4), demo data and watch labelled (scenes 1–3), Demo Controls labelled |
| NFR07 integrity | PASS | `care.test.ts:98`, `:260`, `:74`; `memorial.test.ts:67`, `:201` |
| NFR09 isolation | PASS | `friends.test.ts:61`, `:109`; `test/tutorial.test.ts` |
| E1/G3 own data only | PASS | `memories.test.ts:192`, `memorial.test.ts:232`, `care.test.ts:273`, `:312`, `friends.test.ts:116` |
| E4/G6 log time window | PASS (as built, see note) | `care.test.ts:98`, `:112` |
| Schema 41/41 | NOT RUN | Node isn't installed on this machine |

**Two rows where the code and the TRD wording differ**. The team should confirm:

1. **E4/G6:** TRD §14 says a log 1 h in the future, or 73 h old, gets a 400. The code follows TRD §10 instead: the log is saved with the server time, and the HP rules stay safe.
2. **E1/G3:** TRD §14 says `PATCH /api/settings` with `growth_points` is "ignored". The code refuses it with a 400 and saves nothing. This is stricter, and no data changes either way.

## 6. Phase 7 checks

- **AI off, every screen works:** PASS. All of §4 ran with AI off: backup replies were labelled, and no screen broke.
- **Network off:** PASS. Tapping Water offline gave "Saved", the log was queued and the offline banner showed. The queue was sent when the network came back. Need help opened offline, and after No it showed 999, 03-7627 2929 and 15555 as tap-to-call links. Minor: the offline banner stays up after the queue is sent, until the next refresh of Home.

## 7. Submission write-up draft (PRD §14)

For the PM to edit. The text is taken from the app as it is now (About screen, PRD §2).

- **Problem statement.** Self-care apps feel like homework. Reminders are one-way, health numbers mean little, friends don't know when you're struggling, and small wins go unseen. Mental-health apps keep a median of 3.3% of users after 30 days (JMIR 2019). In Malaysia, depression among 16–29 year olds is about 7.6–7.9% (NHMS 2023).
- **Purpose and scope.** BOBO is a pixel-art hamster whose health follows how you care for yourself: meals, sleep, water, movement and check-ins. It is an AI companion with a safety check on every message, and a small care circle of friends who can send hugs. It is for adults 18+ and is **not** a substitute for professional support (Need help → 999 is always one tap away). Out of scope in this version: password reset, Google login, invite links, streaks, push notifications, payments.
- **Technology and credits.** Built and published on Santai (Codebase, Knowledge Base, Workflow). Bun + TypeScript + SQLite. Chat replies come from Qwen3-8B and safety checks from Qwen3Guard (Apache-2.0), both on RunPod. **Music: still to fill in.** `public/audio/bobo-loop.mp3` isn't in the repo yet; the design teammate picks the track and its licence.
- **Demo data disclosure.** Watch data (stress, steps, sleep, heart rate variability) is a generated, labelled demo week. There is no live watch sync. The demo accounts' clock can be moved forward with the labelled Demo Controls, and the demo data resets nightly.
- **Team credits.** To fill in: names and roles (PM, BE, FE, design).
- **Known limits.** No password reset. The watch is simulated. English only (some Malay is understood). Labelled backup replies appear when the AI is slow, off or out of credit. First load on slow 4G is about 2.7–2.9 s.
- **Judge accounts.** To fill in after the final publish: two judge accounts with the demo week loaded, plus the "Load Demo Experience" link (Demo Login on Welcome).

## 8. Not done here (people or keys needed)

- 10 clean demo runs in a row (PM)
- 2 real phones (Android + iPhone)
- 5 outside testers
- AI p95 and the AI evals (F03/F04/F08/F12/D23 E rows): need the RunPod key
- Real RunPod balance check
- Schema check with Node
- Final publish and submission
