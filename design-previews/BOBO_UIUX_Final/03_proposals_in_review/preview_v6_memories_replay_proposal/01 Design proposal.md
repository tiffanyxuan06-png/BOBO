# 01 · Design proposal: Our Memories and Life Replay

Preview v6 fills the **Memories** tab, which is a placeholder in v5. It has two parts:

1. **Our Memories** (S11, S12, Ask BOBO): a little journal of the wins you chose to save.
2. **Life Replay** (S13, F11): your week turned into a shareable scrapbook card, with BOBO as the main character.

Everything stays a front-end preview. Memories live in the browser tab (as in v5 Chat) and the Replay uses the labelled demo week plus what the session really did.

Mockup files are in `mockups/png/` (named below in brackets).

---

## A. Our Memories

### A1. Timeline (S11) [`m_timeline_390`]

From top to bottom, under the unchanged Concept F top bar (BOBO name, LV, growth bar, music, **Need help**):

- **Title** "📔 Our Memories" with the label **"Preview storage · gone on reload"**.
- **Replay banner** in BOBO's dialogue-box style: "✨ Your Week with BOBO is ready ›" with the week dates and a "demo week" label. It opens Life Replay. (Official copy.)
- **Search** field "Search memories" (official 300 ms debounce).
- **Filter chips**, one horizontal row that scrolls sideways: "📅 This week", then the six moods, each with its BOBO face (Happy 18, Calm 9, Tired 23, Stressed 28, Sad 25, Angry 27, from the PRD mood table).
- **Memories grouped by date.** Each date is a washi-tape label ("Today · Wed 2 Dec"); each memory is a taped sticky note with title, the first line of text, the mood tag and where it came from.
- Under the list: **"💬 Ask BOBO about your memories…"** (official), **"＋ Add a memory"** (decision D1) and **"Memorial ›"** shown disabled with "later preview" (the Memorial is out of v6 scope).

**Two mood tags that look different** (PRD F08 rule, official `moodTag` copy):

- **"You felt: Happy"**: solid border, your own choice.
- **"BOBO's guess: Happy"**: dashed border, lighter fill, only if AI labels are approved (decision D3). The official build never creates them, so by default no note shows this tag.
- A memory with no mood shows "No mood", never an invented one.

**A memory saved in Chat** shows a **"Just saved"** ribbon and **"💬 Saved from Chat"**. It is the same item the user tapped Save on in v5 Chat, reused from v5's temporary memory state.

### A2. Search and filters [`m_filtered_390`]

- Search, mood and week filters combine. A count line reads out the result: "1 memory · "exam" · Happy · this week · Clear".
- "This week" opens **week navigation** reusing the Body ◀ ▶ control: "This week · 30 Nov – 6 Dec". The official Memories week is Monday to Sunday (see decision D4 on the Replay week).

### A3. Memory detail (S12) [`m_detail_390`, `m_detail_chat_390`]

- One large taped sticky note: date, title, mood tag, full text, and its source ("Demo week · Aina" or "💬 Saved from Chat, after you tapped Save").
- **Edit** and **Delete** buttons.
- A privacy line: "🔒 Only you can see this memory. Friends never see it, and it is never on a share card unless you turn on "Best memory" in Life Replay. BOBO can use it when you Ask BOBO."
- A Chat-saved memory says: "In this preview it lives in this browser tab until you reload."

### A4. Edit [`m_edit_390`]

- Title (80 characters, counter "14 / 80"), "What happened" (1,000 characters), and **"How did you feel? (optional, your own choice)"** with the six BOBO faces plus "No mood". Limits come from the official `TITLE_MAX` and `TEXT_MAX`.
- Choosing a mood here always makes it a **user** mood. Editing never turns a user mood into a guess.
- Save and Cancel.

### A5. Delete [`m_delete_390`]

- Bottom sheet with the official copy: **"Delete this memory?"** / "BOBO won't remember it any more."
- **"Keep it"** is first and focused; **Delete** is a second, deliberate tap. Then the toast "Memory deleted" (official).
- The dim covers only the page: the top bar with **Need help** stays bright and tappable.
- After delete, the memory is gone from the timeline, search, Ask BOBO and Life Replay (PRD F08 "Done when").

### A6. Add a memory [`m_add_390`] (decision D1)

- Title, "What happened" and optional mood. Save is disabled until there is a title. "Saved only when you tap Save. Only you can see it."
- Date is today. Picking another date is not in the official build, so the mock says so.
- PRD F08 says "Manual save also available" and the official API supports it (`POST /api/memories`), but the official S11 has no button. So this needs your approval.

### A7. Ask BOBO [`m_ask_390`]

