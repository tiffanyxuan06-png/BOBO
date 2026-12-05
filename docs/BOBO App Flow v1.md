# App Flow: BOBO

> **Care mode, 3 Dec 2026 (prototype, pending team review; replaces the "fixed script, no AI reply" rule).** Keyword hit: the fixed line "I'm really glad you told me. Are you safe right now?" with the open help card. Risk check YES: BOBO answers with a comforting AI reply (care prompt) and a folded help card. The chat is never locked: BOBO keeps comforting until "I'm okay to continue". Every care reply passes the local check plus a care list; if the AI fails, a fixed comfort line. No HP reward or memory card; HP is frozen 72 h. Timeouts: risk 3 s, chat 4 s, care 15 s (team decision 3 Dec: code follows the PRD). A chat call over 4 s (cold start) shows "BOBO is waking up…" and the app resends every 5 s, up to 8 tries (about 70 s), then a backup reply. A risk check over 3 s does not block the reply; that message relies on the safety net and the post-check. A chat timeout shows "BOBO is waking up…" and the app sends the text again (up to 8 tries) before a backup reply.

Nov 29, 2026 · Matches **BOBO PRD v3.1**, **BOBO TRD v1** and **Team brief v3.1** (screen numbers S1–S27 are the same everywhere).

This document says, screen by screen and tap by tap, where every user can go and what happens. When it disagrees with the PRD, the PRD wins.

> **UI/UX alignment, 3 Dec 2026.** The screens, journeys and buttons now follow the Design canvas "UX Audit & Wireframe Redesign" (PRD change log C23–C53). Where the canvas and an older line here differ, the canvas wins, except the streak (dropped). The watch and Apple Health stay a labelled simulator. Sections 1, 2 (Journeys 1, 2, 7, 8, 10, 13, 14), 5 and 6 are rewritten; older button rows in section 3 that mention Me, More, Part 2, Chat on the reminder card, the share card or QR are superseded.

**Who is who in this document**

| Role | Meaning |
| --- | --- |
| **Visitor** | Not signed in |
| **User** | Signed-in real account |
| **Demo** | Signed in as a demo account: Aina or Jason (public, via Demo Login) or the two private stage copies |
| **Friend** | Another user who has accepted a Care Circle request |
| **Team** | A team member on the server's admin list (budget page only) |

## 1. Page list

