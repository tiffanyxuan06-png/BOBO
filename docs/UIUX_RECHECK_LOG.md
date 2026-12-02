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
