# 08 · Decisions needing approval

Each decision has a recommendation. Approving the proposal with "as recommended" approves all of them. Nothing here changes the official app; these are for the v6 preview, and noted for the official build where relevant.

| # | Decision | Options | Recommendation | Why |
| --- | --- | --- | --- | --- |
| **D1** | Show "＋ Add a memory" (manual save)? | (a) Yes, in the preview, labelled as beyond the official screen; (b) No | **(a) Yes** | PRD F08 says "Manual save also available" and the API supports it; only the official button is missing. It also gives the empty state a way forward |
| **D2** | Show mood check-ins on the timeline ("user-approved mood journal entries")? | (a) Only memories the user saved, with their chosen mood; (b) Also list every check-in, which needs a new official moods API | **(a)** | (b) is a backend change. With (a), a check-in note becomes a memory only when the user saves it, which keeps consent clear |
| **D3** | Show "BOBO's guess" mood labels? | (a) Style ready, but no guess is ever created (matches the official server); (b) Simulate guesses on Chat-saved memories, labelled | **(a)** | Inventing a mood label is close to inventing data. The visual difference is still shown in the mockup legend |
| **D4** | Which week does Life Replay use? | (a) 7 days ending today (official Replay); (b) Monday–Sunday (official Memories) | **(a)** for the preview, and flag the mismatch to the backend team | Keeps the official Replay rule. "Your week" on a Wednesday still has 7 days of data |
| **D5** | Where does "Your life grows a little life." go? | (a) Summary slide only, under #MyBOBOWeek; (b) Every card footer; (c) Not on cards | **(a)** | Keeps every footer short and readable at phone size, and puts the brand line on the card people post most |
| **D6** | Demo week and session data on Replay | (a) Demo week by default, plus real session events (Chat memories, picnic unlock, Jason's hug), each labelled; (b) Demo week only; (c) Session only | **(a)** | Demo scene 9 needs a full week; the session events show the chain working. Labels keep it honest |
| **D7** | "Sharing can unlock a small accessory" (PRD F11) | (a) Leave out until reward rules (U14) are decided; (b) Show a labelled placeholder | **(a)** | Growth and reward mechanics must not be finalised (brief). Sharing stays free of rewards for now |
| **D8** | Persona slide art | (a) Use the existing hero sprite (18) for every persona; (b) A different existing sprite per persona | **(a)** | No new mapping between personas and expressions without approval (U1, U6) |
| **D9** | Memorial link on Our Memories | (a) Shown disabled, "later preview"; (b) Hidden until v8 | **(a)** | Matches the official S11 layout and the PRD, without building the Memorial |
| **D10** | New copy lines (not in official files) | Approve as written or edit | Approve | The lines: "Your memories are safe. Check your connection and try again."; "Saved only when you tap Save. Only you can see it."; the detail privacy line; "Discard changes?"; "Add a title"; "From your saved memories"; "(3 logs or check-ins make a week.)"; "Preview: the image is made in your browser and not uploaded."; "Same eye toggles as the 9:16 card; your choices carry over." |
| **D11** | CTA punctuation | (a) "Meet your own BOBO" (PRD F11 and official card); (b) "Meet your own BOBO." (as written in the brief) | **(a)** | Matches the approved PRD; the brief's full stop looks like sentence punctuation |

## Already decided (no action needed)

- Scrapbook look built only from Concept F tokens, sprites and approved art.
- Private Replay lines (stress, HRV, HP, chats, best memory) hidden by default.
- URL and QR stay labelled placeholders (U9).
- Ask BOBO answers are simulated and labelled; the AI pipeline is not changed.
- Everything is temporary browser storage, labelled; nothing is sent to a server.

## What happens after approval

I build "BOBO - Preview v6" from a copy of v5 following `04 Implementation scope.md`, run `07 Testing plan.md`, and deliver it with a testing report, changelog, known limitations, preserved features and screenshots, as with v5. Then I stop for your review.