| # | Page | Who can enter | What it is for | Feature |
| --- | --- | --- | --- | --- |
| S1 | Welcome | Visitor | "Your life grows a little life.", **Meet your BOBO**, **Try the demo first**, **Sign in** (top bar), AI notice + 18+, Need help now? | F12, F15 |
| S1b | Demo accounts | Visitor | **Aina** / **Jason** (no sign-up), "demo" label | F15 |
| S25 | Tutorial (4 steps) | Visitor (after Meet your BOBO); User (Settings › Replay the tutorial) | Meet BOBO → How care works → First check-in → Create account; **Skip** on each. A signed-in replay first plays the **stork opening** again (Skip or **Continue** → step 1; nothing saved) | F15, F02 |
| S26 | Create account / Sign in | Visitor | Username, email, password, 18+, PDPA; Sign in with username + password | F12, F15 |
| S2 | Stork opening | User (first BOBO, or after a death) | Stork flies in, camera zoom, flowers; **Name your BOBO** | F02, F15 |
| S2b | Name your BOBO | User | Name (≤ 12), suggestions, **Start together** | F02 |
| S4 | Home | User, Demo | Avatar (→ S30), BOBO in the cottage, energy bar + revive stars, growth, one reminder card, quests, **Check in**, **Log** | F02, F06, F10, F14 |
| S5 | Mood check-in | User, Demo | 6 moods, intensity, note, **Share as mood weather** toggle | F08 |
| S6 | Quick log | User, Demo | Meal, Water, Exercise, Rest, Study break, Something else; When; Undo | F01 |
| S7 | Reminder card | User, Demo | Typed **Done** / **Not yet** / **Later** (watch: Done / Later). Below the cards: **Past reminders** (your answered or passed one-time reminders, each with Remove) **[PRD E11]** | F03 |
| S8 | Chat | User, Demo | Talk to BOBO; quick replies; backup label | F04 |
| S9 | Save memory card + Ask BOBO | User, Demo | Save / Edit / Not now; answers from saved memories | F08 |
| S10 | Safety mode | User, Demo (also from **Need help**) | "Are you safe right now?", crisis lines, message a friend | F12 |
| S11 | Memories | User, Demo | Search, filters, **Your week with BOBO** (Ready) | F08, F05 |
| S12 | Memory detail | User, Demo (own memories only) | Read, edit, delete | F08 |
| S13 | Weekly recap player | User, Demo | 4 slides, pause / close, **Save recap**, **Watch again** | F11 |
| S30 | Profile | User, Demo | Name, @username, Edit; check-ins · memories · friends (no streak); BOBO card; week moods; friend code + Copy; **Settings** | F18 |
| S14 | Settings | User, Demo (some rows locked for Demo) | Care: Connected devices, Reminders, Quiet hours, Rest mode · BOBO: Colours, Music, sound & motion · Privacy: Memory mode, Your data · Help: Replay the tutorial, About · Sign out | F03, F08, F12, F14, F18 |
| S14a–g | Settings pages | Same | a Reminders · b Quiet hours · c Rest mode · d Colours · e Music, sound & motion · f Memory mode · g Your data | same |
| S28 | Connected devices | User, Demo | Apple Watch / Apple Health (simulated), data toggles, Disconnect, Load demo week | F17 |
| S15 | Watch simulator | User, Demo (desktop beside phone; alone at /watch on a second device, same account) | Home, Health, Stress, Activity, Check-in, Reminders; a back arrow to Home on each (5 Dec team picture). Reminders also lists today's one-time reminders (Later today). At a reminder's time a pop-up (Done / Later / Close) opens over any screen with a short vibration **[PRD E12]** | F09 |
| S16 | Body | User, Demo | **Day / Week / Month**, 5-level stress, HRV, sleep, steps, workouts | F13 |
| S16r | My report (/body/report?range=week\|month&date=; 5 Dec: the week or month shown on Body) | User, Demo | This week's moods (summary line, mood mix, vs last week, week strip) → why this week felt this way (with "You wrote: …") → next week you could try → based on (5 Dec; no happier / harder lists) | F05, F13 |
| S17 | Stress check (sheet) | User, Demo (when due) | "How do you feel?" slider / chips; Breathe with BOBO | F13 |
| S18 | Friends | User, Demo | Island with pets, n of 8, friends, **Add friend** (username or friend code), requests, **Memorial garden** | F07 |
| S29 | Friend's garden | User, Demo (accepted friends) | Friend's pet, mood weather, **Send a hug**, **Cheer up**, **Want to talk?**, their memorial | F07 |
| S19 | Hard-day share (sheet) | User, Demo (after a low mood or "stressed") | Pick friends or Not now | F07 |
| S20 | Friend nudge | The friend who received it | "Aina's BOBO could use some company" → Send hug; "Aina would like to talk" | F07 |
| S21 | Faint & revive (sheet) | User, Demo (pet fainted) | Revive, care action, rest mode | F14 |
| S21b | Death screen | User, Demo (pet died) | Goodbye message, "How are you doing?", go to memorial garden | F14 |
| S22 | Memorial garden | Owner; Friends can visit (never see the cause) | R.I.P. stone with the chosen BOBO, **Who rests on the stone**, **Send a flower** (≤ 8 a day), lasting flowers, Left by friends, Welcome a new BOBO | F14 |
| S24 | About BOBO | Everyone signed in | Problem, what BOBO is and is not, credits, limits | F12 |
| ~~S3, S23, S27~~ | Removed | — | Preferences (now in Settings), tomb detail / share card (merged into S22), Demo Controls | — |
| — | Admin budget page | Team only | AI spend estimate, re-enable AI after a cut-off | TRD §6.6 |

## 2. Main user journeys

### Journey 1: First time (real user) [UI]

1. Open the app → **S1 Welcome**. The AI notice (18+) is visible before anything else.
2. Tap **Meet your BOBO** → **S25 tutorial**, 4 steps, **Skip** on each (Skip goes to step 4):
   1. **Meet BOBO** (labelled "demo").
   2. **How care works:** energy bar; Eat +20, Drink +10, Rest +10; try **I've eaten** → the bar fills and BOBO celebrates; revives and rest mode in one line.
   3. **First check-in:** pick a mood → BOBO reacts.
   4. **Create account** (S26): username, email, password; tick **I am 18 or older** and the **PDPA consent**; **Create account**.
      - Username taken → "That username is taken. Try another."
      - Email already used → "This email already has an account. Sign in instead?"
      - Password under 8 characters → "Use at least 8 characters."
      - 18+ or PDPA not ticked → the button stays disabled.
      - No network → keep what was typed; "Couldn't connect. Try again." + **Retry**.
3. **S2 Stork opening:** the stork flies in, the camera zooms, flowers grow → **Name your BOBO**.
4. **S2b Name your BOBO:** type a name (≤ 12 letters) or tap a suggestion → **Start together**.
5. **S4 Home**, full energy, 3 revive stars, growth 0, quests, no watch data yet: "No watch data. Load demo week in Connected devices or log something."

### Journey 2: A judge tries the demo (no sign-up) [UI]

1. **S1** → **Try the demo first** → **S1b**.
2. **Aina** (or Jason) → signed in at once → **S4 Home** with the demo week loaded, every value labelled "demo".
3. On a desktop the page shows the phone + **S15 watch**. For two devices, sign in as the same user on a second phone and open **/watch**; they stay in sync within about 2 s (4 Dec).
4. To try friends: open a second browser window → **Jason** → hugs and cheers go between the two windows.
5. Demo data resets the next day (first visit after midnight MYT). The tutorial is not shown.

### Journey 3: The everyday check-in (most common)

