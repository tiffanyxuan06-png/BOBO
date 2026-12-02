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
