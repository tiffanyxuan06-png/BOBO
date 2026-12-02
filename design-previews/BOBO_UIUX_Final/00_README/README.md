# BOBO UI/UX design reference

Front-end UI/UX design only, consolidated 2 Dec 2026 from the previous `BOBO.zip`, the claude.ai Project "Santai Hack Week", and all 15 BOBO artifacts on claude.ai. No design was redesigned or edited.

Not included: backend, database, API, AI and server code; GitHub material; implementation plans; PRDs, requirement registers and judging documents.

## Folder structure

```
BOBO_UIUX_Final/
├── 00_README/                  this file, FILE_INDEX, APPROVAL_STATUS, MISSING_REGISTER, FILE_MANIFEST.csv, UI/UX hub page
├── 01_approved/                designs Cindy approved explicitly
│   ├── home_concept_F/                   Home layout and interactions (interactive preview)
│   ├── emotion_context_v2.2/             emotion and context system (interactive preview)
│   ├── care_circle_friends_v8_canvas/    Friends · Care Circle V8 (canvas source, images, renders)
│   ├── official_canvas_cozy_room_latest/ official canvas: Friends board approved; Home, Chat, Memories, Me boards are reference
│   └── first_run_content/                Q7 origin story and opening text
├── 02_pending_confirmation/    built previews whose approval is not confirmed by Cindy
│   ├── first_run_preview_v5/             onboarding, stork, Home, Body, More, Chat, Watch sheet
│   ├── first_run_preview_v4/             Body tab and More sheet
│   ├── first_run_preview_v3/             onboarding on Concept F
│   └── body_nav_proposal/                Home · Body · Chat · Memories · More
├── 03_proposals_in_review/
│   └── preview_v6_memories_replay_proposal/   Our Memories and Life Replay (not built)
├── 04_design_system/           colour, type and spacing tokens copied from the previews
├── 05_assets/                  emotes, Friends V8 art, room and stork placeholders, asset specs
└── 09_archive/                 superseded previews, older canvases, draft specs, rejected art
```

## How to open the designs

| Kind | How |
|---|---|
| Interactive previews (`index.html`) | Open in Chrome or Safari. They work offline; fonts load from Google Fonts when online |
| Canvases (`source/project/*.dc.html`) | Need the claude.ai canvas viewer. Look at `renders/` for a picture of every board, or open the hosted link in `FILE_INDEX.md`. `source/_blob/` holds every image the boards use, named by asset ID, with `_blob_map.json` |
| Design system | `04_design_system/tokens_from_previews.css`; the Warm Healing tokens board render is in `09_archive/canvas_warm_healing_ui_v1_30nov/renders/04_Tokens_Warm_healing.png` |

Canvas renders were made in a local copy of the claude.ai canvas viewer, with each board's own images served from `_blob/`. They are reference pictures, not the hosted page.
