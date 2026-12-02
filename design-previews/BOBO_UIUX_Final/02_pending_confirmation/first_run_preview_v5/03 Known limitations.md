# Known limitations

## What the preview is

Preview v5 is a front-end simulation (plain HTML, CSS and JavaScript) tested in headless Chromium. It shows how Chat looks and behaves. It is **not** the official build and it proves nothing about the AI, the server, sign-in, the database or production safety.

## Simulated, not real

| Area | In v5 | In the official build |
| --- | --- | --- |
| BOBO's replies | A small fixed set picked by keywords in what you type. Every one is labelled. | Qwen3-8B with RAG, both Qwen3Guard checks, the post-check and emote tags (PRD §10). Not modelled or tested here. |
| Faces | The PRD reply-face rule, driven by the simulated reply's tag. | Driven by the AI's emote tag, checked by the server. |
| Backup, failure, offline, too fast | Triggered from the review panel (backup, failure, offline) or by sending more than 6 messages a minute. | Triggered by timeouts, AI off, budget, the network and the server rate limit. |
| Safety fallback and polite decline | Triggered from the review panel. | Triggered by the classifiers (decision table). |
| Safety mode | A **labelled placeholder** only. A few obvious phrases open it as a stand-in; this is **not** the official keyword list or the classifier, and it doesn't detect anything else. S10 itself (Are you safe right now?, crisis lines, music off, HP frozen) is not shown or tested. | `crisis.js` S10 with the keyword check and Qwen3Guard. |
| Memory saving | "Saved" wins stay in this browser tab until you reload. Nothing is sent or stored. | `saveMemoryCard` → server → Memories (S9, S11). |
| Delete chat history | Clears the screen only. | Deletes the user's chat rows on the server. |
| +5 HP for the first chat | Shown as an example value. HP mechanics are provisional (U2). | Server transaction with `reward_events`. |
| 30-minute break | Reached through the "Chatting 30 min" shortcut, which moves the chat start back 30 minutes. | `breakDue` on real message times. |
| Reminder context | The sticky note and BOBO's line are simulated. | The server adds the reminder to BOBO's context. |
| Ask BOBO about your memories | Not in v5. It's designed with v6 because its entry point is in Memories. | Ask mode in `chat.js`. |

## Not tested

- Real phones, Safari / iOS, Android Chrome, a real on-screen keyboard and a real screen reader (register U13). The keyboard check shortens the phone frame by 330 px to stand in for an open keyboard.
- Slow networks, real offline detection and app restarts.
- Long-term persistence: the conversation is kept only while the page is open.

## Open items that affect Chat (unchanged)

- **U1** Emotion & Context v2.2 spec not supplied; v5 keeps the existing PRD reply-face rule.
- **U6** Check-in moods vs BOBO expressions; v5 adds no mapping.
- **U2 / U3** HP values provisional; the +5 HP line says "example value".
- **U15 / U16** Streaming and the keyword grey list stay with the AI / backend team. v5 shows typing dots and doesn't model classification.

## Small things to know

- The offline line differs from the official text on purpose (see `02 Changelog.md`).
- During the tour, "Chat with BOBO" and "Talk to BOBO" still show the v4 overlay, because the tabs are locked there.
- Placeholder room and stork art stay until the final assets arrive (U11).
