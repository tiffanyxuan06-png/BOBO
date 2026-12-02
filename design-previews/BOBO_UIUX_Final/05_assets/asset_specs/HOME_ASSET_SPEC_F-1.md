# BOBO Home · Concept F room assets (HOME_ASSET_SPEC, proposed F-1)

Status: **proposed, not final.** Concept F's layout and interactions are approved; the artwork is not. This spec lists every image the Home room needs so you can generate them with AI, matching the Friends V8 art. After you send the images, I integrate them into the Concept F preview for your review. Nothing here changes the team repo, the official canvas, Friends V8, the finished docs or the handoff zip.

Files live in `assets/env/home/`; effects go in `assets/env/home/fx/`. Paths below are relative to `assets/env/home/`.

Companion files:
- `home_layer_diagram.png`: every box, layer, tap area, effect anchor and phone crop drawn on the room.
- `home_layout.json`: the same numbers in machine-readable form, for the app.

## Summary

| ID | Asset | File | Display px (w × h) | Source px (3×) | Aspect | Background | Layer |
|---|---|---|---|---|---|---|---|
| 1 | Base cottage interior | `home_base.png` | 432 × 306 | 1296 × 918 | 72:51 (≈ 1.41) | Opaque | 0 |
| 2 | Garden scenery, day | `home_scene_day.png` | 168 × 114 | 504 × 342 | 28:19 (≈ 1.47) | Opaque | 1 |
| 3 | Garden scenery, evening | `home_scene_eve.png` | 168 × 114 | 504 × 342 | 28:19 | Opaque | 1 |
| 4 | Garden scenery, night | `home_scene_night.png` | 168 × 114 | 504 × 342 | 28:19 | Opaque | 1 |
| 5 | Watch weather: steady | `home_wx_steady.png` | 168 × 114 | 504 × 342 | 28:19 | Key `#FF00FF` | 2 |
| 6 | Watch weather: busy | `home_wx_busy.png` | 168 × 114 | 504 × 342 | 28:19 | Key `#FF00FF` | 2 |
| 7 | Watch weather: high | `home_wx_high.png` | 168 × 114 | 504 × 342 | 28:19 | Key `#FF00FF` | 2 |
| 8 | Window frame and pink curtains | `home_window.png` | 204 × 132 | 612 × 396 | 17:11 (≈ 1.55) | Key `#00FFFF` | 3 |
| 9 | Floor lamp, on | `home_lamp_on.png` | 42 × 126 | 126 × 378 | 1:3 | Key `#FF00FF` | 4 |
| 10 | Floor lamp, off | `home_lamp_off.png` | 42 × 126 | 126 × 378 | 1:3 | Key `#FF00FF` | 4 |
| 11 | Cozy bedroom (unlock 2) | `home_bedroom.png` | 108 × 90 | 324 × 270 | 6:5 | Key `#FF00FF` | 5 |
| 12 | Default rug | `home_rug.png` | 156 × 42 | 468 × 126 | 26:7 (≈ 3.7) | Key `#FF00FF` | 6 |
| 13 | Picnic blanket (unlock 1) | `home_picnic.png` | 168 × 54 | 504 × 162 | 28:9 (≈ 3.1) | Key `#FF00FF` | 6 |
| 14 | Food bowl, full | `home_bowl.png` | 42 × 24 | 126 × 72 | 7:4 | Key `#FF00FF` | 7 |
| 15 | Food bowl, empty | `home_bowl_empty.png` | 42 × 24 | 126 × 72 | 7:4 | Key `#FF00FF` | 7 |
| 16 | Water cup | `home_cup.png` | 27 × 33 | 81 × 99 | 9:11 | Key `#FF00FF` | 7 |
| 17 | Steam (4 frames) | `fx/fx_steam.png` | 12 × 16 per frame | 144 × 48 sheet | 3:1 sheet | Key `#FF00FF` | 9 |
| 18 | Sparkle (4 frames) | `fx/fx_sparkle.png` | 14 × 14 per frame | 168 × 42 sheet | 4:1 sheet | Key `#FF00FF` | 9 |
| 19 | Sleep "z" (4 frames) | `fx/fx_zzz.png` | 20 × 20 per frame | 240 × 60 sheet | 4:1 sheet | Key `#FF00FF` | 9 |
| 20 | Rain tile | `fx/fx_rain.png` | 24 × 24, tiles | 72 × 72 | 1:1 | Key `#FF00FF` | 2 |

