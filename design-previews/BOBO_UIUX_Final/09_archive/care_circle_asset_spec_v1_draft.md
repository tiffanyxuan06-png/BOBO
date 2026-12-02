# BOBO Care Circle · environment asset spec (v1, draft)

Status: draft for AI generation. The canvas uses code-drawn placeholders with the same file names, sizes and anchor points. Drop each generated file into its folder with the exact name and the screen picks it up after a re-upload. Nothing here is final until the generated art is checked on the canvas.

## Rules for every asset

- **Never generate BOBO.** Friend and user BOBOs are the existing sprites (`assets/emotes/`), placed on top as their own layer. No hamsters, pets, animals or people in any environment image.
- **No text, buttons, labels, icons or UI** in any image. Names, mood weather, "Empty garden" tags, the "BOBO Island" title and every button are live HTML on top.
- **One pixel grid.** 1 art pixel = 4 display px. So the native grid is display size ÷ 4 (island 98×83, garden 98×90, map sea 92×140).
- **Outline:** 1 art pixel, dark cocoa `#3B2F2A`, on every object edge. No anti-aliasing, no blur, no gradients, no soft shadows. 2 to 4 flat tones per material.
- **Light:** soft daylight from the top left. Shadows fall down-right, one tone darker.
- **View:** the same slightly top-down 3/4 view as the reference, so we see the grass tops and the cliff sides of the floating islands.
- **Palette** (use these, add tones sparingly):
  - outline `#3B2F2A`
  - grass `#A8D98A` `#8CC46F` `#6FA65A` `#4E8A49`
  - cliff and soil `#C99A74` `#A9805C` `#8A6648` `#6E4F37`
  - water `#C6E9F5` `#9FD3E6` `#8CCBE0`, foam `#FFFFFF`
  - sky `#DCEBF4` `#CFE3F1`
  - cherry blossom `#F2B5D4` `#E98AA2` `#D9789E`
  - roofs: blue `#6E9CC4` `#4F7BA6`, red `#C9694F`, green `#7DB36F`
  - walls and paths `#FFF4E2` `#E9DCCF`
  - flowers `#F7D888` `#C9B8F0` `#FFFFFF`
- **Blue stays in the scenery.** Sky and water appear only inside these images. The page around them is warm cream (`#F8E9D6` with a dot pattern) and is drawn by the app.

## Generation pipeline (no hand drawing)

1. Generate each image with the shared style prompt plus the asset prompt. Pick the generator's square or nearest aspect setting.
2. For transparent assets, ask for a flat magenta `#FF00FF` background. Key it out, then check that no magenta is left on the outline.
3. Crop to the aspect ratio in the table.
4. Downscale to the native grid (display ÷ 4) with **nearest neighbour**. This removes the fake half-pixels that AI generators add.
5. Upscale the native image ×12 with **nearest neighbour**. That gives the source file at 3× display size, sharp on phones.
6. Save as PNG-8 or PNG-24 with the exact file name in the table.
7. Upload to the canvas, then compare the render against the reference side by side.

## Shared style prompt (prefix every asset prompt with this)