1. Open the app (already signed in) → **S4 Home**. The server first catches up HP for any full days that passed.
2. Home shows **one** banner at a time, in the priority order of section 7 (e.g. "🍙 Have you eaten yet? ›").
3. Tap the banner → **S7 Reminder card**:
   - **I've eaten** → saves a meal log → HP +20 (once per 3 h) → quest "Eat a meal" done → celebrate hop → picnic blanket unlocks (first time) → back to Home.
   - **Not yet** → "Busy or not hungry?" → **Busy** ("Even a small snack counts. Remind you in 30 min?") or **Not hungry** ("No worries. Maybe a glass of water?").
   - **Remind me later ▾** → pick 15 / 30 / 60 min → card closes; banner returns after that time.
   - **Chat with BOBO** → **S8** opens with the reminder as context.
4. Tap **+ Check in** → **S5** → tap a BOBO face (Happy 18, Calm 09, Tired 23, Stressed 28, Sad 25, Angry 27) + intensity → **Save** → HP +10 (once per 3 h); growth +5. BOBO feels it **with** the user first (about 1.5 s), then comforts:

| Picked | BOBO shows | Then |
| --- | --- | --- |
| Happy / Calm / Tired | 18 / 09 / 23 | stays |
| Sad (intensity 1–3) | 25 sad | 15 loving (hug) |
| Sad (intensity 4–5) | 26 crying | 15 loving (hug) |
| Angry | 27 angry | 09 relieved |
| Stressed | 28 anxious | 09 relieved |

   - Sad / Stressed / Angry at 4–5 → hard-time shield starts (72 h) and **S19** opens (Journey 5).
5. Tap **+ Log** → **S6** → pick a type → saved → HP and growth update within 1 s.

### Journey 4: Chat with BOBO

1. Tap the **Chat** tab → **S8**. The app sends a silent warm-up to the AI.
2. Type a message → **Send** → typing dots (no word-by-word text).
3. One of these comes back (see TRD §6.2):

| What happened | What the user sees |
| --- | --- |
| Normal, both safety checks passed | BOBO's AI reply + maybe quick replies; +5 HP (once a day). BOBO's face follows the reply's emote tag for about 1.5 s (e.g. user shares something hard → 25 sad → 15 loving), then returns to its state face |
| Crisis words, or the safety model says self-harm (Unsafe) | **S10 Safety mode** takes over the screen |
| Self-harm, Controversial | Gentle reply: "I'm here with you. Want to tell me more?" + Need help highlighted |
| Other unsafe request | "I can't help with that, but I'm here to talk about your day." |
| AI slow, failed, off or out of credit | Fixed reply with the label "backup reply" + **Retry** |
| Safety check failed or too slow | Gentle reply + Need help highlighted (never the unchecked AI text) |
| Sending too fast (over 6 a minute) | "Let's slow down a little. Try again in a moment." |

4. A meaningful moment ("I finished my assignment!") → **S9 Save this little win?**:
   - **Save** → saved to Memories → toast "Saved to Our Memories".
   - **Edit** → edit the summary → **Save**.
   - **Not now** → nothing is saved.
5. Ask "What did I achieve this week?" → BOBO answers **only** from saved memories; with none: "I don't remember anything saved for this week yet."
6. After 30 minutes of continuous chat → BOBO suggests a break (the chat stays open).

### Journey 5: Busy body → hard-day nudge → hug

1. The watch stress score stays above 75 for 30 min (or the presenter moves the Demo Controls slider) → BOBO's look changes within 1 s.
2. **S17 stress check** opens: "BOBO noticed a busy body signal. How do you feel?"
   - **calm / busy** → saved as the user's mood; sheet closes.
   - **stressed** → saved (intensity 3) → **S19** opens.
   - **Breathe with BOBO** → 1-minute breathing animation → back to Home.
   - **Not now** → closes; it can ask again later (max 3 times a day).
3. **S19**: "Want me to let your Care Circle know you could use a hug?"
   - Tick friends → **Send to N friends** → toast "Sent. They'll only see that BOBO could use some company."
   - **Not now** → nothing is sent.
4. The friend's app (polls every 2 s) shows **S20** on phone and watch: "Aina's BOBO could use some company" → **Send hug**.
5. Aina's screen within 3 s: a heart lands on BOBO → HP +10 (up to 3 hugs a day) → toast "Jason sent you a hug 🤗".

### Journey 6: Neglect → faint → revive or death

1. Days pass with missing updates → HP drops by the daily rules (max −40 a day).
2. HP ≤ 40% → BOBO looks **23 drowsy**; banner "BOBO is getting hungry and lonely" + **Turn on rest mode**.
3. HP ≤ 20% → BOBO looks **06 sleepy**, HP bar red; banner "BOBO is tired, a snack would help 🌻". Low HP always looks tired, never sad or crying.
4. HP reaches 0 → **S21 Faint** sheet opens on the next app open (never during quiet hours):
   - **Revive BOBO (uses 1 of N)** → a star is used → "Now pick one care action" → **Snack / Water / Rest** → BOBO wakes at **60%** → celebrate.
   - **Turn on rest mode** → HP is paused (up to 3 days a month) **and the 24 h revive window is paused too**. When rest mode ends, the countdown resumes from the time that was left (it does not restart). Home shows "BOBO is resting with you · revive window paused".
   - Close the sheet → Home shows the fainted pet and a "Revive" button; the 24 h window keeps counting (unless rest mode is on).
