# BOBO Care Circle · environment assets (final, V8)

Copy of the Project doc `claude/BOBO_Care_Circle_Asset_Spec.md`. Status: **final** for Santai Hack Week, approved 1 Dec 2026 (V8). The v1.3 update adds responsive rules and touch targets without changing the art. The live design is the "Friends" board on the **BOBO Cozy Room UI · latest** canvas. Paths are relative to `assets/env/friends/`.

Package note (2 Dec): `map/map_layout.json` named below was not found in any source. The same layout data is written inline in the canvas board `03_design/approved/official_canvas_cozy_room_latest/project/Friends.dc.html`. `fx/fx_petal_px.png`, `fx/fx_butterfly_px.png`, `fx/wfmask_a.png`, `fx/wfmask_b.png`, the final `island/island_page_b.png` and the final `map/map_sea.png` were recovered from the canvas.

BOBO is never part of any image: friends' BOBOs are the existing sprites in `assets/emotes/`, drawn on top in code.

## Files

| # | Asset | File | Source px | Shown at (px, 390-wide phone) | Background | Layer |
|---|---|---|---|---|---|---|
| 1 | Island section A | `island/island_page_a.png` | 1170×990 | 390×330, card shows x 23–367 | Solid | 0 |
| 2 | Island section B | `island/island_page_b.png` | 1170×990 | 390×330 | Solid | 0 |
| 3–5 | Friend's garden (blue, red, green roof) | `garden/garden_blue.png` `garden_red.png` `garden_green.png` | 1170×1080 | 396×366 at (−15, −2) in a 366×364 card | Solid | 0 |
| 6 | Memorial garden | `garden/memorial_garden.png` | 1170×990 | 390×330 at (−12, 0) in a 366×334 card | Solid | 0 |
| 7 | Map sea | `map/map_sea.png` | 1104×1680 | 368×560, cropped by the card | Solid | 0 |
| 8 | Map central island | `map/map_home.png` | 552×480 | 184×160 | Transparent | 3 |
| 9 | Friend islets | `map/map_islet_1.png` `_2` `_3` | 312×288 | 104×96 | Transparent | 2 |
| 10 | Empty islet | `map/map_islet_empty.png` | 312×288 | 104×96 | Transparent | 2 |
| 11–14 | Bridges (h, v, diagonal down, diagonal up) | `map/bridge_h.png` `bridge_v.png` `bridge_d_down.png` `bridge_d_up.png` | 192×108, 108×192, 168×168 | sized per link (see map_layout.json) | Transparent | 1 |
| 15 | Title banner (blank) | `map/map_banner.png` | 864×156 | 288×52 at (40, 8); "BOBO Island" is HTML on top | Transparent | 4 |
| 16 | Waterfall masks | `fx/wfmask_a.png` `fx/wfmask_b.png` | 1170×990 | same box as its island section | Alpha mask | 1 |
| 17 | Butterfly | `fx/fx_butterfly_px.png` | 52×9 (4 frames of 13×9) | 26×18 per frame | Transparent | 1 |
| 18 | Petal | `fx/fx_petal_px.png` | 6×6 | 12×12 | Transparent | 1 |
| – | Map layout | `map/map_layout.json` | – | islet, home and bridge boxes for 1–8 friends, plus a compact `small` layout for 0–2 | – | – |

Notes on the files:
- **`island_page_b.png`**: the generated section with the pond, rocks and waterfall from section A grafted onto its front cliff, so both sections read the same while swiping.
- **`map_sea.png`**: the generated sea with its rounded white frame cropped off, resized back to 1104×1680.
- **Effects (16–18):** made from the supplied art at the scenery's pixel size. The supplied `fx_waterfall.png` showed as a rectangle over the painted waterfall, the 4 butterfly frames were identical and the petal frames changed shape. None of the three is used.

## Layers (bottom to top)

1. Scene image (1–7)
2. Waterfall shimmer, butterfly, petals (16–18)
3. On the map: bridges, then islets, then the central island
4. BOBO sprites
5. Name and mood-weather tags (on the map these sit above the central island)
6. Hotspot buttons, then the HTML UI: header, letter, buttons, Recent care, nav

Nothing in layers 4–6 is baked into an image.

## Anchor points (display px, measured on the 390-wide image)

**Island sections**
- **Card:** 344×330, with a 23 px margin and 10 px gap, so the next card peeks by 13 px. The image is drawn at x −23.
- **Section A:** BOBO pads are centred at (107, 183) and (285, 183). Friend BOBOs are 96 px, inside a 120 px wide button at card x 24 and 202, top 112. Empty-garden tags are 96×56 at card (36, 158) and (214, 158).
- **Section B:** pads are centred at (105, 228) and (285, 225). Buttons are at card (22, 138) and (202, 134). Empty tags are at (34, 176) and (214, 172).
- **Order:** sections alternate A, B, A, B.

**Friend's garden (card coordinates)**
- Friend BOBO: 176 px at (100, 160).
- Your BOBO during a hug: 80 px at (0, 284).
- The heart flies from (56, 304).

**Memorial (card coordinates)**
- Past BOBO sprite: 64 px at (151, 128) on the headstone.
- Sent flowers land at (130, 222), (206, 224), (112, 240), (224, 240) and (168, 236).

**Map** (see `map_layout.json`)
- **Islets:** BOBO is 52 px at (26, 4) and the name tag is centred at y 52. The empty tag is centred at y 44.
- **Shown islets:** each friend plus one empty islet until 8.
- **Fill order (3–8 friends):** left, right, lower-left, lower-right, upper-left, upper-right, bottom (linked to lower-left, clear of the waterfall), top.
- **Small circles (0–2 friends):** the compact `small` layout pulls the islets against the central island.
- **Bridges:** each one is sized to span from rim to rim of the real artwork.