> Cozy pixel-art game environment, 16-bit style, crisp hard-edged pixels on a regular grid, 1-pixel dark brown outline (#3B2F2A) around every object, flat 2–4 tone shading, no anti-aliasing, no blur, no gradients, soft daylight from top left, slightly top-down three-quarter view, pastel healing palette: fresh greens, warm tan cliffs, pastel blue water, pink cherry blossoms, cream walls, small colourful flowers. Calm, warm, wholesome mood. No characters, no animals, no people, no text, no letters, no UI.

## Asset table

Display = CSS size on a 390 px wide phone. Source = file to deliver (3× display). Folder paths are relative to `assets/env/friends/`.

| # | Asset | File name | Display (px) | Source (px) | Aspect | Background | Folder | Layer |
|---|---|---|---|---|---|---|---|---|
| 1 | Main island, section A | `island_page_a.png` | 390×330 (card shows centre 344×330) | 1170×990 | 13:11 | Solid (sky + water) | `island/` | 0 · base |
| 2 | Main island, section B | `island_page_b.png` | 390×330 | 1170×990 | 13:11 | Solid | `island/` | 0 · base |
| 3 | Friend's garden, blue roof | `garden_blue.png` | 390×360 | 1170×1080 | 13:12 | Solid | `garden/` | 0 · base |
| 4 | Friend's garden, red roof | `garden_red.png` | 390×360 | 1170×1080 | 13:12 | Solid | `garden/` | 0 · base |
| 5 | Friend's garden, green roof | `garden_green.png` | 390×360 | 1170×1080 | 13:12 | Solid | `garden/` | 0 · base |
| 6 | Memorial garden | `memorial_garden.png` | 390×330 | 1170×990 | 13:11 | Solid | `garden/` | 0 · base |
| 7 | Map sea | `map_sea.png` | 368×560 | 1104×1680 | 23:35 | Solid (water only) | `map/` | 0 · base |
| 8 | Map central island | `map_home.png` | 184×160 | 552×480 | 23:20 | Transparent | `map/` | 3 · above islets |
| 9 | Map friend islet (3 variants) | `map_islet_1.png` `map_islet_2.png` `map_islet_3.png` | 104×96 | 312×288 | 13:12 | Transparent | `map/` | 2 |
| 10 | Map empty islet | `map_islet_empty.png` | 104×96 | 312×288 | 13:12 | Transparent | `map/` | 2 |
| 11 | Bridge, horizontal | `bridge_h.png` | 64×36 | 192×108 | 16:9 | Transparent | `map/` | 1 · under islets |
| 12 | Bridge, vertical | `bridge_v.png` | 36×64 | 108×192 | 9:16 | Transparent | `map/` | 1 |
| 13 | Bridge, diagonal down-right | `bridge_d_down.png` | 56×56 | 168×168 | 1:1 | Transparent | `map/` | 1 |
| 14 | Bridge, diagonal up-right | `bridge_d_up.png` | 56×56 | 168×168 | 1:1 | Transparent | `map/` | 1 (mirror of 13, no new generation) |
| 15 | Title banner (blank) | `map_banner.png` | 288×52 | 864×156 | 72:13 | Transparent | `map/` | 4 · text on top in HTML |
| 16 | Waterfall loop | `fx_waterfall.png` | 30×42 per frame, 4 frames in a row | 360×126 | 120:42 | Transparent | `fx/` | 1 · above base |
| 17 | Butterfly | `fx_butterfly.png` | 22×16 per frame, 4 frames | 264×48 | 88:16 | Transparent | `fx/` | 1 |
| 18 | Falling petals (optional, P1) | `fx_petals.png` | 32×32 per frame, 6 frames | 576×96 | 6:1 | Transparent | `fx/` | 1 |

### Combined into a background, not separate files

The cottage, cherry trees, bushes, flowers, rocks, stepping stones, fence, lantern, mailbox and pond are painted into assets 1 to 6. They never move or change, so separate files would only add work. The modular map is the one exception, because it grows as friends join. Its islets and bridges are separate (assets 8 to 15).

### Separate layers drawn by the app (not in any image)

| Layer | Source | Notes |
|---|---|---|
| BOBO sprites | existing `assets/emotes/*.png` | 96 px on the island, 176 px in the garden, 56 px on the map, 80 px for your BOBO in the hug |
| Names and mood weather | HTML | white tag, 2 px cocoa border |
| Hotspots | HTML buttons | over each BOBO and each empty pad |
| Hug and cheer effects | existing pixel heart and flower SVGs | pop and float animation in CSS |
| Buttons, header, Recent care, nav | HTML | warm theme tokens |

## Anchor points (art must leave these spots clear)

All positions are in display px from the image's top left.

- **Island sections (1, 2):**
  - Two flat, empty grass pads, about 80 px wide, for friends' BOBOs. Pad centres are at x 96, y 188 and x 294, y 186. Nothing tall within 60 px above each pad.
  - Waterfall lip at x 182, y 241, falling to the water at about y 283. The animated loop (16) sits there.
  - The left and right 23 px are cropped by the card. Keep important objects inside x 23 to 367.
  - The left and right edges of A and B are open water at the same height, so the sections look continuous as you swipe A, B, A, B.
- **Gardens (3 to 5):**
  - Composition is already zoomed in: the cottage fills the top-left third and a large cherry tree fills the top right.
  - The card crops 12 px from the left and right edges.
  - BOBO stands on a clear grass spot centred at x 195, y 268, about 180×180 px. No objects there.
  - A clear spot at x 58, y 310 (80×80) is for your BOBO during a hug.
  - The placeholder is zoomed 1.15× in CSS to fake this framing. The zoom comes off when the final files arrive.
  - Flower bushes frame the left, right and bottom edges. The lawn shows only around BOBO.
- **Map central island (8):**
  - Grass top centred at x 92, y 64.
  - Waterfall falls from the front cliff at x 84 to 100.
  - Bridges meet its rim at the left, right, four diagonals, top and bottom. Keep the rim free of trees at those points.
- **Map islets (9, 10):**
  - Flat grass pad top-centre at x 52, y 30 for a 56 px BOBO.
  - The name tag sits at y 40 to 60, so no tall objects in the middle third.

## Asset prompts

**1 · `island_page_a.png`**
> [shared style] Wide scene, 13:11. A large floating grassy island fills the lower two thirds, resting on calm pastel blue water with a strip of pale sky and two small clouds at the top. Organic, irregular island edge with layered grass, a thick tan cliff with stacked rock layers and small embedded grey rocks, white foam where the cliff meets the water. Centre back: a cozy cream cottage with a blue shingled gable roof, round attic window, arched wooden door, shutters, flower boxes, stone base and a red brick chimney. A big pink cherry blossom tree to the right of the cottage and a smaller one to the left, round green trees at the back corners. A winding stone-step path from the door down to a small pond at the front centre, spilling over the cliff edge as a narrow waterfall into the sea. Two empty flat grass clearings at left-centre and right-centre, kept clear for characters. Dense flower clusters and leafy bushes around the rim, a tiny wooden plank bridge on the far left to a small rock. The left and right image edges are open water.

**2 · `island_page_b.png`**
> [shared style] Same island style, size, water level and horizon as section A, so the two images sit side by side seamlessly. Centre back: a small glass greenhouse with a green frame instead of a cottage. Big cherry blossom tree on the far left, a second smaller one right. Stone path and a small pond with a narrow waterfall at the front centre. Two empty flat grass clearings at left-centre and right-centre. Lavender and yellow flower patches, leafy bushes, a little bench. The left and right image edges are open water at the same height as section A.

**3 to 5 · `garden_blue.png`, `garden_red.png`, `garden_green.png`** (one prompt, change the roof colour)
> [shared style] Close-up cozy back garden, 13:12, viewed from slightly above. Top left third: a cream cottage with a {blue | terracotta red | sage green} shingled gable roof, round window, arched door, flower boxes and a stone base. Top right: a large pink cherry blossom tree with a thick brown trunk, its canopy overlapping the top edge. Behind: a white picket fence and a dark green hedge, a strip of pale blue sky. Curving grey stepping stones lead from the door down to an empty patch of soft lawn at the lower centre, kept clear for a character. Lush leafy bushes full of pink, white, yellow and lavender flowers frame the left, right and bottom edges. Small props: a red mailbox on a post at the left, a wooden lantern post at the right, a blue watering can. Little grass tufts, no large bare lawn.

**6 · `memorial_garden.png`**
> [shared style] Quiet memorial corner of a garden, 13:11, soft warm afternoon light. A low rounded light-grey headstone at the centre with a blank face (no text, no engraving), set on a small bed of soft moss and white and pale pink flowers. Two small cherry blossom trees at the left and right, a few petals on the ground, a low white picket fence and hedge behind, pale sky. Gentle, peaceful, not sad. Clear space around the stone for flowers added later.

**7 · `map_sea.png`**
> [shared style] Top-down calm pastel blue sea texture, portrait 23:35. Small light-blue ripple dashes scattered evenly, a slightly deeper blue band at the bottom. Nothing else: no islands, no objects, no sky.

**8 · `map_home.png`**
> [shared style] Single small floating island seen from slightly above, on a flat magenta (#FF00FF) background. Round organic grass top, tan layered cliff underneath with small rocks and white foam ring at the base. On top: a tiny cream cottage with a blue roof and red chimney at the centre back, a pink cherry blossom tree on the right, a round green tree on the left. A narrow waterfall pours from the front cliff. Leave the left, right, top and bottom rim free of trees where bridges will attach.

**9 · `map_islet_1/2/3.png`** (three seeds or variations)
> [shared style] Tiny floating grassy islet seen from slightly above, on a flat magenta (#FF00FF) background. Small irregular grass top, short tan cliff, white foam at the base. One small cherry blossom tree at the back right and one round green tree at the back left, a few flower dots. The centre of the grass top is flat and empty for a character. Variation {1: pink flowers | 2: yellow flowers and a rock | 3: lavender flowers and a tiny pond}.

**10 · `map_islet_empty.png`**
> [shared style] Same tiny floating islet shape and size as the friend islets, on a flat magenta (#FF00FF) background. The grass top has a small patch of freshly dug brown soil with a single green sprout in the centre, and a tiny blank wooden sign on a post at the back right (no text). Fewer flowers, calm and inviting, clearly unoccupied.

**11 to 13 · bridges**
> [shared style] Short wooden plank footbridge with rope-and-post rails, seen from slightly above, on a flat magenta (#FF00FF) background. Warm tan planks with darker gaps, dark brown posts at both ends. {11: running left to right | 12: running top to bottom | 13: running diagonally from top-left to bottom-right}. The bridge ends are plain so they tuck under the islands.

**15 · `map_banner.png`**
> [shared style] Blank decorative ribbon banner, wide and short, on a flat magenta (#FF00FF) background. Cream centre panel with a darker cream lower lip, pink folded ribbon tails on both ends with a small notch cut. No text, no letters.

**16 · `fx_waterfall.png`**
> [shared style] Sprite sheet, 4 frames in a single row, on a flat magenta (#FF00FF) background. Narrow pixel-art waterfall stream, pale blue with white stripes moving down one step per frame, a small white splash at the bottom. Frames loop seamlessly.

**17 · `fx_butterfly.png`**
> [shared style] Sprite sheet, 4 frames in a single row, on a flat magenta (#FF00FF) background. Tiny lavender and pink butterfly, wings open, half, closed, half. Loops.

**18 · `fx_petals.png`** (optional)
> [shared style] Sprite sheet, 6 frames in a single row, on a flat magenta (#FF00FF) background. Three small pink cherry petals drifting down and turning, loops.

## What the app already does with these files

- **Island strip:**
  - 2 gardens per section, up to 4 sections (8 friends).
  - Sections alternate A, B, A, B and show a 13 px peek of the next card.
  - Swipe, trackpad scroll and ‹ › arrow buttons; scroll-snap; dots.
  - A section is added when a friend accepts. There is always one empty pad until 8.
- **Map:**
  - The sea, then bridges, then islets, then the central island, then the banner.
  - It shows each friend's islet plus one empty islet (until 8).
  - Fill order grows outward: left, right, lower-left, lower-right, upper-left, upper-right, bottom, top.
- **Auto-fit:**
  - The app measures the visible cluster: central island, shown islets, bridges and labels.
  - It centres the cluster and scales it, up to 1.3× for small circles and down to fit for 8.
  - It shrinks the map card's height so there is no empty sea under a small cluster.
  - Generated pieces only need the sizes in the table. The app handles the zoom.
- **Layout and growth:** positions are in `tools/maplayout.py` (canvas: `LAYOUT` in Friends.dc.html). If the generated islands come out a different size, change only the numbers there.
- **Island sections:**
  - Sections = ceil((friends + 1) ÷ 2), capped at 4.
  - A trailing slot with nothing to show stays blank, so the dots match the real number of sections.
