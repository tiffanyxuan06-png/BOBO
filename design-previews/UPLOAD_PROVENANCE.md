# Upload provenance

Organised on 2 December 2026. Eleven source files were uploaded to a Claude Code cloud session. The nine ZIPs are slices of one folder, `BOBO_UIUX_Final/`. No path appears in more than one ZIP.

## Source files

The outer ZIPs are not stored in the repository. Their contents are stored extracted, and these checksums identify the originals.

| Original filename | Bytes | SHA-256 | Files used | Lands in |
|---|---|---|---|---|
| `BOBO_UIUX_Part_01.zip` | 19,494,006 | `259cfe3e0ae3a8bbf7a9049a3308788c11055ac90659d05285d87a273e3eb721` | 169 | `00_README`; `01_approved/` care_circle_friends_v8_canvas, emotion_context_v2.2, first_run_content, home_concept_F |
| `BOBO_UIUX_Part_02.zip` | 18,768,479 | `39e197a5aaf16a12ef0b749a531670a20f0fe0ee7223804e9d84ca9aa8a9c1a0` | 354 | `01_approved/official_canvas_cozy_room_latest`; all of `02_pending_confirmation`; part of `03_proposals_in_review` |
| `BOBO_UIUX_Part_03.zip` | 14,122,834 | `0f7ef08137a1548fe4ffb65a843ee03d524eac4fabc501f7ae52669829666e05` | 134 | rest of `03_proposals_in_review`; `04_design_system`; `05_assets` |
| `BOBO_UIUX_Part_04A.zip` | 16,794,573 | `87a6bedc6a05c0e3422b0c75a3cda372504849e4913ede3d63b5f17b0681320c` | 116 | `06_UIUX_Review_Artifact` |
| `BOBO_UIUX_Part_04B.zip` | 17,214,060 | `6fd6afcbba2a32178fbffdd998244f1b6dbda74592a4259f3b2b7a6b002eeece` | 69 | `06_UIUX_Review_Artifact` |
| `BOBO_UIUX_Part_04C.zip` | 13,751,974 | `cf3df937198d32e2618d00a06de5233f7141712a3d210716edc06191a4606632` | 202 | `06_UIUX_Review_Artifact` |
| `BOBO_UIUX_Part_05.zip` | 18,570,682 | `805a4daf6852135ae96d82669c3439c19a40c9bed98b38c1aa8bf9db98467477` | 87 | `09_archive/` canvas_uiux_prototype_28nov, canvas_warm_healing_ui_v1_30nov, part of canvas_wireframes_27nov |
| `BOBO_UIUX_Part_06.zip` | 19,829,560 | `24cc257141cea0d9f8174d305443e1e39f07695f671d9bc7e4eac20832e4e75d` | 134 | `09_archive/` rest of canvas_wireframes_27nov, care_circle files, design_review_30nov, emotion_context_v1, part of first_run_preview_v1 |
| `BOBO_UIUX_Part_07.zip` | 17,135,515 | `ed42acea07e265b9f951381bf75a88c491de4b5d424970945c6763ad0988bdba` | 154 | `09_archive/` rest of first_run_preview_v1, first_run_preview_v2, home_5_concepts, home_version_check, preview_v5_chat_proposal |
| `BOBO_PRD_v3.3.md` | 94,202 | `abcded66fca2eee71080e763529dec3e4144765665418c87c4de383119d89652` | 1 | `prd_reference/BOBO_PRD_v3.3.md` |
| Judging criteria image (uploaded as `Judging_criteria.png`) | 241,824 | `30e60b5df6e5faed28d2c1e46cfbf0d30cfdd870cd8cad55b136d359cc398493` | 1 | `BOBO_UIUX_Final/00_README/ui_ux_hub/files/Judging_criteria.png` |

Totals: 1,421 files, 156,855,804 bytes (1,419 from the ZIPs, plus the PRD and the image). These two documentation files are extra.

The nested archive `05_assets/emotes_source_upload/BOBO_32_emotes.zip` is kept as delivered and not extracted.

## Changes from the delivered ZIPs

These are the only differences. No file content was changed.

| Change | Detail |
|---|---|
| Excluded: macOS metadata | 1,033 `__MACOSX/` entries (AppleDouble `._*` files). No design content. |
| Excluded: empty folder | `BOBO_UIUX_Final/06_UIUX_Review_Artifact:/` in Part 03 (folder name ends in a colon). It held no files; its only `__MACOSX` entry was a stub for a `BOBO UI_UX review.zip` that was not delivered. The review page itself came in Parts 04A–04C. |
| Filename restored | Part 07 stored `09_archive/preview_v5_chat_proposal/BOBO Preview v5 ΓÇö Chat proposal.md` (a double-encoded em dash). Restored to `BOBO Preview v5 — Chat proposal.md`, the name in the bundle's `FILE_MANIFEST.csv`. Content unchanged; SHA-256 `5116dd1666936783023d9fd58662837f4a22377571ff8bd912c574e0d91ad24e` matches the manifest. |
| File added from upload | `00_README/ui_ux_hub/files/Judging_criteria.png` is listed in the manifest but was in no ZIP. The uploaded image has the manifest's SHA-256, so it is the same file. |

## Verification

