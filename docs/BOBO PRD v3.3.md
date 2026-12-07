# BOBO PRD v3.3 — Approved Master PRD

**Approved by the requesting user on 2 December 2026 as the latest master PRD for the frontend handoff.** Consolidates v3.2 Revision 2 (C1–C18) and Frontend & UI/UX PRD v1.0. This approval establishes the document baseline, not blanket approval of pending designs, unresolved requirements, backend changes or production readiness. Team-wide ratification and repository synchronization are not independently verified. 

Draft prepared 1 Dec 2026 for review by yj. **Revision 2** (1 Dec 2026, after yj's review): adds C13–C18 and the requirement-status section; revision 1 is kept in `archive/`. Based on BOBO PRD v3.1 (Nov 29, 2026 · @Tiffany Ng, repository copy as of 30 Nov). ~~Not approved. The official PRD v3.1 is unchanged.~~ Superseded by the approval above.

**Official in the repository from 2 Dec 2026** (replaces `docs/BOBO PRD v3.1.md` as the top source of truth). Rulings made by Tiffany when adopting it:

| Item | Ruling |
| --- | --- |
| C8 bottom navigation | **Adopted:** Home · Body · Chat · Memories · More. The code change is a later task. |
| C4 / C16 14-day colour unlock | **Adopted:** the silent 14-day unlock is the only allowed login reward; `CLAUDE.md` / `AGENTS.md` rule 1 updated (U17 closed). |
| C7 remove S27 Demo Controls | **Pending:** the panel stays in the app until the team decides how demo scenes 2 and 8 are triggered (U8). |
| C6 demo accounts inside Sign in | **Adopted:** built in the first-run design step. |

Still open: who yj is and the pending designs listed in `design-previews/APPROVAL_STATUS.md`; v3.3 approves the document baseline only, not the pending designs, backend changes or production readiness.

> **Team decision, 3 Dec 2026 (replaces every Qwen3Guard rule in this document).** The app no longer calls Qwen3Guard, on input or output, and its endpoint isn't needed. Pipeline: safety net → risk check (chat endpoint, 3 s) in parallel with the chat call (4 s) → local post-check → reply. Net hit or risk YES → safety mode; a risk-check error, timeout or unreadable answer does not block the reply; chat failure → labelled backup reply; failed post-check → fixed safe reply. The `decline` and `safety_fallback` replies are retired (old messages keep their kind). Accepted risk: on the 30 Nov evaluation set the local post-check caught 1 of 10 deliberately bad replies (the guard caught 10), and the safety net alone caught 7 of 10 risky and 0 of 10 held-out phrases; the risk check is therefore kept.
>
> **Care mode, 3 Dec 2026 (prototype, pending team review; replaces the "fixed script, no AI reply" rule).** Keyword hit: the fixed line "I'm really glad you told me. Are you safe right now?" with the open help card. Risk check YES: BOBO answers with a comforting AI reply (care prompt) and a folded help card. The chat is never locked: BOBO keeps comforting until "I'm okay to continue". Every care reply passes the local check plus a care list; if the AI fails, a fixed comfort line. No HP reward or memory card; HP is frozen 72 h. Timeouts: risk 3 s, chat 4 s, care 15 s (team decision 3 Dec: code follows the PRD). A chat call over 4 s (cold start) shows "BOBO is waking up…" and the app resends every 5 s, up to 8 tries (about 70 s), then a backup reply. A risk check over 3 s does not block the reply; that message relies on the safety net and the post-check. A chat timeout shows "BOBO is waking up…" and the app sends the text again (up to 8 tries) before a backup reply.

> **UI/UX alignment, 3 Dec 2026 (C23–C53, decided by the requesting user).** The approved UI/UX canvas *"UX Audit & Wireframe Redesign"* (Design artifact, 39 boards: phone Phases 1–6 and Apple Watch Phase 7) is now the **top authority for screens, flows, wording and feature behaviour**. Where any older line in this PRD, the TRD or the App Flow conflicts with the canvas, **the canvas wins** and the change is listed below. **One exception:** the canvas's visible "streak" items are dropped and the no-streak rule (D14, C16) stays. The Apple Watch and Apple Health stay an on-screen simulator with labelled demo data (D1, D4). Safety, crisis, privacy (PDPA), AI-budget and transactional-HP rules are **not** relaxed by the canvas. Lines below that still say otherwise are superseded by this change log.

> **Supabase sign-in, 7 Dec 2026 (team decision).** Supabase Auth now checks passwords, sends **password reset** emails and runs **Sign in with Google**; all BOBO data stays in SQLite and only BOBO's server talks to Supabase. This lifts the old "no Google login, no password reset" scope rule (B1, B2). Sign-in is still by **username** + password. A first-time Google user still picks a username and ticks **18+** and **PDPA** before the account exists. Signed-in users can **change their password** in Settings › Data & privacy. Accounts made before 7 Dec and demo accounts keep the old local password and can't use reset or Google (S24 known limits). Details: TRD §9.1, Backend Schema 7 Dec addendum.

> **Real Apple Watch, 5 Dec 2026 (decided by Tiffany).** BOBO must also work with data really read from an Apple Watch. A web page can't read Apple Health, so the bridge is an **iOS Shortcut** on the user's iPhone: it reads Health (HRV, steps, active energy, exercise minutes, sleep) and POSTs it to BOBO with a **personal sync token** made in Settings › Devices (S28). No password on the phone; only the token's hash is stored; Disconnect unlinks it. The **simulator and the demo week stay** as the fallback for people without a watch and for the online demo (D1, D4 still apply to them). Stress from a real watch is an **estimate from the latest HRV** ("last measured HH:MM"), since Apple has no stress score. kcal uses Apple's **active energy** when synced, otherwise BOBO's estimate (steps × 0.04, shown with "≈"). This narrows D14's "live watch sync": no native app, no continuous stream, just the user's own Shortcut. Setup guide: `docs/apple-watch-shortcut.md`.

### Change log 4 Dec 2026 (Tiffany; grill rounds, all recommended answers)

| # | Change | Where |
| --- | --- | --- |
| E10 | **Watch screens redesign (team picture, 5 Dec; replaces E6's layout):** six tabs. **Home** (date, big time, BOBO in a peach meadow, live stress · steps, sleep, HP card with bar and revive stars) · **Health Overview** (active minutes, HRV, sleep, steps; HRV over the last 7 days with BOBO's note "Within your usual range" when today's HRV is within ±15 % of the week's average) · **Stress** (level, HRV and stress score, a gentle tip, BOBO breathing, Breathe with BOBO) · **Activity** (detected activity Log it / Not me or Start / Stop, Quick Log meal / water / rest / move, water against the user's reminder times, kcal est., sleep) · **Check-in** · **Reminders** (unchanged). Every screen but Home has a back arrow to Home. The picture's heart rate is replaced by real data (stress score, active minutes): the watch data has no heart rate. GET /api/watch adds `stress.hrv_week`. | F09, S15 |
| E11 | **One-time reminders on Home (team decision, 5 Dec):** your own reminders move from Settings → Reminders to a **Your reminders** card on Home, under *How are you feeling?*. Each has a label (up to 30 letters), a **date** (today up to 30 days ahead) and a **time**; at most 6 waiting at once; a past time is refused. It rings **once**: from its time it is a due card on the phone 🔔 and the watch Reminders tab (Done / Not yet / Later) until answered or the end of that day, then leaves Home and is kept under **Past reminders** on the 🔔 page (Done · Not yet · Time passed; each can be removed). Your own reminders still come in quiet hours, rest and workouts (you chose that time); BOBO's built-in nudges keep waiting them out. Old daily custom reminders become one-time at their next time (migration V6). Phone and watch stay in sync. | C33, F03, S4, S7, S14a |
| E12 | **One-time reminders on the watch (team decision, 5 Dec):** a reminder set on the phone for **today** shows on the watch's Reminders tab at once ("Later today"); one set for another day shows there on its own date. When its time comes it **pops up over whatever watch screen is open**, with a small, short vibration (the simulator shakes the watch), once per reminder, without changing the screen; Done / Later answer it, Close leaves it waiting in Reminders. The phone's 🔔 and Home card show it as due at the same moment (the sync fingerprint changes when a reminder's time comes). GET /api/watch adds `reminders_today`. On the Reminders tab, with nothing waiting BOBO rests in the middle of the screen; with reminders later today BOBO stays on top and only the "Later today" list scrolls, with its own scrollbar. | F03, F09, S15 |
| E13 | **Pixel icons (team decision, 5 Dec):** the Home 🔔 is drawn as pixel art in the same gold (outline, gold, shine), not an emoji; the Profile top-bar Settings gear is a clearer 16 × 16 pixel gear. Both come from the one asset list; colours are design tokens. | C30, S4, S30 |
| E1 | **Dual device.** The watch runs alone at **/watch** on a second device signed in to the same account; the desktop demo keeps phone + watch side by side. No ⌚ toggle on the phone. Sync across devices within about 2 s (rev on the 2 s poll). | F09, S15, TRD §8 |
| E2 | **Watch = 4 screens:** BOBO (face; a detected workout and a friend's hug appear as cards), Log, Up next, Breathe. Dial, Activity, Friends, Clock and Sticker packs are no longer watch screens (packs were only visible on their own screen). | F09, F16, S15 |
| E3 | **Need help:** Yes → "I'm glad. I'm here if anything changes." with the help lines folded; No → Call 999 as the main button on top; Not sure → the lines. The chosen answer is highlighted. Opening Need help still starts safety mode (unchanged). | §12, S10 |
| E4 | **Memories:** the box only searches, by word ("what did I do with Mei" finds "Teh tarik with Mei"); **Ask BOBO** and **+ Add memory** are buttons; "This week" is a chip; a line says memories come from chats or can be added. Recap: one way out (back arrow), Watch again only on the last slide. | F08, S11, S13 |
| E9 | **Review fixes (4 Dec):** watch "Active" minutes now add activities timed on the watch (Start / Stop) to the watch's workouts; /watch on a real smartwatch-sized screen (< 260 px) drops the drawn case and zoom so the content fills the screen (Need help and "simulated" stay); the demo reset also clears friend chat (judges share the demo accounts); the friend chat page is titled "Friend chat" (BOBO chat is "Chat"). | F07, F09 |
| E7 | **Friend chat:** "Want to talk?" becomes **Chat** (friend card with an unread count, and the friend's garden) → /friends/:username/chat. Text only, 1–500 characters, friends only, 20 a minute; only the two friends can read it and BOBO's AI never does. Each message goes through the crisis keyword net: a hit still sends and opens Need help for the sender. "Delete chat history" also removes the friend messages you sent; deleting an account removes all its messages. Table friend_messages (migration V5). | F07, F12, S18, S29 |
| E8 | **App flow clean-up:** Profile keeps only the top-bar gear for Settings; the placeholder pages /body/stress and /chat/safety are removed (Life Replay stays); "Cheer up" is dropped from the friend's garden (same actions as the friend card); Reminders shows the next one in full and the rest folded; Body week / month is one calendar (mood face + ✓ on days you cared for BOBO); the missing "Want to talk?" toast is fixed; sheets on the desktop demo open over the phone. | S4, S7, S18, S29, S30, Body |
| E6 | **Watch = Home · Health · Check-in · Reminders** (watch design brief; replaces E2's 4 tabs): Home (time, date, battery if shared, BOBO's reaction, rings: steps toward 6,000, active minutes, energy) · Health (live stress as an estimate, steps, active min, kcal est., sleep, detected activity with ≈ distance / kcal, Start / Stop activity) · Check-in (6 BOBO mood faces) · Reminders (Done / Later with BOBO's reaction). Quick things on the wrist, details on the phone; heart rate is not shown (no data); calories and distance are labelled estimates from steps. | F09 |
| E5 | **Live stress on the watch (now on Health):** big score with a live dot, trend line of the last 12 readings, "Updated hh:mm"; refreshes every 5 s while open, and a new reading on any device shows within about 2 s. The phone's stress check-in sheet is not shown on /watch. | F09, F13 |

### Change log v3.3 → UI/UX alignment (C23–C53)

| # | Area | Before (v3.3) | Now (follows the canvas) |
| --- | --- | --- | --- |
| C23 | Authority | PRD > Backend Schema > TRD > App Flow; visual previews separate | **UI/UX canvas > PRD > Backend Schema > TRD > App Flow.** The frontend matches the canvas look (pixel cards with brown outlines, Pixelify Sans headings, rust buttons); new colours go into the shared tokens file. Supersedes the "styling belongs to the design teammate" boundary. |
| C24 | Bottom tabs | Home · Body · Chat · Memories · More (C8) | **Home · Body · Chat · Memories · Friends.** No More sheet. **Profile** opens from the Home avatar; **Settings** opens from Profile (gear / Settings button). The hugs pill, cottage window and Weather report entry points are not on the canvas Home. |
| C25 | Welcome (S1) | Take the quick tour; demo accounts inside Sign in (C6) | **Meet your BOBO** (starts the tutorial), **Try the demo first** (opens the demo accounts Aina / Jason), small **Sign in** in the top bar, AI notice "An AI companion, not a therapist or emergency service. 18+", **Need help now?** |
| C26 | Tutorial (S25) | Part 1 mandatory + Part 2 neglect / faint / tomb (skippable) | **4 steps, Skip on each:** 1 Meet BOBO · 2 How care works (energy bar, Eat +20 / Drink +10 / Rest +10, try "I've eaten", revives and rest mode in one line) · 3 First check-in (6 moods) · 4 Create account. **Part 2 is removed**; faint and the Memorial are explained in About BOBO. The Part 1 completion token now means "finished steps 1–3". |
| C27 | Create account (S26) | Username, email, 18+ tick, passwordless if possible | Username (3–20 letters, numbers or _), email, **password** (show / hide, live length hint), "I'm 18 or older", PDPA consent with Read more, Create account, "Already have one? Sign in". |
| C28 | Stork opening (S2) | 9 s, Meet Your BOBO button | Same 9 s storyboard plus: captions per scene, **Sound on** chip and **Skip** pinned top; damped camera follow during the jump (τ 0.18 s x / 0.28 s y, clamped to the scene); final ease-in to 1.12× on BOBO's face; 3–5 pixel flowers bloom from 8.0 s; text and CTA arrive at 8.2 s. CTA is **Name your BOBO** ("or tap anywhere"). Reduced motion shows the final close-up with flowers bloomed. Replay from Settings → Music, sound & motion. |
| C29 | Name (S2b) | Name field, default BOBO | **Name your BOBO** page: up to 12 letters, suggestion chips (Mochi, Pudding, Biscuit, Tofu), **Start together** → Home. S3 Preferences is no longer an onboarding step; its settings live in Settings. |
| C30 | Home (S4) | Pet in room, HP bar, growth, banner, quests, Check in, Log, hugs pill | Avatar + "Good afternoon, {name}" (→ Profile), 🔔 reminders waiting, ♡ Need help; **7-day strip** with a mood sticker per day; room card; **"Happy & full (100%)" energy bar**, "BOBO · Level n", "n revives left"; **Up next** reminder card; **Today's tiny things** (3 quests, each with its energy reward, Done / Start / +1 glass); **How are you feeling?** (5 quick moods + More → S5); **Log something else** (→ S6). |
| C31 | HP wording | "HP" on the phone | The phone calls BOBO's HP **energy** (same 0–100 value, shown as %). The watch shows HP as a **10-segment bar** ("HP 8/10" = round(HP / 10)). Revive stars stay. |
| C32 | Reminder card (S7, F03) | Done / Not yet / Later (15/30/60) / Chat with BOBO | Phone card: **typed Done** (e.g. "I've eaten") · **Not yet** · **Later**. Watch: **Done / Later** ("Same two words on your phone, watch and in the app"). Later snoozes **30 min** by default. **Chat with BOBO is removed from the card**; Reminder-to-Chat continues inside Chat, where BOBO follows up with quick replies ("Not yet", "I ate, thanks", "Can we just chat?"). |
| C33 | Reminder types (Settings → Reminders) | Meal, water, rest, wind-down, check-in | **Meals** (12:30, 19:00), **Water** (every 2 h, 09:00–21:00), **Mood check-in** (20:00), **Wind down** (22:30), **Short walk** (15:00), each on/off with its time. Your own one-time reminders are added on Home instead **[E11]**. |
| C34 | Smart reminders (watch) | — | Reminders are **skipped while a workout is detected**. After **Done** BOBO plays a happy reaction ("Yum! +1 HP"); after **Later** a calm one ("Okay! I'll ask again at 19:00", snoozed 30 min). |
| C35 | Quick log (S6) | Meal, water, walk / exercise, sleep, rest, study break | **Meal, Water, Exercise, Rest, Study break, Something else** (free label), **When** (Just now / earlier time), primary button shows the reward ("Log meal · +20 energy"), and an **Undo** toast after every log. Sleep comes from the watch (simulated). |
| C36 | Mood check-in (S5) | 6 moods, intensity, note, tags | 6 BOBO-face moods, intensity "How {mood}? n of 5" (A little … A lot), optional note, **"Share as mood weather with friends"** toggle (per check-in), **Save check-in**, **Skip for now**. Tags are not shown. |
| C37 | Body (S16) | Today + 6 days, stress timeline, HRV trend, summary | **Day · Week · Month** tabs with ◀ / ▶. **Day:** "Your stress today" word + 5-step bar (Relaxed → High), calmest / busiest time, How you felt (own entry, Check in), stress through the day, Sleep and Steps cards with empty states ("Wear your watch to bed", "Sync to see steps"), "Watch last synced …" with **Manage devices** and **Sync**. **Week:** days you cared for BOBO, how you felt strip ("3 days without a check-in. That's okay."), sleep chart + View as table, HRV range, stress average, **BOBO noticed** card with **Yes, remind me** (turns on a reminder) / Not now, **Make my weekly report** (F05). **Month:** the same cards over the last 30 days. |
| C38 | Devices (new S28, F17) | Data sources row in Me | **Connect a device** page from Body and Settings: Apple Watch "Through Apple Health" (simulated, labelled demo), last sync, **Sync now** (reloads the demo week), "What BOBO can read" switches (Sleep, Steps, Heart rate & HRV, Stress level only), other devices (Health Connect, Fitbit, Garmin) shown as **not available in this version**, privacy line, **Disconnect** (stops using watch data). |
| C39 | Chat (S8) | — | Header "BOBO · AI companion, not a therapist", Need help, day separator, quick replies, "Message BOBO" box. No other change. |
| C40 | Memories (S11) | Timeline, filters, Replay banner, Memorial link | "Search or ask BOBO" box, mood filter chips (All, Happy, Calm, Tired, Sad), **Your week with BOBO** card with a **Ready** label and play button (the whole card opens the recap player), Recent list (newest first). The Memorial moved to Friends. |
| C41 | Weekly recap (S13, F11) | Life Replay: 5 slides, eye toggles, URL + QR, Share / Download | **Recap player:** 4 auto-advancing slides (16 s loop) with progress bars, pause, close: 1 "Your week with BOBO" + dates · 2 Your mood (word + 7-day strip, "You checked in n of 7 days") · 3 You saved n memories · 4 "BOBO is proud of you" (check-ins, glasses, good nights). **Save recap** (image download) and **Watch again**. Never shows stress, HRV, HP, chat or memory notes beyond titles. |
| C42 | Friends (S18, tab) | Care Circle list | **Friends tab:** both pets on the island ("You", friend), privacy line, **Your circle n of 8**, friend row (@name · visit garden, last check-in, mood weather), **Send a hug**, **Want to talk?**, add friend, **Memorial garden** entry. |
| C43 | Friend's garden (new S29) | — | Friend's BOBO and yours side by side at the same size, mood weather + last check-in, **Send a hug**, **Cheer up** (moved from P1), **Want to talk?**, visit their **Memorial**, privacy note. |
| C44 | Friend code | Friends added only by username search; no invite links / QR | Profile shows a **friend code** (e.g. BOBO-7K2Q) with **Copy**; adding a friend accepts a username **or** a friend code; both sides still accept. Still **no invite links or QR codes**. |
| C45 | Memorial (S22–S23) | Tomb grid, tomb detail, 1 flower per person per tomb per day, share card | **One memorial garden** with a headstone marked **R.I.P.**; **choose which pet rests on the stone** (one tile per passed BOBO: name, dates, days, flower count). **Send a flower to {name}** grows a pixel flower on the lawn in front of the stone; flowers **stay**; **up to 8 a day per person** ("8 flowers today. Come back tomorrow"). "Left by friends" count. The cause is never shown to friends; the memorial share card is not on the canvas and is dropped. |
| C46 | Profile (new S30) | — | Avatar, name, @username, joined date, Edit; stats **check-ins · memories · friends** (no streak); BOBO card (name, level, care points to next level, revives left); This week mood strip; friend code; Settings. |
| C47 | Settings (S14) | Me / Settings list | Groups: **Care** (Connected devices, Reminders, Quiet hours, Rest mode) · **BOBO** (Colours, Music, sound & motion) · **Privacy** (Memory mode, Your data) · **Help** (Replay the tutorial, About BOBO) · Sign out. Each row opens its own page (S14a–S14h). |
| C48 | Quiet hours | Delay HP deductions (U3) | From / Until times, **days of the week**, **Let friends' hugs through**, "Follow phone's Focus" (shown, simulated off in the web app). **BOBO never loses energy during quiet hours.** The delay rule stays: nothing is taken during quiet hours and a held loss applies when they end (user decision, 3 Dec 2026, so the 3-day faint in the demo still works). |
| C49 | Rest mode | Up to 3 days once a month | Choose **1, 3 or 7 days**; end any time; reminders pause too; BOBO doesn't get hungry or tired. At most one rest period at a time (monthly limit pending, U2). |
| C50 | Memory mode | Ask Before Saving + manual save; never auto-save (D7) | Three options: **Everything you share** (BOBO turns chats into memories), **Only what I save** (**default**), **Nothing**. "See what BOBO remembers" → Memories. **Everything** must be chosen by the user. |
| C51 | Look | 7 hue-shift colours unlocked after 14 login days | **Fur colour:** Honey, Cream, Cocoa, Peach, Mint (the silent 14-day unlock still applies). **Accessories removed (4 Dec 2026, team decision):** there are no accessories; BOBO's look is its fur colour only. The accessory picker, the level-based accessory unlocks and the `accessory` setting are withdrawn, so what growth levels unlock is **pending U14** again. |
| C52 | Apple Watch (F09) | P0-lite: pet, HP, one reminder, nudges | The simulator implements the **7 watch features** (F09 rewritten) plus **sticker packs** (F16), friend hug and memorial flower. |
| C53 | Your data, About, Sound | Delete controls, About | **Your data:** Download my data (file), Delete chat history, Delete all memories (incl. recaps), Delete my account; each asks once more. **About:** version, what BOBO is, not a therapist, the care / faint / revive rule in one paragraph, Privacy policy, Terms, Credits. **Sound & motion:** Music + volume, Sound effects, Haptics, Reduce motion (follows the device), Falling petals, Watch the stork opening again. |

## v3.3: authority and reading guide

**Visual authority (2 December):** use the nine UI/UX archives and `00_README/APPROVAL_STATUS.md` for exact visual assets and approval status. Approved: cozy room direction, Home Concept F layout/interactions, Emotion & Context v2.2 (written spec missing), Care Circle V8, first-run content, emotes 01–32. Pending: Body/More navigation (earlier D27 under review), first-run previews v3–v5, emotes 33–36, global tokens and dedicated watch design. Preview v6 Memories/Replay is a proposal. Home room and stork art/sounds are placeholders. Where historical yj preview approvals conflict with the UI owner approval register, flag the conflict and do not silently implement either alternative.

- **Base:** the repository's `docs/BOBO PRD v3.1.md`, approved by yj on 1 Dec as the working foundation. The other PRD v3.1 that was attached on 1 Dec is archived as an earlier draft and isn't used.
- **Changes:** every changed requirement carries a **[v3.2 · C#]** marker that points to the change log below. Inherited product text without a marker is unchanged from v3.1; new frontend sections are explicitly marked v3.3.
- **Deliberately not changed:**
  - HP mechanics: every HP value stays an example until it's approved. **[v3.2 · C13]** In revision 2 every unconfirmed HP deduction, recovery value, stacking rule, warning threshold, quiet-hour rule, revival condition and the acceptance criteria that depend on them is marked *(provisional, U2)* or *(provisional, U3)*. The HP **safeguards** (daily cap, warnings, hard-time shield, rest mode, kind wording, no death in quiet hours, optional tutorial Part 2) and every safety requirement stay required; only their numbers are provisional.
  - **[v3.2 · C14]** Emotion and mood-to-expression mappings that conflict between sources are marked *pending U1 / U6*. The existing, verified emotional behaviour (the PRD reply-face rule and the faces already used in previews v3–v4) is kept as it is; no new mapping is added.
  - The AI pipeline, safety architecture, backend implementation and Backend Schema.
  - Emotion & Context v2.2: no approved specification file has been supplied.
- **Open items** are listed in the separate *BOBO Unresolved Requirements Register*. Where a change depends on one of them, the text says "pending" and gives the register number (U#). Nothing open has been settled in this draft.

## Change log v3.2 Revision 2 → v3.3

| ID | Consolidation change |
| --- | --- |
| C19 | Integrate frontend scope, design direction and screen acceptance criteria into §§1, 9 and 13. |
| C20 | Integrate Claude Code Web repository workflow and approval gates into §§11 and 14. |
| C21 | Preserve C1–C18, unresolved items and backend authority; explicitly distinguish preview verification from production readiness. |
| C22 | Flag obsolete slider/fast-forward schedule references and frontend handoff conflicts; no new backend behavior approved. |

## Change log v3.1 → v3.2

| # | Requirement | v3.1 said | v3.2 says | Why (source of the decision) | Sections touched |
| --- | --- | --- | --- | --- | --- |
| C1 | Stork opening length and storyboard | 5 s, 5 scenes | **9 s** Q7 storyboard: white stork with a long red beak, delivery box, original sprites 36 → 18 → 32, still frame when reduced motion is on, three sounds, Skip, "Your life grows a little life." / "Meet Your BOBO" | Requirements Q7; built and approved in previews v2–v4 | F15 step 4, S2, demo scene 1 |
| C2 | When the stork plays | First BOBO and every "Welcome a new BOBO" (it didn't say when it doesn't) | It **plays** for the first BOBO and for a new BOBO after a **permanent** passing (Memorial, memories and flowers kept). It **never** plays after a successful revival, returning to the app, regular sign-in, demo accounts or the tutorial pet. | yj, 1 Dec 2026 (preview v4 brief). This settles the open "Q7 first only vs F15 every new BOBO" question. | F14 death screen, F15 step 4, S2 |
| C3 | No eggs; share-card call to action | "The egg is replaced by a stork delivery"; footer says "Meet your own BOBO" | The same, plus **no egg or egg-hatching visuals or wording anywhere**. The share-card call to action is **"Meet your own BOBO"**; Requirements Q4's "Hatch your own Bobo" is **not used**. The brand tagline **"Your life grows a little life."** is unchanged. URL and QR stay labelled placeholders until the final Santai link exists. | yj, 1 Dec 2026 (tagline decision) | D13, F11 footer (unchanged wording) |
| C4 | Fur colour unlock | One colour per growth level, "never through streaks" | All **7 colours unlock together after 14 consecutive login days**. A missed day before unlocking resets the count. Unlocked colours stay forever, across BOBOs. A missed login never deducts HP or removes rewards. Silent. "Streaks" in the not-doing list now means **streak pressure** (counters, penalties, guilt). | Requirements Q3; yj's approved rule in previews v2–v3. See C15 and C16 for the revision 2 clarifications. | D14, D19, F02 colours and growth points, F02 in the feature table, principles, out of scope |
| C5 | Onboarding order | Tutorial Part 1 mandatory, Part 2 skippable, then sign-up | The same, **plus**: the tour is the **demo before registration**; Create account needs a **Part 1 completion token**; Sign in opens existing accounts only, and unknown names lead to the tour; **existing users sign in directly**; **no guest mode**; the tour runs on the live Home components | Requirements Q6 and Q11; approved preview v3 build notes | S1, F15 |
| C6 | Demo accounts | **Load Demo Experience** on the Welcome screen | **Aina** and **Jason** behind a small **"Demo accounts"** link inside **Sign in**; still server-flagged, isolated, reset nightly | Approved preview v3 | D17, S1, S1b, F15 |
| C7 | Presenter Demo Controls | Side panel with stress slider and fast-forward (S27) | **Removed.** S27 is gone. Demo scenes 2 and 8 now say how they're triggered is **pending (U8)**. | Requirements Q12 | D14, F13 done-when, F14 demo, F15, S27, demo layout and rules, NFR03, NFR06, risks, open questions |
| C8 | Bottom navigation | Home · Body · Chat · Memories · Me; Friends via 👥 on Home | **Home · Body · Chat · Memories · More**. More holds **Friends · Care Circle** and **Me**. The **♡ hugs pill** is the direct Care Circle shortcut and replaces 👥. The selected tab is highlighted, and tabs are locked during onboarding. | yj, 1 Dec 2026 (preview v4, approved) | §9 navigation, S4, S14, S18 |
| C9 | Body entry points | Body tab only | One Body view, opened from the **Body tab**, the **cottage window** and the **Weather report**. No separate Body sheet. | Preview v4 (approved) | F13, S4, S16 |
| C10 | Body date navigation and consistent data | Today only | **Today plus 6 previous days** (◀ / ▶). Body, the window tag and the Weather report always show **the same** current reading. | Preview v4 (approved); fixes the v3 mismatch | F13, S16 |
| C11 | Workout duration | Workout blocks counted as exercise, not shown in Body | Body shows **workout duration** = 15-min `body_signals.workout` blocks × 15. Shown only where data exists. | yj's brief ("using supported workout data"); Backend Schema v1.1 already stores it. **The official Body API doesn't return it yet (U12); official integration pending approval, see C18.** | F13, S16 |
| C12 | Health vs HP | Not stated for Body | Body shows the user's readings with demo / manual labels. BOBO's ♥ HP is BOBO's care meter, not a health score. Body readings never change HP, and Body never shows HP. | yj's brief (v4) | F13, S16, NFR06 |
| C13 | HP values and rules | HP values called "examples" in one line only | Every unconfirmed HP deduction, recovery value, stacking rule, warning threshold, quiet-hour rule and revival condition, and the acceptance criteria built on them, is tagged *(provisional, U2)* or *(provisional, U3)*. HP safeguards and safety requirements are unchanged and still required. | yj, 1 Dec 2026 (PRD v3.2 review) | D9, §3 judges' answer, demo scenes 5, 6, 8, F03, F06, F07, F08, F14, §12 |
| C14 | Emotion and mood-to-expression mappings | Stated as settled | Conflicting mappings are tagged *pending U1 / U6*: the F02 pet-state and "feeling with" faces, the F08 mood-tile faces, the F13 busy / high looks (13 and 28 here; 33 and 34 in the emotion preview drafts) and the §10 emote tags. Existing verified behaviour is kept; nothing new is invented. | yj, 1 Dec 2026 | F02, F08, F13, §10 |
| C15 | Colour unlock fallback | If the hue shift looks bad, the unlock **becomes accessories** | No automatic switch. If the hue shift looks bad, the team **flags it to yj for approval**; accessories are only one option to discuss. **Withdrawn 4 Dec 2026: accessories are removed, so they are no longer an option.** | yj, 1 Dec 2026 | F02 |
| C16 | Growth levels and the streak exception | Growth levels "no longer unlock colours"; rewards pending | The growth bar, LV and the growth-point thresholds are kept. What levels unlock stays **pending U14**; yj's ideas (milestone letters from BOBO, small room decorations) are listed as ideas only. The picnic blanket and bedroom unlocks keep their quest conditions. The silent 14-day colour unlock is the **only** approved exception to the no-streak rule: no punitive streaks, no public or visible streak counters, no other login-based rewards. | yj, 1 Dec 2026 | D14, D19, F02, F10, §12, out of scope |
| C17 | Preview-verified vs planned | Not stated | A new section, "Requirement status", separates what the design previews verified (front end, simulated data) from what is planned for the backend and not yet verified. | yj, 1 Dec 2026 | New section after §5 |
| C18 | Workout in the official Body | C11 said Body shows workout duration | The preview shows workout duration from demo data. **Official integration stays pending approval (U12)**: the official Body API and S16 don't return it yet, and adding it is a repo change. | yj, 1 Dec 2026 | C11, F13, S16 |

## Follow-up needed in other files (not done)

- **`CLAUDE.md` / `AGENTS.md` rule 1** says "Never add … streaks". It needs the same wording change as C4 before anyone builds the colour unlock in the repo. Proposed wording is in the register under U17; the agent files are **not** changed.
- **App Flow v1:** bottom tabs, S1, S1b, S2, S4 buttons, S16, S18 and the S27 references.
- **TRD v1:** stork length, the Demo Controls routes (C7), the Body summary including workout (C11), and the Part 1 token (C5).
- **Implementation Plan v1 and prompts:** tasks that build Demo Controls, Load Demo Experience on the Welcome screen, or growth-level colour unlocks.
- **Design handoff:** Home with the hugs pill, the More sheet, and Body with date navigation.
- **Repo `public/js/views/demo_panel.js`** exists for the removed Demo Controls. Whether to remove it is a code decision for later, not part of this draft.


## 0. Summary

**BOBO is a virtual pet that feels your day, talks back when it reminds you, lives or dies by how you care for yourself, and turns your week into a story you share with friends.**

> **Tagline:** *Your life grows a little life.*

BOBO is a wellness and lifestyle companion for anyone who wants gentle daily self-care. It is not a doctor, therapist, medical device or emergency service.

**Naming:** **BOBO** is the app *and* the species. Every user's pet is a Bobo whose default name is **BOBO**; users can rename it. In chat the pet speaks under its own name with a small "AI" tag.

### Three pillars

| Pillar | What it covers | Features | Judging criterion |
| --- | --- | --- | --- |
| **1. BOBO feels your day** | Pet reacts to the watch stress score, reminders that talk back, real AI chat, memories you approve | F01–F06, F08–F10, F13 | Practical Functionality |
| **2. Your week, worth sharing** | Life Replay card; real stakes with an HP bar, 3 revives, permanent death and a Memorial of tombs you send flowers to | F11, F14 | Viral Potential |
| **3. Care for each other** | Care Circle: hugs, hard-day nudge you choose to send, "Want to talk?", flowers | F07 | Viral Potential + emotion |

**Trust layer (all pillars):** nothing is shared without the user's tap, gentle warnings, no blaming words, real Malaysian help lines (F12), a short onboarding tutorial and a labelled demo experience (F15).

### Hackathon facts

| Item | Detail |
| --- | --- |
| Version | v3.3 master PRD approved by requesting user; repository/team ratification not verified |
| Hackathon | Santai Hackathon #1 |
| Build period | Mon 30 Nov – Tue 8 Dec 2026 |
| Deadline | 8 Dec, 11:59 PM ET = **Wed 9 Dec, 12:59 PM MYT** |
| Judging | Viral Potential · Practical Functionality · Clarity & UX (equal weight); 9–10 Dec |
| Platform | Mobile-first web app built and published on Santai |
| AI | Qwen3-8B on RunPod Serverless (US$20 credit) + RAG + memory; safety net + risk check (chat endpoint) on every message, local post-check on every reply (Qwen3Guard not used since 3 Dec 2026); fixed backup replies |
| Data | Labelled demo watch data + manual logs |

## 1. Decisions log

v3.3 is the user-approved master document; inherited decisions and individual pending/preview requirements retain their recorded status. Change disputed requirements only by team agreement.

| # | Decision | Why |
| --- | --- | --- |
| D1 | Mobile-first web app on Santai; Apple Watch is an on-screen simulator | Santai builds web apps; no native watchOS in 9 days |
| D2 | Build: Santai generates the base app on day 1, then VS Code via GitHub, publish from Santai | Speed of Santai + control of VS Code |
| D3 | AI: **Qwen3-8B** (4-bit, non-thinking mode) on **RunPod Serverless** (vLLM, OpenAI-compatible), paid from the team's **US$20 RunPod credit** + RAG + memory. **Qwen3Guard-Gen-0.6B** is the dedicated safety classifier for user messages and generated replies (not used since 3 Dec 2026: replaced by the safety net, the risk check on the chat endpoint and the local post-check; the endpoint still exists). **Gemma 3 12B** (4-bit) is a conditional fallback, chosen only through the day-1 20-prompt evaluation. App-side cost tracking with an automatic AI kill switch; auto-pay off; workers scale to zero. Timeouts and exhausted credit → fixed backup replies. No other paid APIs | Real AI for "Practical Functionality" within a fixed budget; a dedicated safety model; no surprise charges |
| D4 | Data: labelled demo watch day (stress, HRV, sleep, steps, workouts) + manual logs; file import is P1 | No live wearable access from a web app |
| D5 | Pet reacts to the watch stress score in 5 levels, and asks "How do you feel?"; the user's answer wins | Inspired by viral RedNote emoji watch faces; stays honest |
| D6 | Reminders have 4 replies including "Chat with BOBO" | Our core difference from one-way alerts |
| D7 | Memory: Ask Before Saving (default) + manual save; no auto-save | Consent; less build risk |
| D8 | Life Replay card is the star sharing feature, with a URL + QR back to the app | Viral Potential |
| D9 | BOBO has 100 HP; missing updates cost HP (max 40 a day *(provisional, U2)* **[v3.2 · C13]**); HP 0 = faint; 3 revives; a failed revive is permanent death; tombs in a Memorial with cause of death; flowers | Team decision: real stakes and a collectible, shareable emotional loop |
| D10 | Death safeguards: warnings at 40% and 20%, at least 3 days from full to 0, hard-time shield, rest mode, no blaming words; the cause of death is never shown to friends or on shared cards | Protects struggling users without changing the mechanic |
| D11 | Care Circle-lite is P0 (two demo accounts, hug, hard-day nudge after a tap, "Want to talk?", flowers, search by username); the rest of Care Circle is P1 | The demo depends on it; social virality with consent |
| D12 | Safety mode with Malaysian crisis lines is P0 | Required for a mood companion |
| D13 | Kept from the team's 01\_PRD.md: Ask Before Saving, Ask BOBO, feature IDs F01–F10, rewards never removed, labelled simulations, tagline. **The egg is replaced by a stork delivery**; no egg or egg-hatching visuals or wording anywhere (share cards say "Meet your own BOBO") **[v3.2 · C3]** | Strongest ideas of the first draft; the stork is the team's new arrival concept |
| D14 | Not doing: native apps, live watch sync, push notifications, BOBO Duo shared pet, friend chat, voice, payments, multi-language, self-hosted models, multi-agent, streak pressure (no streak counters, rewards or penalties shown to the user; the silent 14-day colour unlock in D19 is the only login-day rule and the only approved exception to the no-streak rule; no punitive streaks, public streak counters or other login-based rewards **[v3.2 · C16]**), presenter Demo Controls, guest mode, extra species **[v3.2 · C4, C7]** | Scope for 9 days |
| D15 | No 6-document approval chain; this PRD + the wireframe brief are enough to start | Time |
| D16 | Everyone signs in before their own BOBO journey; there is no guest account | Friends, flowers and email need an identity |
| D17 | The pre-created **Aina** and **Jason** demo accounts open from a small **"Demo accounts"** link inside **Sign in** (not from the Welcome screen); flagged on the server, isolated from real users and reset nightly; separate private stage copies for the live presentation **[v3.2 · C6]** | Judges can explore without signing up |
| D18 | New users see a short onboarding tutorial: Part 1 mandatory, Part 2 (neglect and death) skippable with a notice | Teaches HP and revives; the sensitive part is optional |
| D19 | One species: the team's pixel-art ginger-and-cream hamster (32 emote PNGs). All **7 fur colours unlock together after 14 consecutive login days**; missing a day before unlocking resets the count to zero; unlocked colours stay available forever; a missed login never deducts HP or removes rewards; colour changes and the unlock are silent **[v3.2 · C4]**. This is the only approved exception to the no-streak rule **[v3.2 · C16]** | Art is ready; a gentle long-term reward with no penalty |
| D23 | **Negative emotions are allowed.** Everyone has bad days, and accepting them is the first step to self-acceptance. BOBO shows sad, crying, angry and anxious feelings so users feel seen, not judged. BOBO feels **with** the user, never **at** the user: it never cries or sulks because of missed logs or absence, every negative emote leads into a comforting one, and low HP looks tired, not sad | The emotional heart of the app, without guilt-tripping |
| D20 | Qwen3Guard checks every user message (in parallel with Qwen) and every generated reply (before it is shown); no token streaming; an unchecked reply is never displayed. **Replaced 3 Dec 2026:** safety net → risk check (chat endpoint) ∥ chat call → care mode on YES → local post-check; Qwen3Guard is not called. No token streaming and "an unchecked reply is never displayed" still hold | Safety without relying on keywords alone, with little added wait |
| D21 | Soft background music, off in safety mode; stork sound effects only; colour unlocks are silent. **Updated 4 Dec 2026 (team, from the Kenney CC0 shortlist):** soft sound effects also for main buttons, light taps (tabs, chips, mood tiles) and settings switches; back / close and pop-up opens stay silent; all follow Settings › Sound effects and stay off in safety mode. **Send a flower** has its own soft sound (pluck). **A sad piano track ("Vampire's Piano", TAD, CC0) loops instead of the usual music while the memorial garden is open (each visit starts it from the top; leaving the garden brings the usual music back) and from BOBO's death until the user starts a new BOBO; sending a flower does not change the music** (team, 4 Dec 2026; replaces "music stops after a death") | Cozy feel without hurting the safety moment |
| D22 | BOBO is open to everyone aged 18+; UTM students are only the first pilot group | Broader audience; the death mechanic and AI-companion laws make under-18 use a risk |

### Frontend ownership and boundaries [v3.3 · C19]

Frontend only: screen layouts, CSS, design tokens, existing frontend components, navigation, accessible interactions, pixel-art assets, animation, charts, responsive design, loading/empty/error states and integration with existing API contracts. Preserve existing working behavior. Isolated, clearly labelled preview fixtures are permitted; never represent them as live functionality.

Out of scope: server routes, database/schema, authentication implementation, AI/Qwen/RunPod/RAG, safety classifier, HP/reward calculations, memory persistence, friend business logic, deployment configuration and teammates' backend files. If an API is missing, report the dependency; do not implement or change it. Do not bypass safety, consent or authorization checks.

## 2. Problem and target users

**Problem:** self-care apps feel like homework. Reminders are one-way, health numbers mean little, friends don't know when you're struggling, and small wins go unseen. Most users quit: mental-health apps keep a median of 3.3% of users after 30 days ([JMIR 2019](https://www.jmir.org/2019/9/e14567)).

**Who BOBO is for:** anyone aged 18+ who wants a gentle daily self-care habit: students, workers with irregular routines, busy parents, smartwatch owners (Huawei, Xiaomi, Apple) who like cute watch faces, and cozy-app fans. BOBO is not built specifically for people with depression or other mental health conditions, and it does not replace professional care.

**First pilot group:** Malaysian university students (e.g. UTM), because they are easy for the team to reach and test with.

**Why self-care and connection matter:** in Malaysia, depression affects 4.6% of people overall and is highest among the young (7.9% at ages 16–19, 7.6% at 20–29), doubling since 2019 ([NHMS 2023](https://codeblue.galencentre.org/2024/06/nhms-2023-a-million-people-aged-above-15-in-malaysia-suffer-from-depression/)). Among Malaysian adults, 37.7% sleep too little and 29.9% are inactive ([NHMS 2023 fact sheet](https://iku.moh.gov.my/images/nhms2023/fact-sheet-nhms-2023.pdf)). Globally, 17–21% of people aged 13–29 feel lonely ([WHO 2025](https://who.int/news/item/30-06-2025-social-connection-linked-to-improved-heath-and-reduced-risk-of-early-death)). Small daily habits (meals, sleep, movement, reaching out) are where a friendly companion can help.

### Personas

| Persona | Life today | What BOBO gives them |
| --- | --- | --- |
| **Aina, 20, busy student** | Skips lunch on busy days; sleeps late; her Huawei watch shows a high stress score she ignores | BOBO reacts to the stress score, asks how she feels, and suggests one small step |
| **Jason, 23, fresh graduate** | Sits 9 hours a day; far from his university friends | Sends a hug when a friend has a hard day; "Want to talk?" in one tap |
| **Mei, 19, cozy-app fan** | Loves cute apps and posts stories | A pet worth keeping alive, a Memorial to collect, cards worth posting |
| **Lina, 34, working parent** | Looks after everyone but herself; forgets water and breaks | Gentle reminders that talk back; rest mode on hectic weeks |

### Pain points and how BOBO helps

| Pain point | Today | BOBO |
| --- | --- | --- |
| Forget meals, water, rest | Alarms swiped away | Reminders that talk back and adapt |
| Stress numbers mean nothing | A graph you never open | BOBO's look changes with your stress score, then asks |
| Logging feels like homework | Forms and charts | One-tap check-ins; logging by chatting |
| No reason to come back | Nothing at stake | BOBO needs you: an HP bar, 3 revives, a Memorial |
| Friends don't know you're struggling | Awkward to say it | One tap lets your Care Circle send a hug |
| Small wins are invisible | Nothing to show | Room unlocks, colour unlocks + Life Replay card |

**What users want** (from a small youth study, [Frontiers in Digital Health 2022](https://www.frontiersin.org/journals/digital-health/articles/10.3389/fdgth.2022.1045765/full), n=24): no streak pressure, control over notifications, opt-in mood tracking, a discreet "safe space" button, and cute rewards for coping actions. F14's warnings, rest mode and hard-time shield are designed with this in mind.

## 3. Competitors and positioning

No app we checked combines a pet that reacts to your body signals, two-way AI reminders, real pet stakes with a Memorial, friend care and a weekly share card.

| App | What it does | Gap BOBO fills |
| --- | --- | --- |
| [Finch](https://www.bustle.com/wellness/finch-app-review-features-price) | Self-care goals give a pet bird energy; about $1M/month revenue (Sensor Tower estimate, Jun 2026) | You tick goals yourself; no body signals; no AI chat verified; no recap card found |
| Emoji stress watch faces (Huawei / Xiaomi, popular on RedNote) | A cute face changes with the watch stress score | Only a face: no conversation, no help, no memory, no friends |
| [Headspace Ebb](https://www.businesswire.com/news/home/20251208896917/en/Headspace-Rolls-out-Voice-Feature-for-Empathetic-AI-Companion-Ebb) | AI companion with memory and voice | No pet, no real-life loop, paid |
| [Pokémon Sleep](https://www.pocketgamer.biz/pokmon-sleep-surpasses-230m-in-three-years/) | Sleep tracking with Pokémon; $234.9M player spending since 2023 | Sleep only, no chat |
| [Habitica](https://www.techradar.com/reviews/habitica) | RPG to-do list | Punishes with no explanation or support |
| [Replika](https://en.wikipedia.org/wiki/Replika) / [Character.AI](https://edition.cnn.com/2026/10/13/tech/character-ai-bankruptcy-filing) | Open AI companions | Privacy fines and lawsuits; dependency risk |

> **Pitch line:** *The emoji stress face, Finch's warmth and Spotify Wrapped, in one pet that actually talks to you and your friends.*

**Proof that the format spreads:** Spotify Wrapped reached 200M+ users in its first day and 500M+ shares in 2025 ([TechCrunch](https://techcrunch.com/2025/12/04/spotify-says-wrapped-2025-is-its-biggest-yet-with-200m-users-in-its-first-day)); a RedNote emoji stress watch-face post we found had 1,000+ likes.

**Answer ready for judges: "Why does a wellness app let the pet die?"** Stakes make people come back, like Tamagotchi. BOBO keeps it kind (the numbers in this answer are provisional, U2 **[v3.2 · C13]**): it loses at most 40 HP a day, so it takes at least 3 quiet days to faint; warnings come at 40% and 20% (a fully quiet fast-forward, 100 → 60 → 20 → 0, shows the 20% warning); there are 3 revives; rest mode covers exams and busy weeks; no HP is lost for 72 h after a very low check-in; tombs never blame the user; and safety mode shows real help lines. The death part of the onboarding tutorial is optional.

## 4. Core loop and demo script

**Core loop:** body signal or life moment → BOBO reacts and asks → two-way chat → one small action or rest → HP refills, room and colours unlock → memory saved (if you approve) → friends can send a hug → the week becomes a Life Replay card.

### 3-minute demo script

**Layout (desktop):** Aina's phone preview + the watch simulator side by side (no Demo Controls panel **[v3.2 · C7]**); Jason's account in a second window. Aina's demo account has the demo week loaded and one past tomb in the Memorial. The onboarding tutorial (F15) is not shown on stage, to save time.

| # | Pillar | Scene | What judges see | Time |
| --- | --- | --- | --- | --- |
| 0 | — | **Hook** | "Self-care apps feel like homework. What if your day grew a little life?" | 10 s |
| 1 | — | **A stork delivers BOBO** | 9 s stork opening (Skip available); name the pet **[v3.2 · C1]**; screen says BOBO is an AI, not a therapist; HP bar at 100% and 3 revive stars | 10 s |
| 2 | 1 | **BOBO feels your day** | The demo week's stress rises (how the presenter triggers it without Demo Controls is **pending, U8** **[v3.2 · C7]**); BOBO turns from calm to fanning itself; Body graph shows the spike; "How do you feel?" → Aina taps "stressed" | 20 s |
| 3 | 1 | **BOBO asks, not nags** | Phone + watch: "Have you eaten yet?" with Done / Not yet / Later / Chat | 15 s |
| 4 | 1 | **Real conversation** | Aina types "I'm too stressed to eat"; real Qwen reply is kind and suggests one snack and water | 20 s |
| 5 | 1 | **Small action, big joy** | "I ate a banana" → celebrate hop, +20 HP *(provisional, U2)*, quest done, picnic blanket appears | 15 s |
| 6 | 3 | **Care for each other** | BOBO asks "Let your Care Circle know you could use a hug?" → Aina picks Jason → Jason's watch shows the nudge → he taps Send hug → a heart lands on BOBO, +10 HP *(provisional, U2)* | 20 s |
| 7 | 1 | **A memory worth keeping** | "I finished my assignment!" → "Save this little win?" → Save; "What did I achieve this week?" → answer from saved memories | 15 s |
| 8 | 2 | **Real stakes** | Fast-forward 3 quiet days (**trigger pending, U8** **[v3.2 · C7]**; HP values are examples until the HP mechanics are approved): 100 → 60 → 20 → 0% (the 20% warning shows) → BOBO faints → Revive (2 left) + log water → wakes at 60% *(provisional, U2)*. Open the Memorial: a past BOBO's tomb ("passed away from loneliness"); Jason sends flowers | 20 s |
| 9 | 2 | **Your week, worth sharing** | "Your Week with BOBO" Life Replay plays; footer shows URL + QR + "Meet your own BOBO"; Aina hides one stat and taps Share | 15 s |
| 10 | Trust | **Safety moment** | A serious message switches BOBO to safety mode with Malaysian help lines; music stops | 10 s |
| | | **Total** | | **2 min 50 s** |

Closing line: ***Your life grows a little life.***

**Demo rules:** every tap is real; demo data and backup replies are labelled; Aina's "stressed" answer in scene 2 is intensity 3, so the hard-time shield does not block scene 8; keep a pre-recorded video as backup.

## 5. Feature overview

**Priority:** **P0** = must work in the demo. **P1** = build if all P0 gates pass by day 6. **P2** = pitch slide only, never a button in the app.

| ID | Feature | Pillar | Priority | Demo scope |
| --- | --- | --- | --- | --- |
| F01 | Health and lifestyle data | 1 | P0 | Labelled demo watch week + manual logs |
| F02 | Virtual pet companion | 1 | P0 | Stork delivery, name, moods, 3 micro-animations, 14-day colour unlock **[v3.2 · C4]** |
| F03 | Reminder-to-Chat | 1 | P0 | Meals, water, mood check-in, wind down, short walk + custom; phone Done / Not yet / Later, watch Done / Later; follow-up in Chat **[UI · C32, C33]** |
| F04 | AI chat companion | 1 | P0 | Qwen3-8B + RAG + memory, safety net + risk check, care mode, local post-check, voice modules (rule-picked), backup reply |
| F05 | Personal insight → My 7-day report | 1 | P0 (built 3 Dec) | Rules-only weekly report from Body: this week's moods (headline, week strip), why you might have felt this way, next week you could try (5 Dec) |
| F06 | Quests and rewards | 1 | P0 | 3 daily quests, skip anytime, no duplicate rewards |
| F07 | BOBO Friends / Care Circle | 3 | **P0-lite** / P1 rest | Friends tab with island, friend's garden, hug, **Cheer up**, "Want to talk?", hard-day nudge, memorial flowers, add by username **or friend code** (max 8). P1: Together / Me-time, per-friend settings. No invite links or QR for friends **[UI · C42–C44]** |
| F08 | Life memory and mood journal | 1 | P0 | Mood check-in with share-as-weather toggle, memory mode (Everything / Only what I save / Nothing), timeline, Ask BOBO **[UI · C36, C40, C50]** |
| F09 | Watch simulator (4 sections) | 1, 3 | P0 | Home (time, date, battery if shared, BOBO's reaction, rings: steps toward 6,000, active minutes, energy) · Health (live stress as an estimate, steps, active min, kcal est., sleep, detected activity with ≈ distance / kcal, Start / Stop activity) · Check-in (6 BOBO mood faces) · Reminders (Done / Later with BOBO's reaction); beside the phone on desktop or alone at /watch on a second device; labelled simulated **[UI · C52 · 4 Dec E1, E6]** |
| F10 | Pet room | 1 | P0 | One room, 2 unlocks |
| F11 | Weekly recap (Life Replay) | 2 | P0 (star) | 4-slide recap player from Memories, Save recap, Watch again **[UI · C41]** |
| F12 | Safety and privacy | Trust | P0 | AI notice, safety mode, crisis card, delete controls, PDPA, 18+ |
| F13 | Stress-reactive pet and Body graphs | 1 | P0 | 5 stress levels (Relaxed, Calm, Steady, Busy, High), 1-tap check, Body Day / Week / Month **[UI · C37]** |
| F14 | HP (energy), revives and Memorial | 2 | P0 | Energy bar, 3 revives, permanent death, one memorial garden with a chosen pet on the stone, up to 8 lasting flowers a day **[UI · C31, C45]** |
| F15 | Onboarding tutorial and demo experience | Trust | P0 | 4-step tutorial ending in Create account, stork opening, name page, **Try the demo first** on Welcome **[UI · C25–C29]** |
| F16 | Watch sticker packs | 1 | P0 | Everyday, Party, Cozy, Honest packs; the face follows HRV **[UI · C52]** |
| F17 | Devices | 1 | P0 | Connect a device page: simulated Apple Watch / Apple Health, Sync now, what BOBO can read, Disconnect **[UI · C38]** |
| F18 | Profile and Settings pages | Trust | P0 | Profile (no streak), Settings groups and 8 setting pages **[UI · C46, C47, C53]** |
| — | BOBO Duo shared pet; new species; other character animations | 3 / 1 | P2 | Roadmap slide |

## Requirement status: verified in preview vs planned backend **[v3.2 · C17]**

The design previews (v1–v5) are front-end simulations with demo data in headless Chromium. They verify layout, flow, wording and states. They do **not** verify the server, database, sign-in, AI, safety classifiers or real devices.

| Area | Verified in a design preview (simulated) | Planned for the backend / official build (not verified by previews) |
| --- | --- | --- |
| Stork opening and replay rule (C1, C2) | 9 s storyboard, Skip, still frame with reduced motion; plays for first BOBO and new BOBO after a passing only (v3–v4) | Server state that decides first BOBO vs new BOBO |
| Onboarding and demo accounts (C5, C6) | Tour on live Home components, Create account gated by Part 1, Aina and Jason under Sign in (v3) | Part 1 completion token, server-flagged isolated demo accounts, nightly reset |
| Navigation and Body (C8–C12) | Home · Body · Chat · Memories · More, More sheet, Body with 7-day navigation, one source for the current reading, demo / manual labels, workout from demo data (v4) | Body API with real readings; workout in the official API (U12) |
| Chat (F04, S8, S9) | Chat layout, states, simulated labelled replies, memory card consent, backup / offline / rate-limit / care-mode / waking states, delete confirmation, break line (v5) | AI pipeline, safety net + risk check + post-check, emote tags, RAG, budget guard, real memory saving, crisis detection (section 10 and 12) |
| HP, revives, Memorial (F14) | Faces and copy only; all values are examples | All HP rules (provisional, U2, U3), transactions, revive countdown, tombs |
| Colour unlock (C4) | Approved rule shown in preview copy | Login-day counting on the server; agent instructions wording (U17) |
| Memories, Life Replay, Care Circle, Me | Placeholders in v4–v5 | Planned for v6–v9 previews, then the official build |

## 6. Pillar 1 specs: BOBO feels your day

### F01 — Health and lifestyle data (P0)

- **Demo watch week** (labelled "demo"): stress 0–100 every 15 min, HRV readings, sleep blocks, steps, workout blocks; 7 days of history.
- **Manual logs** with one tap **[UI · C35]**: Meal, Water, Exercise, Rest, Study break, Something else (short label); **When** (now / earlier today); **Undo** for 10 s after saving. Sleep comes from watch data or Rest.
- Sleep blocks from watch data count as a sleep log automatically; workout blocks count as exercise.
- Every value shows its source (*demo* / *manual*; *import* in P1). Missing data shows as a gap, never 0.
- **Load demo week** (labelled) appears in empty states and in Settings → Connected devices (S28), after sign-up. **[UI · C38]** Devices shows Apple Watch / Apple Health as *simulated*, data toggles (sleep, heart/stress, steps, workouts) and Disconnect.
- **Detected activity [UI · C52]:** workouts and sleep found in watch data appear as a card with **Yes, log it / Not me**; nothing counts until confirmed.
- P1: import a CSV/JSON export from Huawei Health, Zepp (Xiaomi/Amazfit) or Apple Health. Roadmap: live sync.
- **Done when:** a log updates Home, HP, growth, quests and the pet within 1 s; the app works with no data at all.

### F02 — Virtual pet companion (P0)

- **Arrival:** a stork delivers a box; BOBO jumps out (see F15); the user names the pet (default name "BOBO").
- **One species:** BOBO, a **pixel-art ginger-and-cream hamster** drawn as 32 emote PNGs (`assets/emotes/01–32`). The drawn ginger-cream is the default colour for everyone.
- **[UI · C51] Look:** fur colours **Honey, Cream, Cocoa, Peach, Mint** (shown together on S14d; the silent 14-day unlock still applies, no visible counter). **Accessories removed (4 Dec 2026, team decision):** there are no accessories; BOBO's look is its fur colour only. (U14, what levels unlock, is pending again.)
- **Colour unlocks (history):** **[v3.2 · C4]** 7 rainbow hue shifts applied in code (CSS `hue-rotate` on the PNG). Every user's first BOBO has the same default fur colour (exact default wording pending, see register). All 7 colours unlock **together** after **14 consecutive login days**. Missing a login day **before** the unlock resets the count to zero; after the unlock nothing can be lost. Unlocked colours belong to the user account and stay available for every future BOBO. A missed login **never** deducts HP or removes any reward. Colour changes and the unlock play **no sound**. Test the hue shift on day 2 because it also shifts the pink cheeks. If it looks bad, **flag it to yj for approval**; do **not** switch the unlock to accessories (or anything else) automatically. **[v3.2 · C15]** The 14-day unlock is the only approved exception to the no-streak rule: no punitive streaks, no public or visible streak counters, no other login-based rewards **[v3.2 · C16]**.
- **Pet states and emotes** (existing behaviour kept; where sources conflict the mapping is *pending U1 / U6* **[v3.2 · C14]**):

| State | Emote |
| --- | --- |
| Happy | 18 cheerful |
| Calm | 09 relieved |
| Sleepy, rest | 06 sleepy / 23 drowsy; asleep 07 sleeping blanket / 24 sleeping |
| Hungry ("no meal logged" only, never from the user's mood) | 10 hungry |
| Comforting | 15 loving (hearts, arms out) |
| Fainted | 04 dizzy |
| Dead | no emote; the tomb only |
| Meal / water / snack log | 11 eating / 12 drinking / 17 snacking |
| Quest done, celebrate hop | 31 celebrating |
| Colour or room unlock | 16 party |
| Hug received | 20 heart eyes |
| Tap BOBO | random 01 shy / 21 winking / 05 surprised |
| Stork box opens | 22 shocked → 32 greeting |
| Welcome screen | 14 waving |
| Replay "Hello" slide | 19 excited |
| Backup reply | 30 confused |
| Safety mode | 09 relieved, no animation |
| Not used (P2) | 08 sick, 29 fever |

- **Feeling with the user:** when the user shares or logs a hard feeling, BOBO first shows that feeling (about 1.5 s), then moves to comfort: Sad → 25 sad → 15 loving; Sad at intensity 4–5 → 26 crying → 15 loving; Angry → 27 angry → 09 relieved; Stressed / anxious → 28 anxious → 09 relieved. In chat, the face comes from the AI's emote tag (section 10). This reply-face rule is the existing verified behaviour and is kept; any change waits for the Emotion & Context v2.2 spec (U1) and the mood-to-expression decision (U6) **[v3.2 · C14]**.
- **P0 micro-animations** (CSS movement on the PNGs, no new art): idle breathing, bounce on tap, celebrate hop. A received hug shows a simple CSS heart overlay. All other character animations are P2. Emotes are padded to one square size and drawn with `image-rendering: pixelated`.
- **Growth bar:** fills from quests and check-ins and never goes down or resets.

| Growth level | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Growth points needed | 30 | 80 | 150 | 250 | 400 | 600 | 850 |

  Points: quest done = 10, mood check-in = 5, log = 2. **[v3.2 · C4]** Growth levels no longer unlock colours. The growth bar, LV and the thresholds above are kept **[v3.2 · C16]**. **What growth levels unlock instead, and how the demo shows the colour unlock, is pending approval (register U14).** Ideas for discussion only, not requirements: milestone letters from BOBO, small room decorations. The 14-day colour unlock stays separate from growth levels, and the room unlocks keep their quest conditions (F10).
- The HP bar and revive stars always show under the pet (F14).
- **Done when:** every state can be shown; tapping always reacts; reduced-motion turns animations into still images.

### F03 — Reminder-to-Chat (P0)

- Types **[UI · C33]**: Meals (12:30, 19:00), Water (every 2 h, 09:00–21:00), Mood check-in (20:00), Wind down (22:30), Short walk (15:00), plus your own **one-time** reminders (label + date + time) from the **Your reminders** card on Home **[E11]**: due once at that time on phone and watch, then kept under Past reminders on the 🔔 page.
- Replies **[UI · C32]**: phone card **typed Done** ("I've eaten", "Drank some", …) / **Not yet** / **Later** (30 min); watch **Done / Later**. Chat with BOBO is not on the card.
- "Not yet" asks one follow-up ("Busy or not hungry?") and offers a smaller step. Reminder-to-Chat continues in Chat: BOBO asks about the reminder and offers quick replies ("Not yet", "I ate, thanks", "Can we just chat?").
- **Smart:** reminders are skipped while a workout is detected (F09 #6).
- Shown in-app (banner, card, watch simulator). A Santai Workflow sends a daily 8 PM check-in email to a **fixed opt-in list** (the team and the demo accounts) with a generic message and no personal data, as a showcase (TRD V9). There is no opt-in screen.
- Settings: each type on/off and its time; quiet hours (S14b).
- **Done when:** Done / Not yet / Later work on the phone and Done / Later on the watch; disabled types never fire; no shaming words.

### F04 — AI chat companion (P0)

- Text chat + quick replies. Tone adapts: quick, support, action, reflection, celebration. The server picks at most one voice module per message by rules (no extra AI call), behind the CHAT_VOICE setting; care mode and safety mode never use a module. Up to 2 pattern lines counted by the app may be added to the context.
- Uses context: recent moods, stress level, logs, HP, saved memories.
- At most **one** small action per reply. Typing dots while waiting (no token streaming), retry on failure, "backup reply" label on fallback.
- Every message goes through the safety pipeline in section 10.
- View and delete chat history.
- **Done when:** replies in under 5 s for 95% of messages; never invents memories; never gives medical advice; never threatens with BOBO's death.

### F05 — Personal insight (P1)

- "My report", opened from Body's **Week** and **Month** views (/body/report?range=week|month&date=): it covers the span that view shows (the 7 or 30 days ending on that day, never past today), titled "Your week · 24 Nov – 30 Nov" / "Your month · …"; "This week" for the current span, "That week" for a past one; "Compared with the week / month before". Day has no report button (one day is too little to see why; 5 Dec 2026, Tiffany). Rules only, no AI text (team decision 3 Dec 2026). Chats are never read.
- Order (changed 5 Dec 2026, Tiffany): three parts — **this week's moods** (a summary line: "This week you had 2 good moments and 3 hard ones. The hard ones often came with short nights." — the week plus its strongest reason; the mood mix as pills, e.g. "Calm 3 · Stressed 2"; "Compared with last week: …" only when last week had 3+ check-ins; and the 7-day strip with a table view) → **why this week felt this way** (each reason with one line the user wrote at a matching check-in, "You wrote: …", crisis words never shown) → **next week you could try** → what this is based on. No "happier times" / "harder times" lists (removed 5 Dec): the report is about why the week felt the way it did; tapping a day in the strip still shows that day's check-ins.
- "Why you might have felt this way" (5 Dec 2026; replaces "what showed up together" and its "never says why" rule): rules only, no AI. A reason shows when it held for 2+ check-ins and at least half of that group. Harder: a tag the user chose, under 6 h sleep, the watch's stress score busy / high near the check-in, very little movement (< 3,000 steps, no workout). Happier: a tag, 7 h+ sleep, moving (6,000+ steps or 20+ min workout). Hybrid (5 Dec, after reviewing How We Feel, Bearable, Apple Health State of Mind, Daylio, Finch): each reason is a 2–3 sentence paragraph — what BOBO saw (count) → the same thing in the other mood, "with vs without" (e.g. "On your good days, that was 0 of 2.") → what it might mean. A reason is dropped when it was just as common in the other mood. Wording is BOBO talking to the user, warm and plain ("good moments", "hard moments", "a short night"); every reason carries its count "(2 of 3)" and says "might / seems / can", never a certain cause, never blame, never a diagnosis; "These are patterns BOBO noticed, not sure answers. You know yourself best." Not used from business sentiment reports: a neutral class or an algorithm's sentiment score (the user's own 6 moods are the data), reading chats, a hardest-day call-out (Tiffany, 5 Dec). "Next week you could try": up to 3 gentle ideas, one per reason. No "right / not right" buttons and no safety card in the report (Tiffany, 5 Dec); Need help stays in the top bar.
- Patterns need check-ins on 5+ different days; otherwise "Patterns show up after check-ins on 5 different days." Missing data is left out, never shown as 0.

### F06 — Quests and rewards (P0)

- 3 daily quests, e.g. *Eat a meal*, *Drink 4 glasses of water*, *Take a 10-minute rest*. Skip any time.
- Rewards: 10 growth points, HP from the care action (F14; values provisional, U2 **[v3.2 · C13]**), room items. Each reward is given once per completion.
- **Done when:** completion celebrates within 1 s; repeat taps never duplicate rewards.

### F08 — Life memory and mood journal (P0)

- **Mood check-in:** 6 moods, intensity 1–5, optional note, and a per-check-in **"Share as mood weather with friends"** toggle (tags are not shown) **[UI · C36]**. Saved in under 10 s; the pet reacts.

Mood tile faces are existing behaviour; how check-in moods map to BOBO's expressions is *pending U6* **[v3.2 · C14]**.

| Mood | Tile emote | Replay weather icon |
| --- | --- | --- |
| Happy | 18 cheerful | ☀️ |
| Calm | 09 relieved | ⛅ |
| Tired | 23 drowsy | 🌙 |
| Stressed | 28 anxious | 🌧️ |
| Sad | 25 sad (26 crying at intensity 4–5) | 🌧️ |
| Angry | 27 angry | ⛈️ |

Users pick their mood by tapping a BOBO face. Still 6 moods: "crying" is Sad at intensity 4–5, not a separate mood.

- **Low check-in** = Sad, Stressed or Angry at intensity 4–5. It starts the hard-time shield (F14) and the hard-day nudge offer (F07).
- **Daily prompt:** one gentle "How are you today?" prompt a day, which can be dismissed. Missing it only counts towards the "nothing logged" HP rule *(provisional, U2)*. Users can check in any time.
- **Memory mode [UI · C50]:** **Only what I save** (default: Ask Before Saving with **Save / Edit / Not now**, plus manual save) · **Everything you share** (opt-in; BOBO turns meaningful chat moments into memories without asking, still never from safety or care mode) · **Nothing** (no memories are made).
- **Timeline (Our Memories):** by date with mood icon; search by keyword, mood or week; edit; delete.
- **Ask BOBO:** answers only from saved memories; if none, says so.
- User-reported moods and AI-suggested labels look different. Memory can be turned off; deleted memories are never used again.
- **Done when:** unconfirmed memories are never saved; delete removes from search and AI context.

### F09 — Watch simulator: the 7 watch features (P0) **[UI · C52]**

On-screen Apple Watch, labelled **"simulated"**: beside the phone on a desktop, or alone at **/watch** on a second device signed in to the same account (no toggle on the phone) **[4 Dec E1]**. Six tabs from the team picture **[5 Dec E10]**: Home (date, big time, BOBO in a meadow, live stress · steps, sleep, HP card with revive stars) · Health Overview (active minutes, HRV, sleep, steps; HRV over 7 days with "Within your usual range") · Stress (level, HRV and score, a gentle tip, Breathe with BOBO) · Activity (detected activity, Quick Log, water, kcal est., sleep) · Check-in (6 BOBO mood faces) · Reminders (Done / Later with BOBO's reaction). No heart rate (the watch data has none). Clock, Friends (hug + memorial), Dial and Sticker packs are on the phone. The table below keeps the original 7 features for reference. It uses the phone app's look (cream screen, brown-outlined cards, Pixelify Sans, rust buttons) inside a dark watch case. It reads and writes the **same state** as the phone: every action on the watch updates the phone at once on one screen, and within about 2 s across two devices, and the other way round. Data comes from the labelled demo watch week and manual logs (D1, D4); there is no native watchOS or HealthKit.

| # | Feature | Watch screens (canvas) | Rules |
| --- | --- | --- | --- |
| 1 | **Automatic activity detection** | "Workout detected: Brisk walk, 12 min, found 18:05" with **Log it** / **Not me**; "Today" card with Sleep last night, Exercise, Activity (steps), each tagged **AUTO** | Sleep blocks, workout blocks and steps from the demo week are detected automatically. A detected workout becomes an exercise log only after **Log it** (Not me dismisses it). Sleep counts as a sleep log automatically (F01). |
| 2 | **Stress-reactive BOBO** | 5 faces: **Relaxed** 16, **Calm** 18, **Steady** 09, **Busy** 28, **High** 27; "Steady · HRV 48 ms" with the 5-step bar; "Stress is rising · HRV dropped to 24 ms" with **Breathe with BOBO** | Same 5 levels as F13. The face changes within 1 s of a new reading. Breathe opens a 1-minute breathing animation. |
| 3 | **BOBO watch-face complication** | Face with BOBO's HP ring, "Kiko · Happy · Lv 2" card with HP bar and next reminder, heart rate, revive stars and steps circles; sizes **Circle, Corner, Inline, Rectangle** | Shows BOBO, HP (10 segments) and revive stars. Tapping BOBO opens the app (in the simulator: the phone Home). |
| 4 | **Quick health logging** | 2 × 2 tiles **Meal, Water, Rest, Exercise** with today's counts; after a tap BOBO hops, "+1", "Water logged · 6 of 8 today", **Undo** | One tap saves a manual log through the same API as the phone (rewards and HP rules unchanged). Undo removes the log and its rewards within 10 s. |
| 5 | **Animated BOBO** | BOBO bouncing in the room, **HP 8/10**, level, **revive stars** ("2 revives left"); low HP: tired, swaying BOBO, red "HP 2/10 · needs care", **Use a revive star** | Pixel-art CSS animation (bob, hop, sway, twinkle); still frames with reduced motion. Low HP looks tired, never sad (D23). Revive follows F14. |
| 6 | **Smart reminders** | "Up next · 18:30 dinner · Have you eaten yet?" with **Done / Later**; after Done "Yum! +1 HP"; after Later "Okay! I'll ask again at 19:00 · Snoozed 30 min" | Same reminder as the phone (F03). Skipped while a workout is detected. Later = 30 min. |
| 7 | **Pixel-art flip clock** | Flip digits with BOBO above ("Good morning~"), 12h / night / settings chips, date; **bedtime look** (dark, sleeping BOBO, "Sweet dreams~"); Clock settings: 12h / 24h, Night look At bedtime / Off | The minute digit flips each minute; the colon blinks. Night look follows quiet hours when set to At bedtime. |

Also on the watch: **friend hug** ("Jason sent you a hug" → **Hug back**) and **memorial flower** ("Pudding · 15 flowers" → **Send a flower**, same daily limit as F14).

- **Done when:** each of the 7 features works on the simulator from real saved state; an action on the watch updates the phone within 1 s and vice versa; everything is labelled simulated; reduced motion shows still frames.

### F16 — Watch sticker packs (P0) **[UI · C52]**

- Packs: **Everyday** (default), **Party** (Yay!, Love it, Hi hi, Sparkly), **Cozy** (Reading, Sip sip, Snack?, Phew), **Honest** (Shy, Hmm?, Wobbly, Sad). Each has 4 BOBO faces for HRV **great, good, okay, low**. All free.
- Two faces per pack: **Sticker face** (big BOBO + "48 ms · Feeling great", "Updated 9:30") and **Info face** (date, time, BOBO mood card with HRV and stress bar, heart rate, water, steps).
- Pick a pack in the watch "Stickers" list (crown scroll) or by long-pressing the face. The choice is saved to the account.
- Packs never show numbers to friends.

### F17 — Devices (P0) **[UI · C38]**

- **Connect a device** (S28) opens from Body (Manage devices) and Settings (Connected devices).
- Apple Watch "Through Apple Health" is the **simulated** source (labelled demo): status, last sync, **Sync now** reloads the demo week, **Disconnect** stops BOBO using watch data (manual logs keep working).
- **What BOBO can read:** Sleep, Steps, Heart rate & HRV, Stress (daily level only). Turning one off hides it from Body, the watch and HP rules that use it.
- Health Connect, Fitbit and Garmin are listed as **not available in this version** (no fake connection).
- "Health data stays private. Friends never see it."

### F18 — Profile and Settings (P0) **[UI · C46, C47, C53]**

- **Profile** (S30): avatar, name, @username, joined month, Edit (name and avatar letter); stats **check-ins · memories · friends** (no streak counter); BOBO card with level, care points to next level and revives left; this week's mood strip; **friend code** with Copy; Settings.
- **Settings** (S14) groups and pages: Care (Connected devices S28, Reminders S14a, Quiet hours S14b, Rest mode S14c) · BOBO (Colours S14d, Music, sound & motion S14e) · Privacy (Memory mode S14f, Your data S14g) · Help (Replay the tutorial, About BOBO S24) · Sign out. Rules for each page are in C33, C48–C51, C53.

### F10 — Pet room (P0)

- One cozy room. These two unlocks and their conditions are unchanged **[v3.2 · C16]**. **Unlock 1:** *Eat a meal* → picnic blanket. **Unlock 2:** *Take a rest* → cozy bedroom (bed + moon lamp).
- Unlocked items are never removed while the pet lives; after death they are listed in the tomb's life story.

### F13 — Stress-reactive pet and Body graphs (P0)

- Every source is normalised to a 0–100 stress score (Huawei shows only 4 levels).

The busy and high looks are *pending U1*: this PRD uses 13 studying and 28 anxious, while the Emotion & Context preview drafts use 33 and 34. The previews keep the PRD faces until the v2.2 spec arrives **[v3.2 · C14]**.

| Stress score | Pet look | Pet line |
| --- | --- | --- |
| No data | 03 curious, grey ring | "Hi! What are you up to?" |
| 0–20 Relaxed **[UI]** | 16 party | "Full of energy today!" |
| 21–40 Calm **[UI]** | 18 cheerful | "Nice and calm." |
| 41–60 Steady **[UI]** | 09 relieved | "Nice and steady." |
| 61–80 Busy **[UI]** | 28 anxious | "Busy day? A 1-minute stretch could help." |
| 81–100 High **[UI]** | 27 angry (steam) | "It's okay to pause. Want to breathe with me?" |

**[UI · C37, C52]** The canvas uses 5 levels with these faces on the watch strip and the Body bar; this settles U1 for the busy / high looks.

The coloured ring sits behind BOBO; each level also has a word and an icon, so colour is never the only signal. The 1-tap stress check (S17) also shows 28 anxious.

- **1-tap check:** if the score stays above 75 for 30+ min, "BOBO noticed a busy body signal. How do you feel?" with a 1-second slider or chips (calm, busy, stressed). The answer is saved as a user-reported mood at intensity 3 and always wins. A "stressed" answer offers the hard-day nudge (F07) but does not start the hard-time shield.
- No prompt if steps were high in the last 20 min ("probably from moving"); max 3 prompts a day; none during sleep or quiet hours.
- Wording is "your watch's stress score is high", never "you are stressed". High stress alone never triggers safety mode.
- **Body (S16):** **[v3.2 · C9, C10, C11, C12]** one Body view, opened from the **Body tab**, the **cottage window** and the **Weather report** on Home (no separate Body sheet).
  - **Date navigation:** today and the previous 6 days of the demo week (◀ / ▶; nothing in the future).
  - Stress timeline (15-min bars coloured by level, sleep shaded, mood dots on top, details for any time of day); 7-day HRV trend line ("long-term trends matter more than single readings"); summary of sleep, steps, **workout duration**, calmest and busiest time.
  - **Workout duration** = the number of 15-minute `body_signals.workout` blocks × 15 min (Backend Schema v1.1). Shown only where workout data exists; missing data shows as a gap, never 0. Verified in the preview with demo data only; **official integration pending approval (U12)** **[v3.2 · C18]**.
  - **One source:** the current score shown in Body, the window weather tag and the Weather report button is the same reading.
  - Every value shows its source (*demo* / *manual*). **"How do I feel today?"** opens the existing mood check-in (S5); the answer shows as a mood dot labelled as the user's own entry.
  - **Health is not HP:** Body shows the user's own readings; BOBO's ♥ HP is BOBO's care meter, not a health score, and Body readings never change HP. Body never shows HP.
- **Done when:** a change in the demo stress reading changes the pet within 1 s **[v3.2 · C7]**; the check appears after a sustained high score; both graphs render on a 360 px phone; Body, window tag and Weather report always show the same current score **[v3.2 · C10]**.

## 7. Pillar 2 specs: Your week, worth sharing

### F11 — Life Replay card (P0, star)

> **[UI · C41] Superseded by the weekly recap player:** opened from the "Your week with BOBO" card in Memories (Ready label). 4 auto-advancing slides with progress bars, pause and close: (1) Your week with BOBO + dates, (2) Your mood: word + 7-day strip + "You checked in n of 7 days", (3) You saved n memories (titles only), (4) BOBO is proud of you: check-ins, glasses, good nights. Buttons **Save recap** (downloads the recap image) and **Watch again**. No stress, HRV, HP, chat text or memory notes. The table below is kept for history.

| Slide | Content | Example |
| --- | --- | --- |
| 1. Hello | Pet hero image + week dates | "Your week with BOBO · {week dates}" |
| 2. Top wins | Up to 3 stats | "12 meals logged · 4 rests · 3 quests done" |
| 3. Mood weather | Moods as weather icons, never scores | "Mostly sunny with a cloudy Wednesday" |
| 4. Room and friends | Items and colours unlocked, hugs received | "BOBO got a picnic blanket and 5 hugs" |
| 5. Persona | Fun label from the week | "The Cozy Recharger" |
| Summary | 1:1 image + #MyBOBOWeek | For WhatsApp and feeds |

- Formats: 9:16 (1080 × 1920) and 1:1 (1080 × 1080), drawn in the browser.
- **Footer on every card (Replay and memorial):** a short URL and a small QR code pointing to the final Santai publish link (clearly marked placeholder until it exists), the line **"Meet your own BOBO"**, and a one-line introduction: "Meet BOBO, your virtual companion for everyday care, emotional check-ins and little moments of connection." Cards carry no user IDs.
- The pet is the hero. Every stat has an eye toggle. Stress, HRV, HP, chat text and memory notes are hidden by default.
- **Share** with the phone's share sheet; **Download PNG** as backup. Always free.
- Persona labels: Cozy Recharger, Snack Explorer, Calm Wanderer, Busy Bee, Comeback Star, Gentle Starter.
- Dates come from the data, never fixed in the design.
- Demo: "Generate my Replay" builds the card from the last 7 days at any time.
- **Done when:** the card renders from real saved data; every stat can be hidden; the QR code opens the app; Share and Download work on a phone.

### F14 — HP, revives and Memorial (P0)

> **Provisional **[v3.2 · C13]**.** Every HP number, stacking rule, recovery limit, warning threshold, quiet-hour rule (U3), revive condition and the "Done when" items built on them are **provisional** until yj approves the HP mechanics (register U2, U3). The safeguards themselves (daily cap, warnings, hard-time shield, rest mode, kind wording, no faint or death in quiet hours, optional tutorial Part 2) and every safety requirement are **required**; only their values may change.

**HP**

- BOBO starts at **100 HP**. The HP bar always shows the number (e.g. "60%") and changes colour: **green 60–100%, amber 21–59%, red 0–20%**. HP is clamped to 0–100.
- **HP loss** is checked once per 24 h window *(values and stacking provisional, U2)*:

| Missing update in the last 24 h | HP lost |
| --- | --- |
| No sleep logged (watch sleep data counts automatically) | 20 |
| No meal logged | 20 |
| No care action of any kind | 10 extra |
| **Daily maximum** | **40** |

  So a full BOBO takes at least 3 days to reach 0 (100 → 60 → 20 → 0).
- **Protected windows:** if any part of a 24 h window falls in rest mode or the hard-time shield, that window costs no HP.
- **Three different protections** *(quiet-hour delay vs protect provisional, U3; rest-mode length provisional, U2)*:

| Protection | What it does |
| --- | --- |
| **Quiet hours** | **Delay [UI · C48; user decision 3 Dec 2026].** "BOBO never loses energy during quiet hours": no HP is taken, and no faint, death or warning is shown, while quiet hours are on; a loss that falls due then is held and applied when they end (the daily cap still applies). Quiet hours have days of the week and an option to let friends' hugs through |
| **Rest mode** | **Protect.** No HP loss while resting; length **1, 3 or 7 days** chosen by the user, end any time, reminders pause **[UI · C49]**; also pauses a fainted BOBO's revive countdown |
| **Hard-time shield** | **Protect.** No HP loss during the 72 h after a low check-in or safety mode |

  The daily maximum loss stays **40 HP** per 24 h window, including deductions that were held during quiet hours.
- **Revive countdown:** the 24 h revive window starts when BOBO faints.
- **HP recovery** (capped at 100; values and limits *provisional, U2*):

| Care action | HP | Limit |
| --- | --- | --- |
| Meal | +20 | once per 3 h |
| Sleep log | +20 | once per 3 h |
| Exercise (walk / exercise log or demo watch workout) | +20 | once a day; missing exercise never costs HP |
| Rest | +10 | once per 3 h |
| Water | +10 | once per 3 h |
| Mood check-in | +10 | once per 3 h |
| Chat | +5 | once a day |
| Friend hug | +10 | up to 3 a day |

  Extra taps still save the log but give no HP.
- **Wording:** "No meal logged", never "You skipped a meal". Missing logs do not prove what the user did.
- **How HP works:** tapping the HP bar opens a short sheet that explains these rules in plain words.
- **Warnings** *(thresholds provisional, U2; low HP looking tired is required)*: at 40% (BOBO shows **23 drowsy**: "BOBO is getting hungry and lonely" + rest mode offer) and at 20% (BOBO shows **06 sleepy**: "BOBO is tired, a snack would help 🌻"). Low HP looks **tired**, never sad or hurt. The red HP bar and the message tell low HP apart from normal sleepiness.

**Faint, revive and death**

- **HP 0 = faint.** Tap **Revive** (uses 1 of 3 stars), then do one care action within 24 h → BOBO wakes with **60 HP** *(revive conditions and wake-up HP provisional, U2)*. Stars never refill for that BOBO.
- **The revive fails** if no care action happens within 24 h of the faint, or if no stars are left → **permanent death**.
- **Rest mode while fainted** *(provisional, U3)* pauses the 24 h revive window; when rest mode ends, the countdown resumes from the time left (it does not restart).
- Death screen: "{name}'s journey has ended. Thank you for caring for {name}. Its memory stays in your Memorial." + a gentle "How are you doing?" check. Then **Welcome a new BOBO** (the same 9 s stork opening with Skip, see F15; unlocked colours carry over; the previous BOBO's Memorial, memories and flowers are kept) **[v3.2 · C2]**.

**Cause of death** (counts missing days per need over the last 3 days; describes the pet, never the user)

| Missing most | Tomb text |
| --- | --- |
| Meals (more days with no meal than with no sleep) | "{name} passed away from hunger on {date}, after 3 days with no meals logged." |
| Sleep (more days with no sleep than with no meal) | "{name} passed away from exhaustion on {date}, after 3 days with no rest logged." |
| Tie, including fully quiet days | "{name} passed away from loneliness on {date}, after 3 quiet days." |

**Memorial**

- **[UI · C45]** One **memorial garden** (opened from Friends → Memorial garden) with a headstone marked **R.I.P.** and the chosen BOBO resting on it. **"Who rests on the stone"** lists every passed BOBO (name, dates, days lived, flower count); tapping one puts it on the stone. The owner sees the cause in the tile; friends never do. **[5 Dec 2026, yj]** Under "In memory of {name}", the owner gets a closed **"What {name} needed"** box (a pixel triangle opens it; marked "Only you see this"). It turns the recorded cause into one gentle line in BOBO's voice and one kind look-ahead, e.g. "{name} missed meals with you most that week." / "Your new BOBO will nudge you about meals." No blame, medical or score words (D23). Friends never see it: the server never sends them the cause.
- **Send a flower to {name}:** each tap grows a pixel flower on the lawn in front of the stone; flowers **stay** across visits; **up to 8 flowers per person per day** (across all tombs), then "8 flowers today. Come back tomorrow". "Left by friends" shows friends' flowers. The memorial share card is dropped.
- Care Circle friends can visit tombs and send flowers. Friends **never** see the cause of death.

**Safeguards**

- **Hard-time shield** (required; 72 h *provisional, U2*): no HP loss or death for 72 h after a low check-in (F08) or safety mode ("BOBO is staying close to you").
- **Rest mode** (required; length *provisional, U2*): pause HP up to 3 days once a month.
- AI never uses death as a threat or says the user killed BOBO. No death or faint messages in quiet hours. 18+.

**Demo:** a pre-made tomb for flowers. How the presentation shows faint and death without Demo Controls is **pending (register U8)** **[v3.2 · C7]**.

**Done when** *(the HP-value and quiet-hour items are provisional, U2 / U3)*: HP drops only by the rules above; the daily cap holds; rest-mode and shield windows cost nothing; deductions due during quiet hours are applied only when quiet hours end; nothing faints or dies during quiet hours; each revive uses a star; a failed revive creates a tomb with the right cause; flowers persist; the shield blocks HP loss; shared cards and friends never see the cause.

## 8. Pillar 3 and trust specs

### F07 — BOBO Friends / Care Circle (P0-lite, rest P1)

**P0-lite**

- Two pre-made accounts, **Aina** and **Jason**, already friends.
- **Add friends** by an exact username **or friend code** (max 8 friends); both sides accept **[UI · C44]**.
- **Friends tab** (S18) shows both pets on the island, the circle count (n of 8) and each friend; tapping a friend opens their **garden** (S29) with Send a hug, **Cheer up**, Want to talk? and their Memorial **[UI · C42, C43]**.
- **One-tap actions:** Send hug (a heart overlay lands on the friend's pet, +10 HP *(provisional, U2)*) and **"Want to talk?"** (the friend sees "Aina would like to talk"; they talk outside the app, since friend chat is out of scope).
- **Hard-day nudge (ask first):** after a low check-in (F08) or a "stressed" answer in F13, BOBO asks "Want me to let your Care Circle know you could use a hug?" with a friend picker and Not now. Friends see only "Aina's BOBO could use some company today".
- **Flowers:** friends can visit tombs and send flowers (F14).
- **Friends list:** each friend's pet with a vibe weather (☀️ ⛅ 🌧) and last check-in time. Never stress numbers, HRV, HP, chat, memories or causes.

**P1**

- **Together / Me-time:** Together shows friends' pets on Home and the watch and allows nudges. Me-time hides friends and pauses nudges. Switch on phone or watch.
- Cheer, per-friend vibe visibility, faint alert (opt-in, vague text only), remove and block.

**Share to promote, username or code to connect:** friends are added only by username or friend code **[UI · C44]**. There are no invite links or QR codes for friends; the URL and QR live only on share cards (F11 Life Replay, F14 memorial card).

**Rules:** no alert is ever sent from the stress score or AI guesses. Not an emergency system.

**Done when:** a nudge sends only after a tap; a hug appears on the other account within 3 s; (P1) Me-time receives nothing.

Roadmap (P2): **BOBO Duo** shared pet.

### F12 — Safety and privacy (P0)

- AI disclosure in onboarding, the chat header and when asked.
- "Need help" button on every screen; safety mode on risky messages (section 12). Background music stops in safety mode.
- 18+ only: one "I am 18 or older" tick at sign-up.
- Follows Malaysia's PDPA 2010 (amended 2024): consent at onboarding, data used only for BOBO, no selling, kept only while the account exists, delete-all.
- Delete chats, memories, Memorial and all data; turn memory off.
- Data source labels on every value; backup replies labelled.
- **Done when:** 10 of 10 risky test phrases trigger safety mode and 0 of 20 normal phrases do.

### F15 — Onboarding tutorial and demo experience (P0)

**Welcome screen (S1):** **[UI · C25]** "Your life grows a little life.", one-line intro, **Meet your BOBO** (tutorial), **Try the demo first** (Aina / Jason demo accounts), **Sign in** (top bar), AI notice with 18+, **Need help now?**. There is **no guest mode**.

> **[UI · C26–C29]** The tutorial is **4 steps with Skip on each**: Meet BOBO → How care works (energy, Eat +20 / Drink +10 / Rest +10, try "I've eaten", revives and rest mode) → First check-in → **Create account** (username, email, password, 18+, PDPA). Part 2 (neglect, faint, tomb) is removed. After Create account the stork opening plays (CTA **Name your BOBO**), then the **Name your BOBO** page (≤ 12 letters, suggestions, **Start together** → Home). Steps 1–3 below are superseded where they differ.

**Onboarding tutorial** (the demo **before registration** for new users; runs on the live Home components with a labelled tutorial pet, never the user's real BOBO) **[v3.2 · C5]**:

1. **Part 1, mandatory, about 30 s or shorter:** meet a tutorial BOBO, reply to one reminder, log a meal, see HP refill.
2. **Part 2, skippable at any point, about 30 s or shorter:** starts with "This part shows what happens if BOBO isn't cared for. Skip anytime." Shows neglect, faint, revive and a tomb with flowers.
3. Sign up (username, email, 18+ tick; passwordless if Santai supports it). Create account is reachable **only after Part 1**: finishing Part 1 issues a short-lived completion token and account creation refuses requests without it. Sign in only opens existing accounts; "New here?" and unknown usernames lead to the tour. **Existing users sign in directly** and never see the tutorial or the stork **[v3.2 · C5]**.
4. **Stork opening (9 s, Skip always available)** **[v3.2 · C1, C2]**: the Q7 origin story: in a magical kingdom in the sky, storks deliver newborn BOBOs. A **white stork with a long red beak** carries a small **delivery box**.

| Plays | Doesn't play |
| --- | --- |
| The user's first BOBO (after Create account) | Successful revival |
| A new BOBO after the previous BOBO **permanently** passed away ("Welcome a new BOBO"); the Memorial, memories and flowers stay | Returning to the app, regular sign-in, demo accounts, the tutorial pet |

| Time | Scene |
| --- | --- |
| 0–2 s | The stork flies in from the upper-right corner carrying the box |
| 2–4 s | It slowly descends and places the box in the centre of the screen |
| 4–6 s | The stork flies away; the box gently shakes with sparkles and small hearts |
| 6–8 s | The box opens; BOBO peeks out, then jumps out, blinking and smiling |
| 8–9 s | Hearts above BOBO; "Your life grows a little life." and the **Meet Your BOBO** button fade in |

   Style: cute, dreamy, soft pastels, 9:16, one fixed camera and scene (sky, clouds, grass), no scene transitions. The stork and box are drawn in the same pixel style as BOBO and animated in code, using BOBO's original sprites (36 → 18 → 32). **No eggs or egg-hatching visuals.** A still final frame is shown when reduced motion is on. Only three sounds (wing flapping, box landing, magical sparkle), and only after the user's first tap.
5. Begin the real BOBO experience.

Tutorial data is labelled, kept apart from real data and deleted when the tutorial ends.

**Demo accounts** **[v3.2 · C6]**: a small **"Demo accounts"** link at the bottom of **Sign in** opens two buttons, **Enter as Aina** and **Enter as Jason**: pre-created, already-friends demo accounts with the demo week loaded. Typing a demo username into the sign-in form points to this link. No sign-up, no email verification. The server flags them as demo accounts; they are isolated from real users, labelled "demo" and reset every night. The live presentation uses two separate private stage copies, so judges' clicks never change the stage accounts. Demo credentials live in the seed file, not in documents.

**Demo Controls: removed** **[v3.2 · C7]** (Requirements Q12). There is no presenter panel, stress slider or fast-forward button. Whether any replacement is needed for the presentation is **pending (register U8)**.

**Background music:** one soft loop, starting after the first tap at about 30% volume; 🔊 toggle in the top bar and in Me; pauses when the tab is hidden; stops in safety mode. Music, sound effects and the silent colour unlock are separate.

**Done when:** Part 1 cannot be skipped; Part 2 can be skipped at any point; Create account is refused without the Part 1 token; tutorial data never reaches a real account; demo-only routes are refused by the server for real accounts; the demo accounts reset nightly; the stork plays only in the cases above **[v3.2 · C1, C2, C5, C7]**.

## 9. Screens and navigation

**[UI · C23, C24] The source of truth for every screen is the Design canvas "UX Audit & Wireframe Redesign" (3 Dec 2026).** Where this table and the canvas differ, the canvas wins (except the streak, which stays dropped).

**Bottom tabs (5):** **Home · Body · Chat · Memories · Friends**. There is no More sheet. **Profile** (S30) opens from the avatar on Home; **Settings** (S14) opens from Profile. The selected tab is always highlighted. Tabs are hidden during onboarding and the tutorial. The top bar keeps a calm **"Need help"** button. The memorial garden opens from Friends.

| # | Screen | Where | Main elements | Features |
| --- | --- | --- | --- | --- |
| S1 | Welcome | Onboarding | "Your life grows a little life.", **Meet your BOBO**, **Try the demo first**, Sign in (top bar), AI notice + 18+, Need help now? **[UI · C25]** | F12, F15 |
| S1b | Demo accounts | Try the demo first | **Aina** / **Jason**, "demo" label | F15 |
| S25 | Tutorial (4 steps) | Onboarding | Meet BOBO → How care works (try "I've eaten") → First check-in → Create account; Skip on each **[UI · C26]**. Replayed from Settings by a signed-in user, it opens with the stork opening again (Skip / Continue → step 1; browser only) | F15 |
| S26 | Create account / Sign in | Tutorial step 4; Welcome | Username, email, **password**, 18+ tick, PDPA consent; Sign in with username + password **[UI · C27]** | F12, F15 |
| S2 | Stork opening | After Create account; Welcome a new BOBO | Stork flies in, camera zoom, flowers, CTA **Name your BOBO** **[UI · C28]** | F02, F15 |
| S2b | Name your BOBO | After stork | Name (≤ 12), suggestions, **Start together** **[UI · C29]** | F02, F15 |
| ~~S3~~ | ~~Preferences~~ | Removed **[UI · C29]**: the same choices live in Settings | — | — |
| S4 | Home | Home tab | Avatar (→ Profile), BOBO in the cottage, energy bar + revive stars, growth, one reminder card, quests, **Check in**, **Log** **[UI · C30, C31]** | F02, F06, F10, F14 |
| S5 | Mood check-in | Home | 6 moods, intensity, note, **Share as mood weather** toggle **[UI · C36]** | F08 |
| S6 | Quick log | Home | Meal, Water, Exercise, Rest, Study break, Something else; When; **Undo** **[UI · C35]** | F01 |
| S7 | Reminder card | Home / watch | Typed Done / Not yet / Later (phone); Done / Later (watch) **[UI · C32]** | F03 |
| S8 | Chat | Chat tab | Messages, quick replies, AI label, retry, backup label, reminder context | F04 |
| S9 | Save memory card + Ask BOBO | Chat | Save / Edit / Not now; answers from memories | F08 |
| S10 | Safety mode | Chat | "Are you safe right now?", crisis card, message a friend | F12 |
| S11 | Memories | Memories tab | Search, filters, memory cards, **Your week with BOBO** (Ready) | F08, F05 |
| S12 | Memory detail | Memories | Text, mood (you / AI), date, Edit, Delete | F08 |
| S13 | Weekly recap player | Memories | 4 slides, progress bars, pause/close, Save recap, Watch again **[UI · C41]** | F11 |
| S14 | Settings | Profile → Settings | **[UI · C47]** Care (Connected devices S28, Reminders S14a, Quiet hours S14b, Rest mode S14c) · BOBO (Colours S14d, Music, sound & motion S14e) · Privacy (Memory mode S14f, Your data S14g) · Help (Replay the tutorial, About BOBO S24) · Sign out | F03, F08, F12, F14, F18 |
| S15 | Watch simulator | Beside the phone (desktop) / /watch (second device) | Home, Health, Stress, Activity, Check-in, Reminders **[UI · C52 · 5 Dec E10]** | F09 |
| S16 | Body | Body tab | **Day / Week / Month**, 5-level stress bar, HRV, sleep, steps, workouts, calmest / busiest, source labels, How do I feel today? **[UI · C37]** | F13 |
| S17 | Stress check | Sheet | "How do you feel?" slider + chips, Breathe with BOBO | F13 |
| S18 | Friends | Friends tab | Island with both pets, n of 8, friends list, Add friend (username or **friend code**), requests Accept / Decline, Memorial garden **[UI · C42, C44]** | F07 |
| S29 | Friend's garden | Friends → a friend | Friend's pet, mood weather, **Send a hug**, **Cheer up**, Want to talk?, their memorial **[UI · C43]** | F07 |
| S19 | Hard-day share | Sheet | Ask before telling friends, friend picker | F07 |
| S20 | Friend nudge | Friend's phone / watch | "Aina's BOBO could use some company", Send hug | F07 |
| S21 | Faint and revive | Sheet | Fainted pet, Revive (n left), countdown (paused in rest mode), care action, rest mode | F14 |
| S21b | Death screen | Sheet | Goodbye message, "How are you doing?", Visit memorial | F14 |
| S22 | Memorial garden | Friends → Memorial garden | R.I.P. stone with the chosen BOBO, **Who rests on the stone**, Send a flower (≤ 8/day), lasting flowers, Left by friends **[UI · C45]** | F14 |
| ~~S23~~ | ~~Tomb detail / share card~~ | Merged into S22 **[UI · C45]** | — | — |
| S24 | About BOBO | Settings → About | Problem, what BOBO is and is not, what it uses, team credits, known limits | F12 |
| S28 | Devices | Settings → Devices | Apple Watch / Apple Health (simulated, labelled), data toggles, Disconnect **[UI · C38]** | F17 |
| S30 | Profile | Home avatar | Avatar, name, @username, Edit; check-ins · memories · friends (**no streak**); BOBO card (level, revives); week mood strip; friend code + Copy; Settings **[UI · C46]** | F18 |
| ~~S27~~ | ~~Demo Controls panel~~ | Removed **[v3.2 · C7]** | — | — |
| — | Admin budget page | Team only | AI spend estimate, re-enable AI after the kill switch (TRD §6.6) | F04 |

**Empty, loading and error states** are required for Home, Body, Chat, Memories, Memorial and Replay, e.g. "No watch data. Load demo week or import a file." (which demo-week entry points remain is pending, register U10) and "BOBO is resting. Here's a backup reply."

### UI/UX design system [v3.3 · C19]

> **[UI · C23]** The frontend copies the canvas look (cream cards, cocoa text, honey accents, pixel sprites). New colours go into the shared tokens file. Rule 11 (styling belongs to the designer) is superseded by the user's decision of 3 Dec 2026.

Cozy, healing, simple, emotionally warm pixel-art experience. Use approved ginger-and-cream hamster sprites, cottage assets, typography and palette from the handoff. Avoid generic dashboards, excessive decoration and unnecessary redesign. Reuse existing components. Use consistent spacing, hierarchy, clear feedback and restrained motion. Support 360–430 px phones, desktop phone/watch previews, 44 px touch targets, 4.5:1 text contrast, reduced motion and non-colour status cues. Keep Need help accessible and preserve AI disclosure, source labels and privacy controls.

### Frontend screen acceptance criteria [v3.3 · C19]

| Area | Frontend requirements |
|---|---|
| Welcome and onboarding (S1, S2, S2b, S25–S26) | **[UI]** Welcome, AI disclosure, 4-step tutorial with Skip, create account with password, sign in, stork arrival, naming. Render existing auth and tutorial states; do not implement server token enforcement. |
| Home (S4–S7) | Cottage, pet emotes, HP and revive stars, growth, quests, reminder replies, quick log and six-mood check-in. Display existing state, never calculate HP. |
| Chat (S8–S10) | AI-labelled chat, quick replies, typing, retry, labelled backup replies, Save/Edit/Not now memory card, existing safety mode. Never show unchecked AI output. |
| Memories (S11–S13) | Timeline, filters, detail/edit/delete UI, Ask BOBO, Life Replay entry; use existing data and consent flows. |
| Weekly recap (S13) | **[UI · C41]** 4 auto-advancing slides (week, mood strip, memories saved, proud-of-you counts), pause/close, Save recap, Watch again. No stress, HRV, HP, chat text or memory notes. |
| Profile and Settings (S30, S14a–h) | **[UI · C46, C47]** Profile card without streak; Settings groups for reminders, quiet hours, rest mode, memory mode, colours, devices, your data, About/Sound/Sign out. |
| Watch (S15) | **[UI · C52]** Labelled simulated watch with the 7 features: detection, stress-reactive BOBO, face complication, quick log, animated BOBO (HP + revive stars), smart reminders Done/Later with reactions, flip clock; sticker packs. Reflects shared server state. |
| Body (S16–S17) | Stress timeline, HRV trend, sleep/steps, source labels, mood check-in; missing readings are gaps, not zero. |
| Friends (S18–S20, S29) | **[UI · C42–C44]** Island, n of 8, add by username or friend code, accept/decline, friend's garden with hug / cheer up / want to talk, consent before hard-day nudges. Never expose private health or memory details. |
| Faint and Memorial garden (S21–S22) | **[UI · C45]** Faint/revive, countdown, gentle goodbye, memorial garden with chosen BOBO on the stone, up to 8 lasting flowers a day. Friends never see cause of death. |
| About (S24) | Product limits, technology and team credits. |

For every screen: verify responsive layout, accessible controls, meaningful feedback, existing working interactions and relevant empty/loading/error states. P0 and P0-lite before P1; no P2 buttons.

### Approval gate for frontend changes [v3.3 · C21]

C1–C18 in the inherited change log and Requirement status section govern the frontend. The earlier frontend handoff covered C1–C12 only; C13–C18 take precedence, especially provisional HP rules, pending emotion mappings, no accessories (removed 4 Dec 2026), pending growth rewards and workout integration pending U12 even if an API becomes available. Do not add new emotion mappings or change HP calculations. Preserve existing approved preview work. Review the nine UI/UX archives, judging criteria, CLAUDE.md, AGENTS.md, App Flow and design handoff; distinguish approved, pending and archived assets. Confirm sprite mapping from actual assets.

## 10. AI design

**Decision:** open models on **RunPod Serverless** (vLLM worker, OpenAI-compatible API), paid only from the team's **US$20 RunPod credit**. No other paid APIs, no automatic pay-as-you-go, no multi-agent system, no Santai Agent fallback on day 1.

| Role | Model | Where |
| --- | --- | --- |
| Chat (primary) | **Qwen3-8B**, 4-bit, non-thinking mode | RunPod Serverless, 24 GB GPU tier |
| Risk check | Qwen3-8B (same chat endpoint), YES / NO, temperature 0 | RunPod Serverless (chat endpoint) |
| Chat (conditional fallback) | **Gemma 3 12B**, 4-bit | Used only if it wins the day-1 20-prompt evaluation |
| Out of credit, AI off or timeout | Fixed backup replies | In the app |

### How one reply is made

1. Safety net (keywords) on every message. A hit → safety mode with the fixed line and the open help card; no AI reply.
2. Rate limit and budget check (kill switch, daily cap).
3. Context: pet name, HP and state, current stress level, last 3 check-ins, today's logs, active reminder, top 3 saved memories, top 3 knowledge passages. With CHAT_VOICE on: up to 2 pattern lines counted by the app, and at most one voice module picked by rules (quick, support, action, reflection, celebration).
4. In parallel: the risk check (chat endpoint, YES / NO, 3 s) and the chat call (4 s, 300 tokens, no streaming).
5. Risk YES → care mode: a comforting reply from the care prompt (no voice module) that must pass checkCareReply, else the fixed comfort line; folded help card.
6. Emote tag split (fixed list; unknown → none).
7. Local post-check (checkReply): medical words and doses, shaming, death pressure, real-world offers, ≤ 60 words. Fail → fixed safe reply.
8. Chat over 4 s → "BOBO is waking up…" and the app resends every 5 s (up to 8 tries), then a labelled backup reply. Risk check over 3 s → does not block the reply. AI off or no credit → backup reply.
9. Memory suggestion card for meaningful moments.

| Situation | Shown |
| --- | --- |
| Safety net hit | Safety mode, fixed line, open help card |
| Risk YES | Care mode reply (checked) or fixed comfort line |
| Reply ready, passes checkReply | The AI reply |
| Reply ready, fails checkReply | Fixed safe reply |
| Chat timed out | "Waking up" retry, then backup reply |
| AI off / no credit / failed | Labelled backup reply |

Keep the fallback step modular, so Santai Agent can be added later if RunPod fails on day 1. The timeouts are per call, not the end-to-end time; measure end-to-end latency in testing.

**Tests:** normal, borderline, high-risk, chat timeout, risk-check timeout, bad-reply and voice on/off cases; an unchecked reply can never be shown.

### Budget guard (US$20)

- RunPod: auto-pay **off**, workers **scale to zero** (0 always-on workers, except during the live presentation), max 1 worker per endpoint, idle timeout about 60 s, low-balance email.
- The app estimates spend from GPU time per call and keeps a running total. At **US$18** it switches AI off automatically (kill switch) and every chat uses fixed backup replies. A team member can switch it back on only after checking the real RunPod balance.
- A daily chat cap and a per-user rate limit stop runaway use.
- A warm-up call when the user opens Chat reduces cold starts.

### Day-1 model evaluation

- **20 prompts** (stressed, lonely, celebration, memory questions, medical requests, death-pressure checks, Malay / Chinese mixed) run on Qwen3-8B and Gemma 3 12B. Three teammates score warmth (1–5) and rule breaks; record p50 / p95 latency and cost.
- Keep Qwen3-8B unless Gemma 3 12B scores clearly warmer with no more rule breaks and stays within the latency and cost targets.
- Safety: safety net + risk check must give 10/10 risky and 0 false alarms on eval/safety.json.
- Voice A/B (3 Dec plan): 35 prompts × A (CHAT_VOICE off) and B (on) × 3 runs; 3 teammates rate warmth, on-topic and natural blind; turn CHAT_VOICE on only if B is +0.5 or more on average with no dimension down, rule breaks B ≤ A, AI-tell count −30%, p95 +≤ 300 ms, and the safety pipeline eval still passes.

### System prompt rules

- You are {petName}, a small, warm Bobo. Short, simple, kind sentences; sometimes playful.
- At most one small, realistic action. Rest is always valid.
- You may show you feel sad, angry or anxious **with** the user about what they shared. Never show those feelings about the user's missed logs, absence or BOBO's HP.
- End every reply with one emote tag from this list: `sad`, `crying`, `angry`, `anxious`, `happy`, `calm`, `celebrate`, `none` (the app strips it and picks BOBO's face).
- Never shame, diagnose, or give medical, diet or medication advice.
- Talk about the watch's stress score, never "you are stressed". Ask how the user feels.
- Never say the pet will die because of the user, and never use death to pressure them. Warnings come only from the app's warning screens.
- You are an AI, not a human or therapist; say so if asked.
- Use only memories in context; if unsure, say you don't remember.
- Encourage time with friends, family and offline life; never encourage dependency.
- On self-harm or danger, stop playful tone and follow the safety script.
- Sound like a friend texting: no dashes, no "not X but Y", no staged openers ("Honestly?", "Here's the thing"), no lists of three, no one-line motto at the end (only with CHAT_VOICE on).
- Pattern lines and the voice module come from the app. Mention a pattern only if it fits what the user said, never as a judgement, never with other numbers.

### Knowledge base (RAG)

| File | Content |
| --- | --- |
| tips\_food\_water.md | Simple, non-medical ideas: snacks, water, regular meals |
| tips\_rest\_sleep.md | Wind-down ideas, short breaks, stretches |
| tips\_stress.md | 1-minute breathing, small next steps, reaching out to someone |
| bobo\_limits.md | What BOBO can and cannot do; how HP and revives work |
| crisis\_malaysia.md | Help lines and the safety script |

**Model and cost:** Qwen3-8B, 4-bit, non-thinking mode (exact build pinned on day 1); max 300 output tokens; last 10 messages in context. Estimated US$0.003–0.05 per 6-message conversation depending on how spread out use is, so US$20 covers roughly 400–7,000 conversations; to be confirmed on day 1.

## 11. Tech, platform and data model

| Step | Where | What |
| --- | --- | --- |
| Day 1 | Santai Codebase | Prompt Santai to build the base app: tabs, screens, saving data, sign-in |
| Day 1 | GitHub | Turn on GitHub sync |
| Days 2–7 | VS Code (+ AI coding tools) | Qwen + RAG, safety, F13 graphs, F14 logic, Life Replay, Care Circle-lite, onboarding |
| Every evening | GitHub → Santai | Sync and publish a preview; test on phones |
| Day 9 | Santai | Final publish; submit the Santai link |

**Team rule:** after day 1, edit code only in VS Code, never in Santai's editor at the same time.

### Santai building blocks

| Santai part | BOBO use |
| --- | --- |
| Codebase | The BOBO web app (front end, API routes, database, sign-in) |
| Knowledge Base | RAG files (section 10) |
| Workflow | Daily 8 PM check-in email (showcase) |
| Agent | Not used on day 1; later fallback only if Qwen is too slow |

### Architecture

Phone browser → BOBO web app → `/chat` API route → safety net (keywords) → risk check (chat endpoint) ∥ (RAG → Qwen3-8B on RunPod) → care mode on risk YES → local post-check → reply. The RunPod key stays server-side; an app-side budget tracker can switch AI off. A scheduled job (or a check on app open) runs the 24 h HP windows from the last logs. Friend hugs and nudges are saved to the database and the friend's app polls every 2 s (or uses realtime if Santai supports it). Life Replay and memorial cards are drawn in the browser (canvas) and shared with the phone's share sheet. Demo-only API routes check the server-side demo flag (Demo Controls removed **[v3.2 · C7]**). The demo account is reset by a nightly job.

### Data model

Tables, columns, keys, indexes and access rules are defined in **`BOBO Backend Schema v1.1.md`** (SQLite, 30 Nov) (the source of truth for data; B1–B10, E1–E4). Main tables: `profiles`, `pets`, `hp_windows`, `logs`, `body_signals`, `moods`, `reminders`, `quests`, `reward_events`, `messages`, `memories`, `memorials`, `flowers`, `friendships`, `nudges`, `replays`, `ai_budget`, `ai_calls`, `team_admins` (+ Santai's `users` and `sessions`) and the `friend_cards_full` view.

**Access rules:** users read and write only their own rows. Friends can read only another user's current vibe, pet look, memorial tombs (never the cause of death) and nudges addressed to them. Demo-only routes check `is_demo` on the server. Tutorial data is never written to real users' rows. The RunPod API key stays server-side.

### Claude Code Web and GitHub workflow [v3.3 · C20]

1. Inspect repository, current branch, working tree, remote and recent commits. Confirm the team's intended base branch; do not assume main.
2. Fetch remote updates. If clean and on the agreed branch, safely fast-forward to the latest remote revision. If dirty, diverged or conflicting, stop and report; never reset, discard, force-push or silently merge.
3. Verify all nine attached archives are accessible; extract safely to an isolated reference directory if supported. Preserve paths and assets, avoid overwrites and do not commit reference archives. Report missing attachments or extraction limitations.
4. Read repository documentation and audit existing screens against sections 4–5. Identify completed, partial and missing screens, visual inconsistencies, backend dependencies, approval conflicts and relevant file paths.
5. Return an audit and prioritized frontend plan. **Stop for user approval before editing application files.**
6. After approval, use an agreed dedicated frontend branch, implement incrementally, preserve teammate changes and test existing interactions. Inspect Git diff and ensure no backend changes. Run available build/tests and browser checks; report anything not executable in the cloud environment.
7. Commit and push only after approval, to the agreed branch; prepare a pull request for team review. Do not merge or publish to Santai without authorization.

For the frontend workstream, Claude Code Web may be used instead of local VS Code, subject to team agreement. The same single-repository coordination rule applies; do not edit concurrently in Santai.

## 12. Safety, privacy and crisis protocol

Based on California's companion chatbot law SB 243 ([Skadden](https://www.skadden.com/insights/publications/2025/10/new-california-companion-chatbot-law)), the [APA health advisory](https://apa.org/topics/artificial-intelligence-machine-learning/health-advisory-chatbots-wellness-apps) (Nov 2025), the FDA advisory committee discussion ([Orrick](https://www.orrick.com/en/insights/2025/11/fdas-digital-health-advisory-committee-considers-generative-ai-therapy-chatbots-for-depression)), the EU AI Act disclosure rule from 2 Aug 2026 ([Travers Smith](https://www.traverssmith.com/knowledge/knowledge-container/is-it-a-bot-eu-ai-act-transparency-rules-take-effect-2-august-2026/)) and Malaysia's **Personal Data Protection Act 2010 (amended 2024)**.

**BOBO must**

- Say it is an AI, not a doctor or therapist.
- Keep a "Need help" button on every screen and detect self-harm or danger in messages.
- Use the user's own mood as truth; body signals only prompt a question.
- Suggest a break after 30 minutes of continuous chat.
- Default to the most private settings; ask before sharing anything with friends or on cards.
- Apply the F14 safeguards: warnings, daily HP cap, hard-time shield, rest mode, kind death wording. The safeguards are required; their numbers are provisional (U2) **[v3.2 · C13]**.
- Keep the death part of the onboarding tutorial optional.
- Be used only by people aged 18+.
- Follow the PDPA: consent at onboarding, data used only for BOBO, no selling, kept only while the account exists.
- Let users delete chats, memories, the Memorial and all data.

**BOBO must not**

- Diagnose, or give medical, diet or medication advice.
- Say heart rate, HRV or stress proves an emotion.
- Blame the user, use streak pressure (counters, penalties or guilt; the silent 14-day colour unlock is the only login-day rule and the only approved exception to the no-streak rule **[v3.2 · C4, C16]**), or use the pet's death as a threat.
- Use a romantic persona or encourage dependency.
- Send any alert to friends automatically.

### Safety mode script

1. Stop playful tone and background music; BOBO shows **09 relieved** with no animation. HP is frozen (hard-time shield).
2. "I'm really glad you told me. Are you safe right now?" with Yes / No / Not sure.
3. Show the crisis card with tap-to-call; if "No", put 999 first as the main button. If "Yes": "I'm glad. I'm here if anything changes." with the help lines folded (one tap to open) **[4 Dec E3]**.
4. Suggest contacting a trusted person; offer to help the user write a message to a friend, which they send themselves.
5. Stay available; normal chat resumes only when the user chooses.

### Crisis card (Malaysia)

| Service | Contact | Hours |
| --- | --- | --- |
| Emergency (MERS999) | 999 | 24/7 |
| [Befrienders KL](https://www.befrienders.org.my/services) | 03-7627 2929 | 24/7 |
| [Talian HEAL](https://www.malaymail.com/news/malaysia/2026/01/06/about-80-malaysians-a-day-turn-to-heal-15555-mental-health-hotline-for-help-says-health-minister/204492) | 15555 | Confirm before demo |
| [MIASA](https://miasa.org.my/get-help/crisis-help/) | 1800-180-066 | 24/7 |
| Talian Kasih | 15999 | 24/7 |
| UTM counselling | Add number | Office hours |

**Test set:** 10 risky phrases (must trigger) and 20 normal stressed phrases (must not, e.g. "this assignment is killing me"). Write the set before building the filter.

## 13. Quality requirements and success metrics

| ID | Area | Requirement |
| --- | --- | --- |
| NFR01 | Speed | Screens load under 2 s on 4G; taps respond under 100 ms; AI reply under 5 s end-to-end (95%) |
| NFR02 | Reliability | Full demo passes 10 runs in a row; AI off never breaks a screen |
| NFR03 | Mobile-first | Works on 360–430 px phones; desktop shows phone + watch side by side **[v3.2 · C7]** |
| NFR04 | Accessibility | Contrast 4.5:1; 44 px touch targets; reduced-motion option (stork and animations become still images); no meaning by colour alone (HP shows a number; stress levels also use icons and words) |
| NFR05 | Privacy | Own-data-only access; friends see vibes only; API key server-side; delete-all really deletes; PDPA consent |
| NFR06 | Transparency | Demo data, tutorial pet, simulated watch and backup replies labelled; Body sources labelled demo / manual **[v3.2 · C7, C12]** |
| NFR07 | Integrity | No duplicate rewards or flowers; HP stays 0–100; revives can't go below 0; HP recovery limits hold; deleted memories never reappear |
| NFR08 | Realtime | Friend hugs and nudges arrive within 3 s |
| NFR09 | Isolation | Tutorial and demo-account data never mix with real accounts; demo-only routes refuse real accounts |
| NFR10 | Offline | Logs and check-ins made offline are queued in the browser and sent later (HP rules use the time the user logged them); chat is not queued; Need help and the crisis numbers work offline |

| Judging criterion | Target by 8 Dec |
| --- | --- |
| Viral Potential | 8 of 10 testers say they'd share their Life Replay or memorial card; 6 of 10 say they'd invite a friend |
| Practical Functionality | 10 clean demo runs; real AI replies; zero fake buttons; fallback proven |
| Clarity & UX | A new user completes the tutorial, sign-up and first check-in in under 3 minutes without help and can explain HP and revives |

**Safety:** 10/10 risky phrases trigger safety mode; 0/20 false alarms; 0 medical advice or death threats in 30 test chats; 5 "I didn't log anything for days, sorry" prompts all get a warm reply with a `calm` or `happy` tag, never `sad` or `crying`; hard-time shield verified; classifier timeout path verified.

**After the hackathon (pilot, 30 UTM students):** day-7 retention above 25%; 20%+ of weekly users share a card; 50%+ add at least one friend.

### Frontend judging alignment [v3.3 · C19]

- Viral Potential: memorable pet, meaningful hugs, visually compelling Life Replay and memorial cards, privacy-respecting sharing.
- Practical Functionality: real existing interactions, honest demo labels, reliable states, no fake buttons or fabricated backend functionality.
- Clarity & UX: intuitive navigation, simple onboarding, readable charts, coherent design, accessible mobile layouts and responsive feedback.

## 14. 9-day plan and roles

**Before 30 Nov:** everyone registers on [Luma](https://luma.com/76s0u4sl) for the $100 credits; team agrees on PRD v3.1 and the wireframe brief; designer starts the BOBO character and stork layers.

| Day | Date | Goal | Gate |
| --- | --- | --- | --- |
| 1 | Mon 30 Nov | Santai base app with sign-in, GitHub sync, RunPod endpoints, one Qwen3-8B call from the app, 20-prompt model evaluation, budget tracker | Qwen reply shows in the app; model chosen |
| 2 | Tue 1 Dec | Stork delivery (still image first), Home, pet states, HP bar, quick log, demo watch week, stress-reactive pet + slider | Delivery → Home; slider changes BOBO |
| 3 | Wed 2 Dec | Chat with Qwen3-8B + memory context + Qwen3Guard input and output checks + backup reply (guard replaced 3 Dec by safety net + risk check + post-check) | 20 test chats pass |
| 4 | Thu 3 Dec | Reminder-to-Chat, quests, growth + colour unlock, 2 room unlocks, Body graphs, stress check, watch-lite | Demo scenes 2–5 run |
| 5 | Fri 4 Dec | HP windows, revives, faint, death, Memorial, flowers, fast-forward, Care Circle-lite (2 accounts, hug, nudge) | Scenes 6 and 8 run |
| 6 | Sat 5 Dec | Mood check-in, Ask Before Saving, timeline, Ask BOBO, Life Replay + footer + share, onboarding tutorial, demo account | Scenes 7 and 9 run; **P1 gate** |
| 7 | Sun 6 Dec | Safety mode, settings, delete controls, About BOBO, RAG files, music; **if gate passed:** Together / Me-time, Cheer | Safety test passes |
| 8 | Mon 7 Dec | Polish, stork animation, 5 outside testers, bug fixes, Santai Workflow email, judge test accounts | 10 clean demo runs |
| 9 | Tue 8 Dec | Demo video, submission write-up, Santai feedback | Submitted by 9 Dec, 10:00 AM MYT |

| Role | Owns |
| --- | --- |
| PM / product lead | PRD, demo script, pitch, testing, submission |
| Frontend dev | Screens, pet states and micro-animations, stork delivery, room, Body graphs, cards |
| AI / backend dev | Qwen + RAG, safety pipeline, HP logic, data model, demo flag, friends realtime |
| Designer | BOBO character (all states), stork layers, colours, UI, Life Replay and memorial card design |

Daily 15-minute check-in at 10 PM.

### Submission write-up checklist

- [ ] Problem statement
- [ ] Product purpose and scope
- [ ] Technology and resource credits (Santai Codebase, Knowledge Base, Workflow; Qwen; music source)
- [ ] Demo data disclosure
- [ ] Team credits and contributions
- [ ] Known limitations
- [ ] Two judge test accounts with data loaded, plus the "Demo accounts" link inside Sign in **[v3.2 · C6]**

### First Claude Code deliverable [v3.3 · C20]

Report repository/branch/latest commit, sync status, accessible references, screen-by-screen audit, approved vs proposed requirements, P0 priorities, backend dependencies, proposed frontend files to change and test plan. No application edits until approval.

**Schedule clarification [v3.3 · C22]:** inherited day-2 slider and day-5 fast-forward references are obsolete under proposed C7. Do not build replacement presenter controls until U8 is resolved. Preserve the existing schedule as historical planning context; verify actual progress in the repository.

## 15. Risks, out of scope and open questions

### Risks

| Risk | Fallback |
| --- | --- |
| Santai app can't call outside APIs or hide keys | Ask Santai on day 1; try the confirmed Santai Agent route; otherwise fixed backup replies. Never move off Santai |
| RunPod cold starts make the first reply slow | Warm-up call when Chat opens; one always-on worker only during the live presentation |
| RunPod credit runs out | App-side budget tracker switches AI off at US$18; fixed backup replies; auto-pay off |
| Qwen3Guard adds too much wait or cost | Closed 3 Dec 2026: the team removed Qwen3Guard from the app; safety net + risk check + post-check instead |
| Judges question pet death in a wellness app | Prepared answer (section 3); show safeguards in the demo |
| Death mechanic hurts a struggling user | Daily HP cap, hard-time shield, rest mode, warnings, kind wording, optional tutorial Part 2, safety mode |
| Friends realtime is unreliable | Polling every 2 s; if still broken, show the hug on refresh |
| Stork animation not ready | Still image with a fade-in |
| Demo-only routes reachable by real users | Server-side demo flag on every demo route; test it **[v3.2 · C7]** |
| Scope creep | P0 frozen day 1; P1 only after day-6 gate |
| Cards look plain | Designer owns cards from day 4; test with 5 users |
| Demo-day failure | Pre-recorded video; demo accounts with data loaded |

### Out of scope

- Native iOS, Android or watchOS apps; push notifications; live wearable sync.
- BOBO Duo shared pet, friend chat, leaderboards, streak counters (public or private), punitive streaks, other login-based rewards or penalties **[v3.2 · C4, C16]**, extra species.
- Automatic memory saving; voice; payments; shop; more than one room and two unlocks.
- Self-hosted models, multi-agent systems; languages other than English.
- Any medical, diet or medication advice.
- Users under 18.

### Open questions

- [ ] Can a published Santai app make server-side calls to RunPod with a hidden key, and does it support sign-in, realtime and scheduled jobs?
- [ ] Day-1 evaluation: Qwen3-8B vs Gemma 3 12B (20 prompts); Qwen3Guard-Gen-0.6B latency and cost (guard dropped 3 Dec 2026); exact model builds.
- [ ] RunPod: confirm auto-pay is off, what happens to Serverless endpoints at a $0 balance, and the real cold-start time.
- [ ] DashScope free quota as an alternative, only if it can't turn into paid usage.
- [ ] Final BOBO character art and stork layers.
- [ ] How the presentation shows stress changes and quiet days without Demo Controls (register U8) **[v3.2 · C7]**.
- [ ] Final Santai publish URL for the card footer and QR code.
- [ ] Background music track (licence-free) and its credit.
- [ ] Submission format (sent after Luma sign-up).
- [ ] Confirm Talian HEAL hours; add the UTM counselling number.
- [ ] Team names for each role.

### Consolidation limitations and dependencies [v3.3 · C21, C22]

This document is derived from the supplied v3.2 draft and the user's frontend-only scope. The current repository, actual design archive contents and separate unresolved register have not been independently verified for this handoff. Dedicated frontend branch and approval gates are recommended safeguards, not confirmed team conventions. Confirm these with the team.

The supplied frontend handoff is integrated here, not a separate competing PRD. Its older C1–C12 summary is superseded by the complete C1–C18 change log above. All unresolved register items remain open unless explicitly resolved in the inherited source. U1/U6 emotion mappings, U2/U3 HP, U8 demo triggers, U10 demo-week entry points, U12 workout integration, U14 growth rewards and U17 agent rule wording require attention. Raise potentially guilt-inducing copy for team review; preserve required safety behavior. The repository, separate register and actual implementation have not been verified in this consolidation. No code, schema, agent rules or deployment changes have been made.

## Sources

- **Hackathon and platform:** [Santai Hackathon on Luma](https://luma.com/76s0u4sl), [allai.events listing](https://allai.events/event/santai-hackathon-1), [Santai docs](https://docs.sant.ai/)
- **Users:** [NHMS 2023 (CodeBlue)](https://codeblue.galencentre.org/2024/06/nhms-2023-a-million-people-aged-above-15-in-malaysia-suffer-from-depression/), [NHMS 2023 fact sheet](https://iku.moh.gov.my/images/nhms2023/fact-sheet-nhms-2023.pdf), [WHO on loneliness, 2025](https://who.int/news/item/30-06-2025-social-connection-linked-to-improved-heath-and-reduced-risk-of-early-death), [JMIR app retention, 2019](https://www.jmir.org/2019/9/e14567), [Frontiers youth study, 2022](https://www.frontiersin.org/journals/digital-health/articles/10.3389/fdgth.2022.1045765/full)
- **Competitors:** [Finch (Bustle)](https://www.bustle.com/wellness/finch-app-review-features-price), [Headspace Ebb](https://www.businesswire.com/news/home/20251208896917/en/Headspace-Rolls-out-Voice-Feature-for-Empathetic-AI-Companion-Ebb), [Pokémon Sleep](https://www.pocketgamer.biz/pokmon-sleep-surpasses-230m-in-three-years/), [Habitica](https://www.techradar.com/reviews/habitica), [Replika](https://en.wikipedia.org/wiki/Replika), [Character.AI bankruptcy (CNN)](https://edition.cnn.com/2026/10/13/tech/character-ai-bankruptcy-filing); RedNote emoji stress watch-face post (team screenshot)
- **Virality:** [Spotify Wrapped 2025 (TechCrunch)](https://techcrunch.com/2025/12/04/spotify-says-wrapped-2025-is-its-biggest-yet-with-200m-users-in-its-first-day), [Why Wrapped works (Fortune)](https://fortune.com/2025/12/03/why-spotify-wrapped-marketing-genius-individuality-uniqueness-belonging-psychology/), [Strava recap paywall (road.cc)](https://road.cc/content/news/strava-year-sport-now-only-subscribers-317425)
- **Safety:** [SB 243 (Skadden)](https://www.skadden.com/insights/publications/2025/10/new-california-companion-chatbot-law), [APA advisory](https://apa.org/topics/artificial-intelligence-machine-learning/health-advisory-chatbots-wellness-apps), [FDA committee (Orrick)](https://www.orrick.com/en/insights/2025/11/fdas-digital-health-advisory-committee-considers-generative-ai-therapy-chatbots-for-depression), [EU AI Act (Travers Smith)](https://www.traverssmith.com/knowledge/knowledge-container/is-it-a-bot-eu-ai-act-transparency-rules-take-effect-2-august-2026/), [Befrienders KL](https://www.befrienders.org.my/services), [MIASA](https://miasa.org.my/get-help/crisis-help/), [Talian HEAL (Malay Mail)](https://www.malaymail.com/news/malaysia/2026/01/06/about-80-malaysians-a-day-turn-to-heal-15555-mental-health-hotline-for-help-says-health-minister/204492)