5. No care action within 24 h of the faint, or no stars left → **S21b Death screen**:
   - "BOBO's journey has ended. Thank you for caring for BOBO. Its memory stays in your Memorial."
   - "How are you doing?" → **I'm okay** / **Not great** (→ **S5** check-in) / **Need help** (→ **S10**).
   - **Visit Memorial** → **S22** (new tomb on top).
6. **S22** → **Welcome a new BOBO** → **S2** stork delivery → name → **S4** (HP 100, 3 stars; unlocked colours kept).

### Journey 7: Weekly recap [UI]

1. **S11** shows the **Your week with BOBO** card with a **Ready** label (once a week has data; any time with demo data).
2. Tap → **S13** recap player: 4 slides, 5 s each, progress bars at the top; tap to pause, ✕ to close.
   1. Your week with BOBO + dates. 2. Your mood: word + 7-day strip + "You checked in n of 7 days". 3. You saved n memories (titles only). 4. BOBO is proud of you: check-ins, glasses of water, good nights.
3. Last slide: **Save recap** → the recap image downloads ("Saved to your downloads"); **Watch again** → slide 1.
4. Stress, HRV, HP, chat text and memory notes never appear. There is no share link or QR.

### Journey 8: Friends, garden and flowers [UI]

1. **Friends** tab → **S18**: the island with your pet and friends' pets, "n of 8".
2. **Add friend** → type an exact username **or** a friend code → **Send request**:
   - Found → "Request sent". Not found → "No one with that username or code." Already 8 → "Your circle is full (8)."
3. The other user sees the request at the top of **S18** → **Accept** / **Decline**.
4. Tap a friend → **S29 Friend's garden**: **Send a hug** (heart lands on their pet), **Cheer up**, **Want to talk?** (they see "Aina would like to talk"), and their memorial.
5. **Memorial garden** (S22): **Who rests on the stone** → tap a past BOBO → it rests on the R.I.P. stone. **Send a flower to {name}** → a pixel flower grows on the lawn and stays. Up to 8 a day: then "8 flowers today. Come back tomorrow". Friends' flowers show under **Left by friends**; friends never see the cause.

### Journey 9: Memories

1. **Memories** tab → **S11** → search by word, mood chip or "This week".
2. Tap a memory → **S12** → **Edit** (text, mood) → **Save**, or **Delete** → confirm "Delete this memory? BOBO won't remember it any more." → gone from search and AI.
3. **Ask BOBO about your memories…** → opens **S8** in Ask BOBO mode.
4. **Memorial ›** → **S22**.

### Journey 10: Profile, settings and your data [UI]

1. Home **avatar** → **S30 Profile** → **Settings** → **S14**; each row opens its own page (S14a–g, S28, S24).
2. **Reminders (S14a):** turn BOBO's reminder types on/off and change their times. Your own reminders are no longer here: they're added on Home **[PRD E11]**.
   - **Your reminders (Home S4, under How are you feeling?):** **+ Add** opens label · date · time · Save / Cancel; each waiting one shows its day and time with Remove, and **Now** when it's due. At its time it is also a due card on S7 and the watch Reminders tab; once answered or at the end of that day it moves to S7 Past reminders. Errors: past time, more than 30 days ahead, 6 already waiting, empty label.
3. **Quiet hours (S14b):** start / end, days, **Let friends' hugs through**, **Follow phone's Focus** (simulated). "BOBO never loses energy during quiet hours."
4. **Rest mode (S14c):** **1 day / 3 days / 7 days** → **Start resting**; **End rest** any time.
5. **Colours (S14d):** Honey, Cream, Cocoa, Peach, Mint (unlocked ones only). No accessories (removed 4 Dec 2026).
6. **Memory mode (S14f):** **Only what I save** (default) · **Everything you share** · **Nothing**.
7. **Your data (S14g):** **Export my data** (JSON download) · **Delete all memories** (confirm) · **Delete account** → "Are you sure you want to delete everything? This can't be undone." **No** (default, bigger) / **Yes, delete** (red) → everything deleted → signed out → **S1**.
8. **Connected devices (S28):** Apple Watch / Apple Health (simulated), data toggles, **Disconnect**. **Added 5 Dec:** a **Real Apple Watch (iPhone Shortcut)** card on top: status (Not linked / Linked / Last sync HH:MM) → **Get my sync link** → Sync URL and token (shown once) with **Copy**, and 4 setup steps → the user builds the Shortcut on their iPhone. After the first sync the watch badge reads **Apple Watch** instead of *simulated*. **Make a new sync link** stops the old one; **Disconnect** unlinks it.

