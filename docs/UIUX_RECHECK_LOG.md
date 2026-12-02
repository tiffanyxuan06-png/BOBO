# BOBO UI/UX recheck log (branch `design/strict-cindy-uiux-prd33`)

Restyle of the front end to Cindy's approved designs, following PRD v3.3 (`design-previews/prd_reference/BOBO_PRD_v3.3.md`) and `design-previews/BOBO_UIUX_Final/00_README/APPROVAL_STATUS.md`. Nothing here was pushed. Every item below is for the team to debug and recheck.

Screenshots: `docs/uiux_screens/before/` (Phase 0) and `docs/uiux_screens/after/` (Phase 7), same file names, 390 px wide, signed in as the demo account Aina (seeded locally with `bun seed/demo.ts`). `console.json` in each folder lists the browser console errors per screen.

## Phase 0: baseline

### Tests before any change

`bun test` → **598 pass, 0 fail** (4864 expect() calls, 35 files, 85 s). `server/prelaunch.test.ts` prints "request failed: Error" while still passing (expected log from a negative test).

### Starting point

The repo already carried part of Cindy's design before this branch (PR #11, commits `1218295`, `72e8727`, `8300b8e`): cozy-room tokens in `public/css/tokens.css`, self-hosted Fredoka and Nunito, the Concept F room on Home, the dialogue box and "Today's tiny things" notes, and BOBO sleeping (24) in quiet hours. This branch checks and extends that work; it does not redo it.

### View → PRD screen → design source

Design priority used: 1) `01_approved/*`, 2) `02_pending_confirmation` v5 → v4 → v3 → body_nav_proposal (logged as PENDING DESIGN USED), 3) official canvas renders (reference look only). Never used: `03_proposals_in_review`, `09_archive`.

| View (`public/js/views/`) | PRD screen | Design followed | Status of that design |
|---|---|---|---|
| welcome.js | S1 | `01_approved/first_run_content/Q7_origin_story.md` (copy) + `02_pending_confirmation/first_run_preview_v5` (layout) | content approved; layout PENDING |
| auth.js (+ auth_rules.js, read only) | S1b, S26 | first_run_preview_v5 sign-in / sign-up | PENDING |
| stork.js | S2 | first_run_content (9 s, Skip, reduced motion) + v5 layout; stork art = placeholder | content approved; layout PENDING; art not made |
| preferences.js | S3 | first_run_preview_v5 | PENDING |
| tutorial.js | S25 | first_run_preview_v5 (tour on live Home components) | PENDING |
| home.js, pet_figure.js | S4 | `01_approved/home_concept_F` + `01_approved/emotion_context_v2.2` | approved (room art pending) |
| mood.js | S5 | home_concept_F / emotion v2.2 check-in sheet | approved |
| log.js | S6 | home_concept_F | approved |
| reminder.js | S7 | home_concept_F dialogue box + emotion v2.2 | approved |
| watch.js | S15 | NO DESIGN (no approved watch; v3–v5 watch sheet pending) → tokens only | none approved |
| rest_mode.js | S14 (rest mode) | official canvas Me board (reference) | reference |
| faint.js | S21, S21b | emotion v2.2 faint state (look only) → tokens | approved (state), no screen design |
| chat.js | S8, S9 | official canvas Chat board (reference) + first_run_preview_v5 Chat | reference + PENDING |
| crisis.js | S10 | colours/fonts only (all safety text, numbers and buttons unchanged) | – |
| card.js | S9 memory card | v5 `chat_memory_card_390.png` | PENDING |
| body.js | S16 | first_run_preview_v4 / v5 Body | PENDING |
| stress_check.js | S17 | v4 / v5 stress sheet | PENDING |
| memories.js | S11, S12 | official canvas Memories board (reference). Preview v6 NOT used | reference |
| replay.js | S13 | NO DESIGN (v6 is a proposal) → tokens only | none approved |
| memorial.js | S22, S23 | `care_circle_friends_v8_canvas` board 5 "Friend's Memorial" | approved, frozen |
| care_circle.js | S18, S19, S20 | `care_circle_friends_v8_canvas` + official canvas Friends board + `05_assets/env_friends_v8` | approved, frozen |
| me.js, colours.js | S14 | official canvas Me board (reference) + v4/v5 More sheet | reference + PENDING |
| about.js | S24 | NO DESIGN → tokens only | – |
| demo_panel.js | ~~S27~~ (removed by PRD C7) | NO DESIGN, not styled into the main UI | – |

### PRD conflicts and pending items that touch the front end

| # | Item | Decision on this branch |
|---|---|---|
| P1 | `CLAUDE.md` and `design-previews/README.md` say the official PRD is **v3.1**; this task says follow **v3.3**. PRD v3.3 line 3 says "approved", line 5 says "Not approved". | Followed v3.3 for frontend scope, as the task asks; changed nothing that v3.1 and v3.3 disagree on in behaviour. Needs team ratification. |
| P2 | Navigation: v3.1 Home·Body·Chat·Memories·Me; D27 (Cindy, approved earlier, now under review) Home·Chat·Memories·Friends·Me; v3.3 C8 Home·Body·Chat·Memories·More (pending Cindy). | Kept the current tabs and routes; restyled only. See CONFLICT rows. |
| P3 | C5/C6: v3.3 moves demo accounts inside Sign in and renames buttons ("Take the quick tour", "I already have an account"); the app has "Start" and "Load Demo Experience" on Welcome, and `test/tutorial.test.ts` requires a `/tutorial` link labelled exactly "Start". | Kept current behaviour and labels (tests are off-limits). Logged. |
| P4 | C7 removes S27 Demo Controls; the app ships `demo_panel.js`. | Left as is, not styled into the main UI. |
| P5 | C4 / U17: 14-day colour unlock vs `CLAUDE.md` rule 1 "never add streaks". | Not touched. |
| P6 | U1 / U6 (C14): emotion mappings pending. v2.2 uses draft emotes 33 (busy), 34 (high), 35 (stretch) and 10 (meal reminder); the code uses 13 (busy), 28 (high). | No mapping changed. |
| P7 | U2 / U3 (C13): HP values provisional. | Display only; no HP logic touched. |
| P8 | U8: demo triggers without Demo Controls. | Not touched. |
| P9 | U10: which demo-week entry points remain. | Existing "Load demo week" entry points kept. |
| P10 | U12 (C18): workout in official Body pending. | Workout not shown from the official API. |
| P11 | U14 (C16): growth-level rewards pending. | Nothing built. |
| P12 | Global tokens not approved (`04_design_system/tokens_from_previews.css`). | Values taken from approved previews' own CSS; any token from that file is logged. |
| P13 | Missing from the bundle (MISSING_REGISTER M1–M8): Emotion v2.2 written spec, final room art, stork art and sounds, emotes 33–36, v5 screenshots. | Placeholders kept; logged per screen. |

## Log