## Map auto-fit (used by the app)

1. Measure the box of the central island, the shown islets (plus 8 px on each side and 14 px above for tags) and their bridges.
2. Scale the box to fit 352×470, up to 1.3×, or 1.6× for 0–2 friends. Centre it horizontally, starting below the banner at y 72.
3. Set the card height to the content, between 320 and 564 px (at least 440 px for 0–2 friends), and centre the islands in it.
4. The card top is y 84 for 0–2 friends and y 66 otherwise. The info box follows 14 px below the card.

## Effects

| Effect | How | Timing |
|---|---|---|
| Waterfall | White 2 px stripes every 12 px at 70 % opacity, moving down, shown only through `wfmask_a/b.png` (the painted water column, lip to splash) | 0.6 s, 6 steps, loop |
| Butterfly | 4-frame sprite (open, half, closed, half) on a 4 s flight loop | 0.6 s, 4 steps |
| Petals | One 12 px petal, drifting down 150 px while flipping left and right, fading in and out. 3 in the garden and 2 at the memorial, with staggered starts, all beginning under a canopy | 7 s fall, 1.4 s flip |

**Reduced motion:** every effect stops, petals are hidden and the hug shows its result without the flying heart.

## Responsive layout, 360–430 px (PRD D32, mandatory)

The Friends tab reflows. It never scales the whole screen.

| Block | Width | Height | Inside |
|---|---|---|---|
| Island card | screen − 46 px (23 px side margin, 10 px gap, so the next card peeks by 13 px) | width × 330 / 344 | Image at left −6.686 %, width 113.372 %, height 100 % |
| Island BOBO buttons | 34.88 % of the card, centred on the pad | – | BOBO image 80 % of the button. Name and mood tags keep their font size (15 / 11 px) |
| Friend's garden card | screen − 24 px | width × 364 / 366 | Image at (−4.098 %, −0.549 %), size 108.197 % × 100.549 %. Friend BOBO 48.09 % wide at (27.32 %, 43.96 %) |
| Memorial card | screen − 24 px | width × 334 / 366 | Image at left −3.279 %, size 106.557 % × 98.802 %. Tomb sprite 17.49 % wide at (41.26 %, 38.32 %) |
| Map card | screen − 22 px | map height × (card width / 368) | The map keeps its 368 px coordinate system (`map_layout.json`), scaled by card width / 368 |

**Rules**
- **Positions:** sprite and effect positions inside a card are percentages: the anchor points above divided by the 390-wide art size. The swipe step is card width + 10 px.
- **Flow order:** blocks below a card follow it in order with the same gaps as at 390 px:
  - Island: dots +8 px, buttons +28 px, note +86 px, Recent care +126 px below the top of the card strip.
  - Garden: info card +10 px, buttons +94 px, note +236 px below the bottom of the card.
  - Memorial: title +12 px, tomb card +74 px, Send flowers +182 px, rule line +242 px below the bottom of the card.
- **Text and buttons:** text, buttons, header and nav keep their sizes and 16 px side margins.
- **Scrolling:** when a screen is taller than the phone, the content area scrolls above the nav; nothing is hidden behind it.

**Verified in the canvas (browser emulation, not a real phone)**
- At 360 × 780, 390 × 844 and 430 × 932 there is no sideways scroll, and friend tags sit inside their cards.
- Swiping snaps to each card.
- No text is under 11 px.
- On a 360 × 780 screen, the island scrolls by about 26 px.

## Touch targets

- Every control has a hit area of at least 44 × 44 px.
- The ‹ › arrows (36 × 40) and the sheet and Invite close buttons (40 × 40) keep their drawn size and get an invisible 4 px padding area on every side (`.hit44::after`), so their hit area is at least 44 × 44.
- Nav links are at least 48 px tall.

## Replacing art later

Keep the file names, source sizes and anchor points above. If a new island or garden puts its pads or waterfall somewhere else, update only the anchor numbers. For a new island section, also redraw its waterfall mask: a white column where the painted water falls, transparent everywhere else.

## Rules for regenerating any asset

- **Never generate BOBO.** Friend and user BOBOs are the existing sprites (`assets/emotes/`), placed on top as their own layer. No hamsters, pets, animals or people in any environment image.
- **No text, buttons, labels, icons or UI** in any image. Names, mood weather, "Empty garden" tags, the "BOBO Island" title and every button are live HTML on top.
- **One pixel density.** Keep the same pixel size across all assets. Match island page A: about 1 art pixel per 2 display px.
- **Outline:** 1 art pixel, dark cocoa `#3B2F2A`, on every object edge. No anti-aliasing, no blur, no gradients, no soft shadows. 2 to 4 flat tones per material.
- **Light:** soft daylight from the top left. Shadows fall down-right, one tone darker.
- **View:** the same slightly top-down 3/4 view as the reference.
- **Palette:** outline `#3B2F2A`; grass `#A8D98A` `#8CC46F` `#6FA65A` `#4E8A49`; cliff and soil `#C99A74` `#A9805C` `#8A6648` `#6E4F37`; water `#C6E9F5` `#9FD3E6` `#8CCBE0`, foam `#FFFFFF`; sky `#DCEBF4` `#CFE3F1`; cherry blossom `#F2B5D4` `#E98AA2` `#D9789E`; roofs blue `#6E9CC4` `#4F7BA6`, red `#C9694F`, green `#7DB36F`; walls and paths `#FFF4E2` `#E9DCCF`; flowers `#F7D888` `#C9B8F0` `#FFFFFF`.
- **Blue stays in the scenery.** Sky and water appear only inside these images. The page around them is warm cream (`#F8E9D6` with a dot pattern) and is drawn by the app.

The generation prompts are in the Project copy of this spec.