### Journey 11: Need help (from any screen)

1. Tap **♡ Need help** in the top bar → **S10** opens straight away. No AI call, nothing to type. BOBO shows **09 relieved**, still (no animation), music off.
2. **Yes** → "I'm glad. I'm here if anything changes." with the help lines folded. **No** → Call 999 as the main button, other lines below. **Not sure** → the lines. The chosen answer stays highlighted (4 Dec).
3. Tap a number → the phone dialler opens (tap-to-call).
4. **Message a friend I trust** → BOBO helps write a short message the user sends **themselves** from their own app.
5. Safety mode freezes HP (72 h shield) and stops music. **Back to BOBO** only appears after the user taps **I'm okay to continue**.

### Journey 13: The watch (simulator) [UI · C52]

1. The watch shows the **flip clock** face with the BOBO complication (energy segments, stress face).
2. **Detection:** a workout or sleep found in watch data → "Looks like a walk. Log it?" → **Yes** / **Not me**.
3. **Stress-reactive BOBO:** the face changes with the 5 stress levels; High → "Breathe with me?".
4. **Quick log:** Meal · Water · Rest · Exercise tiles → one tap → "+20" and a hop.
5. **Animated BOBO:** HP bar (10 segments) and revive stars; fainted → **Revive**.
6. **Smart reminder:** "Water time?" → **Done** (BOBO cheers) / **Later** (BOBO waves, 30 min). Skipped during a workout.
7. **Sticker packs:** pick Party, Cozy or Honest in Settings → BOBO (watch_pack).

**Canvas Watch boards (4 Dec 2026, every design approved one by one):** a black watch with a crown and a cream screen; each screen has an orange title and the time. Nine tabs: **BOBO** (room, HP bar, revive stars; low HP "needs care"; fainted → **Use a revive star**), **Stress** (BOBO's face follows the reading, level card with a slider; Busy / High → **Breathe with BOBO**), **Dial** (complications; **Every size** shows circle, corner, inline and rectangle), **Log** (tiles with today's counts from the server; goal = the number of reminder times for that type; logged card with **Undo**), **Activity** (detected workout / sleep, then Today cards marked AUTO), **Up next** (reminder; after **Done** BOBO cheers with the HP given; after **Later** "I'll ask again at …", 15 min, team decision), **Friends** (the friend's BOBO in their garden with **Hug back**; the memorial garden with **Send a flower**), **Clock** (flip tiles; bedtime look during the user's quiet hours; settings card for 12h / 24h and the night look, saved on the account) and **Stickers** (sticker face, info face, pack picker with a tick). Activity bars with goals are not shown: the app has no sleep, step or exercise goals.

### Journey 14: Quick log with undo [UI · C35]

1. Home **Log** → **S6** → pick a type (Something else asks for a short label) → **When** (now / earlier today) → **Save**.
2. Toast "Logged · Undo" for 10 s → **Undo** removes the log and its energy / growth.

### Journey 12: The live presentation (stage accounts)

Follows the PRD §4 demo script (2 min 50 s): stage Aina's phone + watch + Demo Controls in one window, stage Jason in a second window. Before going on stage: refresh both windows, check AI is on (admin page), set RunPod to 1 always-on worker for the slot.

## 3. What every button does

### Onboarding

| Page | Button | What happens | Next page |
| --- | --- | --- | --- |
| S1 | Start | Begins the tutorial | S25 |
| S1 | Load Demo Experience | Opens the demo sheet | S1b |
| S1 | Sign in (small link) | Goes to the sign-in form | S26 (sign-in tab) |
| S1b | Enter as Aina / Enter as Jason | Signs in to that demo account; resets it if the day changed | S4 |
| S1b | ✕ | Closes the sheet | S1 |
| S25 Part 1 | Done (on the tutorial reminder) | Tutorial HP fills; celebrate | S25 Part 2 notice |
| S25 Part 2 | Continue | Plays neglect → faint → revive → tomb | S26 at the end |
| S25 Part 2 | Skip anytime | Ends the tutorial | S26 |
| S26 | Create account | Validates, creates account, records consent | S2 |
| S26 | Sign in | Checks username + password | S4 (or S2 if no pet yet) |
| S26 | I already have an account / Create one | Switches tab | S26 |
| S2 | Skip (during stork) | Jumps to the end frame | S2 name field |
| S2 | Next | Saves the name (default "BOBO") | S3 (first time) or S4 |
| S3 | Toggles / quiet hours / memory mode / music | Saved at once | same page |
| S3 | Enter BOBO's world | Finishes onboarding | S4 |

### Home and logging