- Each file was written from the bytes of its ZIP entry (CRC checked on read), then hashed again from disk and compared with a fresh read of the ZIP: 1,421 of 1,421 match, 0 missing, 0 extra.
- `00_README/FILE_MANIFEST.csv`: 1,032 of 1,032 rows match by SHA-256 and size, including the restored filename and the judging image.
- 389 files are not in the manifest: the 387 files of `06_UIUX_Review_Artifact`, `FILE_MANIFEST.csv` itself and the PRD. All 389 match their source ZIP entry or upload.
- Largest file: 2,859,092 bytes. No file is near GitHub's 50 MB warning or 100 MB limit.
- No credentials, API keys, email addresses or image location metadata were found. Teammate names appear in approval notes.

## Links that do not resolve offline

Found by a read-only scan of 567 local references in HTML, CSS and JS. Nothing was repaired.

| Where | Reference | Why |
|---|---|---|
| `00_README/ui_ux_hub/index.html` | Download buttons for `BOBO_Handoff_v1.zip` and `BOBO_32_emotes.zip` | They point to claude.ai-hosted `/_blob/` URLs. `BOBO_Handoff_v1.zip` is not in the bundle. A copy of `BOBO_32_emotes.zip` is at `05_assets/emotes_source_upload/`. The judging image now displays. |
| All canvases, `source/project/*.dc.html` | `./support.js` and `/_blob/<id>` | claude.ai canvas viewer runtime paths. All 189 `/_blob/` image IDs exist in each canvas's `source/_blob/`. Use `renders/`. |
| `01_approved/care_circle_friends_v8_canvas` | Links to `HomeV2`, `ChatV2`, `Chat`, `MeV2`, `MemoriesV2` boards | Those boards live in `09_archive/canvas_warm_healing_ui_v1_30nov/`, as the bundle's `MISSING_REGISTER.md` notes. Same on the hosted canvas. |
| `09_archive/design_review_30nov/index.html` | `/_runtime/mermaid-11.16.1.min.js` | Hosted only; flowcharts don't show offline. Noted in `MISSING_REGISTER.md`. |

All interactive previews and the offline review page resolve their images, scripts and styles. (Paths built in script, such as `shots/` and `art/stork_`, were checked by hand.)

## Known issue, kept as delivered

`05_assets/emotes_source_upload/BOBO_32_emotes.zip` contains a `14_bobo_waving.png` of 617 bytes (282 × 317). The archived design review (`09_archive/design_review_30nov/index.html`) says it "is 617 bytes and effectively transparent. The handoff copy is fine". The 72,962-byte copy is in `05_assets/emotes_original_named/` and in the app's `assets/emotes/`. Not repaired.

## Missing resources

From the bundle's `00_README/MISSING_REGISTER.md` (M1–M8), unchanged:

- M1: Preview v6 docs 03–06 and `mockups/` (31 PNGs, `board.html`)
- M2: Preview v5 `02 Changelog.md`, `04 Preserved features.md`, `05 Modified files and components.md`, `screenshots/`
- M3: v4 `screenshots/`, including `nav_proposal.png`
- M4: `map_layout.json`
- M5: `BOBO_Handoff_v1.3.zip`, `BOBO_Handoff_v1.4.zip`
- M6: `tokens_design_v1.1.css`, `tokens_proposed_compatible.css`, `CHANGES_design.md`, Friends Tab Test Report v1.3, `2X_design_update_FE.md`
- M7: Emotion & Context v2.2 written spec
- M8: final Home room art, stork art and sounds, final emotes 33–36

Also missing: `BOBO_Handoff_v1.zip` (hub download button), and the documents PRD v3.3 cites but which were not uploaded (the BOBO Unresolved Requirements Register, U1–U17, and Frontend & UI/UX PRD v1.0).

## Unresolved PRD and approval conflicts

Recorded as found. None is resolved here.

1. PRD v3.3 line 3 says it was approved on 2 December 2026; line 5 says "Not approved. The official PRD v3.1 is unchanged."
2. PRD v3.3 credits yj with approving the Body/More navigation and previews v3–v4 (C8–C10). `APPROVAL_STATUS.md` lists them as pending Cindy's approval and asks who yj is.
3. Three bottom-tab bars:
   - PRD v3.1: Home · Body · Chat · Memories · Me, with Friends opened from 👥 on Home
   - D27 in `APPROVAL_STATUS.md`: Home · Chat · Memories · Friends · Me (not found in the repository's v3.1)
   - PRD v3.3 C8: Home · Body · Chat · Memories · More
4. PRD v3.3 C7 removes S27 Demo Controls. The app currently ships them (`public/js/views/demo_panel.js`).
5. PRD v3.3 C4 adds a 14-day login colour unlock. `CLAUDE.md` and `AGENTS.md` rule 1 say "Never add … streaks". PRD v3.3 notes the agent files would need a change (U17).
6. PRD v3.3 C6 moves demo accounts inside Sign in; v3.1 has "Load Demo Experience" on Welcome.
7. `CLAUDE.md` names PRD v3.1 as the top source of truth. That is why v3.3 is stored under `design-previews/prd_reference/` and not `docs/`.

Open questions the bundle lists for the team are in `APPROVAL_STATUS.md` under "For team confirmation".