| Phase | Screen (S#) | Type | What | Design file | PRD ref | Code file | Notes |
|---|---|---|---|---|---|---|---|
| 0 | all | CONFLICT (PRD vs design / yj vs Cindy) | Source-of-truth conflict: CLAUDE.md names PRD v3.1; task and v3.3 name v3.3; v3.3 contradicts itself on approval (line 3 vs line 5). | `design-previews/README.md`, `UPLOAD_PROVENANCE.md` #1, #7 | v3.3 header | CLAUDE.md | Team to ratify v3.3 before merge. |
| 0 | nav (all) | CONFLICT – nav C8 vs Cindy pending | Three tab bars on record (v3.1, D27, C8). Current app = v3.1 (Home·Body·Chat·Memories·Me). Kept as is. | `APPROVAL_STATUS.md` rows D27 / Body·More | §9 nav, C8 | `public/index.html` | Approved boards draw D27 (Friends tab, no Body); v3.3 wants More sheet. |
| 0 | S1 | CONFLICT (PRD vs design / yj vs Cindy) | PRD S1 says "Take the quick tour" / "I already have an account"; `test/tutorial.test.ts` locks Welcome's Start link text to "Start". | first_run_preview_v5 | S1, C5 | welcome.js | Kept "Start". |
| 0 | S1, S1b | CONFLICT (PRD vs design / yj vs Cindy) | C6 puts demo accounts inside Sign in; app has "Load Demo Experience" on Welcome. Behaviour change → not done. | first_run_preview_v3–v5 | C6, D17 | welcome.js, auth.js | |
| 0 | ~~S27~~ | CONFLICT (PRD vs design / yj vs Cindy) | C7 removed Demo Controls; `demo_panel.js` still ships. | – | C7 | demo_panel.js | Code decision for later (PRD "Follow-up needed"). |
| 0 | S4 | NOT DONE – needs behaviour | Emotion v2.2 states with no matching state in code: stretch reminder (35, draft), wind-down/sleep reminder (23 → 24), meal reminder face 10, supportive-conversation-open face 15, hug-received face 20/15, quest-done gentle 15, safety face 9 in Home overlay. Not mapped (C14/C21). | `01_approved/emotion_context_v2.2/app.js` | C14, U1/U6 | pet.js (read only) | v2.2 written spec missing (M7). |
| 0 | S4, S16 | CONFLICT (PRD vs design / yj vs Cindy) | v2.2 busy = 33, high = 34 (draft emotes); code busy = 13, high = 28 (PRD C14 "13 and 28 here"). Kept 13/28. | emotion_context_v2.2 | C14, F13 | pet.js | Emotes 33–36 are drafts. |
| 0 | all | POSSIBLE FUNCTION LOSS | Console shows one 404 on Welcome, on the watch overlay and after Need help (before any change). | – | – | – | Pre-existing; see Phase 7 for the resource. |
| 1 | all | PARTIAL MATCH (say what differs) | Bottom tab bar now follows the official canvas / Care Circle V8 bar (64 px, radius 22, peach pill behind the current icon, 11.5 px labels). Approved Home Concept F draws a flat full-width bar with a filled apricot pill; the two approved designs disagree, so V8 (newer, frozen) was used. Labels are 11.5 px, not 11 px, for legibility. | official canvas `Friends.dc.html` nav; `home_concept_F/index.html` `.nav` | §9 nav | app.css `.tabbar`, `.tab` | Tabs themselves unchanged (CONFLICT – nav C8 vs Cindy pending). |
| 1 | all | PARTIAL MATCH (say what differs) | Need help chip: pixel heart (11×9, from the boards) replaces "♡"; 44 px, 0 12 px padding. Font 14 px (boards: 13 px). | official canvas `Friends.dc.html` header | §9 top bar | index.html `#help-btn`, app.css `.help-btn` | id, aria-haspopup and wiring unchanged. |
| 1 | all | PARTIAL MATCH (say what differs) | Fonts: boards load Fredoka, Nunito and Pixelify Sans from Google Fonts. The app self-hosts them (no runtime request, earlier team decision); Pixelify Sans added as `public/fonts/pixelify-sans-latin.woff2` (Latin subset, OFL licence beside it). | official canvas `<helmet>` font link | C19 | tokens.css | Non-Latin text falls back to Fredoka. |
| 1 | all | PARTIAL MATCH (say what differs) | Emotes 01–32 not copied again: `assets/emotes/` already holds the same 33 files, byte-identical (SHA-256 checked) to `05_assets/emotes_original_named`, served at `/assets/emotes/`. Friends V8 art copied to `public/assets/friends_v8/` with original names and the asset spec. | `05_assets/emotes_original_named`, `05_assets/env_friends_v8` | C21 | `public/assets/friends_v8/` | Emotes 33–36 (drafts) not copied. |
| 1 | all | PARTIAL MATCH (say what differs) | Top bar keeps the app's page title row (h1 per screen, back arrow, demo badge, 🔊, Need help). Boards put Need help beside a large page heading instead of a shared bar. | official canvas boards | §9 top bar | index.html | Structure kept so every screen has Need help and 🔊. |
| 2 | S4 | CONFLICT – nav C8 vs Cindy pending | Concept F (approved) shows a "♡ 1 hug today" pill beside "Today's tiny things"; PRD C8 makes it the Care Circle shortcut that replaces 👥. App keeps its top-row Care Circle icon link (`/me/care-circle`); no pill added (navigation behaviour unchanged). | `home_concept_F/shots/F_full_390.png` | C8, S4 | home.js | Needs Cindy's nav decision. |
| 2 | S4 | PARTIAL MATCH (say what differs) | Home already matched Concept F before this branch (PR #11): room, HP bar + stars, LV pill, dialogue box, sticky notes, Check in / Log / Weather report. Differences left: 🔊 sits in the shared top bar (Concept F: ♪ chip in the pet row); top row has the extra ⌚ and Care Circle chips; the dialogue box shows the reminder's own buttons (Done / Not yet / Later ▾ / Chat with BOBO) in two rows. | `home_concept_F` | S4 | home.js, app.css | No layout change made: the elements are wired to existing handlers. |
| 2 | S4 | NOT DONE – asset missing | Room art is the Concept F placeholder set (`public/img/room/`); final art not made (M8). | `05_assets/home_room_placeholder` | C19, M8 | home.js | Kept placeholders. |
| 2 | S4, S16 | PARTIAL MATCH (say what differs) | Window and Weather report already open Body (C9); kept and unchanged. | `home_concept_F` | C9 | home.js | |
| 2 | S5 | PENDING DESIGN USED | Mood check-in is a separate screen in the app; emotion v2.2 shows check-in inside the dialogue box ("Tap a face"). Restyled the existing screen with Concept F chips: face tiles with a ✓ on the chosen one, 1–5 intensity as 44 px chips (chosen = filled + underlined), 2 px ink text fields. | `emotion_context_v2.2` check-in overlay; `home_concept_F` chips | S5, F08 | app.css (Phase 2 block) | Six moods and their faces unchanged (C14). |
| 2 | S6 | PARTIAL MATCH (say what differs) | Quick log keeps its 2-column chip grid; no dedicated approved design for this sheet. | `home_concept_F` chips | S6 | log.js | |
| 2 | S7 | PARTIAL MATCH (say what differs) | Reminder cards now use the dialogue-box look (paper, 2.5 px ink, radius 16, drop shadow). Concept F shows one reminder at a time in the dialogue box; the /home/reminder list shows all waiting ones. | `home_concept_F` dialogue box | S7, F03 | app.css | |
| 2 | all | POSSIBLE FUNCTION LOSS | `--tabbar-h` changed 62 → 76 px (new bar is 64 px + 12 px gap). Only toasts and the watch use it; check toast position over the tab bar. | official canvas nav | – | app.css | |
| 2 | all | POSSIBLE FUNCTION LOSS | Console 404 on every screen is `/favicon.ico` (pre-existing, harmless). No favicon design exists. | – | – | index.html | Not fixed (no design). |
| 3 | S18 | PARTIAL MATCH (say what differs) | Care Circle now follows the V8 Friends board: Pixelify sub-line "N / 8 FRIENDS", letter card for the newest waiting nudge (opens the existing S20 inbox), friends' BOBOs on Cindy's island art (sections A/B alternate, anchor points from `ASSET_SPEC_V8.md`), name and mood-weather tags, swipe strip with dots, privacy note, friend cards styled as the Garden board (Hug = rose, Want to talk?, Visit Memorial = cream, "Shared: mood weather" tag). The username search form stays at the top (the board has no search; PRD S18 requires it). | `official_canvas_cozy_room_latest/renders/04_Friends.png`, `care_circle_friends_v8_canvas/renders/02_2_Friend_s_garden.png` | S18, F07 | care_circle.js, app.css (Phase 3 block) | Island BOBOs are not buttons (no garden page exists). |
| 3 | S18 | NOT DONE – needs behaviour | Tapping a BOBO on the island to "visit their garden" (V8 board 2 as its own page), the ⋯ friend-settings button, waterfall shimmer / butterfly / petal effects. No route or behaviour exists. | V8 boards 1–2 | S18 | care_circle.js | Privacy note keeps only its first sentence; "Tap a BOBO to visit their garden." left out because it would promise a missing feature. |
| 3 | S18 | CONFLICT (PRD vs design / yj vs Cindy) | V8 shows "Invite a friend" and an "+ Empty garden" invite button. CLAUDE.md rule 1 and PRD F07 forbid invite links / QR. Empty slots show a static dashed "Empty garden" tag; no Invite button. | official canvas Friends board | F07, CLAUDE.md rule 1 | care_circle.js | |
| 3 | S18 | NOT DONE – needs behaviour | "Island map" (V8 board 4) and "Together" / "Me-time" (board 3) are P1; not built. | V8 boards 3–4 | S18 (P1) | – | P0 before P1. |
| 3 | S18 | NOT DONE – missing API | "Recent care" list (who hugged whom, when). `GET /api/friends` returns friends and requests only; there is no hug history in the contract. | official canvas Friends board | S18 | – | Needs a backend read of sent / received nudges. |
| 3 | S18 | NOT DONE – needs behaviour | "Cheer up" action on the Garden board has no feature in the PRD P0 list or the API. Not added. | V8 board 2 | F07 | – | |
| 3 | S18 | PARTIAL MATCH (say what differs) | Mood-weather icons stay the app's emoji from `friends_rules.js` (☀️ ⛅ 🌙 🌧️ ⛈️); V8 draws pixel sun and cloud SVGs for two of them only. Sub-line uses Pixelify Sans 13 px; title stays in the shared top bar (board: 28 px heading). | official canvas Friends board | F07 | care_circle.js | |
| 3 | S18 | POSSIBLE FUNCTION LOSS | Hug button text "🤗 Hug" → pixel heart + "Hug"; Memorial link "Memorial ›" → "Visit Memorial ›" (V8 copy). Accessible names change accordingly; handlers and URLs unchanged. | V8 board 2 | – | care_circle.js | Check any manual test scripts that look for the old labels. |
| 3 | S19, S20 | PARTIAL MATCH (say what differs) | Hard-day sheet and nudge inbox keep their layout; they inherit the new sheet and friend-card styles. Consent tick boxes and "Not now" unchanged. | V8 (no dedicated sheet board) | S19, S20 | care_circle.js | |
| 4 | S1 | PENDING DESIGN USED | Welcome uses the v5 layout: centred, BOBO greeting sprite (32, as v5), 30 px title, the v5 Q7 story line (15 px 700), muted 12.5 px sub-line, 48 px stacked chips (max 320 px). The AI notice stays as a honey card at the top (PRD: visible before anything else); v5 puts it in the footnote. | `first_run_preview_v5/interactive/fr.js` `welcome()` | S1, F12, F15 | welcome.js, app.css (Phase 4 block) | Title kept as the tagline "Your life grows a little life." (v5: "BOBO"). |
| 4 | S1 | CONFLICT (PRD vs design / yj vs Cindy) | Button labels stay "Start" / "Load Demo Experience" / "Sign in" (app + test) instead of v5 / PRD "Take the quick tour" / "I already have an account"; demo entry stays on Welcome (C6 not applied). | v5 welcome | S1, C5, C6 | welcome.js | `test/tutorial.test.ts` pins "Start". |
| 4 | S2 | PARTIAL MATCH (say what differs) | Stork step shows the approved Q7 on-screen lines ("In a magical kingdom in the sky, storks deliver newborn BOBOs." / "Today, one is on its way to you.") together, and the name step shows "Your life grows a little life." + "Meet Your BOBO" (was "A stork is bringing your BOBO…" / "BOBO is here!"). Skip unchanged. | `01_approved/first_run_content/Q7_origin_story.md` | S2, C1 | stork.js | |
| 4 | S2 | NOT DONE – needs behaviour | 9 s storyboard timing (text at 0.2–2.0 s, 2.0–4.0 s, 8.2 s →), sprites 36 → 18 → 32, sparkles and hearts, still frame with reduced motion. App still shows still images for 1.5 s (`DELIVERY_MS`), which is logic, not style. | Q7, `STORK_ASSET_SPEC_S-2.md` | C1 | stork.js | Emote 36 is a draft. |
| 4 | S2 | NOT DONE – asset missing | Stork art, box art and the three sounds are placeholders (M8); not added. | `05_assets/stork_placeholder` | C1, M8 | stork.js | |
| 4 | S2 | CONFLICT (PRD vs design / yj vs Cindy) | Colour hint reads "Colours unlock as BOBO grows" (`home_rules.js` COPY, read only); PRD C4 says all 7 unlock after 14 login days (and CLAUDE.md forbids streaks, U17). Not changed. | – | C4, U17 | home_rules.js | Copy decision for the team. |
| 4 | S25 | PARTIAL MATCH (say what differs) | Tutorial HP bar restyled from the browser's blue bar to the Home HP bar (green on cream track, ink outline, red when ≤ 20); "HP" and the % stay beside it. v5 runs the tour on the live Home components; the app's tutorial is its own screen. | v5 tour | S25, F15 | app.css | Tour layout not rebuilt (behaviour). |
| 4 | S25, S1 | NOT DONE – needs behaviour | Tabs are hidden on Welcome / tutorial / auth already (tab bar `hidden` until signed in); no change needed. | – | C8 | app.js | Verified by screenshot. |
| 4 | S26 | PENDING DESIGN USED | Sign up / Sign in already matched v5 (2 px ink fields, tick rows, disabled Create account); labels now 800 like v5. The heading "Create your account" and the sub-line "Your own BOBO arrives after you sign up. There's no guest mode." from v5 were not added (app keeps its Sign up / Sign in switch). Error and hint copy comes from `auth_rules.js` (read only). | v5 Create account | S26 | app.css | Server Part 1 token not enforced (out of scope). |
| 4 | S3 | PARTIAL MATCH (say what differs) | Preferences inherits the new chip and field styles; no approved layout. | v5 | S3 | preferences.js | |
| 4 | S1–S2 | PARTIAL MATCH (say what differs) | Colour unlock stays silent (no sound added). | – | D21 | – | |
| 5 | S8 | PENDING DESIGN USED | Chat follows v5: white header card (sprite, name, "BOBO is an AI, not a therapist."), BOBO messages as white dialogue boxes (2.5 px ink, radius 14, drop shadow), your messages apricot-soft with 2 px ink, quick replies as white chips, composer on the wall colour. Backup replies get a dashed outline plus the honey "backup reply" tag (words, not colour). | `first_run_preview_v5/interactive/shots/v5/chat_backup_390.png`; official canvas Chat board (reference) | S8, F04 | app.css (Phase 5 block) | Reference board draws your messages as dark bubbles; v5 (higher priority) used. |
| 5 | S8 | PARTIAL MATCH (say what differs) | v5 puts a small brick "BOBO" name tag on top of each BOBO message and shows the LV/♪ row above Chat; not added (the tag would show "BOBO" even for renamed pets). "TODAY · 12:41" date chip, ⋯ menu and party sprite of the reference board not added. | v5, official canvas Chat | S8 | chat.js | |
| 5 | S8 | POSSIBLE FUNCTION LOSS | Retry, typing dots, offline / rate-limit / safety-fallback states, delete confirmation and the break line were not clicked through with a live AI reply (no RunPod key locally). Their markup is unchanged; recheck states by hand. | v5 shots | S8 | chat.js | |
| 5 | S9 | PENDING DESIGN USED | Save-memory card = honey note with ink outline (v5). Save / Edit / Not now buttons and consent flow unchanged. | `first_run_preview_v5/chat_memory_card_390.png` | S9, D7 | app.css | |
| 5 | S10 | PARTIAL MATCH (say what differs) | Safety mode and crisis card not restyled beyond shared tokens; all safety text, numbers (999, 03-7627 2929, 15555, 1800-180-066, 15999) and buttons unchanged. | – | S10, §12 | crisis.js | Need help highlight unchanged. |
| 5 | S16 | PENDING DESIGN USED | Body cards now white with ink outline, radius 14, drop shadow (v4); "time of day" slider apricot instead of browser blue. | `first_run_preview_v4/body_360_390_430.png` | S16, F13 | app.css | |
| 5 | S16 | NOT DONE – needs behaviour | v4 layout not rebuilt: single-strip stress bar with "Now Steady · 38", Calmest / Busiest line, HRV sparkline, Sleep / Steps rows, "How do I feel today?" + "Breathe with BOBO" buttons, ◀ Today ▶ 7-day date navigation (C10). The app keeps its 4-row square grid and step HRV chart; date nav needs logic. | v4 | C10, S16 | body.js | Missing readings already show as empty squares (gap, not zero). |
| 5 | S16 | PARTIAL MATCH (say what differs) | Workout not shown from the official Body API (C18 / U12), even though v4 shows a Workout row from demo data. "HP is separate" note kept as in the app. | v4 | C11, C18, U12 | body.js | |
| 5 | S11 | PARTIAL MATCH (say what differs) | Memories: Replay banner now the dark card of the reference board, selected filter chip filled ink + underlined, Ask BOBO a dashed brown card, memory rows white. Not built: polaroid clothesline, "Moments / Replay / Memorial" segmented header, "6 memories · Swipe for more". | official canvas `03_Memories.png` (reference) | S11, F08 | app.css | Preview v6 not used (proposal). |
| 5 | S12, S13 | PARTIAL MATCH (say what differs) | Memory detail and Life Replay keep their layouts (no approved design; v6 is a proposal); outline / radius only. Sensitive stats stay hidden by default (logic unchanged). | – | S12, S13 | memories.js, replay.js | |
| 5 | S22, S23 | PARTIAL MATCH (say what differs) | Memorial follows V8 board 5 in part: Cindy's memorial garden art above the tombs (CSS, from `env_friends_v8/garden/memorial_garden.png`), tomb tiles as white cards, Send flowers in rose. Not built: past BOBO sprite on the headstone, flowers landing at the five anchor points, "In memory ♡" header, "Jason chose to share this garden. The cause is never shown." line. Friends never see the cause (owner-only in memorial.js; server omits it). | `care_circle_friends_v8_canvas/renders/05_5_Friend_s_Memorial.png` | S22, S23, F14 | app.css | The garden art has its own blank headstone, so the 🪦 emoji tile below repeats the idea. |
| 5 | S21, S21b | PARTIAL MATCH (say what differs) | Faint / death screens centred, countdown in Fredoka 20 px; copy, revive count, rest-mode pause unchanged. No dedicated approved screen design. | emotion v2.2 faint state | S21, F14 | app.css | |
| 5 | S14 | PARTIAL MATCH (say what differs) | Me: account card and settings list as white ink cards; delete controls unchanged (still red text buttons). Official canvas Me board layout (BOBO portrait, colour swatches row, toggles) not rebuilt; More sheet (C8) not built. | official canvas `05_Me.png` (reference) | S14 | app.css | |
| 5 | S15 | NOT DONE – asset missing | Watch simulator: no approved watch design. Kept as is with an ink frame from tokens; "simulated" label unchanged. | – (v3–v5 watch sheet pending) | S15, F09 | app.css | |
| 5 | S24 | PARTIAL MATCH (say what differs) | About: sections as paper cards (tokens only). No design. | – | S24 | app.css | |
| 6 | ~~S27~~ | CONFLICT (PRD vs design / yj vs Cindy) | Demo Controls (`demo_panel.js`, `/me/demo`, desktop side panel) still ship though PRD C7 removed S27. Only its border / background use tokens; not styled into the main UI; Me still lists "Demo Controls" for demo accounts. | – | C7, U8 | demo_panel.js, me.js | Removal is a code decision for later. |
| 6 | S3, S14 | PARTIAL MATCH (say what differs) | Preferences, Colours, Rest mode: no approved layout; shared chips, fields and 2 px ink swatch outlines only. | – | S3, S14 | app.css | |
| 6 | all | TOKEN FROM UNAPPROVED FILE | None. No value was taken from `04_design_system/tokens_from_previews.css`; new tokens came from the approved official canvas / V8 source (`--color-peach`, `--color-brick`, `--color-heart-pink`, `--color-line-dash`, radii 12 / 14 / 18 / 22, Pixelify Sans) and Home F (`--color-tab-text`). | – | P12 | tokens.css | |
| 7 | S4 | PRD CRITERION NOT MET | "4.5:1 text contrast … non-colour status cues": revive stars ★★★ are #E8B54A on white = 1.89:1 (below 3:1 for meaningful graphics). The button's accessible name has the words ("3 of 3 revives left"), but sighted users read the count from the stars. Colour is Concept F's own value, so it was not changed. ♥ glyph = 3.96:1 (passes 3:1 for graphics). | `home_concept_F/index.html` | §9 UI/UX design system | home.js, tokens.css `--color-star` | Needs Cindy: darker star outline or "3/3" text. |
| 7 | S8, S10 | POSSIBLE FUNCTION LOSS | Locally (no RunPod key) sending "hello BOBO" returned the safety reply "I'm really glad you told me. Are you safe right now?" instead of a normal or backup reply (API 200). Likely the guard failing closed without a model; server code untouched on this branch. | – | §10, D20 | server (not touched) | Recheck with the real AI endpoint before judging Chat. |
| 7 | all | POSSIBLE FUNCTION LOSS | Automated click-through could not cover: live AI replies + Retry on a real backup, Delete controls (not pressed, destructive), hard-day share sheet, revive / death flows (need HP 0), tutorial Part 2, Watch "Send hug", Life Replay share / download, desktop phone + watch side-by-side layout. | – | §9 acceptance | – | In the recheck checklist below. |

## Phase 7: verification

### Tests

`bun test` → **598 pass, 0 fail** (35 files), identical to the Phase 0 baseline. No TEST FAILURE entries. No test was changed.

### Click-through (puppeteer, Chrome, local DB; same result at 360, 390 and 430 px)

| Step | Result |
|---|---|
| S26 Create account disabled until both ticks; sign up with 18+ and PDPA → S2 | PASS |
| S2 Skip → "Meet Your BOBO" name form → Next → S3 | PASS |
| S1 AI disclosure visible; Start → /tutorial | PASS |
| S1b Enter as Aina → Home | PASS |
| Tab bar: 5 tabs, current one `aria-current` | PASS |
| Need help opens the crisis card | PASS |
| 🔊 toggle flips on ↔ off | PASS on a fresh Home (the script's FAIL came from running it while safety mode was open, where music is meant to stop) |
| S7 "Not yet" in the dialogue box; S5 Happy + Save; S6 Water | PASS |
| S15 watch opens from Home | PASS |
| S16 Body stress timeline loads | PASS |
| S18 island shows; Hug → "Hug sent" | PASS |
| S8 send → reply shown | Reply shown, but it was the safety reply (see row above) |
| S11 → S12 detail; S13 Replay loads; S22 tomb listed | PASS |
| S14 delete controls + Sign out visible; rest mode loads; Sign out → Welcome | PASS |

### Console

Every screen at all three widths: only `GET /favicon.ico 404`, the same as before the change. No script errors (`docs/uiux_screens/after/console.json`).

### Accessibility audit (all screens, 360 / 390 / 430 px)

- Touch targets: no visible control under 44 × 44 px (inline text links inside sentences excluded).
- Contrast: all text ≥ 4.5:1 (large ≥ 3:1) except the revive stars (logged above).
- No sideways scrolling at any width; every `<img>` has an `alt`.
- Focus: global 3 px apricot `:focus-visible` ring kept; new chips (mood tiles, intensity, island strip) show it too.
- Reduced motion: existing `prefers-reduced-motion` and BOBO's own setting still stop pet animation; nothing new animates.
- Non-colour cues added: ✓ on the chosen mood, underline on the chosen intensity and memory filter, peach pill shape on the current tab, dashed outline + "backup reply" words on backup replies.

## PRD acceptance checklist (§9 "Frontend screen acceptance criteria")

| Area | Status | Reason |
|---|---|---|
| Welcome and onboarding (S1–S3, S25–S26) | Partial | Welcome, AI disclosure, Part 1 / Part 2, sign-up with 18+ and PDPA, stork Skip, naming and preferences all render and work. Stork is still images for 1.5 s (no 9 s storyboard, placeholder art, no sounds); button labels and demo entry follow the app, not C5 / C6. |
| Home (S4–S7) | Partial | Cottage, emotes, HP + revive stars, growth, quests, reminder replies, quick log and six-mood check-in all work and only display state. Revive-star contrast fails; room art is a placeholder; ♡ hugs pill not added (nav conflict). |
| Chat (S8–S10) | Partial | AI label, quick replies, typing, labelled backup replies with Retry, memory card and safety mode are present and restyled; no unchecked text path was added. Live AI replies not verifiable locally (safety reply to "hello"). |
| Memories (S11–S13) | Partial | Timeline, filters, detail / edit / delete, Ask BOBO and Replay entry work; restyled toward the reference board without the polaroid layout. |
| Life Replay (S13) | Partial | Existing 5 slides, toggles and share / download kept; only outline styling. 9:16 / 1:1 output and hidden-by-default stats not re-verified by hand. |
| Me (S14) | Met | Preferences, music, colours, data sources, rest mode, delete controls, About and Sign out all present and reachable; restyled as cards. |
| Watch (S15) | Partial | Labelled simulated watch opens and reflects shared state; no approved design; "Send hug" not clicked. |
| Body (S16–S17) | Partial | Stress timeline, HRV, sleep / steps, source + demo labels, mood check-in and gaps-not-zero all present. v4 layout and 7-day date navigation (C10) not built; workout correctly not shown (U12). |
| Care Circle (S18–S20) | Met | Friends, hugs, Want to talk?, username search, accept / decline and hard-day consent all work; V8 island look applied; only pet look, name and mood weather are shown. Recent care, garden page and map not built (missing API / P1). |
| Faint and Memorial (S21–S23) | Partial | Faint / revive / countdown / goodbye / tombs / flowers / sharing present; cause shown to the owner only. V8 memorial look applied in part (garden art, cards, rose button). Revive and death flows not clicked (need HP 0). |
| About (S24) | Met | Limits, technology and credits unchanged; card styling from tokens. |
| Every screen: responsive, accessible controls, feedback, working interactions, states | Partial | 360–430 px pass with no sideways scroll and 44 px targets; empty / loading / error states exist in code for Home, Body, Chat, Memories, Memorial and Replay but were not each forced and viewed; desktop phone + watch preview not re-checked. |

## Recheck checklist (manual click-through per screen)

| Screen | What to click |
|---|---|
| S1 Welcome | AI notice at top; Start → tour; Load Demo Experience; Sign in link; 360 px fit |
| S1b Demo login | Enter as Aina / Jason; error line if demo not seeded |
| S25 Tutorial | Part 1 Next steps; HP bar colour at ≤ 20 %; Part 2 notice + Skip |
| S26 Sign up / in | Ticks gate the button; field errors; switch Sign up ↔ Sign in |
| S2 Stork | Q7 lines; Skip; Meet Your BOBO; name errors; Next; reduced motion |
| S3 Preferences | Every toggle, quiet hours, memory mode, Save |
| S4 Home | Every room hotspot; dialogue box buttons incl. Later ▾; quests + Skip; Check in; Log; Weather report → Body; ⌚; Care Circle chip; low-HP and quiet-hours looks |
| S5 Mood | Each face tile (✓ shows), intensity chips by keyboard, note counter, tags, Save |
| S6 Quick log | Every type; quest pre-select hint |
| S7 Reminders | Done / Not yet / Later / Chat with BOBO on each card |
| S8–S9 Chat | Send, typing, backup reply + Retry (with AI off), memory card Save / Edit / Not now, delete chat confirm, offline state |
| S10 Safety | Need help from 3 screens; every number dials; message-a-friend text; music stops |
| S11–S12 Memories | Search, every filter (filled + underline), detail Edit / Delete, Ask BOBO |
| S13 Replay | 5 slides, eye toggles, 9:16 / 1:1, Share, Download, sensitive stats hidden |
| S15 Watch | Phone overlay and desktop side panel; reminder Done / Later; Send hug |
| S16–S17 Body | Slider (apricot), ‹ › bar picker, HRV, gaps, stress check sheet, Breathe |
| S18–S20 Care Circle | Search + Add friend, Accept / Decline, island swipe with 3+ friends, letter card with a waiting nudge, Hug / Want to talk? / Visit Memorial, hard-day sheet ticks, nudge inbox Send hug / OK |
| S21–S23 Faint / Memorial | Faint sheet with revive count + countdown, rest mode pause, death screen, tomb detail, Send flowers (rose), share card shows no cause, friend's memorial shows no cause |
| S14 Me | Music, colours, rest mode on / off, each delete control (on a throwaway account), About, Sign out |
| S24 About | Text only |
| Desktop (≥ 600 px) | Phone frame, watch beside the phone, demo panel for demo accounts |

## Summary

Phases done: 0 inventory, 1 foundation, 2 Home, 3 Care Circle V8, 4 onboarding, 5 Chat / Body / Memories / Memorial / Me / Watch / About, 6 remaining screens, 7 verification. Eight commits on `design/strict-cindy-uiux-prd33` (one per phase), not pushed.

Count per log type:

| Type | Count |
|---|---|
| CONFLICT (incl. 2 × CONFLICT – nav C8 vs Cindy pending; S27 logged in two phases) | 11 |
| PARTIAL MATCH | 26 |
| NOT DONE – needs behaviour | 7 |
| PENDING DESIGN USED | 6 |
| POSSIBLE FUNCTION LOSS | 7 |
| NOT DONE – asset missing | 3 |
| NOT DONE – missing API | 1 |
| PRD CRITERION NOT MET | 1 |
| TOKEN FROM UNAPPROVED FILE | 1 (states that none was used) |
| TEST FAILURE | 0 |

All CONFLICT items:

1. PRD v3.1 (CLAUDE.md) vs v3.3 as source of truth; v3.3 contradicts itself on approval.
2. Navigation: v3.1 vs D27 vs C8 (kept current tabs) — CONFLICT – nav C8 vs Cindy pending.
3. ♡ hugs pill on Home vs current Care Circle chip — CONFLICT – nav C8 vs Cindy pending.
4. S1 labels: "Take the quick tour" (PRD / v5) vs "Start" (app + test).
5. Demo accounts on Welcome vs inside Sign in (C6).
6. S27 Demo Controls removed (C7) but still shipped (logged in Phase 0 and Phase 6).
7. Busy / high faces: v2.2 drafts 33 / 34 vs code 13 / 28 (C14).
8. "Invite a friend" in V8 vs no invite links (CLAUDE.md rule 1, F07).
9. Colour hint "Colours unlock as BOBO grows" vs C4 14-day unlock and the no-streak rule (U17).
10. Two approved tab-bar looks (Home F flat bar vs V8 floating bar) — logged as PARTIAL MATCH, decided for V8.

Top 10 to recheck first:

1. Chat with the real AI endpoint: normal reply, backup + Retry, and why "hello" gave the safety reply locally.
2. Team decision on PRD v3.1 vs v3.3 and on the tab bar (D27 vs C8), then the ♡ hugs pill.
3. Revive-star contrast on Home (1.89:1).
4. Care Circle with 0, 1, 3 and 8 friends: island pages, empty-garden tags, swipe, letter card with a waiting nudge.
5. Stork: decide on the 9 s storyboard build (behaviour) once the art exists.
6. Faint / revive / death / Memorial flows at HP 0, and that friends never see the cause.
7. Body: v4 layout and 7-day date navigation (C10) need a behaviour task.
8. Toast position above the new 64 px tab bar (`--tabbar-h` 62 → 76).
9. Delete controls and Sign out on a throwaway account.
10. Desktop phone + watch side-by-side and the demo panel at ≥ 900 px.

## Debug pass

Branch `debug/uiux-fix-and-dehardcode`, from `design/strict-cindy-uiux-prd33` (`b9ae622`). Nothing pushed. Tested on an isolated local server (temp database, seeded demo accounts, AI off, no RunPod key) with a headless Edge driver that uses real mouse clicks, so anything covering a control is caught.

### Phase 0: baseline

- `bun test` → **598 pass, 0 fail** (4864 expect() calls, 35 files; temp database).
- Branch note: this branch has no `docs/BOBO PRD v3.3.md` and its `CLAUDE.md` still names PRD v3.1. The task's own source (`design-previews/prd_reference/BOBO_PRD_v3.3.md`) was used for the front-end scope.

Console errors and failed requests per screen at 390 px (33 screens loaded: S1, S1b, S26 ×2, S25, S2, S3, S4, S5, S6, S7, S8, S10 ×2, S11, S12, S13, S14, S14 colours, S14 rest mode, S15, S16, S17 route, S18, S20, S21, S21b, S22, S23, S24, S27 page, not found, desktop Home):

| Screen | Console errors / failed requests |
|---|---|
| The first page opened in a session (any screen) | `GET /favicon.ico` 404 |
| Every screen, at the first tap (the music starts) | `GET /audio/bobo-loop.mp3` 404 |
| S10, signed out | `POST /api/safety/start` 401 (the call is made although nobody is signed in) |
| All others | none; no exception, no sideways scroll, no broken image, no image without alt |

Bug list, ordered by severity:

| # | Severity | Screen (S#) | Bug | Reproduced |
|---|---|---|---|---|
| B1 | safety / consent | S3 | Opened directly or reloaded, Preferences shows the built-in defaults, not the saved settings: memory mode "Off" shows as "Ask before saving", music off shows as on. Same on `main`. | Yes |
| B2 | safety | S10 | Signed out, Need help posts to `/api/safety/start` and gets a 401 console error. | Yes |
| B3 | safety | S8, S10 | Original log row: "hello BOBO" gave the safety reply with AI on and no key. With AI off the labelled backup reply shows. The guard fails closed on the server. | Yes (server) |
| B4 | data loss / wrong state | S2 → S4 | After "Welcome a new BOBO" and Next, the stale model sends the user back to the death screen although the new BOBO exists. | Yes |
| B5 | core loop: Home | S4 | The toast covers Check in / Log / Weather report for 3 s and blocks taps (original `--tabbar-h` row). | Yes |
| B6 | core loop: Chat | S8 | Opened directly, the header says "BOBO" and the default colour instead of the pet's own name and colour; "BOBO is typing…" and the safety face are fixed too. | Yes |
| B7 | core loop: Care Circle | S18 | Opened directly, the waiting-nudge letter is missing and "Checked in … ago" ignores the account's clock, because the store isn't loaded. | Yes |
| B8 | core loop: Memories | S11 | The banner always says "Your Week with BOBO is ready", also for an account with nothing logged. | Yes |
| B9 | rest | S14 colours | The word "null" is printed under the colours when more than one colour is unlocked. | Yes |
| B10 | rest | S22 | Opened directly, "Welcome a new BOBO" depends on a race between two requests; dates use the browser's time zone, never the account's (`settings.timezone` is dropped by `normalizeMe`). | By reading (passed in one run) |
| B11 | rest | all | `GET /audio/bobo-loop.mp3` 404 after the first tap (track not made). | Yes |
| B12 | rest | all | `GET /favicon.ico` 404 on the first load (original rows ×2). | Yes |
| B13 | rest | S17 | `/body/stress` shows a developer "Placeholder" card. | Yes |
| B14 | rest | S27 | `/me/demo` opens for a real account by its address (a list of links only; the server refuses the demo routes). | Yes |

### Phase 1: fixes

Every fix has a test in `test/ui_debug.test.ts` that failed first (it draws the view with `test/fake_dom.ts`), except the CSS / HTML-only ones. None of the bugs came from the restyle's own diff: `git diff main` for these views shows the same code on `main`, so they are older bugs that the click-through exposed.

| Phase | Screen (S#) | Type | What | File:line | Fix / reason |
|---|---|---|---|---|---|
| 1 | S3 | FIXED | B1: saved settings replaced by defaults on a direct load (memory mode is a privacy choice) | `views/preferences.js` `renderPreferences` | Waits for `/api/me`; loading state, then the form, or an error with Try again |
| 1 | S10 | FIXED | B2: 401 in the console when Need help is opened signed out | `views/crisis.js` `openCrisisCard`, `app.js` `openHelp` | The shield call is left out only when the server has said nobody is signed in; if unsure it is still made. Safety text untouched |
| 1 | S8, S10 | NOT IN SCOPE (backend) | B3: "hello BOBO" → safety reply with AI on and no working guard | `server/chat.ts`, RunPod | The guard fails closed; the screen shows what the server returns. With AI off, the labelled backup reply + Retry works |
| 1 | S2, S4 | NEW BUG FOUND, FIXED | B4: welcoming a new BOBO ended on the death screen | `views/stork.js` `submit` | Reloads the store before opening Home |
| 1 | S4, all | FIXED | B5: toast blocked taps for 3 s | `app.css` `.toast` | `pointer-events: none`. Position above the 64 px bar checked on Home, Chat and Me |
| 1 | S8 | NEW BUG FOUND, FIXED | B6: pet name, colour, alt and "is typing" fixed to "BOBO" / ginger on a direct load | `views/chat.js` `drawPet`, `views/pet_figure.js` `setEmote` | Follows the store |
| 1 | S18 | NEW BUG FOUND, FIXED | B7: letter and account clock missing on a direct load | `views/care_circle.js` `load` | Loads the store with the friends list |
| 1 | S11 | NEW BUG FOUND, FIXED | B8: Replay banner claimed "ready" for an empty account | `views/memories.js` | Shown only when `GET /api/replay` says `enough` (App Flow Journey 7 step 1) |
| 1 | S14 | NEW BUG FOUND, FIXED | B9: "null" printed on Colours | `views/colours.js` `draw` | Empty parts left out |
| 1 | S22, S23 | NEW BUG FOUND, FIXED | B10: "Welcome a new BOBO" race; browser time zone used for tomb dates | `views/memorial.js`, `home_rules.js` `normalizeMe` | Loads the store first. **Rules file change (proven by the test):** `normalizeMe` now also keeps `settings.timezone`, which `/api/me` already sends. No HP or emotion value changed |
| 1 | all | STILL OPEN → Phase 4 | B11: music file 404 | `music.js` | Done with the asset map |
| 1 | all | FIXED | B12: favicon 404 | `index.html` | Empty icon link; no favicon design exists |
| 1 | S17 | FIXED | B13: "Placeholder" and the address shown to users | `app.js` `placeholderCard` | Title and description only. S17 itself is the sheet, which opens when the server says a check is due |
| 1 | ~~S27~~ | FIXED | B14: `/me/demo` opened for real accounts | `app.js` `buildView` | Demo accounts only; others see "not found" |
| 1 | S4, S7 | NEW BUG FOUND, FIXED | B15: on Home, "Not yet" lost its follow-up question (PRD F03) because the store update redrew the dialogue box; "Close" did nothing there | `views/home.js` `dialogue`, `views/reminder.js` | The card being answered is kept until its follow-up ends; Close redraws Home |
| 1 | – | TEST ADDED | 12 tests | `test/ui_debug.test.ts`, `test/fake_dom.ts` | No dependency added |

### Phase 2: hard-code audit

Scanner: `scripts/check_hardcode.ts` (string literals with their file and line) plus a CSS value scan. `tokens.css` is the token file, so it is excluded. CSS lengths are listed once per property and value with the lines they occur on. `copy.js`, `assets.js` and `config.js` did not exist yet.

Hits per category: COPY 775, DATA 26, CONFIG 70, ASSET 41, STYLE 203.

| File:line | Value | Category | Where it should come from |
|---|---|---|---|
| js/api.js:19 | `Can't reach BOBO right now. Check your connection and try again.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/api.js:24 | `Something went wrong. Please try again.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/app.js:79 | `, new colour` | COPY | `copy.js` |
| js/app.js:87 | `Please sign in again` | COPY | `copy.js` |
| js/app.js:110 | `Demo data was refreshed` | COPY | `copy.js` |
| js/app.js:225 | `Page not found` | COPY | `copy.js` |
| js/app.js:237 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/app.js:237 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/app.js:312 | `Safety mode opens over any screen from Need help.` | COPY | `copy.js` |
| js/app.js:313 | `Open safety mode` | COPY | `copy.js` |
| js/app.js:316 | `demo` | COPY | `copy.js` |
| js/app.js:330 | `placeholder` | COPY | `copy.js` |
| js/app.js:360 | `Screens from here` | COPY | `copy.js` |
| js/app.js:369 | `Sign out` | COPY | `copy.js` |
| js/app.js:374 | `Signing out…` | COPY | `copy.js` |
| js/app.js:380 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/app.js:384 | `Sign out` | COPY | `copy.js` |
| js/app.js:404 | `There's no screen at this address.` | COPY | `copy.js` |
| js/app.js:405 | `Go to Home` | COPY | `copy.js` |
| js/app.js:405 | `Go to Welcome` | COPY | `copy.js` |
| js/app.js:410 | `Loading BOBO…` | COPY | `copy.js` |
| js/app.js:416 | `Try again` | COPY | `copy.js` |
| js/app.js:424 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/app.js:429 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/app.js:73 | `toastTimer = setTimeout(() => (toastEl.hidden = true), 3000);` | CONFIG | `config.js` |
| js/app.js:205 | `setTimeout(() => room?.classList.remove("hugged"), 1600);` | CONFIG | `config.js` |
| js/body_rules.js:6 | `No watch data. Load demo week or import a file.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:7 | `Couldn't load your Body data.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:8 | `Loading your Body data…` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:9 | `Long-term trends matter more than single readings.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:10 | `Today's watch stress score, every 15 minutes` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:14 | `BOBO noticed a busy body signal. How do you feel?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:16 | `Calm` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:17 | `Busy` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:18 | `Stressed` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:20 | `Breathe with BOBO` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:21 | `Not now` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:22 | `Saved. Thank you for telling BOBO.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:34 | `No data` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:39 | `${} · No reading (a gap, not zero)` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:40 | `${} · Your watch's stress score: ${} (${})` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:41 | `Sleeping` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:42 | `Mood: ${}` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:59 | `No HRV readings this week.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:80 | ` 1 day has no reading.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:80 | ` ${} days have no reading.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:88 | `No data` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:90 | `Sleep` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:91 | `Steps` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:92 | `Calmest` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:93 | `Busiest` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:101 | `Done` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:103 | `Breathe in` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:103 | `Breathe out` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/body_rules.js:5 | `BODY_TEXT = {` | CONFIG | rules / server mirror: not moved, logged |
| js/body_rules.js:13 | `STRESS_CHECK = {` | CONFIG | rules / server mirror: not moved, logged |
| js/body_rules.js:98 | `BREATHE = { seconds: 60, inhale: 4, exhale: 6 }` | CONFIG | rules / server mirror: not moved, logged |
| js/chat_rules.js:5 | `BOBO is an AI, not a therapist.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/chat_rules.js:8 | `Hi! I'm here. How was your day?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/chat_rules.js:9 | `I had a good day` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/chat_rules.js:9 | `I'm feeling tired` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/chat_rules.js:9 | `Can we just chat?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/chat_rules.js:12 | `We've been chatting for a while. How about a little break to stretch or get some water? I'll be right here.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/chat_rules.js:14 | `backup reply` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/chat_rules.js:57 | `You're offline. BOBO will reply when you're back.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/chat_rules.js:15 | `TEXT_LIMIT = 1000` | CONFIG | rules / server mirror: not moved, logged |
| js/chat_rules.js:61 | `GAP_MS = 10 * 60_000` | CONFIG | rules / server mirror: not moved, logged |
| js/chat_rules.js:62 | `BREAK_AFTER_MS = 30 * 60_000` | CONFIG | rules / server mirror: not moved, logged |
| js/crisis.js:7 | `Check opening hours` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:5 | `No friends yet. Find a friend by username.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:6 | `Couldn't load friends.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:7 | `Loading your Care Circle…` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:8 | `Find a friend by username` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:9 | `Request sent` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:10 | `Hug sent 🤗` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:11 | `Sent. They'll see that you'd like to talk.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:12 | `No messages from friends right now.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:16 | `Want me to let your Care Circle know you could use a hug?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:17 | `Sent. They'll only see that BOBO could use some company.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:18 | `Add a friend in your Care Circle first.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:19 | `Not now` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:27 | `${} would like to talk` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:27 | `${}'s BOBO could use some company` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:30 | `${} sent you a hug 🤗` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:32 | `Send` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:32 | `Send to ${} ${}` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:36 | `Sunny` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:37 | `Partly cloudy` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:38 | `Sleepy night` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:39 | `Rainy` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:40 | `Stormy` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:42 | `No check-in yet` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:45 | `No check-in yet` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:47 | `Checked in just now` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:48 | `Checked in ${} min ago` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:50 | `Checked in ${} h ago` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:52 | `Checked in ${} ${} ago` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/friends_rules.js:4 | `FRIEND_TEXT = {` | CONFIG | rules / server mirror: not moved, logged |
| js/friends_rules.js:15 | `HARD_DAY = {` | CONFIG | rules / server mirror: not moved, logged |
| js/friends_rules.js:22 | `POLL_MS = { visible: 2000, hidden: 30000 }` | CONFIG | rules / server mirror: not moved, logged |
| js/friends_rules.js:35 | `VIBES = {` | CONFIG | rules / server mirror: not moved, logged |
| js/home_rules.js:30 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/home_rules.js:89 | `${} of 3 revives left` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:94 | `🍙 Have you eaten yet?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:99 | `${} h ${} min left` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:99 | `${} min left` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:112 | `Countdown paused (rest mode)` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:114 | `BOBO fainted. Revive (${} left)` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:118 | `BOBO is tired, a snack would help 🌻` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:124 | `BOBO is getting hungry and lonely` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:126 | `Rest mode` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:136 | `BOBO has a reminder for you` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:140 | `How are you today?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:149 | `🧺 Picnic blanket` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:150 | `🛏️ Cozy bedroom (bed and moon lamp)` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:157 | `Eat a meal` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:158 | `Drink 4 glasses of water` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:159 | `Take a 10-minute rest` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:172 | `Meal` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:173 | `Water` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:174 | `Walk / exercise` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:175 | `Sleep` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:176 | `Rest` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:177 | `Study break` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:182 | `BOBO starts with 100 HP. The bar always shows the number.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:183 | `A day with no meal logged costs 20 HP, no sleep logged costs 20 HP, and nothing logged at all costs 10 HP. Nev` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:184 | `Care brings HP back: meal or sleep +20, walk or exercise +20 (once a day), rest, water or a check-in +10. Each` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:185 | `Rest mode and quiet hours pause HP loss.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:186 | `At 0 HP BOBO faints. You have 3 revives: tap Revive, then do one care action within 24 hours.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:192 | `Keep it under 20 characters.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:196 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/home_rules.js:232 | `Ask before saving` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:232 | `I'll save myself` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:232 | `Off` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:234 | `Meals` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:235 | `Water` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:236 | `Rest and stretch` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:237 | `Sleep wind-down` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:238 | `Gentle check-in` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:244 | `No watch data. Load demo week or log something.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:245 | `You're offline. Changes will be saved when you're back.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:246 | `Couldn't load BOBO. Check your connection and try again.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:247 | `Saved` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:248 | `🔒 Colours unlock as BOBO grows.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/home_rules.js:11 | `SETTINGS_DEFAULTS = {` | CONFIG | rules / server mirror: not moved, logged |
| js/home_rules.js:94 | `REMINDER_TEXT = { meal: "🍙 Have you eaten yet?" }` | CONFIG | rules / server mirror: not moved, logged |
| js/home_rules.js:148 | `ROOM_ITEMS = {` | CONFIG | rules / server mirror: not moved, logged |
| js/home_rules.js:156 | `QUEST_INFO = {` | CONFIG | rules / server mirror: not moved, logged |
| js/home_rules.js:191 | `NAME_MAX = 20` | CONFIG | rules / server mirror: not moved, logged |
| js/home_rules.js:232 | `MEMORY_MODE_LABELS = { ask: "Ask before saving", manual: "I'll save myself", off: "Off" }` | CONFIG | rules / server mirror: not moved, logged |
| js/home_rules.js:233 | `REMINDER_LABELS = {` | CONFIG | rules / server mirror: not moved, logged |
| js/home_rules.js:243 | `COPY = {` | CONFIG | rules / server mirror: not moved, logged |
| js/memorial_rules.js:7 | `No tombs. Long may BOBO live 💛` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:8 | `Couldn't load the Memorial.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:9 | `Loading the Memorial…` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:10 | `Welcome a new BOBO` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:11 | `Flowers sent 🌸` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:12 | `You already sent flowers today 🌸` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:13 | `It's quiet hours. BOBO will see you in the morning 🌙` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:14 | `BOBO is awake! 💛` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:15 | `Now pick one care action` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:16 | `BOBO is resting with you · revive window paused` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:21 | `Snack` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:22 | `Water` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:23 | `Rest` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:31 | `${} passed away from hunger on ${}, after 3 days with no meals logged.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:32 | `${} passed away from exhaustion on ${}, after 3 days with no rest logged.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:33 | `${} passed away from loneliness on ${}, after 3 quiet days.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:45 | `${}'s journey has ended. Thank you for caring for ${}. Its memory stays in your Memorial.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:46 | `How are you doing?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:47 | `Not great` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:47 | `Need help` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:59 | `Revive window paused (rest mode) · ${} left` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:60 | `${} left to revive` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:78 | `Meet your own BOBO` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:79 | `Meet BOBO, your virtual companion for everyday care, emotional check-ins and little moments of connection.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memorial_rules.js:6 | `MEMORIAL_TEXT = {` | CONFIG | rules / server mirror: not moved, logged |
| js/memorial_rules.js:30 | `CAUSE_TEXT = {` | CONFIG | rules / server mirror: not moved, logged |
| js/memorial_rules.js:77 | `CARD_FOOTER = {` | CONFIG | rules / server mirror: not moved, logged |
| js/memory_rules.js:10 | `No memories yet. When something good happens, BOBO will ask if you want to save it.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:11 | `No memories match. Try another word or mood.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:12 | `Couldn't load memories.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:13 | `Loading memories…` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:15 | `Delete this memory? BOBO won't remember it any more.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:17 | `Save this little win?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:18 | `Saved to your Memories.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:19 | `This memory isn't here any more.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:24 | `Ask BOBO about your memories. BOBO answers only from what you saved.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:25 | `Ask me about something you saved, like \"What did I achieve this week?\"` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:64 | `You felt: ${}` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:74 | `Give this memory a title.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:75 | `Keep it under ${} characters.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:76 | `Write a few words about it.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:77 | `Keep it under ${} characters.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/memory_rules.js:5 | `TITLE_MAX = 80` | CONFIG | rules / server mirror: not moved, logged |
| js/memory_rules.js:6 | `TEXT_MAX = 1000` | CONFIG | rules / server mirror: not moved, logged |
| js/memory_rules.js:8 | `MEMORY_TEXT = {` | CONFIG | rules / server mirror: not moved, logged |
| js/memory_rules.js:23 | `ASK = {` | CONFIG | rules / server mirror: not moved, logged |
| js/music.js:9 | `/audio/bobo-loop.mp3` | ASSET | `assets.js` |
| js/music.js:20 | `Music on` | COPY | `copy.js` |
| js/music.js:20 | `Music off` | COPY | `copy.js` |
| js/music.js:12 | `audio.volume = 0.3;` | CONFIG | `config.js` |
| js/pet.js:7 | `01_bobo_shy.png` | ASSET | `assets.js` |
| js/pet.js:8 | `02_bobo_sparkling_happy.png` | ASSET | `assets.js` |
| js/pet.js:9 | `03_bobo_curious.png` | ASSET | `assets.js` |
| js/pet.js:10 | `04_bobo_dizzy.png` | ASSET | `assets.js` |
| js/pet.js:11 | `05_bobo_surprised.png` | ASSET | `assets.js` |
| js/pet.js:12 | `06_bobo_sleepy.png` | ASSET | `assets.js` |
| js/pet.js:13 | `07_bobo_sleeping_blanket.png` | ASSET | `assets.js` |
| js/pet.js:14 | `09_bobo_relieved.png` | ASSET | `assets.js` |
| js/pet.js:15 | `10_bobo_hungry.png` | ASSET | `assets.js` |
| js/pet.js:16 | `11_bobo_eating.png` | ASSET | `assets.js` |
| js/pet.js:17 | `12_bobo_drinking.png` | ASSET | `assets.js` |
| js/pet.js:18 | `13_bobo_studying.png` | ASSET | `assets.js` |
| js/pet.js:19 | `14_bobo_waving.png` | ASSET | `assets.js` |
| js/pet.js:20 | `15_bobo_loving.png` | ASSET | `assets.js` |
| js/pet.js:21 | `16_bobo_party.png` | ASSET | `assets.js` |
| js/pet.js:22 | `17_bobo_snacking.png` | ASSET | `assets.js` |
| js/pet.js:23 | `18_bobo_cheerful.png` | ASSET | `assets.js` |
| js/pet.js:24 | `19_bobo_excited.png` | ASSET | `assets.js` |
| js/pet.js:25 | `20_bobo_heart_eyes.png` | ASSET | `assets.js` |
| js/pet.js:26 | `21_bobo_winking.png` | ASSET | `assets.js` |
| js/pet.js:27 | `22_bobo_shocked.png` | ASSET | `assets.js` |
| js/pet.js:28 | `23_bobo_drowsy.png` | ASSET | `assets.js` |
| js/pet.js:29 | `24_bobo_sleeping.png` | ASSET | `assets.js` |
| js/pet.js:30 | `25_bobo_sad.png` | ASSET | `assets.js` |
| js/pet.js:31 | `26_bobo_crying.png` | ASSET | `assets.js` |
| js/pet.js:32 | `27_bobo_angry.png` | ASSET | `assets.js` |
| js/pet.js:33 | `28_bobo_anxious.png` | ASSET | `assets.js` |
| js/pet.js:34 | `30_bobo_confused.png` | ASSET | `assets.js` |
| js/pet.js:35 | `31_bobo_celebrating.png` | ASSET | `assets.js` |
| js/pet.js:36 | `32_bobo_greeting.png` | ASSET | `assets.js` |
| js/pet.js:41 | `sparkling happy` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:42 | `sleeping under a blanket` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:43 | `loving, arms out for a hug` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:44 | `heart eyes` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:48 | `/assets/emotes/${}` | ASSET | `assets.js` |
| js/pet.js:49 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/pet.js:53 | `No data` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:53 | `Hi! What are you up to?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:54 | `Relaxed` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:54 | `Full of energy today!` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:55 | `Steady` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:55 | `Nice and steady.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:56 | `Busy` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:56 | `Busy day? A 1-minute stretch could help.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:57 | `High` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:57 | `It's okay to pause. Want to breathe with me?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:92 | `Happy` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:93 | `Calm` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:94 | `Tired` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:95 | `Stressed` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:96 | `Sad` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:97 | `Angry` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:167 | `Ginger-cream` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/pet.js:6 | `EMOTES = {` | CONFIG | rules / server mirror: not moved, logged |
| js/pet.js:40 | `ALT = {` | CONFIG | rules / server mirror: not moved, logged |
| js/pet.js:52 | `STRESS_LOOKS = {` | CONFIG | rules / server mirror: not moved, logged |
| js/pet.js:89 | `FEEL_MS = 1500` | CONFIG | rules / server mirror: not moved, logged |
| js/pet.js:152 | `POINTS = { quest: 10, checkin: 5, log: 2 }` | CONFIG | rules / server mirror: not moved, logged |
| js/reminder_rules.js:6 | `simulated` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/reminder_rules.js:10 | `I've eaten` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/reminder_rules.js:11 | `I had some water` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/reminder_rules.js:13 | `I'm winding down` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/reminder_rules.js:14 | `Check in now` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/reminder_rules.js:16 | `Done` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/reminder_rules.js:22 | `No reminders waiting. BOBO will let you know.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/reminder_rules.js:23 | `Remind me later` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/reminder_rules.js:24 | `Not yet` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/reminder_rules.js:25 | `Chat with BOBO` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/reminder_rules.js:26 | `Okay, I'll remind you in ${} min.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/reminder_rules.js:9 | `DONE_LABELS = {` | CONFIG | rules / server mirror: not moved, logged |
| js/reminder_rules.js:19 | `WATCH_LATER_MINUTES = 15` | CONFIG | rules / server mirror: not moved, logged |
| js/reminder_rules.js:21 | `REMINDER_COPY = {` | CONFIG | rules / server mirror: not moved, logged |
| js/replay_rules.js:12 | `Meals` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:12 | `Rests` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:12 | `Quests` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:12 | `Check-ins` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:12 | `Mood weather` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:13 | `Unlocks` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:13 | `Hugs` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:13 | `Persona` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:13 | `Watch stress` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:14 | `Chats` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:14 | `Memory note` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:18 | `Hello` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:19 | `Top wins` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:20 | `Mood weather` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:21 | `Room and friends` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:22 | `Persona` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:23 | `Summary` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:27 | `Drawing your week…` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:28 | `Not enough this week yet. Log a few things and come back.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:29 | `Couldn't make the card.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:30 | `Saved to your downloads` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:31 | `Shared` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:34 | `Jan` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:34 | `Feb` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:34 | `Mar` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:34 | `Apr` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:34 | `May` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:34 | `Jun` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:34 | `Jul` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:34 | `Aug` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:34 | `Sep` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:34 | `Oct` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:34 | `Nov` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:34 | `Dec` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:35 | `Sunday` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:35 | `Monday` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:35 | `Tuesday` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:35 | `Wednesday` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:35 | `Thursday` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:35 | `Friday` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:35 | `Saturday` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:56 | `A quiet week, no check-ins yet` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:61 | `Mostly ${} with a ${} ${}` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:61 | `Mostly ${}` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:66 | `meal logged` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:66 | `meals logged` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:68 | `quest done` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:68 | `quests done` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:71 | `a picnic blanket` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:71 | `a cozy bedroom` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:95 | `New colour: ${}` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:97 | `hug from friends` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:97 | `hugs from friends` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:105 | `Watch stress: mostly ${}` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:106 | `Average HRV ${} ms` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:108 | `chat with BOBO` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:108 | `chats with BOBO` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:109 | `Best memory: ${}` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:113 | `The ${}` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:117 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/replay_rules.js:121 | `Your week with BOBO` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:121 | `Hello from ${}!` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:124 | `Top wins` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:124 | `Small steps count too` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:127 | `Mood weather` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:130 | `Room and friends` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:130 | `A cozy week at home` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:133 | `This week you were` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:136 | `My week with ${}` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:152 | `Link coming soon (placeholder)` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/replay_rules.js:11 | `STAT_LABELS = {` | CONFIG | rules / server mirror: not moved, logged |
| js/replay_rules.js:26 | `REPLAY_TEXT = {` | CONFIG | rules / server mirror: not moved, logged |
| js/replay_rules.js:51 | `WEATHER_WORD = { happy: "sunny", calm: "calm", tired: "sleepy", stressed: "rainy", sad: "rainy", angry: "storm` | CONFIG | rules / server mirror: not moved, logged |
| js/replay_rules.js:65 | `WIN_TEXT = {` | CONFIG | rules / server mirror: not moved, logged |
| js/replay_rules.js:71 | `ROOM_ITEM_TEXT = { picnic_blanket: "a picnic blanket", cozy_bedroom: "a cozy bedroom" }` | CONFIG | rules / server mirror: not moved, logged |
| js/routes.js:18 | `Welcome` | COPY | `copy.js` |
| js/routes.js:24 | `Demo Login` | COPY | `copy.js` |
| js/routes.js:27 | `demoLogin` | COPY | `copy.js` |
| js/routes.js:31 | `Sign up / Sign in` | COPY | `copy.js` |
| js/routes.js:40 | `Stork delivery and name` | COPY | `copy.js` |
| js/routes.js:41 | `Onboarding` | COPY | `copy.js` |
| js/routes.js:44 | `A stork delivers your BOBO, and you give your new pet a name.` | COPY | `copy.js` |
| js/routes.js:45 | `Next: Preferences` | COPY | `copy.js` |
| js/routes.js:49 | `Preferences` | COPY | `copy.js` |
| js/routes.js:50 | `Onboarding` | COPY | `copy.js` |
| js/routes.js:54 | `Choose reminder times, check-in style and the self-care areas BOBO should help with.` | COPY | `copy.js` |
| js/routes.js:55 | `Next: Tutorial` | COPY | `copy.js` |
| js/routes.js:59 | `Onboarding tutorial` | COPY | `copy.js` |
| js/routes.js:61 | `Onboarding` | COPY | `copy.js` |
| js/routes.js:64 | `Meet a practice BOBO and see how caring for yourself keeps BOBO well.` | COPY | `copy.js` |
| js/routes.js:70 | `Home` | COPY | `copy.js` |
| js/routes.js:72 | `Home` | COPY | `copy.js` |
| js/routes.js:74 | `BOBO's room: your pet, its mood and today's self-care at a glance.` | COPY | `copy.js` |
| js/routes.js:79 | `Mood check-in` | COPY | `copy.js` |
| js/routes.js:81 | `Home` | COPY | `copy.js` |
| js/routes.js:84 | `A quick way to tell BOBO how you're feeling right now.` | COPY | `copy.js` |
| js/routes.js:88 | `Quick log` | COPY | `copy.js` |
| js/routes.js:90 | `Home` | COPY | `copy.js` |
| js/routes.js:93 | `Log water, meals, sleep or movement in a couple of taps.` | COPY | `copy.js` |
| js/routes.js:97 | `Reminders` | COPY | `copy.js` |
| js/routes.js:99 | `Home` | COPY | `copy.js` |
| js/routes.js:107 | `Body` | COPY | `copy.js` |
| js/routes.js:109 | `Body` | COPY | `copy.js` |
| js/routes.js:114 | `Stress check` | COPY | `copy.js` |
| js/routes.js:116 | `Body` | COPY | `copy.js` |
| js/routes.js:118 | `A short check-in that gauges your stress and suggests a calming break.` | COPY | `copy.js` |
| js/routes.js:123 | `Faint and revive` | COPY | `copy.js` |
| js/routes.js:125 | `Life events` | COPY | `copy.js` |
| js/routes.js:127 | `When self-care slips, BOBO faints; a small act of care brings it back.` | COPY | `copy.js` |
| js/routes.js:132 | `Death screen` | COPY | `copy.js` |
| js/routes.js:133 | `Life events` | COPY | `copy.js` |
| js/routes.js:136 | `The moment BOBO passes away after a long stretch of neglect, with a gentle goodbye.` | COPY | `copy.js` |
| js/routes.js:137 | `Go to Memorial` | COPY | `copy.js` |
| js/routes.js:143 | `Chat` | COPY | `copy.js` |
| js/routes.js:145 | `Chat` | COPY | `copy.js` |
| js/routes.js:147 | `Talk to BOBO about your day.` | COPY | `copy.js` |
| js/routes.js:152 | `Safety mode` | COPY | `copy.js` |
| js/routes.js:154 | `Chat` | COPY | `copy.js` |
| js/routes.js:157 | `A calm screen with support options and helplines when a conversation signals distress.` | COPY | `copy.js` |
| js/routes.js:163 | `Memories` | COPY | `copy.js` |
| js/routes.js:165 | `Memories` | COPY | `copy.js` |
| js/routes.js:171 | `Life Replay` | COPY | `copy.js` |
| js/routes.js:173 | `Memories` | COPY | `copy.js` |
| js/routes.js:176 | `Your week with BOBO as share cards.` | COPY | `copy.js` |
| js/routes.js:181 | `Memory` | COPY | `copy.js` |
| js/routes.js:183 | `Memories` | COPY | `copy.js` |
| js/routes.js:190 | `Memorial` | COPY | `copy.js` |
| js/routes.js:192 | `Memories` | COPY | `copy.js` |
| js/routes.js:194 | `A quiet place that remembers every BOBO that has passed away.` | COPY | `copy.js` |
| js/routes.js:201 | `Tomb detail` | COPY | `copy.js` |
| js/routes.js:203 | `Memories` | COPY | `copy.js` |
| js/routes.js:205 | `One past BOBO's resting place, with its name, life span and favourite memories.` | COPY | `copy.js` |
| js/routes.js:211 | `Me / Settings` | COPY | `copy.js` |
| js/routes.js:213 | `Me` | COPY | `copy.js` |
| js/routes.js:215 | `Your profile, preferences, privacy and account.` | COPY | `copy.js` |
| js/routes.js:220 | `Colours & accessories` | COPY | `copy.js` |
| js/routes.js:222 | `Me` | COPY | `copy.js` |
| js/routes.js:225 | `Pick a colour BOBO has unlocked by growing.` | COPY | `copy.js` |
| js/routes.js:229 | `About BOBO` | COPY | `copy.js` |
| js/routes.js:231 | `Me` | COPY | `copy.js` |
| js/routes.js:234 | `What BOBO is, how it uses your data, and who made it.` | COPY | `copy.js` |
| js/routes.js:238 | `Rest mode` | COPY | `copy.js` |
| js/routes.js:240 | `Me` | COPY | `copy.js` |
| js/routes.js:242 | `restMode` | COPY | `copy.js` |
| js/routes.js:243 | `Rest for 1 to 3 days, once a month: HP doesn't drop.` | DATA | backend rule (not moved as a value) → `copy.js` wording |
| js/routes.js:247 | `careCircle` | COPY | `copy.js` |
| js/routes.js:248 | `Care Circle` | COPY | `copy.js` |
| js/routes.js:250 | `Me` | COPY | `copy.js` |
| js/routes.js:252 | `The trusted friends who can check in on you and BOBO.` | COPY | `copy.js` |
| js/routes.js:257 | `nudgeInbox` | COPY | `copy.js` |
| js/routes.js:258 | `Friend nudge` | COPY | `copy.js` |
| js/routes.js:260 | `Me` | COPY | `copy.js` |
| js/routes.js:262 | `A friendly nudge sent to, or received from, someone in your Care Circle.` | COPY | `copy.js` |
| js/routes.js:266 | `Demo Controls` | COPY | `copy.js` |
| js/routes.js:268 | `Me` | COPY | `copy.js` |
| js/routes.js:270 | `demo` | COPY | `copy.js` |
| js/routes.js:271 | `Tools for demos: jump to any screen and set BOBO's state on the spot.` | COPY | `copy.js` |
| js/routes.js:276 | `Onboarding` | COPY | `copy.js` |
| js/routes.js:276 | `Home` | COPY | `copy.js` |
| js/routes.js:276 | `Body` | COPY | `copy.js` |
| js/routes.js:276 | `Chat` | COPY | `copy.js` |
| js/routes.js:276 | `Memories` | COPY | `copy.js` |
| js/routes.js:276 | `Life events` | COPY | `copy.js` |
| js/routes.js:276 | `Me` | COPY | `copy.js` |
| js/safety_rules.js:7 | `I'm really glad you told me.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:8 | `You're not alone. I'm here with you.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:9 | `Are you safe right now?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:10 | `Yes` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:10 | `No` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:10 | `Not sure` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:11 | `If you might be in danger right now, call 999.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:12 | `Reaching someone you trust can help. A friend, family member or counsellor.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:13 | `Message a friend I trust` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:14 | `Edit it if you like, then send it yourself from your own messaging app.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:15 | `I'm okay to continue` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:22 | `No` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:26 | `Hi, I'm having a hard time right now. Could you check in with me when you can?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:33 | `Are you sure you want to delete everything? This can't be undone.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:34 | `This deletes:` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:35 | `Chats` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:35 | `Memories` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:35 | `Memorial` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:35 | `All data` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:36 | `No` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:37 | `Yes, delete` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:38 | `Demo accounts reset every night` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:42 | `Delete chat history` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:42 | `Delete your whole chat history? Your memories stay. This can't be undone.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:42 | `Chat history deleted` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:43 | `Delete all memories` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:43 | `Delete all your memories? Your chats stay. This can't be undone.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:43 | `All memories deleted` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:48 | `Self-care apps can feel like homework. BOBO makes caring for yourself feel like caring for a small life.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:49 | `BOBO is a virtual pet and an AI companion for everyday care, emotional check-ins and little moments of connect` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:50 | `BOBO is an AI, not a doctor, therapist, medical device or emergency service, and not a substitute for professi` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:51 | `Built on Santai (Codebase, Knowledge Base, Workflow). Chat replies come from Qwen3-8B, and every message and r` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:52 | `Made by the BOBO team for Santai Hackathon #1. Qwen3 and Qwen3Guard are used under the Apache-2.0 licence.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:55 | `There is no password reset yet. Keep your password somewhere safe.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:56 | `The watch is simulated: there is no live watch sync.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:57 | `Watch data comes from a labelled demo data week (file import comes later).` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:58 | `BOBO speaks English only for now (a little Malay is understood).` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:59 | `When the AI is slow, off or out of credit, BOBO shows labelled backup replies.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/safety_rules.js:6 | `SAFETY_TEXT = {` | CONFIG | rules / server mirror: not moved, logged |
| js/safety_rules.js:32 | `DELETE_EVERYTHING = {` | CONFIG | rules / server mirror: not moved, logged |
| js/safety_rules.js:41 | `DELETE_PART = {` | CONFIG | rules / server mirror: not moved, logged |
| js/safety_rules.js:47 | `ABOUT = {` | CONFIG | rules / server mirror: not moved, logged |
| js/store.js:162 | `Couldn't connect. Try again.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/store.js:178 | `Couldn't connect. Try again.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/store.js:199 | `Couldn't connect. Try again.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/store.js:213 | `Couldn't connect. Try again.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/store.js:17 | `QUEUE_MAX_AGE_MS = 72 * 3_600_000` | CONFIG | rules / server mirror: not moved, logged |
| js/tutorial_rules.js:6 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/tutorial_rules.js:6 | `demo` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/tutorial_rules.js:10 | `Hi! I'm a practice BOBO. Let me show you how caring for yourself keeps me well.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/tutorial_rules.js:11 | `A reminder appears: “🍙 Have you eaten yet?” Tap Done to log a meal and watch my HP refill.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/tutorial_rules.js:12 | `This part shows what happens if BOBO isn't cared for. Skip anytime.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/tutorial_rules.js:13 | `A few quiet days with nothing logged: HP goes 100 → 60 → 20. BOBO looks sleepy, and the app shows a gentle war` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/tutorial_rules.js:14 | `At 0 HP, BOBO faints. There are 3 revives: tap Revive, then do one care action within 24 hours.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/tutorial_rules.js:15 | `Revive used, 2 left. One care action wakes BOBO: log a glass of water.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/tutorial_rules.js:20 | `If no care comes in time, BOBO passes away and gets a tomb in the Memorial, where friends can leave flowers 🌸` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/tutorial_rules.js:6 | `TUTORIAL_PET = { name: "BOBO", label: "demo" }` | CONFIG | rules / server mirror: not moved, logged |
| js/tutorial_rules.js:27 | `START_HP = 70` | CONFIG | rules / server mirror: not moved, logged |
| js/views/about.js:9 | `Why BOBO` | COPY | `copy.js` |
| js/views/about.js:10 | `What BOBO is` | COPY | `copy.js` |
| js/views/about.js:11 | `What BOBO is not` | COPY | `copy.js` |
| js/views/about.js:12 | `What it uses` | COPY | `copy.js` |
| js/views/about.js:13 | `Known limits` | COPY | `copy.js` |
| js/views/about.js:14 | `Credits` | COPY | `copy.js` |
| js/views/auth.js:49 | ` <form class="form" novalidate> <div class="field"> <label for="username">Username</label> <input id="username` | COPY | `copy.js` |
| js/views/auth.js:81 | ` <div class="segmented" role="group" aria-label="Sign up or sign in"> <button type="button" data-mode="signup"` | COPY | `copy.js` |
| js/views/auth.js:145 | `Retry` | COPY | `copy.js` |
| js/views/auth.js:160 | `Creating account…` | COPY | `copy.js` |
| js/views/auth.js:160 | `Signing in…` | COPY | `copy.js` |
| js/views/auth.js:178 | `Sign in` | COPY | `copy.js` |
| js/views/auth_rules.js:10 | `Username must be 3–20 lowercase letters, numbers or underscores.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/auth_rules.js:11 | `That username is taken. Try another.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/auth_rules.js:12 | `Enter a valid email address.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/auth_rules.js:13 | `This email already has an account. Sign in instead?` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/auth_rules.js:14 | `Use at least ${} characters.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/auth_rules.js:15 | `BOBO is for people aged 18 and over.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/auth_rules.js:16 | `Fill in every field and tick both boxes to create your account.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/auth_rules.js:17 | `Enter your username and password to sign in.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/auth_rules.js:18 | `Couldn't connect. Try again.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/auth_rules.js:7 | `PASSWORD_MIN = 8` | CONFIG | rules / server mirror: not moved, logged |
| js/views/auth_rules.js:9 | `MESSAGES = {` | CONFIG | rules / server mirror: not moved, logged |
| js/views/body.js:60 | `Stress timeline ` | COPY | `copy.js` |
| js/views/body.js:62 | `Squares: relaxed, steady, busy, high, or empty for no reading. Shaded = sleep. Dot = your check-in.` | COPY | `copy.js` |
| js/views/body.js:64 | `15 minutes earlier` | COPY | `copy.js` |
| js/views/body.js:65 | `Time of day` | COPY | `copy.js` |
| js/views/body.js:67 | `15 minutes later` | COPY | `copy.js` |
| js/views/body.js:90 | `HRV by day (ms)` | COPY | `copy.js` |
| js/views/body.js:91 | `No reading` | COPY | `copy.js` |
| js/views/body.js:98 | `Today ` | COPY | `copy.js` |
| js/views/body.js:104 | `Load demo week` | COPY | `copy.js` |
| js/views/body.js:113 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/body.js:130 | `Retry` | COPY | `copy.js` |
| js/views/card.js:40 | `/img/qr.png` | ASSET | `assets.js` |
| js/views/card.js:63 | `QR` | COPY | `copy.js` |
| js/views/card.js:65 | `placeholder` | COPY | `copy.js` |
| js/views/card.js:119 | `FORMATS = { story: { w: 1080, h: 1920, label: "9:16" }, square: { w: 1080, h: 1080, label: "1:1" } }` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/card.js:135 | `SIZES = { title: [700, 76, "--font-heading"], big: [700, 52, "--font-body"], body: [400, 40, "--font-body"], s` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/card.js:206 | `setTimeout(() => URL.revokeObjectURL(a.href), 1000);` | CONFIG | `config.js` |
| js/views/care_circle.js:8 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/care_circle.js:14 | `/assets/friends_v8/island` | ASSET | `assets.js` |
| js/views/care_circle.js:16 | `${}/island_page_a.png` | ASSET | `assets.js` |
| js/views/care_circle.js:17 | `${}/island_page_b.png` | ASSET | `assets.js` |
| js/views/care_circle.js:19 | `Tap to open · only this message is shared` | COPY | `copy.js` |
| js/views/care_circle.js:20 | `Friends see only your BOBO, its name and your mood weather.` | COPY | `copy.js` |
| js/views/care_circle.js:43 | `Empty garden` | COPY | `copy.js` |
| js/views/care_circle.js:46 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/views/care_circle.js:54 | `Your Care Circle island. Swipe for more gardens` | COPY | `copy.js` |
| js/views/care_circle.js:54 | `Your Care Circle island` | COPY | `copy.js` |
| js/views/care_circle.js:55 | `Swipe for more gardens` | COPY | `copy.js` |
| js/views/care_circle.js:88 | `Add friend` | COPY | `copy.js` |
| js/views/care_circle.js:89 | `Already in your Care Circle` | COPY | `copy.js` |
| js/views/care_circle.js:89 | `Request sent` | COPY | `copy.js` |
| js/views/care_circle.js:89 | `They asked you: accept below` | COPY | `copy.js` |
| js/views/care_circle.js:108 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/views/care_circle.js:112 | `Shared: mood weather` | COPY | `copy.js` |
| js/views/care_circle.js:115 | `Hug` | COPY | `copy.js` |
| js/views/care_circle.js:116 | `Want to talk?` | COPY | `copy.js` |
| js/views/care_circle.js:117 | `Visit Memorial ›` | COPY | `copy.js` |
| js/views/care_circle.js:128 | ` wants to join your Care Circle` | COPY | `copy.js` |
| js/views/care_circle.js:130 | `Added to your Care Circle` | COPY | `copy.js` |
| js/views/care_circle.js:130 | `Accept` | COPY | `copy.js` |
| js/views/care_circle.js:131 | `Decline` | COPY | `copy.js` |
| js/views/care_circle.js:144 | `Requests` | COPY | `copy.js` |
| js/views/care_circle.js:148 | `Friends (${} of ${})` | COPY | `copy.js` |
| js/views/care_circle.js:151 | `Waiting for: ${}` | COPY | `copy.js` |
| js/views/care_circle.js:154 | `Retry` | COPY | `copy.js` |
| js/views/care_circle.js:165 | `Search` | COPY | `copy.js` |
| js/views/care_circle.js:178 | `Care Circle` | COPY | `copy.js` |
| js/views/care_circle.js:196 | `Send hug` | COPY | `copy.js` |
| js/views/care_circle.js:197 | `OK` | COPY | `copy.js` |
| js/views/care_circle.js:234 | `Friends` | COPY | `copy.js` |
| js/views/chat.js:45 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/views/chat.js:68 | `Messages` | COPY | `copy.js` |
| js/views/chat.js:89 | `Retry` | COPY | `copy.js` |
| js/views/chat.js:96 | `Quick replies` | COPY | `copy.js` |
| js/views/chat.js:121 | `Send` | COPY | `copy.js` |
| js/views/chat.js:124 | `Message BOBO` | COPY | `copy.js` |
| js/views/chat.js:202 | `${} is typing…` | COPY | `copy.js` |
| js/views/chat.js:218 | `Back to chat` | COPY | `copy.js` |
| js/views/chat.js:62 | `faceTimer = e == null ? null : setTimeout(step, 250);` | CONFIG | `config.js` |
| js/views/colours.js:18 | `Loading…` | COPY | `copy.js` |
| js/views/colours.js:20 | `Couldn't load your colours.` | COPY | `copy.js` |
| js/views/colours.js:21 | `Try again` | COPY | `copy.js` |
| js/views/colours.js:36 | `Saving…` | COPY | `copy.js` |
| js/views/colours.js:39 | `Saved` | COPY | `copy.js` |
| js/views/colours.js:43 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/colours.js:57 | `Colours` | COPY | `copy.js` |
| js/views/colours.js:58 | `New colours unlock as BOBO grows.` | COPY | `copy.js` |
| js/views/colours.js:60 | `Accessories` | COPY | `copy.js` |
| js/views/colours.js:63 | `No accessories yet.` | COPY | `copy.js` |
| js/views/crisis.js:17 | `Help lines in Malaysia` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/crisis.js:31 | `Copy message` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/crisis.js:35 | `Copied. Paste it into your messaging app.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/crisis.js:38 | `Select the text and copy it.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/crisis.js:42 | `Your message` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/crisis.js:49 | `Send with…` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/crisis.js:60 | `No` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/crisis.js:84 | `BOBO is an AI, not a therapist or an emergency service.` | COPY | locked rules file: re-exported by `copy.js` (kept) |
| js/views/demo_panel.js:26 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/demo_panel.js:42 | `Watch stress set to ${} (demo)` | COPY | `copy.js` |
| js/views/demo_panel.js:63 | `Watch stress score (demo)` | COPY | `copy.js` |
| js/views/demo_panel.js:77 | `Moved ${} ${} ahead (demo). ${}` | COPY | `copy.js` |
| js/views/demo_panel.js:91 | `Fast-forward BOBO's clock` | COPY | `copy.js` |
| js/views/demo_panel.js:98 | `Demo Controls ` | COPY | `copy.js` |
| js/views/demo_panel.js:98 | `demo` | COPY | `copy.js` |
| js/views/demo_panel.js:99 | `For the presentation. Changes here are demo data and reset every night.` | COPY | `copy.js` |
| js/views/demo_panel.js:11 | `SLIDER_WAIT_MS = 150` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/faint.js:9 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/faint.js:17 | `Loading…` | COPY | `copy.js` |
| js/views/faint.js:18 | `Home` | COPY | `copy.js` |
| js/views/faint.js:21 | `${} is awake.` | COPY | `copy.js` |
| js/views/faint.js:21 | `There's no BOBO here right now.` | COPY | `copy.js` |
| js/views/faint.js:21 | `Home` | COPY | `copy.js` |
| js/views/faint.js:50 | `No revives left` | COPY | `copy.js` |
| js/views/faint.js:50 | `Revive ${} (uses 1 of ${})` | DATA | backend rule (not moved as a value) → `copy.js` wording |
| js/views/faint.js:71 | `Rest for` | COPY | `copy.js` |
| js/views/faint.js:80 | `Turn on rest mode` | COPY | `copy.js` |
| js/views/home.js:35 | `Eat a meal` | COPY | `copy.js` |
| js/views/home.js:36 | `Drink water` | COPY | `copy.js` |
| js/views/home.js:37 | `Take a rest` | COPY | `copy.js` |
| js/views/home.js:41 | `Revive` | COPY | `copy.js` |
| js/views/home.js:41 | `Log something` | COPY | `copy.js` |
| js/views/home.js:41 | `Log something` | COPY | `copy.js` |
| js/views/home.js:41 | `Open` | COPY | `copy.js` |
| js/views/home.js:41 | `Check in` | COPY | `copy.js` |
| js/views/home.js:116 | `It's quiet hours. BOBO will see you in the morning 🌙` | COPY | `copy.js` |
| js/views/home.js:116 | `Loading…` | COPY | `copy.js` |
| js/views/home.js:124 | `${} has passed away.` | COPY | `copy.js` |
| js/views/home.js:125 | `Go to Memorial` | COPY | `copy.js` |
| js/views/home.js:139 | `Loading BOBO…` | COPY | `copy.js` |
| js/views/home.js:146 | `Try again` | COPY | `copy.js` |
| js/views/home.js:163 | `Growth level ${}, ${}` | COPY | `copy.js` |
| js/views/home.js:175 | `HP ${}%. ${}. Opens how HP works` | COPY | `copy.js` |
| js/views/home.js:186 | `Reminders, ${} waiting` | COPY | `copy.js` |
| js/views/home.js:186 | `Reminders` | COPY | `copy.js` |
| js/views/home.js:193 | `Watch (simulated)` | COPY | `copy.js` |
| js/views/home.js:204 | `Care Circle, ${} new` | COPY | `copy.js` |
| js/views/home.js:204 | `Care Circle` | COPY | `copy.js` |
| js/views/home.js:213 | `How HP works` | COPY | `copy.js` |
| js/views/home.js:215 | `Close` | COPY | `copy.js` |
| js/views/home.js:234 | `/img/room/${}.png` | ASSET | `assets.js` |
| js/views/home.js:253 | `/img/room/f_base.png` | ASSET | `assets.js` |
| js/views/home.js:260 | `watch score · demo` | DATA | no field in `/api/me` (quest HP, reading source) → approved copy, logged |
| js/views/home.js:261 | `No watch data` | COPY | `copy.js` |
| js/views/home.js:261 | `add or load demo` | COPY | `copy.js` |
| js/views/home.js:268 | `🔒 Take a rest` | COPY | `copy.js` |
| js/views/home.js:272 | `🔒 Eat a meal` | COPY | `copy.js` |
| js/views/home.js:299 | `Tap ${}` | COPY | `copy.js` |
| js/views/home.js:310 | `Window: weather report` | COPY | `copy.js` |
| js/views/home.js:311 | `Lamp: lights ${}` | COPY | `copy.js` |
| js/views/home.js:315 | `Food bowl: log a meal` | COPY | `copy.js` |
| js/views/home.js:316 | `Water cup: log water` | COPY | `copy.js` |
| js/views/home.js:318 | `Bed: take a rest` | COPY | `copy.js` |
| js/views/home.js:319 | `Locked: cozy bedroom` | COPY | `copy.js` |
| js/views/home.js:319 | `🔒 Cozy bedroom: finish “Take a rest” to unlock it` | COPY | `copy.js` |
| js/views/home.js:321 | `Picnic blanket` | COPY | `copy.js` |
| js/views/home.js:321 | `Picnic spot! My favourite place ♡` | COPY | `copy.js` |
| js/views/home.js:322 | `Locked: picnic blanket` | COPY | `copy.js` |
| js/views/home.js:322 | `🔒 Picnic blanket: finish “Eat a meal” to unlock it` | COPY | `copy.js` |
| js/views/home.js:334 | `Meal logged` | COPY | `copy.js` |
| js/views/home.js:334 | `Water logged` | COPY | `copy.js` |
| js/views/home.js:334 | `Rest logged` | COPY | `copy.js` |
| js/views/home.js:339 | `Saved. It will sync when you're back online.` | COPY | `copy.js` |
| js/views/home.js:387 | `Rest mode · ${} ${} left` | COPY | `copy.js` |
| js/views/home.js:389 | `BOBO is staying close to you` | COPY | `copy.js` |
| js/views/home.js:397 | `Done` | COPY | `copy.js` |
| js/views/home.js:397 | `Later` | COPY | `copy.js` |
| js/views/home.js:401 | `or drag the ${} to ${}` | COPY | `copy.js` |
| js/views/home.js:408 | `Open` | COPY | `copy.js` |
| js/views/home.js:417 | `Not today` | COPY | `copy.js` |
| js/views/home.js:439 | `Today's tiny things` | COPY | `copy.js` |
| js/views/home.js:445 | `Today's quests will appear here.` | COPY | `copy.js` |
| js/views/home.js:447 | `Check in` | COPY | `copy.js` |
| js/views/home.js:448 | `Log` | COPY | `copy.js` |
| js/views/home.js:451 | `Weather report` | COPY | `copy.js` |
| js/views/home.js:456 | `demo` | COPY | `copy.js` |
| js/views/home.js:456 | ` Demo values reset every night.` | COPY | `copy.js` |
| js/views/home.js:462 | `Done` | COPY | `copy.js` |
| js/views/home.js:462 | `Skipped` | COPY | `copy.js` |
| js/views/home.js:469 | `Skip ${} for today` | COPY | `copy.js` |
| js/views/home.js:474 | `Skip` | COPY | `copy.js` |
| js/views/home.js:486 | `No watch data` | COPY | `copy.js` |
| js/views/home.js:486 | `Load demo week` | COPY | `copy.js` |
| js/views/home.js:491 | `Loading the demo week…` | COPY | `copy.js` |
| js/views/home.js:494 | `Demo week loaded` | COPY | `copy.js` |
| js/views/home.js:496 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/home.js:16 | `PX = 3` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/home.js:17 | `CX = 12` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/home.js:18 | `BASE_W = 144` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/home.js:19 | `ROOM_H = 102` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/home.js:20 | `SZ = {` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/home.js:28 | `PET_SIZE = 150` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/home.js:31 | `SKY = { none: "none", busy: "busy", high: "high" }` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/home.js:34 | `NOTE = {` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/home.js:41 | `BANNER_ACTION = { fainted: "Revive", hp20: "Log something", hp40: "Log something", nudge: "Open", daily: "Chec` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/home.js:334 | `LOGGED = { meal: "Meal logged", water: "Water logged", rest: "Rest logged" }` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/log.js:20 | `Saved` | COPY | `copy.js` |
| js/views/log.js:32 | `What did you do? One tap saves it.` | COPY | `copy.js` |
| js/views/log.js:33 | `This one completes your quest.` | COPY | `copy.js` |
| js/views/me.js:7 | `No` | COPY | `copy.js` |
| js/views/me.js:27 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/me.js:47 | `, new colour` | COPY | `copy.js` |
| js/views/me.js:55 | `Yes, delete` | COPY | `copy.js` |
| js/views/me.js:67 | `Delete everything` | COPY | `copy.js` |
| js/views/me.js:73 | `Delete everything` | COPY | `copy.js` |
| js/views/me.js:87 | `Delete everything` | COPY | `copy.js` |
| js/views/me.js:90 | `Your account` | COPY | `copy.js` |
| js/views/me.js:92 | `Signed in as ` | COPY | `copy.js` |
| js/views/me.js:94 | `Settings` | COPY | `copy.js` |
| js/views/me.js:95 | `Settings` | COPY | `copy.js` |
| js/views/me.js:97 | `Reminders, quiet hours, memory mode, music, sound and motion` | COPY | `copy.js` |
| js/views/me.js:98 | `Colours & accessories` | COPY | `copy.js` |
| js/views/me.js:99 | `Rest mode` | COPY | `copy.js` |
| js/views/me.js:100 | `Care Circle` | COPY | `copy.js` |
| js/views/me.js:101 | `Onboarding tutorial` | COPY | `copy.js` |
| js/views/me.js:102 | `About BOBO` | COPY | `copy.js` |
| js/views/me.js:103 | `Demo Controls` | COPY | `copy.js` |
| js/views/me.js:107 | `Your data` | COPY | `copy.js` |
| js/views/memorial.js:11 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/memorial.js:18 | `Loading…` | COPY | `copy.js` |
| js/views/memorial.js:21 | `Home` | COPY | `copy.js` |
| js/views/memorial.js:33 | `Visit Memorial` | COPY | `copy.js` |
| js/views/memorial.js:65 | `Visiting @${}'s Memorial` | COPY | `copy.js` |
| js/views/memorial.js:72 | `Retry` | COPY | `copy.js` |
| js/views/memorial.js:91 | `This tomb isn't here.` | COPY | `copy.js` |
| js/views/memorial.js:92 | `Memorial` | COPY | `copy.js` |
| js/views/memorial.js:92 | `Retry` | COPY | `copy.js` |
| js/views/memorial.js:99 | `Send flowers` | COPY | `copy.js` |
| js/views/memorial.js:115 | `Share memorial card` | COPY | `copy.js` |
| js/views/memorial.js:120 | `${}-memorial.png` | ASSET | `assets.js` |
| js/views/memorial.js:121 | `Shared` | COPY | `copy.js` |
| js/views/memorial.js:121 | `Card saved` | COPY | `copy.js` |
| js/views/memorial.js:123 | `Couldn't make the card.` | COPY | `copy.js` |
| js/views/memorial.js:130 | `Visiting @${}'s Memorial` | COPY | `copy.js` |
| js/views/memorial.js:136 | `Life story` | COPY | `copy.js` |
| js/views/memorial.js:138 | `Best memory: ${}` | COPY | `copy.js` |
| js/views/memorial.js:139 | `Room: ${}` | COPY | `copy.js` |
| js/views/memorial.js:140 | `Revives used: ${} of 3` | DATA | backend rule (not moved as a value) → `copy.js` wording |
| js/views/memories.js:11 | `You're offline. Try again when you're back.` | COPY | `copy.js` |
| js/views/memories.js:15 | `Cancel` | COPY | `copy.js` |
| js/views/memories.js:20 | `No mood` | COPY | `copy.js` |
| js/views/memories.js:46 | `Title` | COPY | `copy.js` |
| js/views/memories.js:47 | `What happened` | COPY | `copy.js` |
| js/views/memories.js:48 | `Mood (optional)` | COPY | `copy.js` |
| js/views/memories.js:87 | `See Memories` | COPY | `copy.js` |
| js/views/memories.js:93 | `Save` | COPY | `copy.js` |
| js/views/memories.js:111 | `Edit` | COPY | `copy.js` |
| js/views/memories.js:113 | `Not now` | COPY | `copy.js` |
| js/views/memories.js:122 | `Edit this memory` | COPY | `copy.js` |
| js/views/memories.js:123 | `Save` | COPY | `copy.js` |
| js/views/memories.js:137 | `Filter by mood or week` | COPY | `copy.js` |
| js/views/memories.js:145 | `This week` | COPY | `copy.js` |
| js/views/memories.js:187 | `Retry` | COPY | `copy.js` |
| js/views/memories.js:201 | `✨ Your Week with BOBO is ready ›` | COPY | `copy.js` |
| js/views/memories.js:208 | `Search memories` | COPY | `copy.js` |
| js/views/memories.js:212 | `Ask BOBO about your memories…` | COPY | `copy.js` |
| js/views/memories.js:213 | `Memorial ›` | COPY | `copy.js` |
| js/views/memories.js:234 | `Edit` | COPY | `copy.js` |
| js/views/memories.js:235 | `Delete` | COPY | `copy.js` |
| js/views/memories.js:244 | `Save` | COPY | `copy.js` |
| js/views/memories.js:249 | `Saved` | COPY | `copy.js` |
| js/views/memories.js:258 | `Keep it` | COPY | `copy.js` |
| js/views/memories.js:259 | `Delete` | COPY | `copy.js` |
| js/views/memories.js:273 | `Memory deleted` | COPY | `copy.js` |
| js/views/memories.js:296 | `Back to Memories` | COPY | `copy.js` |
| js/views/memories.js:296 | `Retry` | COPY | `copy.js` |
| js/views/mood.js:45 | `Note (optional)` | COPY | `copy.js` |
| js/views/mood.js:53 | `Save` | COPY | `copy.js` |
| js/views/mood.js:54 | `Pick how you feel to save.` | COPY | `copy.js` |
| js/views/mood.js:63 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/views/mood.js:69 | `How are you feeling?` | COPY | `copy.js` |
| js/views/mood.js:71 | `How strong is it?` | COPY | `copy.js` |
| js/views/mood.js:77 | `Tags (optional)` | COPY | `copy.js` |
| js/views/mood.js:79 | `Separate with commas, up to ${}.` | COPY | `copy.js` |
| js/views/mood.js:91 | `Saved` | COPY | `copy.js` |
| js/views/mood.js:10 | `NOTE_MAX = 500` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/mood.js:11 | `TAG_MAX = 5` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/mood.js:12 | `TAG_LEN = 30` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/pet_figure.js:12 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/views/preferences.js:14 | `Loading…` | COPY | `copy.js` |
| js/views/preferences.js:22 | `Try again` | COPY | `copy.js` |
| js/views/preferences.js:39 | `That value can't be saved. Please check it.` | COPY | `copy.js` |
| js/views/preferences.js:44 | `Saving…` | COPY | `copy.js` |
| js/views/preferences.js:47 | `Saved` | COPY | `copy.js` |
| js/views/preferences.js:52 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/preferences.js:62 | `Reminders` | COPY | `copy.js` |
| js/views/preferences.js:85 | `Quiet hours` | COPY | `copy.js` |
| js/views/preferences.js:86 | `No reminders, checks or warnings during these hours.` | COPY | `copy.js` |
| js/views/preferences.js:87 | `From` | COPY | `copy.js` |
| js/views/preferences.js:88 | `To` | COPY | `copy.js` |
| js/views/preferences.js:96 | `Memory mode` | COPY | `copy.js` |
| js/views/preferences.js:116 | `Soft background music` | COPY | `copy.js` |
| js/views/preferences.js:125 | `Sound effects (stork sounds)` | COPY | `copy.js` |
| js/views/preferences.js:125 | `Reduced motion (BOBO and the stork stay still)` | COPY | `copy.js` |
| js/views/preferences.js:128 | `Set things up the way you like. You can change these any time in Me.` | COPY | `copy.js` |
| js/views/preferences.js:128 | `Changes save as soon as you make them.` | COPY | `copy.js` |
| js/views/preferences.js:135 | `Enter BOBO's world` | COPY | `copy.js` |
| js/views/preferences.js:135 | `Done` | COPY | `copy.js` |
| js/views/reminder.js:34 | `Saved` | COPY | `copy.js` |
| js/views/reminder.js:62 | `Close` | COPY | `copy.js` |
| js/views/reminder.js:73 | `Saved. It will sync when you're back online.` | COPY | `copy.js` |
| js/views/reminder.js:73 | `Saved` | COPY | `copy.js` |
| js/views/reminder.js:78 | `Remind me in` | COPY | `copy.js` |
| js/views/reminder.js:108 | `Loading…` | COPY | `copy.js` |
| js/views/reminder.js:111 | `Couldn't load reminders.` | COPY | `copy.js` |
| js/views/reminder.js:112 | `Retry` | COPY | `copy.js` |
| js/views/reminder.js:118 | `Back to Home` | COPY | `copy.js` |
| js/views/replay.js:25 | `Log something` | COPY | `copy.js` |
| js/views/replay.js:33 | `Try again` | COPY | `copy.js` |
| js/views/replay.js:59 | `Previous slide` | COPY | `copy.js` |
| js/views/replay.js:60 | `Next slide` | COPY | `copy.js` |
| js/views/replay.js:70 | `The pet is the hero. Your stats come next.` | COPY | `copy.js` |
| js/views/replay.js:72 | `Show on the card` | COPY | `copy.js` |
| js/views/replay.js:93 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/replay.js:99 | `Card format` | COPY | `copy.js` |
| js/views/replay.js:105 | `my-bobo-week-${}-${}.png` | ASSET | `assets.js` |
| js/views/replay.js:121 | `Share` | COPY | `copy.js` |
| js/views/replay.js:123 | `Download` | COPY | `copy.js` |
| js/views/rest_mode.js:19 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/rest_mode.js:26 | `Loading…` | COPY | `copy.js` |
| js/views/rest_mode.js:27 | `For exams, travel or a busy week: BOBO rests with you and HP doesn't drop. Once a month, for 1 to 3 days.` | DATA | backend rule (not moved as a value) → `copy.js` wording |
| js/views/rest_mode.js:30 | `Rest mode is on until ${}.` | COPY | `copy.js` |
| js/views/rest_mode.js:31 | `Rest mode ended` | COPY | `copy.js` |
| js/views/rest_mode.js:31 | `End rest mode` | COPY | `copy.js` |
| js/views/rest_mode.js:36 | `Rest mode was used this month. It will be ready again next month.` | COPY | `copy.js` |
| js/views/rest_mode.js:41 | `Start rest mode` | COPY | `copy.js` |
| js/views/rest_mode.js:43 | `How long?` | COPY | `copy.js` |
| js/views/rest_mode.js:44 | `Available this month: 1 rest of up to 3 days.` | DATA | backend rule (not moved as a value) → `copy.js` wording |
| js/views/rest_mode.js:51 | `Rest mode is on for ${} ${}` | COPY | `copy.js` |
| js/views/stork.js:14 | `Colour` | COPY | `copy.js` |
| js/views/stork.js:16 | `Ginger-cream (selected)` | COPY | `copy.js` |
| js/views/stork.js:20 | `Colour ${}, locked` | COPY | `copy.js` |
| js/views/stork.js:30 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/views/stork.js:33 | `Next` | COPY | `copy.js` |
| js/views/stork.js:43 | `Saving…` | COPY | `copy.js` |
| js/views/stork.js:43 | `Next` | COPY | `copy.js` |
| js/views/stork.js:68 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/stork.js:77 | `Name your BOBO` | COPY | `copy.js` |
| js/views/stork.js:79 | `Leave it as BOBO, or pick any name up to 20 characters.` | COPY | `copy.js` |
| js/views/stork.js:100 | `Your life grows a little life.` | COPY | `copy.js` |
| js/views/stork.js:101 | `Meet Your BOBO` | COPY | `copy.js` |
| js/views/stork.js:115 | `In a magical kingdom in the sky, storks deliver newborn BOBOs.` | COPY | `copy.js` |
| js/views/stork.js:116 | `Today, one is on its way to you.` | COPY | `copy.js` |
| js/views/stork.js:118 | `Skip` | COPY | `copy.js` |
| js/views/stork.js:9 | `DELIVERY_MS = 1500` | CONFIG | `config.js` (sprite sizes: `assets.js`) |
| js/views/stress_check.js:25 | `BOBO` | DATA | the pet's own name from `/api/me` / `/api/friends`; product name only when there is no pet |
| js/views/stress_check.js:40 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/stress_check.js:60 | `Stop` | COPY | `copy.js` |
| js/views/stress_check.js:67 | `Breathe in` | COPY | `copy.js` |
| js/views/stress_check.js:68 | `Done` | COPY | `copy.js` |
| js/views/stress_check.js:80 | `How do you feel?` | COPY | `copy.js` |
| js/views/stress_check.js:75 | `timer = setInterval(tick, 250);` | CONFIG | `config.js` |
| js/views/tutorial.js:25 | `Practice BOBO's HP` | DATA | no field in `/api/me` (quest HP, reading source) → approved copy, logged |
| js/views/tutorial.js:31 | `A tomb with flowers` | COPY | `copy.js` |
| js/views/tutorial.js:38 | `Next` | COPY | `copy.js` |
| js/views/tutorial.js:42 | `Meal logged. HP refilled and BOBO is celebrating!` | COPY | `copy.js` |
| js/views/tutorial.js:42 | `Continue` | COPY | `copy.js` |
| js/views/tutorial.js:43 | `Done` | COPY | `copy.js` |
| js/views/tutorial.js:45 | `Continue` | COPY | `copy.js` |
| js/views/tutorial.js:48 | `Three quiet days` | COPY | `copy.js` |
| js/views/tutorial.js:49 | ` · gentle warning` | COPY | `copy.js` |
| js/views/tutorial.js:49 | `Day ${}: ${}%${}` | COPY | `copy.js` |
| js/views/tutorial.js:53 | `Revive` | COPY | `copy.js` |
| js/views/tutorial.js:56 | `BOBO woke up with 60 HP!` | COPY | `copy.js` |
| js/views/tutorial.js:57 | `Log water` | COPY | `copy.js` |
| js/views/tutorial.js:59 | `Back to BOBO` | COPY | `copy.js` |
| js/views/tutorial.js:59 | `Create my account` | COPY | `copy.js` |
| js/views/tutorial.js:67 | `Part 1 of 2` | COPY | `copy.js` |
| js/views/tutorial.js:67 | `Part 2 of 2` | COPY | `copy.js` |
| js/views/tutorial.js:78 | `Skip anytime` | COPY | `copy.js` |
| js/views/watch.js:17 | `Done` | COPY | `copy.js` |
| js/views/watch.js:24 | `Watch ` | COPY | `copy.js` |
| js/views/watch.js:24 | `simulated` | COPY | `copy.js` |
| js/views/watch.js:28 | `Reminder` | COPY | `copy.js` |
| js/views/watch.js:31 | `Done` | COPY | `copy.js` |
| js/views/watch.js:32 | `Later` | COPY | `copy.js` |
| js/views/watch.js:37 | `Friend nudges` | COPY | `copy.js` |
| js/views/watch.js:45 | `Hug sent 🤗` | COPY | `copy.js` |
| js/views/watch.js:48 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/watch.js:50 | `Send hug` | COPY | `copy.js` |
| js/views/watch.js:55 | `Watch ` | COPY | `copy.js` |
| js/views/watch.js:60 | `No reminders` | COPY | `copy.js` |
| js/views/welcome.js:7 | `In a distant, magical kingdom in the sky, storks deliver newborn BOBOs to the people waiting for them. One is ` | COPY | `copy.js` |
| js/views/welcome.js:14 | `BOBO is an AI, not a therapist. ` | COPY | `copy.js` |
| js/views/welcome.js:15 | `It's a wellness companion, not a doctor or an emergency service. For people aged 18 and over.` | COPY | `copy.js` |
| js/views/welcome.js:18 | `Your life grows a little life.` | COPY | `copy.js` |
| js/views/welcome.js:20 | `BOBO is a little hamster that feels your day. Look after yourself, and BOBO grows with you.` | COPY | `copy.js` |
| js/views/welcome.js:23 | `Start` | COPY | `copy.js` |
| js/views/welcome.js:24 | `Load Demo Experience` | COPY | `copy.js` |
| js/views/welcome.js:27 | `Already have an account? ` | COPY | `copy.js` |
| js/views/welcome.js:28 | `Sign in` | COPY | `copy.js` |
| js/views/welcome.js:41 | `Opening the demo…` | COPY | `copy.js` |
| js/views/welcome.js:47 | `Couldn't connect. Try again.` | COPY | `copy.js` |
| js/views/welcome.js:55 | `Enter as Aina` | DATA | demo account list (no API) → `copy.js`, logged |
| js/views/welcome.js:55 | `Enter as Jason` | DATA | demo account list (no API) → `copy.js`, logged |
| js/views/welcome.js:63 | `Load Demo Experience ` | COPY | `copy.js` |
| js/views/welcome.js:63 | `demo` | COPY | `copy.js` |
| js/views/welcome.js:64 | `Close` | COPY | `copy.js` |
| js/views/welcome.js:66 | `Try BOBO without signing up. Aina and Jason are ready-made demo friends with a week of demo data. Demo data re` | DATA | demo account list (no API) → `copy.js`, logged |
| js/views/welcome.js:67 | `To try friends, open a second browser window and enter as the other person.` | COPY | `copy.js` |
| index.html:6 | `BOBO — a virtual pet that grows with your self-care.` | COPY | static shell (works before and without JavaScript): kept |
| index.html:7 | `BOBO` | COPY | static shell (works before and without JavaScript): kept |
| index.html:18 | `Back` | COPY | static shell (works before and without JavaScript): kept |
| index.html:21 | `BOBO` | COPY | static shell (works before and without JavaScript): kept |
| index.html:22 | `demo` | COPY | static shell (works before and without JavaScript): kept |
| index.html:24 | `Music on` | COPY | static shell (works before and without JavaScript): kept |
| index.html:26 | `Need help` | COPY | static shell (works before and without JavaScript): kept |
| index.html:31 | `Main` | COPY | static shell (works before and without JavaScript): kept |
| index.html:34 | `Home` | COPY | static shell (works before and without JavaScript): kept |
| index.html:38 | `Body` | COPY | static shell (works before and without JavaScript): kept |
| index.html:42 | `Chat` | COPY | static shell (works before and without JavaScript): kept |
| index.html:46 | `Memories` | COPY | static shell (works before and without JavaScript): kept |
| index.html:59 | `BOBO needs JavaScript turned on to run.` | COPY | static shell (works before and without JavaScript): kept |
| css/app.css:2888 | `/assets/friends_v8/garden/memorial_garden.png` | ASSET | `tokens.css` variable (CSS can't read `assets.js`), listed in `assets.js` |
| css/app.css:22 | `--tabbar-h 76px` | STYLE | one-off layout value: kept |
| css/app.css:21 | `--topbar-h 56px` | STYLE | one-off layout value: kept |
| css/app.css:14 | `--wallpaper 1.6px` | STYLE | one-off layout value: kept |
| css/app.css:14 | `--wallpaper 1.7px` | STYLE | one-off layout value: kept |
| css/app.css:14, 14 | `--wallpaper 18px` | STYLE | `tokens.css` (repeated) |
| css/app.css:754 | `animation 0.5s` | STYLE | one-off layout value: kept |
| css/app.css:757, 988 | `animation 0.6s` | STYLE | `tokens.css` (repeated) |
| css/app.css:594 | `animation 0.8s` | STYLE | one-off layout value: kept |
| css/app.css:2100 | `animation 1.4s` | STYLE | one-off layout value: kept |
| css/app.css:751 | `animation 3s` | STYLE | one-off layout value: kept |
| css/app.css:605 | `animation-duration 2.4s` | STYLE | one-off layout value: kept |
| css/app.css:942, 942 | `background 12px` | STYLE | `tokens.css` (repeated) |
| css/app.css:987, 987 | `background 7px` | STYLE | `tokens.css` (repeated) |
| css/app.css:987 | `background 8px` | STYLE | one-off layout value: kept |
| css/app.css:275, 837, 962, 1186 | `border 1.5px` | STYLE | `tokens.css` (repeated) |
| css/app.css:97 | `border 10px` | STYLE | one-off layout value: kept |
| css/app.css:442, 640, 1353, 1411, 1447, 1464 … (22×) | `border 1px` | STYLE | `tokens.css` (repeated) |
| css/app.css:507, 535, 813, 870, 885, 910 … (21×) | `border 2px` | STYLE | `tokens.css` (repeated) |
| css/app.css:591, 1088, 2403 | `border 3px` | STYLE | `tokens.css` (repeated) |
| css/app.css:735 | `border 6px` | STYLE | one-off layout value: kept |
| css/app.css:1563 | `border-bottom 1px` | STYLE | one-off layout value: kept |
| css/app.css:941 | `border-bottom 2px` | STYLE | one-off layout value: kept |
| css/app.css:1101, 1708 | `border-left 3px` | STYLE | `tokens.css` (repeated) |
| css/app.css:558, 926, 2510 | `border-radius 10px` | STYLE | `tokens.css` (repeated) |
| css/app.css:469, 1089 | `border-radius 14px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1354, 1622 | `border-radius 22px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1790, 1801 | `border-radius 28px` | STYLE | `tokens.css` (repeated) |
| css/app.css:98 | `border-radius 46px` | STYLE | one-off layout value: kept |
| css/app.css:838, 1211 | `border-radius 4px` | STYLE | `tokens.css` (repeated) |
| css/app.css:826, 886 | `border-radius 5px` | STYLE | `tokens.css` (repeated) |
| css/app.css:305, 963, 974, 1111 | `border-radius 6px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1032, 1187, 2498, 2795 | `border-radius 8px` | STYLE | `tokens.css` (repeated) |
| css/app.css:2593, 2716 | `border-radius 999px` | STYLE | `tokens.css` (repeated) |
| css/app.css:477 | `border-radius 9px` | STYLE | one-off layout value: kept |
| css/app.css:360 | `border-right 2px` | STYLE | one-off layout value: kept |
| css/app.css:339, 359, 940 | `border-top 2px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1100 | `border-top 3px` | STYLE | one-off layout value: kept |
| css/app.css:1357, 1416, 2784 | `border-width 2px` | STYLE | `tokens.css` (repeated) |
| css/app.css:99 | `box-shadow -24px` | STYLE | one-off layout value: kept |
| css/app.css:1792 | `box-shadow 24px` | STYLE | one-off layout value: kept |
| css/app.css:1213 | `box-shadow 2px` | STYLE | one-off layout value: kept |
| css/app.css:99 | `box-shadow 30px` | STYLE | one-off layout value: kept |
| css/app.css:2363, 2856 | `box-shadow 3px` | STYLE | `tokens.css` (repeated) |
| css/app.css:99 | `box-shadow 60px` | STYLE | one-off layout value: kept |
| css/app.css:1792 | `box-shadow 8px` | STYLE | one-off layout value: kept |
| css/app.css:829, 929, 965 | `font 11px` | STYLE | `tokens.css` (repeated) |
| css/app.css:976, 1253 | `font 12px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1114 | `font 13px` | STYLE | one-off layout value: kept |
| css/app.css:874, 1286 | `font 14px` | STYLE | `tokens.css` (repeated) |
| css/app.css:929 | `font 15px` | STYLE | one-off layout value: kept |
| css/app.css:820 | `font 17px` | STYLE | one-off layout value: kept |
| css/app.css:243 | `font-size 11.5px` | STYLE | one-off layout value: kept |
| css/app.css:983, 1860, 1937, 2512, 2541 | `font-size 11px` | STYLE | `tokens.css` (repeated) |
| css/app.css:309, 2677, 2769 | `font-size 12.5px` | STYLE | `tokens.css` (repeated) |
| css/app.css:283, 321, 1158, 1234, 1293, 2422 … (10×) | `font-size 12px` | STYLE | `tokens.css` (repeated) |
| css/app.css:527, 623, 1126, 1190, 1606, 1903 … (8×) | `font-size 13px` | STYLE | `tokens.css` (repeated) |
| css/app.css:179, 457, 499, 561, 679, 1229 … (11×) | `font-size 14px` | STYLE | `tokens.css` (repeated) |
| css/app.css:538, 695, 1148, 1272, 2501, 2607 … (9×) | `font-size 15px` | STYLE | `tokens.css` (repeated) |
| css/app.css:25, 512, 1119, 1810, 2333 | `font-size 16px` | STYLE | `tokens.css` (repeated) |
| css/app.css:879, 2837 | `font-size 17px` | STYLE | `tokens.css` (repeated) |
| css/app.css:914, 1179, 1525, 1767, 1846, 1960 … (14×) | `font-size 18px` | STYLE | `tokens.css` (repeated) |
| css/app.css:119, 673, 1985, 2911 | `font-size 20px` | STYLE | `tokens.css` (repeated) |
| css/app.css:291, 629, 1917 | `font-size 22px` | STYLE | `tokens.css` (repeated) |
| css/app.css:2694 | `font-size 24px` | STYLE | one-off layout value: kept |
| css/app.css:2664 | `font-size 30px` | STYLE | one-off layout value: kept |
| css/app.css:2039, 2098 | `font-size 40px` | STYLE | `tokens.css` (repeated) |
| css/app.css:2174 | `font-size 64px` | STYLE | one-off layout value: kept |
| css/app.css:376, 2384, 2438, 2683 | `gap 10px` | STYLE | `tokens.css` (repeated) |
| css/app.css:346, 427, 533 | `gap 12px` | STYLE | `tokens.css` (repeated) |
| css/app.css:574 | `gap 14px` | STYLE | one-off layout value: kept |
| css/app.css:493 | `gap 16px` | STYLE | one-off layout value: kept |
| css/app.css:1223, 1866 | `gap 1px` | STYLE | `tokens.css` (repeated) |
| css/app.css:226, 239 | `gap 2px` | STYLE | `tokens.css` (repeated) |
| css/app.css:465 | `gap 4px` | STYLE | one-off layout value: kept |
| css/app.css:109, 170, 793, 809, 859, 866 … (10×) | `gap 6px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1200, 2604 | `gap 8px` | STYLE | `tokens.css` (repeated) |
| css/app.css:2020 | `grid-template-columns 140px` | STYLE | one-off layout value: kept |
| css/app.css:1907, 1907, 2122, 2122 | `grid-template-columns 44px` | STYLE | `tokens.css` (repeated) |
| css/app.css:186, 883 | `height 11px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1954 | `height 120px` | STYLE | one-off layout value: kept |
| css/app.css:2617 | `height 13px` | STYLE | one-off layout value: kept |
| css/app.css:1313, 2713 | `height 14px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1099 | `height 15px` | STYLE | one-off layout value: kept |
| css/app.css:2661 | `height 170px` | STYLE | one-off layout value: kept |
| css/app.css:722 | `height 176px` | STYLE | one-off layout value: kept |
| css/app.css:923 | `height 19px` | STYLE | one-off layout value: kept |
| css/app.css:705, 800 | `height 1px` | STYLE | `tokens.css` (repeated) |
| css/app.css:251, 546 | `height 20px` | STYLE | `tokens.css` (repeated) |
| css/app.css:157 | `height 24px` | STYLE | one-off layout value: kept |
| css/app.css:2402 | `height 26px` | STYLE | one-off layout value: kept |
| css/app.css:590 | `height 28px` | STYLE | one-off layout value: kept |
| css/app.css:1004 | `height 300px` | STYLE | one-off layout value: kept |
| css/app.css:1306 | `height 306px` | STYLE | one-off layout value: kept |
| css/app.css:131, 441, 811, 868, 908 | `height 44px` | STYLE | `tokens.css` (repeated) |
| css/app.css:726 | `height 56px` | STYLE | one-off layout value: kept |
| css/app.css:1895 | `height 6px` | STYLE | one-off layout value: kept |
| css/app.css:96 | `height 844px` | STYLE | one-off layout value: kept |
| css/app.css:358, 835, 2546 | `height 8px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1969 | `height 96px` | STYLE | one-off layout value: kept |
| css/app.css:1108 | `left 12px` | STYLE | one-off layout value: kept |
| css/app.css:1097 | `left 16px` | STYLE | one-off layout value: kept |
| css/app.css:900 | `letter-spacing -1px` | STYLE | one-off layout value: kept |
| css/app.css:2376 | `letter-spacing 0.5px` | STYLE | one-off layout value: kept |
| css/app.css:2804 | `letter-spacing 2px` | STYLE | one-off layout value: kept |
| css/app.css:2434 | `margin -16px` | STYLE | one-off layout value: kept |
| css/app.css:706 | `margin -1px` | STYLE | one-off layout value: kept |
| css/app.css:2371 | `margin -8px` | STYLE | one-off layout value: kept |
| css/app.css:228, 1164 | `margin 12px` | STYLE | `tokens.css` (repeated) |
| css/app.css:228, 300, 1086 | `margin 14px` | STYLE | `tokens.css` (repeated) |
| css/app.css:2586 | `margin 2px` | STYLE | one-off layout value: kept |
| css/app.css:1124, 2558 | `margin 4px` | STYLE | `tokens.css` (repeated) |
| css/app.css:281, 290, 525, 2586 | `margin 6px` | STYLE | `tokens.css` (repeated) |
| css/app.css:319, 1086, 1164 | `margin 8px` | STYLE | `tokens.css` (repeated) |
| css/app.css:428 | `margin-bottom 16px` | STYLE | one-off layout value: kept |
| css/app.css:466 | `margin-bottom 20px` | STYLE | one-off layout value: kept |
| css/app.css:498 | `margin-bottom 6px` | STYLE | one-off layout value: kept |
| css/app.css:1174 | `margin-bottom 8px` | STYLE | one-off layout value: kept |
| css/app.css:132 | `margin-left -10px` | STYLE | one-off layout value: kept |
| css/app.css:1896 | `margin-left -3px` | STYLE | one-off layout value: kept |
| css/app.css:2553 | `margin-right 6px` | STYLE | one-off layout value: kept |
| css/app.css:2493 | `margin-top -6px` | STYLE | one-off layout value: kept |
| css/app.css:1141, 1265 | `margin-top 10px` | STYLE | `tokens.css` (repeated) |
| css/app.css:566 | `margin-top 12px` | STYLE | one-off layout value: kept |
| css/app.css:315, 377 | `margin-top 24px` | STYLE | `tokens.css` (repeated) |
| css/app.css:2507 | `margin-top 3px` | STYLE | one-off layout value: kept |
| css/app.css:1156 | `margin-top 6px` | STYLE | one-off layout value: kept |
| css/app.css:1297 | `margin-top 8px` | STYLE | one-off layout value: kept |
| css/app.css:1462 | `max-height 32px` | STYLE | one-off layout value: kept |
| css/app.css:2170, 2668, 2675, 2685, 2692 | `max-width 320px` | STYLE | `tokens.css` (repeated) |
| css/app.css:833 | `max-width 70px` | STYLE | one-off layout value: kept |
| css/app.css:1209 | `min-height 112px` | STYLE | one-off layout value: kept |
| css/app.css:1435 | `min-height 24px` | STYLE | one-off layout value: kept |
| css/app.css:171, 475, 648, 1146, 1184, 1248 … (21×) | `min-height 44px` | STYLE | `tokens.css` (repeated) |
| css/app.css:240, 385, 505, 1270, 1280, 1727 … (7×) | `min-height 48px` | STYLE | `tokens.css` (repeated) |
| css/app.css:347, 1680 | `min-height 52px` | STYLE | `tokens.css` (repeated) |
| css/app.css:2228, 2385 | `min-height 56px` | STYLE | `tokens.css` (repeated) |
| css/app.css:227 | `min-height 64px` | STYLE | one-off layout value: kept |
| css/app.css:2221 | `min-height 88px` | STYLE | one-off layout value: kept |
| css/app.css:922 | `min-width 19px` | STYLE | one-off layout value: kept |
| css/app.css:1439 | `min-width 20px` | STYLE | one-off layout value: kept |
| css/app.css:834, 1434 | `min-width 24px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1247, 1350, 2239, 2303 | `min-width 44px` | STYLE | `tokens.css` (repeated) |
| css/app.css:2818 | `min-width 84px` | STYLE | one-off layout value: kept |
| css/app.css:1421, 1886 | `outline 2px` | STYLE | `tokens.css` (repeated) |
| css/app.css:61, 516, 1040, 1651, 2281, 2319 | `outline 3px` | STYLE | `tokens.css` (repeated) |
| css/app.css:369 | `outline-offset -2px` | STYLE | one-off layout value: kept |
| css/app.css:268 | `outline-offset -3px` | STYLE | one-off layout value: kept |
| css/app.css:1887 | `outline-offset 1px` | STYLE | one-off layout value: kept |
| css/app.css:62, 517, 1422, 1652, 2320 | `outline-offset 2px` | STYLE | `tokens.css` (repeated) |
| css/app.css:252, 557, 794, 794, 812, 860 … (12×) | `padding 10px` | STYLE | `tokens.css` (repeated) |
| css/app.css:111, 172, 534, 1087, 1147, 1271 … (7×) | `padding 12px` | STYLE | `tokens.css` (repeated) |
| css/app.css:506, 534, 557 | `padding 14px` | STYLE | `tokens.css` (repeated) |
| css/app.css:111, 209, 348, 429, 575, 790 … (8×) | `padding 16px` | STYLE | `tokens.css` (repeated) |
| css/app.css:825, 961, 972, 2508, 2793 | `padding 1px` | STYLE | `tokens.css` (repeated) |
| css/app.css:209, 274, 386 | `padding 20px` | STYLE | `tokens.css` (repeated) |
| css/app.css:2439 | `padding 23px` | STYLE | one-off layout value: kept |
| css/app.css:92 | `padding 24px` | STYLE | one-off layout value: kept |
| css/app.css:304, 619, 2592 | `padding 2px` | STYLE | `tokens.css` (repeated) |
| css/app.css:209 | `padding 32px` | STYLE | one-off layout value: kept |
| css/app.css:1281 | `padding 3px` | STYLE | one-off layout value: kept |
| css/app.css:467, 924, 2439 | `padding 4px` | STYLE | `tokens.css` (repeated) |
| css/app.css:252, 825, 961 | `padding 5px` | STYLE | `tokens.css` (repeated) |
| css/app.css:575 | `padding 64px` | STYLE | one-off layout value: kept |
| css/app.css:229, 304, 794, 1224 | `padding 6px` | STYLE | `tokens.css` (repeated) |
| css/app.css:972, 2508 | `padding 7px` | STYLE | `tokens.css` (repeated) |
| css/app.css:860, 1109, 1224, 1249, 2387, 2592 … (7×) | `padding 8px` | STYLE | `tokens.css` (repeated) |
| css/app.css:869 | `padding 9px` | STYLE | one-off layout value: kept |
| css/app.css:921 | `right -7px` | STYLE | one-off layout value: kept |
| css/app.css:2272 | `right 8px` | STYLE | one-off layout value: kept |
| css/app.css:2443 | `scroll-padding-left 23px` | STYLE | one-off layout value: kept |
| css/app.css:2316, 2865 | `text-underline-offset 3px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1096 | `top -11px` | STYLE | one-off layout value: kept |
| css/app.css:1107 | `top -14px` | STYLE | one-off layout value: kept |
| css/app.css:2756 | `top -20px` | STYLE | one-off layout value: kept |
| css/app.css:1892 | `top -4px` | STYLE | one-off layout value: kept |
| css/app.css:920 | `top -7px` | STYLE | one-off layout value: kept |
| css/app.css:2271 | `top 4px` | STYLE | one-off layout value: kept |
| css/app.css:199, 2277, 2396 | `transform 2px` | STYLE | `tokens.css` (repeated) |
| css/app.css:2112 | `transform 40px` | STYLE | one-off layout value: kept |
| css/app.css:1974 | `transition 4s` | STYLE | one-off layout value: kept |
| css/app.css:1980 | `transition-duration 6s` | STYLE | one-off layout value: kept |
| css/app.css:185 | `width 14px` | STYLE | one-off layout value: kept |
| css/app.css:1098 | `width 15px` | STYLE | one-off layout value: kept |
| css/app.css:2616 | `width 16px` | STYLE | one-off layout value: kept |
| css/app.css:2660 | `width 170px` | STYLE | one-off layout value: kept |
| css/app.css:721 | `width 176px` | STYLE | one-off layout value: kept |
| css/app.css:704, 799 | `width 1px` | STYLE | `tokens.css` (repeated) |
| css/app.css:250, 545 | `width 20px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1787, 1798 | `width 220px` | STYLE | `tokens.css` (repeated) |
| css/app.css:156 | `width 24px` | STYLE | one-off layout value: kept |
| css/app.css:1516 | `width 280px` | STYLE | one-off layout value: kept |
| css/app.css:589 | `width 28px` | STYLE | one-off layout value: kept |
| css/app.css:1003 | `width 300px` | STYLE | one-off layout value: kept |
| css/app.css:1461 | `width 32px` | STYLE | one-off layout value: kept |
| css/app.css:2401 | `width 34px` | STYLE | one-off layout value: kept |
| css/app.css:95 | `width 390px` | STYLE | one-off layout value: kept |
| css/app.css:1461 | `width 420px` | STYLE | one-off layout value: kept |
| css/app.css:130, 440, 907, 2132 | `width 44px` | STYLE | `tokens.css` (repeated) |
| css/app.css:2452 | `width 46px` | STYLE | one-off layout value: kept |
| css/app.css:725 | `width 56px` | STYLE | one-off layout value: kept |
| css/app.css:1894 | `width 6px` | STYLE | one-off layout value: kept |
| css/app.css:357, 2545 | `width 8px` | STYLE | `tokens.css` (repeated) |
| css/app.css:1968 | `width 96px` | STYLE | one-off layout value: kept |

### Phase 3: hard-coded data replaced with app state

| Phase | Screen (S#) | Type | What | File:line | Fix / reason |
|---|---|---|---|---|---|
| 3 | S5 | HARDCODE REMOVED | Face alt text said "BOBO" whatever the pet's name | `views/mood.js` | The pet's name from `/api/me` |
| 3 | S18 | HARDCODE REMOVED | Friends' pet name / colour fallbacks "BOBO" / "ginger" typed in the view | `views/care_circle.js` | `/api/friends`; with no pet the shared default is used for the alt text and no name is printed |
| 3 | S4 | HARDCODE REMOVED | "BOBO's room" label in the dead state | `views/home.js` | The pet's name |
| 3 | S4 | HARDCODE REMOVED | Day / evening / night came from the browser's clock zone | `views/home.js` `timeOfDay` | The account's `settings.timezone` (thresholds unchanged) |
| 3 | S14 | HARDCODE REMOVED | Rest mode end time in the browser's zone | `views/rest_mode.js` | The account's time zone |
| 3 | ~~S27~~ | HARDCODE REMOVED | The slider showed "50 · Steady" before any reading existed | `views/demo_panel.js` | "No data" until `/api/me` has a score; "BOBO fainted" uses the pet's name |
| 3 | S25 | HARDCODE REMOVED | "60 HP" typed in the view | `views/tutorial.js` | The tutorial state's own value (labelled demo) |
| 3 | S4 | NOT DONE – missing API | "+20 HP", "4 glasses · +10 HP", "10 min · +10 HP" on the quest notes | `views/home.js` `NOTE` | Needs `GET /api/me` → `quests[].hp` (and `goal`). Kept as Concept F's approved words, moved to `copy.js` in phase 4; no value changed |
| 3 | S4 | NOT DONE – missing API | "watch score · demo" / "· demo" on the window and Weather report | `views/home.js` | Needs `GET /api/me` → `stress.source`. Every reading the server stores today is demo data, so the label stays (C17) |
| 3 | S4 | NOT DONE – missing API | 🔔 "BOBO fainted…", "BOBO is tired…" and the shield line say "BOBO", not the pet's name | `home_rules.js` `pickBanner` (locked) | Approved banner wording in a rules file; needs an approved wording with a name |
| 3 | S1b | NOT DONE – missing API | "Enter as Aina" / "Enter as Jason" | `views/welcome.js` | Needs a public list of demo accounts (e.g. `GET /api/demo-accounts` → `slot`, `name`). Approved, demo-labelled wording kept, moved to `copy.js` |
| 3 | S21, S23, S14 | NOT IN SCOPE (backend) | "of 3" revives, "1 to 3 days", "1 rest of up to 3 days" | `home_rules.js`, `views/memorial.js`, `views/rest_mode.js` | HP / rest rules of the server; `/api/me` has no `max_revives` or rest limits. Not moved or changed |
| 3 | S18 | NOT DONE – missing API | Recent care (who hugged whom) | – | Needs a read of past nudges, e.g. `GET /api/nudges/history` (as in the restyle log) |
| 3 | all | HARDCODE KEPT (reason) | `normalizeMe` fallbacks (`hp ?? 100`, `revives_left ?? 3`, `name ?? "BOBO"`), `growthLevel` steps, `SETTINGS_DEFAULTS` | `home_rules.js`, `pet.js` | Locked rules files; used only if the server leaves a field out, which it never does. `SETTINGS_DEFAULTS` is no longer drawn on S3 (B1) |
| 3 | – | TEST ADDED | 3 tests | `test/ui_debug.test.ts` | – |

Checked and already real: username and email (S14), pet name, HP, stars, growth, quests, reminders, hugs (S4), reminders (S7), body bars, gaps, HRV, sleep, steps and their source badge (S16), memories and dates (S11, S12), replay stats (S13), friends, vibes, check-in times (S18), tombs, dates, flowers (S22, S23), watch (S15). Missing readings show as gaps or "No data"; Body shows no HP; friends' cards and memorials show no cause, best memory or revives (checked in the click-through).


### Phase 4: central copy, tokens, assets, config

| Phase | Screen (S#) | Type | What | File:line | Fix / reason |
| --- | --- | --- | --- | --- | --- |
| 4 | all | HARDCODE REMOVED | Every user-facing string in the views, `app.js`, `music.js`, `routes.js` | `public/js/copy.js` | Wording unchanged. Safety, crisis, HP and banner texts stay once in the tested `*_rules.js` files and are passed on by `copy.js` word for word |
| 4 | all | HARDCODE REMOVED | Image, sprite, island, QR and music paths | `public/js/assets.js` | Emotes by name from `pet.js` `EMOTES`; room sprites, QR and music are marked `placeholder: true` |
| 4 | all | HARDCODE REMOVED | Front-end timings, limits, layout numbers | `public/js/config.js` | No HP, reward, reminder or memory value moved |
| 4 | all | HARDCODE REMOVED | Type sizes, spacing, radii, borders, shadows, durations, letter spacing, repeated sizes and line heights, the memorial garden URL | `public/css/app.css` → `tokens.css` | Proof: with every token expanded, the new `app.css` is identical to the old one, line for line (2,962 lines, 0 different) |
| 4 | all | FIXED | B11: `/audio/bobo-loop.mp3` 404 after the first tap | `public/js/music.js` | Nothing is requested while `assets.music.placeholder` is true; the toggle still saves `music_on` |
| 4 | – | HARDCODE REMOVED | Unused route `blurb` / `actions` / `links` and their two renderers | `routes.js`, `app.js` | Leftovers of screens that now have their own view; only `/body/stress` and `/me/demo` show a blurb |
| 4 | S1 | HARDCODE KEPT (reason) | "Start" | `views/welcome.js` | `test/tutorial.test.ts` reads that exact source text, and tests can't be edited |
| 4 | S10 | HARDCODE KEPT (reason) | Crisis numbers and names | `public/js/crisis.js` | Must work with no other file; `test/safety_ui.test.ts` reads the number there. Wording unchanged |
| 4 | all | HARDCODE KEPT (reason) | Texts inside `*_rules.js`, `pet.js`, `api.js` | – | Locked or tested files (C13, C14, C21; "only change when a failing test proves it"). The views get them through `copy.js` |
| 4 | all | HARDCODE KEPT (reason) | Static shell text | `public/index.html` | No build step: the shell must show before any script runs (tab names, Need help, `<title>`) |
| 4 | S13, S23 | HARDCODE KEPT (reason) | Canvas font sizes and text positions | `views/card.js` | Drawing coordinates of a 1080 px PNG; colours and fonts come from tokens |
| 4 | S4, S16, S18 | HARDCODE KEPT (reason) | Inline `left/top/width/height` | `views/home.js`, `body.js`, `care_circle.js` | Computed from `config.room`, `config.hrvBox`, `assets.island` or from state (percentages) |
| 4 | all | HARDCODE KEPT (reason) | Sizes used once (phone frame 390 × 844, island 306 px…), `top/right/left` nudges, keyframe distances, gradient stops, media query widths | `css/app.css` | One-off geometry; a media query can't read a custom property |
| 4 | S4 | HARDCODE KEPT (reason) | `config.room.hours` (day / evening / night) | `config.js` | Front-end light only. Quiet hours come from the account |
| 4 | – | TEST ADDED | Every `copy` / `assets` / `config` value a screen uses exists | `test/check_hardcode.test.ts` | – |

Checked: `bun test` 614 pass, 0 fail; click-through at 390 px 46/46 with 0 console or network errors; sweep of 33 screens with 0 errors, 0 broken images and no horizontal scroll.


### Phase 5: PRD criteria and states

| Phase | Screen (S#) | Type | What | File:line | Fix / reason |
| --- | --- | --- | --- | --- | --- |
| 5 | S4, S21 | FIXED | PRD CRITERION NOT MET: revive stars 1.89:1 | `css/app.css` `.stars` | Concept F's star colour kept; each star gets a 1 px outline in `--color-warning` (5.9:1 on white), so the count can be read. Cindy can confirm the look |
| 5 | S21, S21b, S14 rest mode | NEW BUG FOUND, FIXED | "Loading…" forever when the account could not be loaded | `views/faint.js`, `memorial.js`, `rest_mode.js` | Shared `views/load_status.js`: loading, then the error with Retry |
| 5 | S20 | NEW BUG FOUND, FIXED | "No messages from friends right now." while loading or after an error (a false empty state) | `views/care_circle.js` | Same `load_status.js`; the empty line shows only once the account is loaded |
| 5 | S7 | NEW BUG FOUND, FIXED | Retry loaded the account but never redrew the screen | `views/reminder.js` | Same `load_status.js` |
| 5 | – | TEST ADDED | 5 tests: loading, error, Retry, content on S7, S20, S21, S21b, rest mode | `test/ui_debug.test.ts` | – |
| 5 | all | FIXED | Empty / loading / error states checked on real screens | – | 17 screens opened with the network failing, hanging and answering 500: Home, Body, Memories, Memory, Memorial, Tomb, Replay and the rest show loading and an error with Retry. Chat keeps its AI disclosure, greeting and input (its messages are in memory only), and shows the send error with the text kept. Empty states: new account (Home quests, Body, Memories, Memorial, Replay) in the click-through |
| 5 | all | FIXED | Accessibility audit at 360 / 390 / 430 px, 26 screens | – | 0 controls under 44 px, 0 unnamed controls, 0 images without `alt`, 0 text pairs under 4.5:1 (3:1 large) on solid backgrounds, no sideways scroll, focus ring visible on every Tab stop of Home. The audit was checked against a planted bad button and pale text. Text over pictures (window label, lock tags) sits on its own solid label |
| 5 | S8, S11, S14, S18, S22 and others | STILL OPEN | Remaining PARTIAL MATCH rows | – | Each needs a design (Cindy), pending art, or behaviour that isn't approved (U#); see the status table in Phase 7 |


### Phase 6: proof that nothing is hard-coded

| Phase | Screen (S#) | Type | What | File:line | Fix / reason |
| --- | --- | --- | --- | --- | --- |
| 6 | all | HARDCODE REMOVED | Phase 2 searches re-run: views, `app.js` and `music.js` have 0 words, 0 colours, 0 asset paths left (389 before Phase 4); `css/app.css` has 0 colours, 0 image URLs | `bun scripts/check_hardcode.ts` → "No hard-coded values found." | – |
| 6 | all | HARDCODE KEPT (reason) | `http://www.w3.org/2000/svg` | `views/body.js`, `views/care_circle.js` | XML namespace, not a link |
| 6 | all | HARDCODE KEPT (reason) | Emote file names 01–32 and `/assets/emotes/` | `public/js/pet.js` | Locked mapping (C13, C14, C21), tested; `assets.emotes` is built from it |
| 6 | S1b | HARDCODE KEPT (reason) | "Aina", "Jason" | `public/js/copy.js` `demoLogin` | Only place left; approved, demo-labelled; needs an API list (see Phase 3) |
| 6 | all | HARDCODE KEPT (reason) | What the check skips: `*_rules.js`, `pet.js`, `api.js`, `routes.js` paths, `index.html`, "Start", and the words `AbortError`, `Enter`, `Content-Type` | `scripts/check_hardcode.ts` | Reasons in the Phase 4 table |
| 6 | – | TEST ADDED | The check runs inside `bun test`, and is itself tested with one planted value of each kind | `test/check_hardcode.test.ts` | – |

Data swap test: Aina, Jason and a new account, each given its own pet name and HP in the temporary test database (Mochi 57 %, Pudding 83 %, Zuzu 100 %); 15 screens each.

| Account | Own pet name | Own @username | Own HP | Another account's pet |
| --- | --- | --- | --- | --- |
| aina | yes | yes | yes | Pudding, only on Care Circle (Jason is a friend) |
| jason | yes | yes | yes | Mochi, only on Care Circle (Aina is a friend) |
| new account | yes | yes | yes | none |

Values that were the same for all three: "0/3 done" (true for all three at that moment), the quest notes' HP and goal words (NOT DONE – missing API, Phase 3), the note counter "0 / 500" and tag limit (limits), and "2 days" (a rest-mode choice).


### Phase 7: full regression and hand over

#### Results

| Check | Phase 0 baseline | Now |
| --- | --- | --- |
| `bun test` | 598 pass, 0 fail | 621 pass, 0 fail (23 added; no existing test changed or removed) |
| `bun scripts/check_hardcode.ts` | 389 values (before Phase 4) | "No hard-coded values found." |
| Click-through 360 / 390 / 430 px | – | 46/46 steps pass at each width (one of them, the S19 sheet, was not offered, so it only checks that the step does not break); 0 steps with a console or network error. Run before the two hover fixes below (colours only) |
| Sweep of 33 screens at 390 px (+ desktop) | `/favicon.ico` and music 404, 401 on Need help | 0 errors, 0 broken images, no sideways scroll |
| `server/**`, database, rules, `api.js`, `store.js`, `pet.js` | – | Unchanged, except one line in `home_rules.js` (`normalizeMe` keeps `settings.timezone`, Phase 1 B10) |
| Wording | – | Every old string compared with the new files: all word for word (11 differ only in form: template functions, HTML templates, or text no screen showed) |

Click-through covers: sign up (18+, PDPA), sign in, sign out, first run with Skip and reduced motion, Home actions, mood check-in, quick log, reminder replies and follow-up, faint / revive / death / new BOBO (demo clock), Care Circle (hug, search, add, accept, decline, inbox), Chat send / backup label / Retry, safety mode, Body (empty, load demo week), Memories (filter, search, edit, delete, Ask), Replay, Memorial and flowers, Me (music, rest mode, colours, delete chats + memories, delete everything on a throwaway account), Watch, About.

The stress check, faint and death pages in the screenshots (`S17`, `S21`, `S21b`) are the direct-link pages with a healthy BOBO, not the active states; the active faint and death states were clicked with the demo clock.

Not covered: live AI replies (no working AI locally; backup replies only), the S9 memory card (the AI proposes it), the S19 hard-day sheet (not offered in the run), the S17 stress check when the server says one is due (its Not now button was used), share sheet of a real phone, real devices and screen readers.

Screenshots: `docs/uiux_screens/debugged/` (one per screen at 390 px, plus `desktop_home.png`).

Review (`/ecc:code-review`, local mode, whole branch): 0 critical, 0 high. `innerHTML` in `views/auth.js` is filled from `copy.js` only (no user data). `home.js` and `app.js` hold long functions, as before this branch.

#### New in this phase

| Phase | Screen (S#) | Type | What | File:line | Fix / reason |
| --- | --- | --- | --- | --- | --- |
| 7 | all | NEW BUG FOUND, FIXED | Need help on hover: 3.91:1 (the Phase 5 audit did not test hover) | `css/app.css` `.help-btn:hover` | Background is now `--surface`: 5.34:1 |
| 7 | all | NEW BUG FOUND, FIXED | Main buttons on hover: 3.91:1 | `css/app.css` `.btn.primary:hover` | Mixed with `--text` instead of `--surface`: 5.91:1 |
| 7 | S17, S21 | STILL OPEN | Long page titles are cut off at 390 px ("Stress c…", "Faint an…") beside the demo badge, music and Need help | `css/app.css` `.topbar h1` | Top bar layout is Cindy's decision (log line 82) |
| 7 | S17 | STILL OPEN | B13: `/body/stress` by direct link shows only a title and one sentence | `app.js` `placeholderView` | S17 is a sheet (App Flow); the page serves Demo Controls' screen list |

B11 (music 404, "STILL OPEN → Phase 4" in the Phase 1 table) was fixed in Phase 4.

#### Status of every original item (log line = line in this file)

| Log line | Screen | Item | Status | Reason |
| --- | --- | --- | --- | --- |
| 70 | all | PRD v3.1 vs v3.3 | STILL OPEN | Team decision |
| 71 | nav | Three tab bars | STILL OPEN | Cindy / team decision (C8) |
| 72 | S1 | "Take the quick tour" vs "Start" | STILL OPEN | `test/tutorial.test.ts` locks "Start"; Cindy decision |
| 73 | S1, S1b | Demo accounts inside Sign in (C6) | STILL OPEN | Behaviour change, not approved here |
| 74 | S27 | Demo Controls removed (C7) but shipped | STILL OPEN | Team decision; now for demo accounts only (B14) |
| 75 | S4 | Emotion v2.2 states without code | STILL OPEN | Needs behaviour and draft art |
| 76 | S4, S16 | Busy / high faces 33 / 34 | STILL OPEN | Locked (C14); Cindy decision |
| 77 | all | 404 on three screens | FIXED | Music path (B11) and favicon (B12) |
| 78 | all | Tab bar V8 vs Concept F | STILL OPEN | Two approved designs disagree; Cindy decision |
| 79 | all | Need help chip 14 px | STILL OPEN | Kept for legibility; Cindy can confirm |
| 80 | all | Self-hosted fonts | NOT IN SCOPE | Earlier team decision, no defect |
| 81 | all | Emotes not copied twice | NOT IN SCOPE | Same files; paths now in `assets.js` |
| 82 | all | Shared top bar | STILL OPEN | Cindy decision; keeps Need help on every screen |
| 83 | S4 | ♡ hugs pill | STILL OPEN | Nav C8; the pill shows only for real unread hugs |
| 84 | S4 | Differences from Concept F | STILL OPEN | Cindy decision |
| 85 | S4 | Final room art | STILL OPEN | Art missing (M8); `assets.room.placeholder` |
| 86 | S4, S16 | Window opens Body | FIXED | Already met (C9); re-tested |
| 87 | S5 | Check-in as its own screen | STILL OPEN | Pending design |
| 88 | S6 | No quick-log design | STILL OPEN | Cindy decision |
| 89 | S7 | Reminder list layout | STILL OPEN | Cindy decision; Retry fixed in Phase 5 |
| 90 | all | `--tabbar-h`, toast position | FIXED | Toast no longer blocks taps (B5) |
| 91 | all | Favicon 404 | FIXED | B12 |
| 92 | S18 | V8 island, partly | STILL OPEN | See 93, 95, 96 |
| 93 | S18 | Garden page, ⋯, effects | STILL OPEN | Needs behaviour |
| 94 | S18 | "Invite a friend" | NOT IN SCOPE | Forbidden (CLAUDE.md rule 1) |
| 95 | S18 | Island map, Together / Me-time | NOT IN SCOPE | P1 |
| 96 | S18 | Recent care | NOT DONE – missing API | `GET /api/nudges/history` |
| 97 | S18 | "Cheer up" | NOT IN SCOPE | Not in PRD P0 or the API |
| 98 | S18 | Mood-weather emoji | STILL OPEN | Two of five icons drawn; Cindy |
| 99 | S18 | Hug / Memorial labels | FIXED | Checked: buttons work, names readable |
| 100 | S19, S20 | Sheet and inbox layouts | STILL OPEN | No design; S20 false empty state fixed (Phase 5) |
| 101 | S1 | Welcome v5 layout | STILL OPEN | Pending Cindy |
| 102 | S1 | Button labels | STILL OPEN | Same as 72 |
| 103 | S2 | Q7 lines | FIXED | Word for word in `copy.stork`; layout is 104 |
| 104 | S2 | 9 s storyboard | STILL OPEN | Needs behaviour and art |
| 105 | S2 | Stork art, box, sounds | STILL OPEN | Art missing (M8) |
| 106 | S2 | Colour hint vs C4 | STILL OPEN | U17; team decision |
| 107 | S25 | Tour on live Home | STILL OPEN | Behaviour |
| 108 | S25, S1 | Tabs hidden | FIXED | Already met |
| 109 | S26 | Headings of v5 | STILL OPEN | Pending design |
| 110 | S3 | No layout | STILL OPEN | Cindy; saved values fixed (B1) |
| 111 | S1–S2 | Silent colour unlock | NOT IN SCOPE | Intended (D21) |
| 112 | S8 | Chat v5 | STILL OPEN | Pending design |
| 113 | S8 | Name tag, date chip, ⋯ menu | STILL OPEN | Cindy; the pet's own name is now known (B6) |
| 114 | S8 | States not clicked | FIXED in part | Backup label, Retry, typing and offline re-tested; live AI not |
| 115 | S9 | Memory card | STILL OPEN | Pending design; needs a live AI proposal to test |
| 116 | S10 | Not restyled | NOT IN SCOPE | Safety wording and layout kept |
| 117 | S16 | Cards | STILL OPEN | Pending design |
| 118 | S16 | v4 layout, 7-day dates | STILL OPEN | Needs behaviour (C10) |
| 119 | S16 | Workout not shown | NOT IN SCOPE | U12 |
| 120 | S11 | Polaroid layout | STILL OPEN | Reference board only; Cindy |
| 121 | S12, S13 | Layouts | STILL OPEN | No approved design |
| 122 | S22, S23 | V8 memorial, partly | STILL OPEN | Art and behaviour |
| 123 | S21, S21b | No screen design | STILL OPEN | Cindy; stuck "Loading…" fixed (Phase 5) |
| 124 | S14 | Me board, More sheet | STILL OPEN | Reference / C8 |
| 125 | S15 | No watch design | STILL OPEN | Cindy |
| 126 | S24 | No About design | STILL OPEN | Cindy |
| 127 | S27 | Same as 74 | STILL OPEN | Team decision |
| 128 | S3, S14 | No layouts | STILL OPEN | Cindy; "null" on Colours fixed (B9) |
| 129 | all | Token from unapproved file | NOT IN SCOPE | None was used |
| 130 | S4 | Star contrast 1.89:1 | FIXED | 5.9:1 outline (Phase 5) |
| 131 | S8, S10 | "hello BOBO" → safety reply | NOT IN SCOPE (backend) | The guard fails closed; server / RunPod |
| 132 | all | Flows not clicked | FIXED in part | All done except live AI, hard-day sheet and a phone's share sheet |

#### PRD acceptance checklist, re-marked

| Area | Before | Now | Reason |
| --- | --- | --- | --- |
| Welcome and onboarding | Partial | Partial | All flows pass; storyboard, art and sounds missing |
| Home (S4–S7) | Partial | Partial | Star contrast, toast, room label and clock fixed; room art is a placeholder, hugs pill undecided |
| Chat (S8–S10) | Partial | Partial | Name and states fixed; live AI not verifiable here |
| Memories (S11–S13) | Partial | Partial | All flows and states pass; layout not approved |
| Life Replay (S13) | Partial | Partial | 9:16 / 1:1 and hidden-by-default stats pass; phone share sheet not tested |
| Me (S14) | Met | Met | Re-tested, saved settings fixed |
| Watch (S15) | Partial | Partial | Opens, shared state; no design |
| Body (S16–S17) | Partial | Partial | Empty, demo week, gaps pass; v4 layout and dates need behaviour |
| Care Circle (S18–S20) | Met | Met | Re-tested incl. decline and privacy |
| Faint and Memorial (S21–S23) | Partial | Partial | Faint, revive, death and new BOBO now clicked and pass; V8 memorial partly built |
| About (S24) | Met | Met | Wording unchanged |
| Every screen | Partial | Met, except items above | Loading, empty and error states forced and seen; 44 px, 4.5:1, focus, names, no sideways scroll |

#### Counts in the Debug pass

Phases 1–7 log entries, and the 63 original items above. An item can be in both columns.

| Type | Log entries | Original items |
| --- | --- | --- |
| FIXED | 11 | 8 |
| FIXED in part | 0 | 2 |
| HARDCODE KEPT (reason) | 13 | 0 |
| HARDCODE REMOVED | 13 | 0 |
| NEW BUG FOUND (all fixed) | 12 | 0 |
| NOT DONE – missing API | 5 | 1 |
| NOT IN SCOPE | 0 | 9 |
| NOT IN SCOPE (backend) | 2 | 1 |
| STILL OPEN | 3 | 42 |
| TEST ADDED | 5 | 0 |

#### Top 10 still open

| # | Item | Owner |
| --- | --- | --- |
| 1 | Live AI: the guard endpoint fails, so Chat gives the safety reply ("hello BOBO") | backend / RunPod |
| 2 | Tab bar and ♡ hugs pill (C8 / D27 / v3.1) and which PRD version rules | Cindy + team decision |
| 3 | S1 labels "Start" vs "Take the quick tour", demo entry place (C6) | Cindy decision, then frontend + the test's owner |
| 4 | `quests[].hp` and goal, `stress.source`, demo-account list in the API | backend |
| 5 | Recent care: `GET /api/nudges/history` | backend |
| 6 | Banner texts that say "BOBO" instead of the pet's name | Cindy decision |
| 7 | Final art and sounds: room, stork, box, music (`assets.music`), QR, favicon | Cindy |
| 8 | Stork 9 s storyboard; tutorial on live Home | frontend, after approval |
| 9 | Body v4 layout with 7-day dates (C10) | frontend, after approval |
| 10 | Demo Controls (C7) kept or removed; colour unlock rule (C4 / U17) | team decision |
