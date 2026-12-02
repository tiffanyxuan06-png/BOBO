# Changelog: first-run preview v3 → v4

1 December 2026. Preview v4 is a copy of preview v3 with only the changes listed below. Preview v3 itself is untouched.

## Files changed

| File | Change |
| --- | --- |
| `home.js` | Working bottom tabs, the More sheet, the Body tab with its shared demo health data, the placeholder pages, and the window and Weather report going to the Body tab. The old Body sheet was retired. |
| `home.css` | Styles for the tab buttons (the v3 look is kept by wrapping the v3 span), the Body page and the placeholder pages. Only colours already used in v3 are used. |
| `fr.js` | Tabs locked during the tour. A new review shortcut "New BOBO after a passing" plays the replay. Notes updated. Fixed a v3 side-panel bug where pressing "Sign in" twice opened Create account. |
| `index.html` | Title and banner say v4. New sections: "What changed in v4", "v4 testing", "Body tab and More · v4". Doc changes to make later and Still open were updated. |
| `V4_TEST_RESULTS.txt` | New: output of the round 1 checks |

No art, sprites, sounds, stork code or Concept F room code changed.

## Changes

1. **Bottom tabs:** they were Home · Chat · Memories · Friends · Me, as labels that couldn't be tapped. They're now **Home · Body · Chat · Memories · More**, and every one can be tapped. The selected tab gets `aria-current` and the same apricot pill as before, and each target is 52 px. The bar's colours, type and spacing match v3 (see `nav_before_after.png`).
2. **Body tab:** one Body view now serves the tab, the window and Weather report. It has:
   - date navigation for today and up to 6 days back
   - the stress score with a 15-minute timeline (sleep shaded, your check-in as a dot), a time-of-day picker, and the calmest and busiest times
   - HRV with a 7-day line, plus sleep, steps and workout minutes
   - "From your watch · demo data"
   - "How do I feel today?", which opens the existing ☺ Check in
   - Breathe with BOBO
   - a note that BOBO's ♥ HP is separate from your health
3. **Stress mismatch fixed:** the Body "now" score reads the same value as the window tag and Weather report. v3's sheet always said "Steady · 41".
4. **More:** a sheet in the Watch-sheet style, above the tab bar, with two rows: 🏝 Friends · Care Circle and ☺ Me.
5. **Placeholders:** Chat, Memories, Friends · Care Circle and Me show "Not available in this preview" and a Back to Home button.
6. **Stork replay:** the same 9 s opening with Skip plays for a new BOBO after a permanent passing. Revival, returning to the app and regular sign-in still don't play it.
7. **The tour can't be escaped through the tabs:** they're locked while the tour runs.

## Unchanged

- **Concept F Home:** layout, dimensions, BOBO at 150 px and its sprites, the name tag, LV and growth bar, the HP sticker and stars, the room, window and weather, the lamp, bowl and cup, the locked picnic blanket and bedroom, the dialogue box, the sticky notes, the hugs pill, Check in, Log and Weather report, and all colours, type, spacing and animations.
- **Onboarding:** Part 1 required, Part 2 skippable, demo before registration, direct sign-in, no guest mode, Aina and Jason inside Sign in, no Demo Controls.
- **Other approved items:** the Watch sheet and watch frame, the stork art, sounds and story, the colour unlock wording, the emotion v2.2 lines already in v3, the AI pipeline, and the HP values (still marked as examples).