That's **16 images to generate** (IDs 1–16). The 4 effects (17–20) are tiny animated sprites, where Friends V8 had its frame problems. I recommend that I build those 4 in code at the same pixel size and palette as your art. Their prompts are included in case you prefer AI.

Combined into the base (no separate files): wallpaper, crown moulding, wainscot, wooden floor, bookshelf with books and plants, hanging plant, small framed picture and the feeding mat.

Kept separate on purpose: everything that changes (scenery by time of day, weather by watch score, lamp on/off, unlocks, bowl full/empty) and everything you can tap (window, lamp, bowl, cup, bed).

Not in any image, drawn by the app: BOBO, all text, buttons, the weather tag, lock badges, the dialogue box, HP, lighting overlays, tap areas and locked-item outlines.

## Coordinates and phone widths

- **Room canvas:** 432 × 306 display px. Every box below is `x, y, width, height` on this canvas (top-left origin).
- **Wall and floor:** the wall meets the floor at y 192. The wainscot runs from y 156 to 192.
- **Phone widths:** the room keeps the same pixel size and is centred. Wider phones show more of the side walls and floor; the room is never stretched.

| Phone | Visible part of the room | Subtract from x to get screen x | Dialogue notch x |
|---|---|---|---|
| 360 × 780 | x 36–396 | 36 | 168 |
| 390 × 844 | x 21–411 | 21 | 183 |
| 430 × 932 | x 1–431 | 1 | 203 |

- **Safe area:** x 36–396. Every object, tap area and effect sits inside it, so nothing is cut at 360 px. The strips at x 0–36 and 396–432 must contain only plain wall and floor, with nothing cut in half.
- **Height:** the room is 306 px tall at every width. On a 360 × 780 phone, the page scrolls a little when the dialogue shows 4 buttons; the nav stays fixed.

## Pixel size and style (all assets)

- **One pixel size everywhere:** 1 art pixel = 2 display px = 6 source px, the same as Friends V8 island page A.
  - The room is 216 × 153 art pixels.
  - The bowl is about 21 × 12 art pixels.
- **Exact sizes are optional:** you don't need to hit the source sizes exactly. Generate at the listed aspect ratio. During integration I snap each image to the 6-px grid with nearest-neighbour scaling, so all layers share one pixel size.
- **Outline:** 1 art pixel, dark cocoa `#3B2F2A`, on every object edge.
- **Rendering:** no anti-aliasing, no blur, no gradients, no soft shadows. Use 2–4 flat tones per material.
- **Light:** neutral, even daylight from the top left. Don't bake in sunbeams, sunset tint, night darkness or lamp glow. The app adds lighting on top, so one set of art works for day, evening and night. The garden scenery (2–4) is the only exception.
- **View:** a front view of the room, slightly from above, so the floor is visible as a strip that recedes. Objects use the same view, so they sit on the floor naturally.
- **Palette** (add tones sparingly):
  - outline `#3B2F2A`
  - wallpaper `#F9DCC4` `#F1C7A6`, tiny flowers `#F4B9A6`
  - wood: floor `#E2B98A` `#D6A877`, seams `#B98557`; furniture `#E0A872` `#C98B55` `#A66B3C`
  - curtains `#F2A7B6` `#D9788F`, light `#FBD3DC`
  - lamp shade `#FFD879` `#E8B54A`, off `#E9D9B0`
  - quilt `#C9B6EE` `#9C86D1`, cream `#FFF8EF`
  - picnic red `#E86B5F` `#B9463E`
  - water `#8CC8EE` `#DDF0FB`
  - plants `#8FD07A` `#5FAE54` `#3E8A3F`
  - Garden scenery uses the Friends V8 palette: grass `#A8D98A` `#8CC46F` `#6FA65A`; blossom `#F2B5D4` `#E98AA2`; sky `#DCEBF4` `#CFE3F1`; fence and path `#FFF4E2` `#E9DCCF`.