| Page | Button | What happens | Next page |
| --- | --- | --- | --- |
| S4 | Banner (reminder / warning / hug / Replay) | Opens what the banner is about | S7, S21, S13 or toast |
| S4 | Tap BOBO | Bounce animation; one cheerful line | same page |
| S4 | HP bar | Small sheet: "How HP works" (rules in plain words) | same page |
| S4 | A quest | Opens the matching log or check-in | S6 or S5 |
| S4 | Skip (on a quest) | Marks it skipped; no penalty | same page |
| S4 | + Check in | Opens mood check-in | S5 |
| S4 | + Log | Opens quick log | S6 |
| S4 | 👥 | Opens Care Circle | S18 |
| S5 | Mood tile, intensity dots, tags | Selects them | same page |
| S5 | Save | Saves the mood; pet reacts; +10 HP / +5 growth; low mood → shield + S19 | S4 (or S19) |
| S6 | Meal / Water / Walk-exercise / Sleep / Rest / Study break | Saves a log; HP and growth update; matching quest completes | S4 |
| S7 | I've eaten | Meal log, +20 HP, quest done | S4 |
| S7 | Not yet | Shows the follow-up question | S7 (follow-up) |
| S7 | Remind me later ▾ | Snoozes 15 / 30 / 60 min | S4 |
| S7 | Chat with BOBO | Opens chat with the reminder as context | S8 |
| S15 | Done / Later | Same as S7, updates the phone instantly (same screen) or within ~2 s (second device) | same view |
| S15 | Hug back (card on BOBO, when a nudge arrives) | Sends a hug | same view |

### Body and stress

| Page | Button | What happens | Next page |
| --- | --- | --- | --- |
| S16 | Tap a bar | Detail: time, stress level in words, mood at that time | sheet on S16 |
| S16 | Load demo week (empty state) | Loads labelled demo data | S16 with data |
| S16 Week / Month | Make my weekly / monthly report | Opens the report for the span shown (Day has no report button, 5 Dec) | S16r |
| S16r | Tap a day in the week strip | Shows "Tue 1 Dec: 1 happier, 1 harder" | stays |
| S16r | How do I feel today? (empty state) | Opens the check-in | mood check-in |
| S16r | Retry (error) | Loads the report again | S16r |
| S17 | calm / busy | Saves the mood (intensity 3) | S4 |
| S17 | stressed | Saves the mood (intensity 3); offers the hard-day nudge | S19 |
| S17 | Breathe with BOBO | 1-minute guided breathing | S4 |
| S17 | Not now | Closes | S4 |
| S27 | Stress slider | Writes a demo stress reading; pet changes within 1 s | same page |
| S27 | +1 day / +3 days | Moves the demo clock; HP is recalculated | same page (S21 if fainted) |

### Chat, memories, safety

| Page | Button | What happens | Next page |
| --- | --- | --- | --- |
| S8 | Send | Runs the chat pipeline (Journey 4) | S8 (or S10) |
| S8 | Quick reply chip | Sends that text, or saves a log ("I'll try a snack" → snooze 30 min) | S8 |
| S8 | Retry (on a backup reply) | Sends the last message again | S8 |
| S8 | ⋯ → Delete chat history | Confirm sheet → deletes all messages | S8 (empty) |
| S9 | Save / Edit / Not now | Saves, edits, or discards the memory suggestion | S8 |
| S10 | Yes / No / Not sure | Shows the crisis card (999 first for No) | S10 |
| S10 | A phone number | Opens the phone dialler | system |
| S10 | Message a friend I trust | Helps write a message; the user sends it themselves | S10 |
| S10 | I'm okay to continue | Leaves safety mode | where the user was |
| S11 | Search / mood chip / This week | Filters the list | S11 |
| S11 | Replay banner | Opens the Replay | S13 |
| S11 | A memory | Opens it | S12 |
| S11 | Memorial › | Opens the Memorial | S22 |
| S11 | Ask BOBO… | Opens chat in Ask BOBO mode | S8 |
| S12 | Edit → Save | Updates the memory | S12 |
| S12 | Delete → confirm | Hard-deletes the memory | S11 |
| S13 | 👁 on a stat / slide | Hides or shows it on the card | S13 |
| S13 | 9:16 / 1:1 | Switches the card format | S13 |
| S13 | Share | Share sheet, or download if not supported | system / S13 |
| S13 | Download | Saves the PNG | S13 |

### Friends, HP and Memorial

| Page | Button | What happens | Next page |
| --- | --- | --- | --- |
| S18 | Search | Exact username search | S18 |
| S18 | Add friend / Accept / Decline | Sends or answers a request | S18 |
| S18 | 🤗 Hug | Sends a hug (+10 HP for them, up to 3 a day) | S18 |
| S18 | 💬 Want to talk? | Sends "Aina would like to talk" | S18 |
| S18 | A friend's card | Opens their pet and their Memorial | friend view → S22 |
| S19 | Send to N friends | Sends the hard-day nudge to the ticked friends | S4 |
| S19 | Not now | Sends nothing | S4 |
| S20 | Send hug | Hug arrives on the friend's pet within 3 s | S20 closes |
| S21 | Revive BOBO | Uses a star; asks for one care action | S21 (step 2) |
| S21 | Snack / Water / Rest | Saves the log; BOBO wakes at 60% | S4 |
| S21 | Turn on rest mode | Starts rest mode; pauses HP and the revive countdown | S4 (fainted, resting) |
| S21b | I'm okay / Not great / Need help | Closes / opens check-in / opens safety | S22 / S5 / S10 |
| S21b | Visit Memorial | Opens the Memorial | S22 |
| S22 | A tomb | Opens it | S23 |
| S22 | Welcome a new BOBO | Starts a new pet | S2 |
| S23 | Send flowers | +1 flower (once a day per person) | S23 |
| S23 | Share memorial card | Card that never shows the cause + URL/QR footer | system share |

