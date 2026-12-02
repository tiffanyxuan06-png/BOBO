# Known limitations: preview v4

## What works where

| Status | Items |
| --- | --- |
| **Working in the preview** | Bottom tabs, the More sheet, the Body tab (dates, timeline, time picker, rows), the window and Weather report going to Body, the tour lock, the stork replay path, and all of the v3 flows |
| **Simulated** | All health numbers: a fixed demo week, today's "now" taken from the Home scenario, and steps that depend on the time of day. Sign-in, demo accounts, the watch, hugs, the Part 1 completion token and the replay entry (a review shortcut) are simulated too. |
| **Partly built** | Body detail is a time slider rather than tap-a-bar (bars are too small for 44 px targets). "Breathe with BOBO" goes back to Home with a tip rather than starting a breathing screen, the same as v3. |
| **Not built (placeholders)** | Chat, Memories (incl. Life Replay and the Memorial), Friends · Care Circle, Me |

## Limitations

- **L1:** Chat, Memories, Friends · Care Circle and Me are placeholders, not finished screens. The approved Care Circle assets v2 are kept for when they're built.
- **L2:** The Friends row in More has no nudge dot, because the preview has no nudge state. The PRD puts a red dot on Friends.
- **L3:** The real entry for a new BOBO (Memorial → "Welcome a new BOBO") lives in Memories, which isn't in this preview. The replay can only be reached from the review shortcut.
- **L4:** The Memorial being kept after a new BOBO arrives is described but can't be shown, because Memories isn't built.
- **L5:** The real revive (Faint sheet S21) isn't in the preview. Only the tutorial's revive card is.
- **L6:** Jason's demo Home is the same simulated state as Aina's (meal reminder, pet name BOBO). This was already true in v3. The real demo accounts have their own data on the server.
- **L7:** Workout minutes are in the official data model but not in the official Body screen or API yet (see the testing report).
- **L8:** The Watch sheet shows no stress score (as approved), so it has nothing to keep in sync with Body.
- **L9:** The preview's date labels use the viewer's own date and time zone.
- **L10:** It was tested in Chromium only. Not on Safari or iOS, not with a real screen reader, and not on a real phone.
- **L11:** The room, stork and box art are still placeholders. The HP mechanics are still examples.
- **L12:** Emotion & Context v2.2 has no separate approved spec file. Only "experimental preview v2" was supplied. The v2.2 lines already in v3 are unchanged.
