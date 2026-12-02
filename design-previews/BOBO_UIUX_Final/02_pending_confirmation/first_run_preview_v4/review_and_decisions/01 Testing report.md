# BOBO first-run preview v4: testing report

1 December 2026. These tests ran in headless Chromium in a cloud container, at phone widths 360, 390 and 430 px, with Playwright scripts that click the real preview buttons. Both rounds passed in full: **117 of 117 checks**. The raw output is in `screenshots/verification/automated_checks_round1.txt` and `automated_checks_round2.txt`.

**Scope:** this tests the preview, which is a front-end simulation. No real sign-in, server, database, AI, watch or health data is involved, so nothing here proves production behaviour.

## Round 1: build checks (94 checks)

| Area | What was checked | Result |
| --- | --- | --- |
| Onboarding | Welcome → Part 1 on the live Home: no Skip, the three required taps, tabs locked (aria-disabled) | Pass |
| Onboarding | Part 2 notice offers Skip → Create account; Create account works once the form is valid | Pass |
| Bypass | Opening Create account before Part 1 sends you to the tour; an unknown username points to the tour | Pass |
| Sign-in | Returning user ("cindy") and the Aina demo account go straight to Home, with no stork | Pass |
| Stork | 9 s opening, Skip, "Your life grows a little life." + "Meet Your BOBO", reduced motion shows a still final frame | Pass |
| Replay | "New BOBO after a passing" plays the stork with Skip → Name → a fresh Home | Pass |
| Tabs (each width) | 5 tabs, each target 52 px, the selected tab highlighted, More highlighted while open | Pass |
| Body (each width) | The window and Weather report open it; no horizontal overflow; More, Friends, Me, Chat and Memories open; placeholders say "Not available in this preview"; Back to Home works | Pass |
| Shared data | Window tag = Weather report = Body "now" for relaxed 18, steady 38, busy 62 and high 84 | Pass |
| Body | ◀ / ▶ dates (today and up to 6 days back), time-of-day picker, demo label, HP note, check-in dot, no-data state, HP unchanged by browsing | Pass |
| Concept F | Meal Done (+HP, quest), ⌚ Watch sheet and Send hug, hugs pill, lamp, Check in, Log, HP sticker | Pass |
| Coach marks | The coach card stays inside the phone at 360 and 430 px | Pass |
| Errors | No page errors | Pass |

## Round 2: follow-up verification (23 checks)

| Item you asked about | Finding | Result |
| --- | --- | --- |
| Scroll to "Breathe with BOBO" and the HP text | At 360 px the Body content is 809 px tall in a 712 px area and scrolls by 97 px. At 390 px it's 809 px in 776 px and scrolls by 33 px. At 430 px everything fits. After scrolling, the button and the text are fully above the tab bar at every width, and the button can be tapped. See `screenshots/verification/body_scrolled_*.png`. | Pass |
| Jason's demo sign-in | Sign in → the small "Demo accounts" link → **Enter as Jason** opens the Concept F Home as a demo account with no stork. The Body tab shows the demo label. Typing "jason" into the sign-in form points to the Demo accounts link, as approved in v3. | Pass, but see limitation L6 |
| Full tutorial Part 2 (after a real Part 1) | Notice (Watch Part 2 / Skip to sign up) → 40% Home step → 20% Home step → Faint card [Revive] → "BOBO is back" → Goodbye [Visit the Memorial] → Memorial [Finish tour] → Create account. Every step has "Skip the rest", and skipping mid-way also goes to Create account. | Pass |
| Nine-second stork | Measured from the tap: the animation clock reached 9.0 s at 9.00 s of real time, and the ending text began fading in at 8.31 s (storyboard: 8–9 s). | Pass |
| Revival never plays the stork | The Part 2 Revive → "BOBO is back" path never opens the stork. The preview has no other revival path: the real revive lives in the app's Faint sheet, which isn't in this preview. | Pass, for the tutorial only |
| Concept F Home unchanged | Compared pixel by pixel with v3 at 3 widths × 9 Home situations plus the Watch sheet (30 screens). Everything above the tab bar matches. The only exception is a 1-pixel row of border anti-aliasing in 8 screens, which a repeat run of v3 against itself shows is rendering noise rather than a layout change. BOBO is 150 px at every width. | Pass |
| No page errors | None | Pass |

## Workout data: official model or preview only?

The official data model supports workouts, but the official Body screen doesn't show them yet.

- **Backend Schema v1.1:** `body_signals.workout` is a 0/1 flag on each 15-minute reading ("Counts as exercise").
- **Repo `server/demo.ts`:** the demo week writes workout blocks.
- **Repo Body API and S16 screen (`server/body.ts`, `public/js/views/body.js`, `body_rules.js`):** they return and show sleep, steps, calmest and busiest time, but **no workout minutes**.
- **Preview v4:** shows workout minutes as the number of workout blocks × 15, using its own fixed demo numbers. Building it for real would mean adding workout minutes to the Body summary, a small change to the official app that would need approval.

## What could not be tested here

- Real devices, Safari or iOS, a real screen reader, and slow networks. Only Chromium was used.
- Sound playback. The sounds are placeholders and the browser was muted.
- Anything on a server: sign-in, demo isolation, HP rules, AI.
