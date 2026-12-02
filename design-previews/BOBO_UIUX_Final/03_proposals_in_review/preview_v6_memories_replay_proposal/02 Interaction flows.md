# 02 · Interaction flows

All flows start from the approved v5. "Memory list" means the one temporary list in the browser tab that v5 Chat already fills (`SAVED`), extended to hold the demo week too.

## F1. The main chain: Chat → Save → Our Memories → Life Replay → Share

| Step | User does | Preview does | Screen |
| --- | --- | --- | --- |
| 1 | Chats with BOBO and mentions a win ("I finished my assignment a day early") | BOBO replies and offers "Save this little win?" with **Save / Edit / Not now** (v5, unchanged) | Chat |
| 2 | Taps **Save** | Adds the memory to the memory list with source "chat", today's date and no mood. Shows "Saved to your Memories ♡" + **📔 See Memories** (v5) | Chat |
| 2a | Taps **Not now** | Nothing is added (as official) | Chat |
| 3 | Taps **See Memories** (or the Memories tab) | Opens Our Memories with the new note on top, "Just saved" ribbon, scrolled into view | Memories timeline |
| 4 | Taps the note | Opens memory detail | Detail |
| 5 | Taps ‹ Our Memories, then the Replay banner | Opens Life Replay at slide 1 | Replay |
| 6 | Taps › through slides 2–6 | Each slide shows only real data; hidden lines stay hidden | Replay |
| 7 | Turns an eye toggle off (e.g. Meals) | The line disappears from this slide and the summary | Replay |
| 8 | Picks 9:16 or 1:1, taps **Share** | Share sheet with the PNG, or Download fallback; toast | Replay |

## F2. Browse, search and filter

1. Open Memories → timeline, newest date first.
2. Type in Search → after 300 ms the list filters by title and text; the count line updates and is announced (`role="status"`).
3. Tap a mood chip → only memories whose mood is that mood (user or, if approved, AI guess). Tap again to turn it off. One mood at a time, as official.
4. Tap "This week" → week navigation appears (◀ This week · 30 Nov – 6 Dec ▶). ◀ goes back a week; ▶ is disabled on the current week.
5. No results → "No memories match. Try another word or mood." + Clear search, which resets all three filters.

## F3. Edit a memory

1. Detail → **Edit**.
2. Change title (1–80), text (0–1,000) or mood (one of 6, or No mood).
3. **Save** → back to detail with the changes and toast "Saved". Empty title disables Save with "Add a title".
4. **Cancel** or ‹ → back with no change. If something changed, ask "Discard changes?" (Keep editing first).

## F4. Delete a memory

1. Detail → **Delete** → sheet "Delete this memory? BOBO won't remember it any more."
2. Focus is on **Keep it**. Esc or Keep it closes the sheet with no change.
3. **Delete** → the memory is removed from the memory list → back to timeline → toast "Memory deleted".
4. It is no longer found by search, Ask BOBO or Life Replay ("Best memory" falls back to the next memory, or the line hides).
5. Need help stays tappable while the sheet is open.

## F5. Add a memory (if D1 is approved)

1. Timeline or empty state → **＋ Add a memory**.
2. Enter title, optional text and optional mood → **Save** (disabled until there is a title).
3. Back to timeline with the note on top, source "Added by you", toast "Saved to your Memories."
4. Cancel → nothing is saved.

## F6. Ask BOBO

1. Timeline → **💬 Ask BOBO about your memories…** → Chat opens in Ask mode with the banner and the official greeting. The Chat tab is highlighted.
2. User asks a question → simulated reply built only from the memory list:
   - matches found → a short answer plus "From your saved memories" chips;
   - no match → "I don't remember that one. Want to tell me about it?";
   - no memories at all → the same reply, plus a link to Add a memory (if D1).
3. A chip opens that memory's detail.
4. "Back to chat" leaves Ask mode. Nothing about Ask turns is saved, and Ask turns never offer "Save this little win?".
5. The v5 safety stand-in still applies: a matching message switches to the safety mode with Need help, not an Ask reply.

## F7. Life Replay states

- **Enough data** (logs + check-ins ≥ 3, official rule) → slides.
- **Not enough** → "Not enough this week yet. Log a few things and come back." + Log something / Check in. After logging enough in the session, the Replay banner changes to "ready".
- **Drawing** → "Drawing your week…" while the PNG is made.
- **Failure** → "Couldn't make the card." + Retry.

## F8. Demo week vs fresh session

- v5 has no demo-week loader today, so v6 adds one, read-only, from the official seed (decision D6). With the demo week on, Memories holds Aina's two demo memories (labelled "Demo week") plus anything saved in Chat, and the Replay uses the demo week's counts.
- If the user chose "Start fresh", Memories shows the empty state and the Replay shows "Not enough" until the session has 3 logs or check-ins. (Whether these entry points stay is register U10.)
- A reload clears everything, as the label says.

## F9. Navigation rules (unchanged from v5)

- Bottom nav Home · Body · Chat · Memories · More is always there; Memories is highlighted on Memories, detail, edit, add and Replay; Chat is highlighted in Ask mode.
- Back from Replay or detail returns to the timeline with the same filters and scroll position.
- Tabs stay locked during onboarding.