- Opens **Chat in Ask mode** (as the official `/chat?mode=ask`), so it reuses the v5 Chat screen and its disclaimer "BOBO is an AI, not a therapist."
- A sticky-note banner: "Ask BOBO about your memories · BOBO answers only from what you saved. Back to chat."
- Greeting (official): "Ask me about something you saved, like "What did I achieve this week?""
- Each answer lists **"From your saved memories"** with chips that open the memory it used. This makes "never invents events" visible.
- No match gives the official fixed reply: **"I don't remember that one. Want to tell me about it?"**
- Replies are **simulated and labelled** ("Simulated reply · answered only from saved memories"). They are built from the saved list by simple matching; there is no AI call and no change to the AI pipeline. Nothing about an Ask turn is saved (as in the official `runAsk`).
- The v5 safety stand-in and Need help work the same as in v5 Chat.

### A8. Empty, loading, error, no match [`m_empty`, `m_loading`, `m_error`, `m_nomatch`]

All use official `MEMORY_TEXT` copy and a BOBO sprite (never sad, rule 10):

- **Empty:** "No memories yet. When something good happens, BOBO will ask if you want to save it." + "💬 Chat with BOBO" + "＋ Add a memory" (if D1 is approved).
- **Loading:** "Loading memories…" with three grey sticky-note shapes; the Replay banner says "Checking your week…".
- **Error:** "Couldn't load memories." + "Your memories are safe. Check your connection and try again." + Retry. (The second line is new copy, decision D10.)
- **No match:** "No memories match. Try another word or mood." + Clear search.

---

## B. Life Replay (the star for Viral Potential)

### B1. Structure [`r1`–`r6`]

Opened from the Replay banner in Our Memories. It keeps the Concept F top bar and nav, with "‹ Our Memories" to go back.

- Header: "Your week with BOBO" + "Demo week · labelled".
- The **card** in the middle, at its real ratio (9:16 or 1:1).
- Under the card: ‹ › buttons with the slide name and "2 of 6", plus six dots.
- **"Show on the card"**: an eye toggle for every line on the current slide ("👁 Meals: shown" / "🙈 HRV: hidden").
- **Format** 9:16 / 1:1, then **⤴ Share** and **⬇ Download**.

### B2. The six slides (official order and copy rules)

| # | Slide | Mockup | What it shows (demo week) | Rule |
| --- | --- | --- | --- | --- |
| 1 | Hello | `r1` | BOBO (sprite 19, excited) in a polaroid, "Hello from BOBO!", week dates | The pet is the hero. Hint: "The pet is the hero. Your stats come next." |
| 2 | Top wins | `r2` | Sticky notes: "21 meals logged", "2 rests", "4 check-ins" | Up to 3 counts above zero. Quests were 0, so they don't appear. Fallback: "Small steps count too" |
| 3 | Mood weather | `r3` | 7 day tiles (Thu–Wed) with weather icons; "Mostly calm with a sleepy Saturday" | From your own check-ins only; days without a check-in stay blank. Weather, never scores |
| 4 | Room and friends | `r4`, `r4b` | Demo week: "A cozy week at home" (no unlocks or hugs in the seed). Session: picnic blanket art + "BOBO got a picnic blanket" + "♡ 1 hug from Jason" | Only real unlock and hug events. Decision D6 on mixing demo and session data |
| 5 | Persona | `r5` | "This week you were" + **The Snack Explorer** | One of the 6 approved labels, from the official rule order. 21 meals ≥ 14 → Snack Explorer |
| 6 | Summary | `r6`, `r6sq` | All shown lines + persona + "#MyBOBOWeek" + **"Your life grows a little life."** | 9:16 and 1:1. Tagline placement is decision D5 |

Approved persona labels only: Cozy Recharger, Snack Explorer, Calm Wanderer, Busy Bee, Comeback Star, Gentle Starter.

### B3. Privacy and visibility [`r6_priv_390`]

- Every line has an eye toggle; turning one off removes it from the card at once.
- **Private, hidden by default** (PRD F11 + official `PRIVATE_DEFAULT`): Watch stress, HRV, HP, Chats, Best memory. They start "🙈 hidden" and the user must turn each one on.
- Best memory shows only a memory **title**, never its text, and only if the user turns it on.
- Choices carry over between slides and formats.
- Cards carry no user IDs, usernames or chat text.

### B4. Share card footer (every card)

Dark ink band at the bottom of the card:

- **"Meet your own BOBO"** (the approved CTA; the brief writes it with a full stop, the official card has none, decision D11).
- "Meet BOBO, your virtual companion for everyday care, emotional check-ins and little moments of connection." (PRD F11)
- **"Link coming soon (placeholder)"** and a dashed **QR placeholder** box (U9).

### B5. Share and Download [`r_share_390`]