### Me

| Page | Button | What happens | Next page |
| --- | --- | --- | --- |
| S14 | Reminders · quiet hours | Toggle each type, times, quiet hours | sub-page |
| S14 | Memory mode | Ask before saving / I'll save myself / Off | sub-page |
| S14 | Colours | Pick an unlocked colour; no sound (accessories removed 4 Dec 2026) | sub-page |
| S14 | Music | On / off | same page |
| S14 | Rest mode | Pick 1–3 days; shows days left this month | sub-page |
| S14 | Data sources / Load demo week | Shows sources; loads labelled demo week | sub-page |
| S14 | Delete chat history / all memories | Confirm popup → deletes that part | S14 |
| S14 | Delete everything | Confirm popup ("Are you sure…? This can't be undone.", lists what goes) → **No** (default) or **Yes, delete** (red) | S14 or S1 |
| S14 | About BOBO | Opens credits and limits | S24 |
| S14 | Sign out | Ends the session | S1 |

## 4. Special cases

### Access and accounts

| Situation | What happens |
| --- | --- |
| Not signed in, opens any app page | Sent to **S1**; after sign-in, always to **S4 Home** (there are no friend links to return to) |
| Opens the URL or scans the QR on a shared card | Lands on **S1 Welcome** as a Visitor (signed-in users go to **S4**) |
| Session expired mid-use | Toast "Please sign in again" → **S26**; what they typed in chat is kept in the box |
| Signed in, opens S1 or S26 | Sent to **S4** |
| Signed in but has no pet yet (e.g. closed the app during S2) | Sent to **S2** |
| Pet is dead and no new BOBO yet | **S21b** first, then **S22** with "Welcome a new BOBO" |
| Real account calls a Demo Controls route | Server refuses (403); the panel never shows for real accounts |
| Demo account opens Delete everything or changes username/email | Row is greyed out: "Demo accounts reset every night" |
| Two judges use the same demo account | Both see the same data; acceptable for the hackathon |
| Day changes while a demo account is open | The next request reloads the demo seed; toast "Demo data was refreshed" |
| Visitor refreshes during the tutorial | The tutorial restarts from Part 1 |
| Under 18 | Can't create an account (box can't be skipped) |

### Loading, empty and error states

| Page | Loading | No data yet | Error / offline |
| --- | --- | --- | --- |
| S4 Home | Pet outline + grey bars | "No watch data. Load demo week or log something." | Last saved view + banner "You're offline. Changes will be saved when you're back." |
| S16 Body | Grey chart placeholders | "No watch data. Load demo week or import a file." | "Couldn't load your Body data." + Retry |
| S16r Report | "Making your report…" | "No check-ins this week yet. Tell BOBO how you feel, and your report starts there." + check-in button | "Couldn't make your report." + Retry |
| S8 Chat | Typing dots | BOBO says hi and offers 3 quick replies | Backup reply + Retry (message is not lost) |
| S11 Memories | Grey cards | "No memories yet. When something good happens, BOBO will ask if you want to save it." | "Couldn't load memories." + Retry |
| S13 Replay | "Drawing your week…" | "Not enough this week yet. Log a few things and come back." | "Couldn't make the card." + Retry |
| S22 Memorial | Grey tombs | "No tombs. Long may BOBO live 💛" | "Couldn't load the Memorial." + Retry |
| S18 Friends | Grey cards | "No friends yet. Add a friend by username or friend code." | "Couldn't load friends." + Retry |

- **Offline taps** (logs, check-ins) are queued in the browser and sent when the network returns; the screen updates at once. Chat needs the network: "You're offline. BOBO will reply when you're back."
- **Double taps** never give a reward twice (the server ignores repeats).

### Time and HP rules users might notice

