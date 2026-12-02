# BOBO design previews (reference only)

This folder holds the BOBO UI/UX design bundle and a reference copy of PRD v3.3. It is for teammates and coding agents to look at. Nothing in this folder is app code, and nothing here changes the app.

## Source of truth

- The official PRD is still `docs/BOBO PRD v3.1.md`. The order of authority in `CLAUDE.md` and `AGENTS.md` is unchanged.
- `prd_reference/BOBO_PRD_v3.3.md` is a reference copy, stored exactly as uploaded. It contains unresolved conflicts, listed in `UPLOAD_PROVENANCE.md`.
- Design approval status comes only from `BOBO_UIUX_Final/00_README/APPROVAL_STATUS.md`. This README adds no status of its own. Newest does not mean approved.

## Folders

| Folder | What the bundle's README says it holds |
|---|---|
| `BOBO_UIUX_Final/00_README/` | Bundle README, `APPROVAL_STATUS.md`, `FILE_INDEX.md`, `MISSING_REGISTER.md`, `FILE_MANIFEST.csv`, UI/UX hub page |
| `BOBO_UIUX_Final/01_approved/` | Designs recorded as approved in `APPROVAL_STATUS.md` (the official canvas's Home, Chat, Memories and Me boards are reference only) |
| `BOBO_UIUX_Final/02_pending_confirmation/` | Built previews whose approval is not confirmed |
| `BOBO_UIUX_Final/03_proposals_in_review/` | Preview v6 Memories and Life Replay: a proposal, not approved |
| `BOBO_UIUX_Final/04_design_system/` | Tokens copied from the previews; not approved |
| `BOBO_UIUX_Final/05_assets/` | Emotes, Friends V8 art, room and stork placeholders, asset specs |
| `BOBO_UIUX_Final/06_UIUX_Review_Artifact/` | Offline copy of the "BOBO UI/UX review" page, with its own copies of the images it shows |
| `BOBO_UIUX_Final/09_archive/` | Superseded previews, older canvases, draft specs, rejected art |
| `prd_reference/` | `BOBO_PRD_v3.3.md`, reference copy |

## How to open the designs

- Interactive previews: open an `index.html` in Chrome or Safari. They work offline; fonts load from Google Fonts when online.
- Offline review page: `BOBO_UIUX_Final/06_UIUX_Review_Artifact/BOBO UI_UX review/index.html`.
- Canvases (`source/project/*.dc.html`) need the claude.ai canvas viewer. Use the PNGs in each canvas's `renders/` folder, or the hosted links in `00_README/FILE_INDEX.md`.

## Rules for anyone using these files

- Do not edit, re-export, compress or deduplicate files in `BOBO_UIUX_Final/`. They are kept byte-for-byte as delivered.
- Do not build from a pending design or a proposal without the approval named in `APPROVAL_STATUS.md`.
- The app's own emotes stay in `assets/emotes/`. The copies here are reference copies.

Where every file came from, what was left out, and how it was verified: `UPLOAD_PROVENANCE.md`.