- **Share** uses the phone's share sheet where it exists (`navigator.share` with the PNG). Where it doesn't, it falls back to Download. Toast "Shared" (official).
- **Download** saves a PNG at 1080 × 1920 or 1080 × 1080. Toast **"Saved to your downloads"** (official).
- The preview labels: "Preview: the image is made in your browser and not uploaded."
- "Sharing can unlock a small accessory" (PRD F11) is **not** shown: decision D7.

### B6. Not enough data [`r_empty_390`]

Official copy: **"Not enough this week yet. Log a few things and come back."** with sleepy BOBO (6), plus "(3 logs or check-ins make a week.)" and two ways in: "＋ Log something" (opens the v5 Log sheet) and "☺ Check in" (opens the v5 check-in).

Loading uses the official "Drawing your week…"; failure uses "Couldn't make the card." + Retry.

---

## C. Visual direction: a little scrapbook

Built only from Concept F colours, fonts and approved art. No new artwork.

| Element | How it looks | Built from |
| --- | --- | --- |
| Page | Concept F dotted paper | v5 `.F` background |
| Date headers | Washi-tape labels, slightly tilted | Concept F `--dot` and paper colours |
| Memory cards | Sticky notes with a strip of tape, four soft colours (honey, demo blue, lilac, sage) | Concept F soft tokens |
| Mood tags | Pill with the BOBO face sprite; dashed for BOBO's guess | Sprites 9, 18, 23, 25, 27, 28 |
| BOBO's lines | The v5 dialogue box with the BOBO name tab | v5 Chat bubble and Home dialogue style |
| Replay card | Dotted paper with a thick ink border and drop shadow, like a journal page | v5 card style |
| BOBO photo | Polaroid frame on the transparency checker, slightly tilted | Sprites 18 / 19 |
| Wins | Stacked sticky notes with large pixel numbers | Pixelify Sans, as on the LV badge |
| Weather | 7 small tiles with the day name | Emoji weather from the official `weatherFor` |
| Room | The approved picnic blanket art | `art/picnic.png` |
| Footer | Dark ink band, as the v5 bottom nav | v5 nav colours |

**Motion** (all of it off under `prefers-reduced-motion`, where changes are instant):

- A new sticky note settles in with a 200 ms drop and a tiny tilt. "Just saved" pulses once.
- Replay slides slide and fade in 260 ms. With reduced motion, the slide swaps with no movement.
- BOBO in the polaroid does the v5 hop once per slide. No looping animation on the card.
- Downloaded PNGs are always static.

---

## D. How the steps connect

Chat → Save → Our Memories → Life Replay → Share. Each step gives the next one its meaning:

1. **Chat:** BOBO notices a win and asks "Save this little win?" Nothing is saved without a tap (D7 in the PRD).
2. **Save:** the tap is the consent. The saved card says "Saved to your Memories" and offers "📔 See Memories" (v5, unchanged).
3. **Our Memories:** the same win is on top with "Just saved". The user can read, edit, delete or ask BOBO about it. The journal now holds the user's own words.
4. **Life Replay:** the week's real counts, moods and unlocks become a card with BOBO as the hero. The user's memories stay private unless "Best memory" is turned on (title only).
5. **Share:** the user decides what shows, then shares a card that ends with "Meet your own BOBO", the tagline and the link placeholder. Each share invites a new person in.

Full step-by-step flows are in `02 Interaction flows.md`.

---

## E. Judging criteria

| Criterion | How v6 serves it | Risks and how the proposal handles them |
| --- | --- | --- |
| **Viral Potential** | A card designed to be posted: BOBO as the hero, a persona label people identify with ("The Snack Explorer"), mood weather that is fun to compare, #MyBOBOWeek, the tagline and "Meet your own BOBO" on every card, 9:16 for Stories and 1:1 for feeds and WhatsApp. Demo scene 9 ("Aina hides one stat and taps Share") is fully covered. | The URL and QR are placeholders until U9, so the loop back into the app can't be shown working. Share sheets differ by phone; Download is the fallback. |
| **Practical Functionality** | Search, mood and week filters, edit, delete with confirmation, Ask BOBO that cites its sources, every empty/loading/error state, all wired to one temporary memory state shared with Chat, so a saved win really appears and really disappears. | Storage is the browser tab only, labelled. Ask BOBO is simulated matching, labelled. The official backend is not used. |
| **Clarity & UX** | One journal metaphor throughout; the same nav and top bar; consent and privacy said plainly on the screens where they matter; "You felt" vs "BOBO's guess" visibly different; private stats hidden by default; 44 px targets; Keep-it-first delete. | The chip row scrolls sideways at every width, so the last moods are off-screen; the row fades at the edge to hint at more. |
