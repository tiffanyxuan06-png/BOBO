# Preview v5 testing report

1 December 2026. Headless Chromium (Playwright) on the preview files, at 360 × 780, 390 × 844 and 430 × 932 px. Raw results and the test scripts are in `test results/`.

**What this proves:** how the v5 front end looks and behaves with simulated data. **What it doesn't prove:** anything about the real AI, Qwen3Guard, the keyword check, sign-in, the database, the server rate limit, real offline detection or production safety. None of that is involved.

## Summary

| Suite | Result |
| --- | --- |
| v5 Chat checks (new) | **238 / 238 pass** (78 checks × 3 widths, plus tour, reduced motion and page errors) |
| v4 suite run on v5 | **94 / 94 pass** (the one check that expected the Chat placeholder now checks that Chat opens) |
| Home and Body vs v4, pixel comparison | **54 / 54 screens identical** inside the phone frame (the one 1-px difference is on the frame's rounded corner, which also shows in the v4-vs-v4 control) |

## Chat checks (each at 360, 390 and 430 px unless noted)

| Area | Checks | Type |
| --- | --- | --- |
| Tour | Tabs locked; tapping Chat doesn't leave the tour (once) | Automated |
| Navigation | Chat tab opens Chat and is highlighted; Concept F top bar kept; ♥ Need help at the same position as on Home; header sprite and "BOBO is an AI, not a therapist." visible; "Simulated replies · preview" label | Automated |
| Empty state | Official greeting; the three official quick replies | Automated |
| Home → Chat | The real **Chat with BOBO** button on the meal reminder opens Chat; reminder sticky note; reminder still waiting in 🔔; reminder quick replies; "I'll try a snack" snoozes it. The real **Talk to BOBO** button opens Chat with "You said: sad" and the comfort face 15 | Automated |
| Sending | Send disabled when empty or spaces only; empty Enter sends nothing; counter from 900; 1,000-character limit; your bubble; typing dots with "BOBO is typing…" and no streamed text; Send disabled while BOBO types; textarea keeps focus after tapping Send; replies labelled "Simulated reply · preview"; +5 HP shown as an example value | Automated |
| Faces (PRD reply-face rule) | anxious 28 → 09, sad 25 → 15, angry 27 → 09, crying 26 → 15, happy 18, calm 09, celebrate 31, backup 30; context quick replies change with the reply | Automated, simulated replies |
| Little wins | Card with Save / Edit / Not now; shows only your own words; "Nothing is saved unless you tap Save"; **nothing saved before consent**; Not now saves nothing; Edit text survives a redraw; Edit → Save keeps your edit; "Saved to your Memories" + preview-only note; See Memories opens the placeholder that says it isn't available; conversation kept across tabs | Automated (in-tab memory only) |
| Backup and failures | backup reply label + Retry, face 30; Retry sends the last message again; offline: error, text kept, nothing sent, no promise of automatic delivery, "Try again"; back online: Try again sends; send failure keeps the text; 7 messages in a minute shows "Let's slow down a little." with the text kept | Automated, simulated triggers |
| Safety | Safety fallback text and label; Need help highlighted, cleared on the next message; polite decline labelled; a stand-in phrase opens the labelled safety-mode placeholder, with no cheerful reply and Need help reachable | Automated, simulated. **Not** the real keyword check, classifier or S10 |
| Break | 30-minute break line with Take a break / Keep chatting | Automated, time simulated |
| Delete history | ⋯ → Delete chat history → confirmation with Cancel / Delete; tab bar stays visible; Cancel keeps messages; Delete returns to the greeting; saved memories are kept | Automated (screen only) |
| Long chats | List scrolls inside; top bar, composer and tabs stay fixed; reading older messages isn't interrupted by a reply; "↓ New message" appears and jumps to the latest | Automated |
| Layout | No horizontal overflow (chat and memory card); every Chat button, textarea and tab at least 44 × 44 px | Automated |
| Keyboard | With the phone 330 px shorter (standing in for an open keyboard): composer visible above the tabs, latest message at the bottom of the list | Automated **stand-in**; a real keyboard wasn't tested |
| Reduced motion | Replies arrive and faces still follow the rule (once) | Automated |
| Errors | No page errors (once) | Automated |

## Regression: Home and Body vs v4

`scripts/px5b.js` captured 18 screens per width in v4 and v5 (9 Home states, Watch sheet, Body today steady / high / no data, Body 3 days ago, Body scrolled to the bottom, More, Me placeholder, Memories placeholder) and compared every pixel inside the phone frame (threshold 40). All 54 are identical. A first run without hiding the review-board banner showed small seams on BOBO's sprite, because v5's longer banner moves the phone on the page and the browser resamples the pixel art at a different offset; with the banners hidden on both pages the screens match exactly. Side-by-side examples are in `screenshots/regression/`.

## Fixed during testing

- Test-script issues only (selectors, and the 6-a-minute limit correctly blocking later test messages). No preview bug was found after the first build.

## Not tested

Real phones, Safari / iOS, Android Chrome, a real on-screen keyboard, a real screen reader, slow networks (register U13). Real AI, safety, sign-in and storage (see `03 Known limitations.md`).
