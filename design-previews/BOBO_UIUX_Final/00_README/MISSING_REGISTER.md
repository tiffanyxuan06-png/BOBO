# Missing-files register

Searched: the previous `BOBO.zip` at every nested level, the claude.ai Project (docs, files, memory), all 15 BOBO artifacts and their stored images, Gmail, Google Drive and Notion.

## Recovered in this version

| Item | From |
|---|---|
| 76 canvas images (`source/_blob/`) for the official, Care Circle and Warm Healing canvases; 26 of them were in no earlier package (older emote renders used on the boards) | canvas asset stores |
| Renders of all 43 canvas boards plus 5 canvas overviews | local copy of the canvas viewer |
| Design tokens file | copied from the previews' own CSS |

## Still missing (referenced but not found anywhere)

| # | Missing | Referenced by | Impact |
|---|---|---|---|
| M1 | Preview v6 docs `03`–`06`, `mockups/` (31 PNGs and `board.html`) | v6 README | Proposal readable from `01`, `02`, `07`, `08` and `board_full.png`; responsive mockups missing |
| M2 | Preview v5 `02 Changelog.md`, `04 Preserved features.md`, `05 Modified files and components.md`, `screenshots/` | v5 README | Interactive preview complete; per-state screenshots missing |
| M3 | v4 `screenshots/` folder, incl. `nav_proposal.png` ("approved proposal mock") | v4 README | The Body nav proposal page itself is included |
| M4 | `map_layout.json` | Care Circle spec V8 | Numbers exist inline in the official canvas Friends board |
| M5 | `BOBO_Handoff_v1.3.zip`, `BOBO_Handoff_v1.4.zip` (design handoffs) | Project memory | Friends V8 content is covered by the canvas and assets; v1.4's exact contents unknown |
| M6 | `tokens_design_v1.1.css`, `tokens_proposed_compatible.css`, `CHANGES_design.md`, Friends Tab Test Report v1.3, `2X_design_update_FE.md` | Design Sync Status | Tokens available only as copied from previews |
| M7 | Emotion & context v2.2 written spec | Register U1 | Preview is the only source |
| M8 | Final Home room art, stork art and sounds, final emotes 33–36 | specs | Not made yet |

## Inaccessible

| Item | Why |
|---|---|
| claude.ai chats outside this Project (where v4–v6 were made) | Not readable from here |
| Slack and other team chats | Not connected |
| Canvas viewer runtime | Part of claude.ai; local `.dc.html` files need it, so renders are provided |
| Design review flowchart script (`/_runtime/mermaid…`) | Hosted only; the archived page shows no flowcharts offline and logs one script error, same as hosted |

## Verification (2 Dec 2026, from a fresh extract of the final ZIP)

- 13 interactive pages opened in headless Chrome at 390 px: 12 with no missing files and no script errors; the archived design review misses its hosted flowchart script (known, same as hosted).
- 284 local `src`/`href`/`url()` references checked: none missing.
- 5 canvases: 76 image references, all present in `source/_blob/`; 43 board renders plus 5 overviews present.
- The Care Circle canvas's nav links point to boards (`HomeV2`, `ChatV2`, `MeV2`, `MemoriesV2`) that live on the Warm Healing canvas, not in its own source; the same holds on the hosted canvas. Those boards are in `09_archive/canvas_warm_healing_ui_v1_30nov/`.

Not verified: Safari, Firefox and real phones; every interaction path inside each preview (only page load and rendering were checked; v3–v5 have their own test reports in their folders).
