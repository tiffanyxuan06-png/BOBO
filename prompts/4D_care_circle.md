# Prompt 4-D · Care Circle (P0-lite): friends, hugs, hard-day nudge

**Role:** BE + FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `backend-patterns`, `security-review`, `frontend-patterns`

**Read first**

- `docs/BOBO PRD v3.1.md` F07
- `docs/BOBO TRD v1.md` §8
- `docs/BOBO App Flow v1.md` S18–S20, Journey 5, Journey 8
- `docs/BOBO Backend Schema v1.1.md` friend_cards_full, friendships, nudges

**Build**

1. Username search (exact match → username + pet look only), request / accept / decline, max 8.
2. `friend_cards_full` for the friend list; hug (+10 HP for them, 3 a day), "Want to talk?", hard-day nudge **only** after the user ticks friends on S19.
3. Polling `GET /api/nudges?since=` every 2 s while visible (30 s hidden); S20 on phone + watch.
4. No invite links or QR for friends (decision: share to promote, username to connect).

**Rules you must not break**

- Friends never see HP, stress, notes, chats, memories or causes.
- No nudge is ever sent automatically.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Aina and Jason windows: hug arrives in < 3 s.
- [ ] Low check-in → no nudge row until S19 send.
- [ ] As Jason, the friend card shows no private fields.
- [ ] Search for a non-friend returns only username + pet look.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