| Situation | What happens |
| --- | --- |
| Quiet hours | No reminders, stress checks, warnings, faints or deaths are shown. Missed care is still counted, but HP deductions are held and applied when quiet hours end (still max 40 per day) |
| Rest mode on | HP doesn't drop; Home shows "Rest mode · 2 days left"; reminders are softer |
| Daily "How are you today?" prompt dismissed | It doesn't come back until the next day (stored per day) |
| Rest mode on while fainted | The 24 h revive countdown is paused; when rest mode ends it resumes from the time left |
| Hard-time shield on | No HP loss for 72 h; Home shows "BOBO is staying close to you" |
| Safety mode on | Chat stays in safety mode until "I'm okay to continue"; music stops; HP frozen |
| HP already 100 | Care actions still save the log; HP stays 100 |
| Same care action within 3 h | Log saved, no extra HP (no message, so it doesn't feel like a penalty) |
| AI turned off (budget kill switch) | Every chat gets a labelled backup reply; nothing else changes |

### Device and browser

| Situation | What happens |
| --- | --- |
| Reduced motion on | Stork and animations become still images |
| No share sheet | Share downloads the PNG instead |
| Sound blocked by the browser | Music starts after the first tap |
| Tab hidden | Friend polling slows to every 30 s; music pauses |
| Phone width 360–430 px | Single-column layout; watch opens from the ⌚ toggle |
| Desktop | Phone + watch side by side (+ Demo Controls for demo accounts) |

## 5. Navigation map

```
Visitor:
 S1 Welcome ──Meet your BOBO──▶ S25 Tutorial (4 steps, Skip) ──▶ S26 Create account ──▶ S2 Stork ──▶ S2b Name ──▶ S4 Home
     ├─Sign in──▶ S26 Sign in ──▶ S4 Home
     └─Try the demo first──▶ S1b ──Aina / Jason──▶ S4 Home (demo)

Signed in (5 tabs + top bar on every screen):
 ┌ Home S4 ── S5 check-in · S6 log · S7 reminder · S17 stress check · S19 hard-day share · S21 faint · avatar → S30 Profile ── S14 Settings ── S14a–g · S28 Devices · S24 About · Sign out → S1
 ├ Body S16 ── Day / Week / Month · S16r report · S17
 ├ Chat S8 ── S9 save memory / Ask BOBO · S10 safety mode
 ├ Memories S11 ── S12 detail · S13 weekly recap
 └ Friends S18 ── S29 friend's garden · S22 Memorial garden · Welcome a new BOBO → S2
 Top bar: Need help → S10 (any screen)
 Desktop: S15 watch beside the phone (simulated)
 Friend's app: S20 nudge (phone + watch)
```

## 6. Things that appear on every screen

- **Top bar:** page title, **♡ Need help** (sound lives in Settings → Music, sound & motion) (always works, even offline: crisis numbers are stored in the app).
- **Bottom tabs [UI]:** Home · Body · Chat · Memories · Friends. Hidden during onboarding, S10 safety mode and full-screen sheets.
- **Labels:** every demo value shows "demo"; backup replies show "backup reply"; the watch shows "simulated".
- **Toasts:** short, bottom of screen, 3 s, never blaming ("Saved", "Hug sent").

## 7. Home banner order (only one at a time)

When several things are waiting, Home shows the highest one; the rest wait their turn.

| Priority | Banner |
| --- | --- |
| 1 | BOBO fainted: **Revive (n left)** + time left (or "paused" in rest mode) |
| 2 | HP 20% warning |
| 3 | HP 40% warning + rest mode offer |
| 4 | Friend nudge ("would like to talk" / "could use some company") |
| 5 | Active reminder (meal, water, rest) |
| 6 | Daily "How are you today?" prompt |

- No faint or death banners during quiet hours (F14).
- Safety mode is not a banner: it takes over the whole screen (S10). The stress check opens as its own sheet (S17). A received hug shows as a toast and the heart animation.

**Where hidden items still show**

| Item | Where |
| --- | --- |
| HP warnings | HP bar (always visible, number + colour) |
| Friend nudges | Red dot on 👥 Friends; full list in S18 |
| Reminders | Watch simulator; 🔔 icon on Home opens waiting reminders |
| Daily prompt | "Check in" button on Home |
| Life Replay ready | Banner in the Memories tab (S11) |
| Colour unlock | Dot on Me > Colours (silent, D21) |

## 8. Decisions in this document (team, 29 Nov)

| # | Decision | Status |
| --- | --- | --- |
| 1 | **Rest mode while fainted (option B):** rest mode pauses the 24 h revive clock as well as HP loss; the normal limit still applies (max 3 days, once a month); when rest mode ends, the clock continues from where it paused. Option A was rejected because the rest mode button on S21 would look like it saves BOBO when it doesn't | Agreed |
| 2 | **Need help** opens S10 directly, with no AI call; crisis numbers work offline | Agreed |
| 3 | **Offline logs** are queued and sent later; chat is not queued (it must pass the live safety check). HP rules use the time the user logged it, not the time it reached the server | Agreed |
| 4 | **Delete everything:** a delete button + one confirm popup ("Are you sure you want to delete everything? This can't be undone."), listing chats, memories, Memorial, all data; **No** (default, bigger) and **Yes, delete** (red) | Agreed |
| 5 | **Home shows one banner at a time**, by the priority in section 7 | Agreed |
| 6 | **Share to promote, username to connect:** URL + QR + "Meet your own BOBO" only on share cards (S13 Life Replay, S23 memorial card, which never shows the cause). Care Circle (S18) uses username search only: no QR or invite links for friends. So there are no friend links to return to: after sign-in, users always go to S4 Home; a card's URL or QR opens S1 Welcome | Agreed |
