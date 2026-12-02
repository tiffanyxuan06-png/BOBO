# BOBO · Preview v6 Proposal: Our Memories and Life Replay

**Status:** proposal only. Nothing has been built. Preview v6 will start only after yj approves this proposal and the decisions in `08 Decisions needing approval.md`.

**Baseline:** approved Preview v5 (Concept F Home, Body, Chat, More, onboarding). It is not changed by this proposal.
**Requirements baseline:** BOBO PRD v3.2 (approved consolidated baseline, C1–C20) and the Unresolved Requirements Register. Copies are in `PRD v3.2 baseline (copy)/`.

## What is in this folder

| File | What it answers |
| --- | --- |
| `01 Design proposal.md` | What v6 shows: Our Memories, memory detail, Ask BOBO, every Life Replay slide, the share card, the scrapbook visual direction, motion, and the judging-criteria evaluation |
| `02 Interaction flows.md` | The chain Chat → Save memory → Our Memories → Life Replay → Share, plus every screen-level flow and state |
| `03 Reuse: components and functionality.md` | What is reused from v5 and from the official code, and what is new |
| `04 Implementation scope.md` | What v6 would build, what it would not, files, and effort |
| `05 Dependencies and unresolved requirements.md` | Register items, doc gaps and inconsistencies that touch v6 |
| `06 Responsive considerations.md` | 360 / 390 / 430 px behaviour, with mockups |
| `07 Testing plan.md` | How v6 would be tested, and what would count as a pass |
| `08 Decisions needing approval.md` | 11 decisions, each with a recommendation |
| `mockups/` | 31 phone mockups as PNG (2×), a full-board image, and the mock HTML |
| `PRD v3.2 baseline (copy)/` | Copy of the approved PRD v3.2 baseline and the register, unmodified |

## How to view the mockups

- Quickest: open `mockups/board_full.png`, or browse the PNG files in `mockups/png/`. File names match the screens: `m_*` are Memories, `r*` are Life Replay, and the `_360`, `_390`, `_430` suffix is the phone width.
- Live layout: open `mockups/board.html` in a browser (it needs the `home.css`, `sprites/` and `art/` folders next to it, which are included).
- The mockups are static HTML built from Concept F parts (the v5 `home.css`, sprites `01–36` and `art/picnic.png`). They are not the v6 preview and have no behaviour.

## Content used in the mockups

- **Demo week:** Aina's week from the official demo seed (`seed/demo.json`): memories "Teh tarik with Mei" and "Mock exam done", 21 meals, 2 rests, 4 check-ins, persona "The Snack Explorer", weather "Mostly calm with a sleepy Saturday". The seed's week ends Wed 2 Dec 2026 (26 Nov – 2 Dec). Every demo item is labelled "Demo week".
- **Session content:** the win "I finished my assignment a day early" is the one a user saves in v5 Chat. It appears in Memories as "Just saved" and "Saved from Chat".
- **Replay slide 4** is shown twice: once with the demo week (which has no unlocks or hugs, so the official fallback "A cozy week at home" shows), and once with the events the v5 session really has (the picnic blanket unlocked by the first meal, and the demo hug from Jason already in Home).
- Nothing in the mockups is invented: no achievements, health readings, memories or social interactions that are not in the seed or the v5 session.

## Restrictions honoured

Preview v4 and v5 are preserved; Concept F Home, Body and Chat are not redesigned; no artwork is replaced; no new features beyond the PRD (the two items that go past the official screens, "Add a memory" and AI-guess labels, are decisions, not assumptions); the AI pipeline, HP mechanics and growth rewards are untouched; no official canvas, repository, documentation, agent instructions or handoff ZIP was modified; preview v6 is not implemented.

The S10 safety-integration release gate (G1 in the register) still applies before public release and hackathon submission. Need help stays in the top bar on every v6 screen, including above dialogs.