- **Backgrounds:** AI tools don't give clean transparency, so every cut-out asset is generated on a flat key colour that I remove.
  - Use `#FF00FF` magenta by default.
  - Use `#00FFFF` cyan for the window (8): the curtains are pink, and the glass must be removed cleanly.
  - The key colour must not appear in the artwork.
  - No shadow or glow on the key colour.
  - Leave a margin of at least 6 % around the object.

## Rules for every prompt

- **Never draw BOBO.** No hamsters, pets, animals or people in any image. BOBO is the original sprite set, placed on top by the app.
- **No text, letters, numbers, icons, buttons, signs with writing or UI** of any kind.
- **Leave the floor clear** where BOBO stands: the centre of the floor in the base, and the centre of the rug and picnic blanket.

## Shared style prompt (prefix every asset prompt with this)

> Cozy pixel-art game asset, 16-bit style, crisp hard-edged pixels on a regular grid, 1-pixel dark cocoa outline (#3B2F2A) around every object, flat 2–4 tone shading, no anti-aliasing, no blur, no gradients, no glow, even soft daylight from the top left, front view slightly from above, warm healing palette of peach, cream, honey wood, soft pink and fresh green, matching a cozy farming-life game. Calm, warm, wholesome mood. No characters, no animals, no people, no text, no letters, no numbers, no UI.

## Layer order (bottom to top)

| Layer | What | IDs |
|---|---|---|
| 0 | Base interior | 1 |
| 1 | Garden scenery for the time of day | 2–4 |
| 2 | Watch weather overlay, plus rain tile when the score is high | 5–7, 20 |
| 3 | Window frame and curtains | 8 |
| 4 | Lamp | 9–10 |
| 5 | Cozy bedroom (only when unlocked) | 11 |
| 6 | Rug, or the picnic blanket once unlocked | 12–13 |
| 7 | Food bowl and water cup | 14–16 |
| 8 | BOBO (original sprite, 150 px, code) | – |
| 9 | Lighting overlays (code), then effects | 17–19 |
| 10 | Tap areas, weather tag, lock badges (code) | – |

## Assets

### 1 · Base cottage interior · `home_base.png`

- **Display:** 432 × 306 at (0, 0). **Source:** 1296 × 918. **Aspect:** 72:51. If your tool only offers fixed ratios, use 3:2 and I'll crop to size.
- **Background:** opaque. **Layer:** 0.
- **Cropping:** shown centred, x 36–396 at 360 px. Keep the outer 36 px on each side as plain wall and floor.
- **Composition:** positions in % of width × height; box in display px.

| Element | Box | % of image | Notes |
|---|---|---|---|
| Crown moulding | 0, 0, 432, 6 | top 2 % | Honey wood strip |
| Wallpaper | 0, 6, 432, 150 | 2–51 % | Peach with a tiny scattered flower pattern |
| Plain wall behind the window | 90, 6, 204, 132 | x 21–68 %, y 2–45 % | **Wallpaper only, no window.** The window is asset 8 |
| Small framed picture | 44, 24, 36, 30 | x 10–19 %, y 8–18 % | Honey frame, tiny landscape inside, no text |
| Plain wall behind the lamp | 38, 72, 42, 126 | x 9–19 %, y 24–65 % | Wallpaper and wainscot only; the lamp is asset 9 |
| Hanging plant | 298, 0, 20, 60 | x 69–74 %, y 0–20 % | Terracotta pot on a cord, trailing leaves |
| Bookshelf | 318, 36, 78, 162 | x 74–92 %, y 12–65 % | Standing on the floor; must end at x 396 (92 %) |
| Wainscot | 0, 156, 432, 36 | y 51–63 % | Light vertical wood panels, darker top rail |
| Wall / floor line | y 192 | 63 % | Dark cocoa line |
| Wooden floor | 0, 192, 432, 114 | y 63–100 % | Warm honey planks, receding slightly |
| Feeding mat | 36, 266, 94, 36 | x 8–30 %, y 87–99 % | Small oval pale-blue mat. The bowl and cup sit on it |
| Clear floor for BOBO and the rug | 110, 230, 190, 76 | x 25–70 %, y 75–100 % | **Plain planks, nothing on it** |
| Clear floor for the bedroom | 288, 166, 108, 90 | x 67–92 %, y 54–84 % | Plain wall and floor only (the bedroom is asset 11). The bookshelf's lower part may show here |

- **Description:** inside a small cottage. Peach floral wallpaper, light wood wainscot, warm honey floorboards. A three-level bookshelf on the right holds colourful books, a potted plant, a jar and a wicker basket. A small hanging plant sits beside it, and a small framed picture on the left wall. The middle of the wall stays empty for the window. The floor is mostly clear, with a small oval mat at the front left.
- **Prompt:**

> [shared style] Wide interior background of a small cozy cottage room, front view slightly from above, aspect 72:51. The top 63% is wall: a thin honey-wood crown moulding along the very top, peach wallpaper (#F9DCC4) with a tiny scattered pink flower pattern, and a light wood wainscot with vertical panels across the lower part of the wall (from 51% to 63% of the height), ending in a dark cocoa line where the wall meets the floor. The bottom 37% is warm honey wooden floorboards receding slightly into the room. On the right, from 74% to 92% of the width, a tall three-level wooden bookshelf stands on the floor, holding colourful books, a small potted plant, a little glass jar and a wicker basket. Just left of the bookshelf, a small terracotta hanging plant on a cord with trailing leaves near the top edge. On the left wall, around 10–19% across and near the top, a small framed picture of a tiny green landscape. Front-left on the floor, a small oval pale-blue mat. Keep the middle of the wall, from 21% to 68% across and from the top down to 45%, as plain wallpaper with no window. Keep the centre of the floor and the floor in front of the bookshelf empty planks. Keep the far left 8% and far right 8% as plain wall and floor with no objects. No window, no lamp, no bed, no rug, no characters.

### 2–4 · Garden scenery · `home_scene_day.png`, `home_scene_eve.png`, `home_scene_night.png`

- **Display:** 168 × 114 at (108, 12). **Source:** 504 × 342. **Aspect:** 28:19.
- **Background:** opaque. **Layer:** 1.
- **Window opening:** the glass is 156 × 102 at (114, 18). The scenery overhangs it by 6 px on every side, so no edge ever shows.
- **Cropping:** none; always fully inside the safe area.
- **One garden, three times of day.** Generate the day image first. Make evening and night by **editing the day image** (image-to-image) so every tree, fence post and flower stays in exactly the same place. Only colours and sky change.
- **Weather is not in these images.** Clouds and rain from the watch score are separate overlays (5–7). The day sky has at most one small cloud.

| Variant | Sky | Garden |
|---|---|---|
| Day | Clear pastel blue, small sun at upper left | Bright Friends-V8 greens, pink blossom |
| Evening | Peach-to-apricot sunset, low warm sun near the hills | Warmer, slightly golden greens; blossom pinker |
| Night | Deep navy with a few stars and a crescent moon | Cool dim greens and blues; blossom muted mauve; fence pale grey-blue |

- **Description:** the back garden seen through the window, in the Friends V8 style. A strip of sky; soft distant hills; a white picket fence across the middle; lawn with small flowers. A big pink cherry blossom tree at the right third; a round green bush at the left; a pale stone path from the bottom centre to a gap in the fence.
- **Prompt (day):**

> [shared style, but use the Friends V8 island palette] Garden view through a window, aspect 28:19, filling the whole image with no frame. Top 45%: clear pastel blue sky with a small pixel sun at the upper left and at most one small white cloud. Behind the fence, soft rounded green hills. A white picket fence runs across the middle. The lower half is lawn in fresh greens with small pink, yellow, white and lavender flowers. A large pink cherry blossom tree with a brown trunk stands at the right third, its canopy reaching the top edge. A round green bush sits at the left. A pale stone path winds from the bottom centre to a gap in the fence. Same style as a cozy floating-island garden. No buildings, no characters, no text, no window frame.

- **Prompt (evening, edit of the day image):**

> Keep exactly the same composition, objects and pixel positions. Change the time to sunset: peach-to-apricot sky, a low warm sun just above the hills, greens shifted slightly warmer and golden, blossom a little pinker, longer soft shadows one tone darker. No new objects.

- **Prompt (night, edit of the day image):**

> Keep exactly the same composition, objects and pixel positions. Change the time to a calm night: deep navy sky with a few small stars and a crescent moon at the upper right, greens and fence in cool dim blue-green tones, blossom a muted mauve, gentle moonlit highlights on the top edges. No lights, no new objects.

### 5–7 · Watch weather overlays · `home_wx_steady.png`, `home_wx_busy.png`, `home_wx_high.png`

- **Display:** 168 × 114 at (108, 12), the same box as the scenery. **Source:** 504 × 342. **Aspect:** 28:19.
- **Background:** key `#FF00FF`; everything not cloud is magenta. **Layer:** 2.
- **Purpose:** these show the wearable stress score only. They never change with the time of day. The text tag ("Steady · 38 · watch score · demo") is HTML at (118, 22), never in the image.

| Score | Overlay | App adds |
|---|---|---|
| No data | none | A pale cream veil over the glass |
| Relaxed (0–25) | none | – |
| Steady (26–50) | `home_wx_steady.png`: 2 small white clouds | – |
| Busy (51–75) | `home_wx_busy.png`: 3 soft grey clouds and 2–3 white wind streaks | – |
| High (76–100) | `home_wx_high.png`: a heavy grey cloud bank across the top 40 % | Rain tile (20), a 25 % grey dim over the glass |

- **Night:** the app darkens these overlays to match the night sky. Don't make night versions.
- **Prompts:**

> **5:** [shared style] Two small fluffy white pixel clouds on a flat magenta (#FF00FF) background, aspect 28:19, one at the upper left third and one at the upper right third. Nothing else.

> **6:** [shared style] Three soft grey pixel clouds across the upper half, plus two or three thin white horizontal wind streaks lower down, on a flat magenta (#FF00FF) background, aspect 28:19. Nothing else.

> **7:** [shared style] A heavy bank of dark grey rain clouds across the top 40% of the image, layered in three grey tones, on a flat magenta (#FF00FF) background, aspect 28:19. No rain drops. Nothing else.

### 8 · Window frame and pink curtains · `home_window.png`

- **Display:** 204 × 132 at (90, 6). **Source:** 612 × 396. **Aspect:** 17:11.
- **Background:** key `#00FFFF`. Everything outside the frame **and every glass pane** is flat cyan. **Layer:** 3, above the scenery.
- **Glass:** the panes together fill 156 × 102 at (114, 18), which is (24, 12) inside this image.
- **Description:**
  - A wide honey-wood window frame with four panes: a vertical and a horizontal mullion crossing at the centre.
  - A deeper sill along the bottom, holding a small terracotta flower box with pink and yellow flowers.
  - A dark wood curtain rod across the top, slightly wider than the frame.
  - Soft pink curtains hang on both sides, tied back with honey ribbons about two thirds down. They overlap the frame edges but never the glass panes.
- **Prompt:**

> [shared style] A single wide wooden cottage window with four glass panes, front view, aspect 17:11, on a flat cyan (#00FFFF) background. The glass panes themselves are also flat cyan (#00FFFF), empty and see-through, with no reflections, no sky and nothing behind them. Honey-wood frame with a vertical and a horizontal mullion crossing at the centre, a deeper wooden sill along the bottom with a small terracotta flower box of pink and yellow flowers, a dark wood curtain rod across the top. Soft pink curtains (#F2A7B6, folds in #D9788F) hang on both sides, tied back with honey ribbons two thirds of the way down. The curtains cover only the outer frame, never the glass. No wall, no light rays.

### 9–10 · Floor lamp · `home_lamp_on.png`, `home_lamp_off.png`

- **Display:** 42 × 126 at (38, 72). **Source:** 126 × 378. **Aspect:** 1:3.
- **Background:** key `#FF00FF`. **Layer:** 4. **Tap area:** (38, 72, 44, 126).
- **Anchor:** the base's bottom edge sits on y 196; the shade centre is at about (59, 96). The app draws the warm night glow at that point.
- **Variants:** generate "on" first, then edit it to "off". Only the shade and bulb colours change.
- **Prompts:**

> **9:** [shared style] A slim standing floor lamp, front view, aspect 1:3, on a flat magenta (#FF00FF) background. Warm yellow fabric shade (#FFD879) at the top, a thin honey-wood pole, a small round wooden base. The shade looks switched on: lighter inner rim, warm pale-yellow bulb glow pixels under it, no glow outside the lamp.

> **10 (edit of 9):** Keep exactly the same lamp and pixel positions. Switch it off: the shade becomes a pale beige (#E9D9B0) with a slightly darker inner rim and no bulb glow.

### 11 · Cozy bedroom · `home_bedroom.png` (unlock 2)

- **Display:** 108 × 90 at (288, 166). **Source:** 324 × 270. **Aspect:** 6:5.
- **Background:** key `#FF00FF`. **Layer:** 5. **Tap area:** the whole box. When unlocked, a tap logs a rest.
- **Anchor:** the bed legs stand on y 252–256. The moon lamp's centre, at about (302, 178), gets a soft glow at night from the app.
- **Fit:** the left edge sits at x 288, which is 29 px right of BOBO's tap area. The headboard is on the left, so the bed faces into the room.
- **Description:** a small single bed with a rounded honey-wood headboard on the left. On top of the headboard, a tiny shelf with a crescent-moon night lamp. A cream pillow, a lilac quilt with a few tiny star dots, and a folded cream blanket at the foot. Short wooden legs; a small round bedside rug under the front.
- **Prompt:**

> [shared style] A small cozy single bed seen from the front and slightly above, aspect 6:5, on a flat magenta (#FF00FF) background. Rounded honey-wood headboard on the left side with a tiny shelf on top holding a small crescent-moon night lamp in pale yellow. Cream pillow, lilac quilt (#C9B6EE) with a few tiny star dots, a folded cream blanket at the foot end on the right, short wooden legs, a small round pink rug just under the front edge. Compact, fits a small corner.

### 12 · Default rug · `home_rug.png`

- **Display:** 156 × 42 at (126, 246). **Source:** 468 × 126. **Aspect:** 26:7.
- **Background:** key `#FF00FF`. **Layer:** 6. **No tap area:** BOBO stands on it.
- **Anchor:** BOBO's feet line (y 274) crosses the rug at its centre (x 204).
- **Description:** a flat oval rug in soft pink with a cream inner border and a pink centre, seen in perspective (wide and short).
- **Prompt:**

> [shared style] A flat oval floor rug seen from slightly above, so it looks wide and short, aspect 26:7, on a flat magenta (#FF00FF) background. Soft pink (#F2A7B6) with a cream inner border ring and a pink centre, darker pink edge. Lying flat on the floor, nothing on it.

### 13 · Picnic blanket · `home_picnic.png` (unlock 1)

- **Display:** 168 × 54 at (120, 240). **Source:** 504 × 162. **Aspect:** 28:9.
- **Background:** key `#FF00FF`. **Layer:** 6. Replaces the rug when unlocked. **No tap area.**
- **Anchor:** BOBO stands at the centre (x 204, feet at y 274).
- **Keep clear:** the middle 60 % of the blanket is flat, with nothing on it. Put the basket in the right-most 15 %, past x 260, so BOBO never covers it.
- **Description:** a red-and-cream checked picnic blanket lying flat in perspective, with a tiny fringe and a small wicker basket at the right end.
- **Prompt:**

> [shared style] A flat red and cream checked picnic blanket (#E86B5F and #FFF8EF) lying on the floor, seen from slightly above so it looks wide and short, aspect 28:9, on a flat magenta (#FF00FF) background. Small fringe on the front edge. A small wicker picnic basket with a lid sits on the far right end. The rest of the blanket is empty and flat.

### 14–15 · Food bowl · `home_bowl.png`, `home_bowl_empty.png`

- **Display:** 42 × 24 at (40, 272), on the feeding mat. **Source:** 126 × 72. **Aspect:** 7:4.
- **Background:** key `#FF00FF`. **Layer:** 7. **Tap area:** (38, 262, 44, 44).
- **Interaction:** tap, or drag the bowl onto BOBO, to log a meal (same reward as Done). Effect anchors: steam at (55, 252), sparkle at (76, 262).
- **State:** full when a meal is due or not yet logged; empty for 3 hours after a meal is logged. The app decides.
- **Prompts:**

> **14:** [shared style] A small round pet food bowl, front view slightly from above, aspect 7:4, on a flat magenta (#FF00FF) background. Coral ceramic bowl (#F08E7E) with a lighter rim, heaped with golden seeds and a few sunflower seeds.

> **15 (edit of 14):** Keep exactly the same bowl and pixel positions. Make it empty: a few crumbs inside, the inside of the bowl visible.

### 16 · Water cup · `home_cup.png`

- **Display:** 27 × 33 at (92, 260), on the feeding mat. **Source:** 81 × 99. **Aspect:** 9:11.
- **Background:** key `#FF00FF`. **Layer:** 7. **Tap area:** (83, 254, 44, 44). It touches the bowl's tap area but doesn't overlap it.
- **Interaction:** tap or drag to log water. Sparkle anchor at (114, 250).
- **Prompt:**

> [shared style] A small clear glass cup of water with a little handle on the right, front view, aspect 9:11, on a flat magenta (#FF00FF) background. Pale blue water (#8CC8EE) two thirds full, a white highlight on the glass.

### 17–20 · Effects (recommended: I build these in code)

Effects need identical frame boxes and one pixel size. Friends V8's AI-made waterfall, butterfly and petal frames failed both, so I recommend I draw these 4 from the final art's palette, at 1 art pixel = 2 display px.

| ID | File | Frame (display) | Frames | Timing | Anchor | Used when |
|---|---|---|---|---|---|---|
| 17 | `fx/fx_steam.png` | 12 × 16 | 4 in a row | 0.45 s each, loop | (55, 252) above the bowl | Meal reminder is active |
| 18 | `fx/fx_sparkle.png` | 14 × 14 | 4 in a row | 0.35 s each, loop with a 1 s pause | Bowl (76, 262), cup (114, 250), bed (372, 172) | That object's reminder is active, or it was just unlocked |
| 19 | `fx/fx_zzz.png` | 20 × 20 | 4 in a row | 0.6 s each, loop | (258, 142) by BOBO's head | Quiet hours only, never just because it's night |
| 20 | `fx/fx_rain.png` | 24 × 24 tile | 1 | Slides down 24 px in 0.6 s, 6 steps | Tiled, clipped to the glass (114, 18, 156, 102) | Watch score High |

**Reduced motion:** all four stop. Rain shows as a still tile; steam, sparkle and the z's are hidden.

**Prompts, if you prefer AI:**

> **17:** [shared style] Sprite sheet, 4 equal frames in a single row, on a flat magenta (#FF00FF) background. A tiny wisp of white steam rising and curling, one step higher in each frame, seamless loop. Every frame the same size, the wisp centred.

> **18:** [shared style] Sprite sheet, 4 equal frames in a single row, on a flat magenta (#FF00FF) background. A tiny four-point pale yellow sparkle: small, medium, large, medium. Centred in every frame.

> **19:** [shared style] Sprite sheet, 4 equal frames in a single row, on a flat magenta (#FF00FF) background. Two small lilac pixel "z" shapes floating up and fading. Shapes only, drawn as zigzag strokes. Centred.

> **20:** [shared style] A seamless tileable square of light rain streaks: short pale blue-white diagonal dashes evenly spaced, on a flat magenta (#FF00FF) background.

## Lighting (code, no images)

One overlay over the room only. The header, dialogue, quests and nav never change colour, so they stay readable.

| Time | Overlay | Extras |
|---|---|---|
| Day | A soft warm diagonal light shaft from the window across the floor, about 25 % opacity | – |
| Evening | Peach tint, about 18 %, plus a warmer, longer light shaft | – |
| Night | Blue multiply, about 46 % (lamp off) or 40 % (lamp on), plus a faint moonlight shaft | Lamp on: warm radial glow at (59, 96), 300 px wide. Bedroom unlocked: small glow at the moon lamp (302, 178) |

- BOBO is lit with the room, but its sprite is never recoloured.
- Night doesn't mean sleep: BOBO only sleeps in quiet hours (context system v2.2).

## Locked items (code, no images)

- When an unlock is locked, the app draws a faint dotted outline traced from that item's image at 35 % opacity, plus a small round lock badge.
- **Picnic blanket badge:** at (270, 272), tap area (262, 262, 44, 44).
- **Bedroom badge:** at (328, 198), tap area = the bedroom box.
- Tapping a badge says how to unlock the item ("Log a meal" / "Take a rest"). Unlock rules and rewards are unchanged (PRD F10).

## Tap areas (all at least 44 × 44, none overlapping)

| Object | Box | Action (existing function) |
|---|---|---|
| Window | 114, 18, 156, 102 | Opens the weather report (Body) |
| Lamp | 38, 72, 44, 126 | Lights on / off |
| Food bowl | 38, 262, 44, 44 | Log a meal; drag to BOBO also works |
| Water cup | 83, 254, 44, 44 | Log water; drag to BOBO also works |
| Bed / bedroom lock | 288, 166, 108, 90 | Log a rest when unlocked; how to unlock when locked |
| Picnic lock | 262, 262, 44, 44 | How to unlock (only while locked) |
| BOBO | 149, 150, 110, 124 | Tap reaction (01 / 05 / 21) |

- **Keyboard:** every tap area is a button with a label, so dragging is never required.
- **Under BOBO:** the rug and picnic blanket have no tap area, so the floor under BOBO never competes with BOBO's own tap.

## BOBO (original sprites, code)

- **Size and position:** 150 × 150 box at (129, 124), feet on y 274, centred at x 204.
- **Never changes:** the same box for every expression, unlock state and time of day.
- **Sprites:** the 36 original emotes, padded to one 400 × 400 frame with the feet at the same line. Never redrawn, never recoloured.
- **Dialogue box:** sits directly under the room, with its notch at BOBO's centre (see the phone-width table).

## Integration checklist (what I check before showing you)

1. Key colour removed with a clean 1-px edge and no magenta or cyan fringe.
2. Each image snapped to the 6-px source grid; the same pixel size across every layer.
3. Day, evening and night scenery differ in colour only; the outlines match pixel for pixel. Same for lamp on/off and bowl full/empty.
4. The window glass is fully transparent; no scenery edge shows at any width.
5. Nothing in the base sits in the clear zones (window, lamp, BOBO floor, bedroom corner) or outside x 36–396.
6. No text, BOBO or UI in any image.
7. The Concept F preview, rebuilt with your art, works at 360, 390 and 430 px in day, evening and night, in all three unlock states, and with reduced motion on.

## Replacing art later

Keep the file names, boxes and anchors above. If a new image puts an object in a slightly different place, change only the numbers in `home_layout.json`. Don't move BOBO.
