# Preview v5 proposal: Chat with BOBO

1 December 2026. This is a proposal for yj's approval: **nothing is built yet.** The visual is `chat_proposal_mock.png`. The HTML source is in `mock/`; it's a static mock, not the preview.

## Starting points

- **Official Chat (repo):**
  - `public/js/views/chat.js` (S8) and `chat_rules.js`. They set the header disclosure, the greeting "Hi! I'm here. How was your day?", three quick replies, typing dots with no streaming, the reply-face rule, the backup label with Retry, the error text, and the 30-minute break line.
  - `memories.js` `saveMemoryCard` (S9): "Save this little win?" with Save / Edit / Not now.
  - `reminder.js`: "Chat with BOBO" opens Chat, and the server adds the reminder to BOBO's context.
  - `crisis.js` (S10).
  - The functionality exists; v5 designs how it looks and feels.
- **Approved specs:**
  - App Flow Journey 4 and the S8, S9 and S10 rows.
  - PRD F04, F08, F12 and §10 (the decision table and emote tags).
  - The PRD reply-face rule: sad → 25 then 15; crying → 26 then 15; angry → 27 then 09; anxious → 28 then 09; happy 18; calm 09; celebrate 31; backup 30.
  - Concept F and the approved v4 tab bar.
- **Not invented:** no new emotion mappings, no new copy rules for the AI, no AI pipeline change. Emotion & Context v2.2 stays as it is (register U1), and the mood-to-expression mapping stays open (U6).

## Proposed layout (top to bottom)

1. **Concept F top bar, reused as is:** the name tag with LV and the growth bar, ♪, and ♥ Need help. The PRD requires Need help and music on every screen.
2. **Chat header card:** BOBO's sprite (58 px) in a small frame using the room's wallpaper pattern, then "BOBO" and **"BOBO is an AI, not a therapist."** The face changes with each reply using the reply-face rule. The ⋯ menu holds the existing "Delete chat history".
3. **Message list** on the dotted wall pattern:
   - **BOBO's bubbles** are Concept F dialogue boxes, with the apricot **BOBO** name tag, ink border and bottom shadow, so Chat feels like the Home dialogue continuing.
   - **Your bubbles** are apricot-soft and right-aligned.
4. **Composer:** a textarea ("Tell BOBO about your day…") and an apricot **Send** chip, at least 44 px, sitting above the tab bar. The 1,000-character limit is the official one.
5. **Tab bar** from v4, with Chat highlighted.
6. A **"Simulated replies · preview"** tag in the preview only, in the demo-blue style.

## States (all from the official build; only the look is new)

| State | What shows | Reused from |
| --- | --- | --- |
| Empty | The greeting and 3 quick replies: "I had a good day", "I'm feeling tired", "Can we just chat?" | `chat_rules.js` |
| From a reminder | A sticky note, "From your reminder · Have you eaten yet?…", then BOBO's reminder line. The reminder stays in 🔔 until answered. | Today's tiny things sticky note; App Flow S7 → S8 |
| Typing / loading | A BOBO bubble with • • • ("BOBO is typing…" for screen readers). No word-by-word text. | `chat.js` |
| Normal reply | The checked reply. BOBO's face follows its emote tag for about 1.5 s, then the comfort face. +5 HP once a day (an example value, still pending). | PRD §10, reply-face rule |
| Quick replies after a reply | Chips such as "I'll try a snack" (snoozes the reminder 30 min), "Not now", "Breathe with me" | App Flow S8 rows, Concept F actions |
| Save this little win? | A sticky-note card with the summary and **Save** / **Edit** / **Not now**, plus "Nothing is saved unless you tap Save". After Save: "Saved to your Memories. See Memories" (links to the Memories tab). | S9, `saveMemoryCard` |
| Backup reply | A fixed reply with a **"backup reply"** label and **Retry**. Face 30 confused. | App Flow Journey 4 |
| Send failed or offline | Red line under the composer: "You're offline. BOBO will reply when you're back." Your text stays in the box. | `sendFailure` |
| Sending too fast | "Let's slow down a little. Try again in a moment." | App Flow |
| Safety fallback | "I'm here with you. Want to tell me more?" with a rose border, and **Need help** gets a highlight ring | PRD §10 decision table |
| Safety mode (S10) | Takes over the screen, exactly as today. v5 shows a labelled placeholder and doesn't restyle S10. | `crisis.js` |
| Long chat | After 30 minutes: "We've been chatting for a while. How about a little break…" | `BREAK_TEXT` |

## How you move between screens

- **Home → Chat:**
  - The Chat tab.
  - **Chat with BOBO** on a reminder bubble opens Chat with that reminder as context. This replaces v4's "Opening our chat…" overlay.
  - **Talk to BOBO** in a hard moment.
- **Chat → Home:** the Home tab. The conversation is kept while the app is open, as in the official build.
- **Chat → Memories:** "See Memories" after saving. In v5 this still opens the v4 placeholder until v6.
- **Ask BOBO about your memories** (from Memories) opens Chat in Ask mode. It's designed with v6, because its entry point lives in Memories.

## Reused components

The Concept F top bar, dialogue box with name tag, `.chip` buttons, sticky notes, room wallpaper pattern, the v4 tab bar and the demo-blue label. Original sprites only. I add no new colours, fonts or icons. The only new combinations are the chat header card and your bubble, which use existing tokens.

## Files v5 would change (after approval)

It would be a copy of v4:

- `home.js`: Chat tab page, states and simulated replies; "Chat with BOBO" and "Talk to BOBO" open the Chat tab.
- `home.css`: chat styles.
- `fr.js` and `index.html`: notes and a "Chat states" review shortcut.

Home, Body, the tour, the stork and Watch stay unchanged and are pixel-checked against v4.

## Responsive behaviour

The mock was checked at 360, 390 and 430 px with no horizontal overflow. Bubbles take up to 86% of the width, and quick replies wrap. Only the message list scrolls: the top bar, the composer and the tabs stay fixed.

## Recommendations for the judging criteria

- **Viral Potential:**
  - The "Save this little win?" card is where shareable moments start; each save feeds the v6 Life Replay.
  - Keep the card warm and visible as a sticky note.
- **Practical Functionality:**
  - Reminder → Chat → snack or snooze closes the loop in two taps.
  - Quick replies save typing.
  - Retry and the kept text mean no message is lost.
- **Clarity & UX:**
  - The same dialogue box as Home, so Chat feels like part of BOBO's room, not a generic chatbot.
  - The AI disclosure is always visible.
  - Simulated replies and backup replies are clearly labelled.
  - Need help is always one tap away.

## Open questions for yj

1. Should the chat header keep the Concept F top bar (name, LV, ♪, Need help) above it, as in the mock (consistent, but uses about 60 px), or fold Need help and ♪ into the chat header to give messages more room? I recommend keeping the top bar, for consistency and so the safety button is always in the same place.
2. In the preview, simulated replies will be a small fixed set picked from what you type (for example "stressed", "eat", "finished"). Is that acceptable, as long as every reply is labelled "Simulated"?
