# BOBO stork opening · asset spec (STORK_ASSET_SPEC, proposed S-1)

Status: **proposed, not final.** The 9-second storyboard, Skip and reduced-motion behaviour are approved. The artwork and sounds are not. This spec lists every image and sound the opening needs, so you can generate the art with AI in the same way as the Home room. Nothing here changes BOBO's sprites, the team repo, the official canvas, the docs or the handoff ZIP.

Files live in `assets/stork/`. Effects go in `assets/stork/fx/`, sounds in `assets/stork/sfx/`.

## The story this scene tells

High above the clouds is a little kingdom where newborn BOBOs wait for their person. When someone is ready, a stork carries a BOBO down in a small box. The opening shows the last part of that journey: the stork leaves the sky kingdom, lands in a meadow, sets the box down and flies home. BOBO peeks out, jumps out and says hello.

On-screen text (HTML, never in the art):

| Time | Text |
|---|---|
| 0.2–2.0 s | Far above the clouds, a little kingdom is home to newborn BOBOs. |
| 2.0–4.0 s | Today, a stork is bringing one down to you. |
| 8.2 s → | Your life grows a little life. + **Meet Your BOBO** |

## Summary

| ID | Asset | File | Display px (w × h) | Source px (3×) | Background | Layer |
|---|---|---|---|---|---|---|
| 1 | Sky and meadow scene | `stork_scene.png` | 432 × 936 | 1296 × 2808 | Opaque | 0 |
| 2 | Sky kingdom on a cloud | `stork_kingdom.png` | 132 × 120 | 396 × 360 | Key `#FF00FF` | 1 |
| 3 | Drifting cloud, large | `stork_cloud_a.png` | 108 × 42 | 324 × 126 | Key `#FF00FF` | 2 |
| 4 | Drifting cloud, small | `stork_cloud_b.png` | 78 × 30 | 234 × 90 | Key `#FF00FF` | 2 |
| 5 | Stork carrying, wings up | `stork_carry_up.png` | 168 × 132 | 504 × 396 | Key `#FF00FF` | 4 |
| 6 | Stork carrying, wings down | `stork_carry_down.png` | 168 × 132 | 504 × 396 | Key `#FF00FF` | 4 |
| 7 | Stork landing (setting the box down) | `stork_land.png` | 168 × 132 | 504 × 396 | Key `#FF00FF` | 4 |
| 8 | Stork flying home, wings up | `stork_fly_up.png` | 168 × 132 | 504 × 396 | Key `#FF00FF` | 4 |
| 9 | Stork flying home, wings down | `stork_fly_down.png` | 168 × 132 | 504 × 396 | Key `#FF00FF` | 4 |
| 10 | Box, closed | `box_closed.png` | about 94 × 82 (see 10) | 3× | Traced from emote 36 | 3 |
| 11 | Box, open and empty | `box_open.png` | same as 10 | 3× | Traced from emote 36 | 3 |
| 12 | Landing puff (4 frames) | `fx/fx_puff.png` | 32 × 16 per frame | 384 × 48 sheet | Key `#FF00FF` | 5 |
| 13 | Sparkle (4 frames) | reuse Home `fx/fx_sparkle.png` | 14 × 14 | – | – | 5 |
| 14 | Heart (4 frames) | `fx/fx_heart.png` | 16 × 16 per frame | 192 × 48 sheet | Key `#FF00FF` | 5 |

**9 images to generate** (IDs 1–9). The box (10–11) is traced from emote 36 in code so it matches BOBO's own box exactly; it is not AI-generated. The effects (12–14) are tiny frame sprites, which failed as AI art in Friends V8, so I recommend I draw them in code at the same pixel size and palette.

Not in any image, drawn by the app: BOBO (original sprites 36 → 18 → 32), the story text, the buttons (Skip, Sound, Meet Your BOBO, Need help), the box shadow and every glow.

## Canvas, crop and safe area

- **Scene canvas:** 432 × 936 display px, 9:19.5. It is centred horizontally and anchored to the **bottom** of the screen, so the meadow and box always sit in the same place and only the sky is cropped.
- **Coordinates:** every box below is `x, y, width, height` on this canvas.

| Phone | Visible canvas | Screen y = canvas y − |
|---|---|---|
| 360 × 780 | x 36–396, y 156–936 | 156 |
| 390 × 844 | x 21–411, y 92–936 | 92 |
| 430 × 932 | x 1–431, y 4–936 | 4 |

- **Safe area:** x 36–396, y 156–936. Everything that matters sits inside it.
- **Top UI band:** canvas y 156–270 on the smallest phone holds Sound (left), Skip and Need help (right). Keep only plain sky there.
- **Ground line:** canvas y 720. The box lands with its bottom on this line, centred at x 216.
- **Caption zone:** canvas y 790–900, plain meadow, so the story text card is readable.

## Pixel size and style

- Same as Home and Friends V8: **1 art pixel = 2 display px = 6 source px.** Generate at the listed aspect ratio; I snap every image to the 6-px grid with nearest-neighbour scaling.
- **Outline:** 1 art pixel, dark cocoa `#3B2F2A`, on every object. Clouds and the far kingdom may use a softer outline `#8A7F79`.
- **Rendering:** no anti-aliasing, blur, gradients or soft shadows; 2–4 flat tones per material. The sky uses flat horizontal bands, never a smooth gradient.
- **Light:** soft morning daylight from the top left.
- **View:** side view for the stork; front view, slightly from above, for the meadow and box, matching Home.
- **Palette:**
  - outline `#3B2F2A`, soft outline `#8A7F79`
  - sky bands `#BFE3FA` `#CFE9F8` `#DCEBF4` `#EAF4F9`
  - clouds `#FFFFFF` `#EEF4F8` `#D7E4EE`
  - kingdom walls `#FFF8EF` `#F3E3CF`; roofs `#F2A7B6` `#D9788F` and `#C9B6EE` `#9C86D1`; gold `#FFD879` `#E8B54A`
  - meadow (Friends V8) `#A8D98A` `#8CC46F` `#6FA65A`; flowers `#F2B5D4` `#FFD879` `#FFFFFF` `#C9B6EE`
  - stork white `#FFFFFF` `#EDE8E2`, wingtips `#8A7F79` `#6B5A51`, beak and legs `#E86B5F` `#B9463E`, cheek `#F4B9A6`
  - ribbon `#F2A7B6` `#D9788F`

## Rules for every prompt

- **Never draw BOBO**, a hamster, any other pet, or people. BOBO is the original sprite set, placed by the app.
- **Never draw the box** in the scene or stork images. The stork holds only the ribbon loop; the app hangs the box from it.
- **No text, letters, numbers, signs, flags with symbols or UI.**
- **Keep the landing spot and caption zone clear** in the scene.

## Shared style prompt (prefix every asset prompt with this)

> Cozy pixel-art game asset, 16-bit style, crisp hard-edged pixels on a regular grid, 1-pixel dark cocoa outline (#3B2F2A), flat 2–4 tone shading, no anti-aliasing, no blur, no gradients, no glow, soft morning daylight from the top left, dreamy soft pastel palette of sky blue, cream, blush pink, lilac and fresh green, matching a cozy healing life-sim game. Gentle, magical, wholesome mood. No characters, no animals unless described, no people, no text, no letters, no numbers, no UI.

## Layer order (bottom to top)

| Layer | What | IDs |
|---|---|---|
| 0 | Sky and meadow | 1 |
| 1 | Sky kingdom (twinkle in code) | 2 |
| 2 | Drifting clouds | 3–4 |
| 3 | Box shadow (code), box | 10–11 |
| 3b | BOBO (original sprites, code) | – |
| 4 | Stork | 5–9 |
| 5 | Effects | 12–14 |
| 6 | Story text, buttons (HTML) | – |

The stork is above the box so the ribbon loop overlaps the box lid while carrying.

## Assets

### 1 · Sky and meadow · `stork_scene.png`

- **Display:** 432 × 936 at (0, 0). **Aspect:** 6:13 (use 9:19.5 or 9:16 and I'll extend the sky). **Background:** opaque.

| Element | Box | Notes |
|---|---|---|
| Sky | 0, 0, 432, 640 | 4 flat bands, lightest near the horizon. A few tiny 1-pixel stars of light near the top are fine |
| Kingdom space | 264, 290, 132, 120 | **Plain sky only.** The kingdom is asset 2 |
| Top UI band | 0, 0, 432, 270 | Plain sky only |
| Cloud sea | 0, 560, 432, 90 | A low soft layer of round clouds along the horizon |
| Far hills | 0, 610, 432, 70 | Two soft rounded green hills, pale with distance |
| Meadow | 0, 680, 432, 256 | Friends V8 grass, small flowers and tufts |
| Landing spot | 150, 690, 132, 60 | **Plain short grass, nothing on it** |
| BOBO jump area | 60, 600, 180, 140 | No tall plants or flowers above the grass line |
| Caption zone | 36, 790, 360, 110 | Plain grass, low contrast, no flowers |

- **Prompt:**

> [shared style] Tall portrait background, aspect 9:19.5. Top two thirds: calm pastel morning sky in four flat horizontal bands of light blue, lightest near the horizon, completely empty except a few tiny pale sparkle dots near the very top. Across the horizon, a soft low sea of round white clouds. Below, two gentle rounded green hills, pale with distance. The bottom quarter is a soft meadow of fresh green grass with small pink, yellow, white and lilac flowers along the left and right edges only. The centre of the meadow is plain short grass, and the lowest strip is plain grass with no flowers. No buildings, no castle, no birds, no characters, no text.

### 2 · Sky kingdom · `stork_kingdom.png`

- **Display:** 132 × 120 at (264, 290). **Source:** 396 × 360. **Aspect:** 11:10.
- **Background:** key `#FF00FF`. **Layer:** 1.
- **Role:** where the stork comes from. It must read as "far away and magical" at a glance: small, pale, sitting on its own cloud.
- **Anchors:** stork start point at (330, 340), the centre tower's door. Twinkle points (code) at (300, 302) and (372, 318).
- **Description:** a small fairy-tale kingdom on a round cloud. Three round cream towers with cone roofs (pink, lilac, pink), the middle one tallest. Each roof has a little round stork nest on top. Tiny arched windows in warm gold. A soft gold glow is **not** drawn; the app adds twinkles.
- **Prompt:**

> [shared style, softer cocoa-grey outline #8A7F79] A tiny fairy-tale sky kingdom sitting on a single fluffy white cloud, side view, aspect 11:10, on a flat magenta (#FF00FF) background. Three round cream stone towers with cone roofs, pink on the left and right and lilac in the middle, the middle tower tallest. A small round twig nest sits on top of each roof. Tiny arched windows glowing warm gold, an arched door at the bottom of the middle tower. Pale, dreamy and a little faded, as if far away. No flags, no birds, no characters, no text.

### 3–4 · Drifting clouds · `stork_cloud_a.png`, `stork_cloud_b.png`

- **Display:** 108 × 42 and 78 × 30. **Background:** key `#FF00FF`. **Layer:** 2.
- **Motion (code):** drift left at 6 px/s and 10 px/s, wrapping at the canvas edge. Start at (24, 380) and (300, 470). Never over the kingdom's towers.
- **Prompt:**

> [shared style, softer outline #8A7F79] One soft fluffy white pixel cloud with a light blue-grey underside, side view, on a flat magenta (#FF00FF) background. [3: wide, aspect 18:7] [4: smaller, aspect 13:5]. Nothing else.

### 5–9 · Stork · `stork_carry_up/down.png`, `stork_land.png`, `stork_fly_up/down.png`

- **Display:** 168 × 132 per frame. **Source:** 504 × 396. **Aspect:** 14:11.
- **Background:** key `#FF00FF`. **Layer:** 4.
- **All five frames share one box.** The body stays in the same place in every frame; only wings, legs and the ribbon move. Generate 5 first, then make 6–9 by **editing 5** (image-to-image).
- **Facing:** left. The stork enters from the kingdom at the upper right and exits to the upper left.
- **Anchors (inside the frame):**
  - Beak tip at (40, 52).
  - Ribbon knot (box top centre) at (52, 118) in frames 5–7. The app hangs the box from this point.
- **Character:** a cute, round, chibi white stork in BOBO's style: big round head, small round body, short neck, small dark eye with a white highlight, a blush-pink cheek like BOBO's, a long rounded red-orange beak, grey-tipped wings, orange legs. Friendly and calm, never scary or realistic.
- **Ribbon:** a soft pink ribbon loop held in the beak, hanging straight down to the knot point. No box.

| ID | Pose | Wings | Legs | Ribbon |
|---|---|---|---|---|
| 5 | Carry, wings up | Raised high | Tucked back | Hanging from beak |
| 6 | Carry, wings down | Swept low | Tucked back | Hanging from beak |
| 7 | Landing | Spread wide, angled back to brake | Reaching forward and down | Hanging, slightly slack |
| 8 | Flying home, wings up | Raised high | Tucked back | None, beak closed, body tilted up |
| 9 | Flying home, wings down | Swept low | Tucked back | None, beak closed, body tilted up |

- **Prompt (5):**

> [shared style] A cute round chibi white stork flying to the left, side view, aspect 14:11, on a flat magenta (#FF00FF) background. Big round white head, small round body, short neck, small dark eye with a white highlight, a blush-pink cheek, a long rounded red-orange beak (#E86B5F), wings raised high with soft grey tips, orange legs tucked back. In its beak it holds a soft pink ribbon loop that hangs straight down below the stork and ends in a small knot. Nothing hangs from the ribbon. Friendly, gentle, storybook style.

- **Prompt (6, edit of 5):** Keep the same stork, size and pixel positions of the head, body and ribbon. Change only the wings: swept down low below the body.
- **Prompt (7, edit of 5):** Keep the same head and ribbon. The stork is landing: body more upright, wings spread wide and angled back, legs reaching forward and down. The ribbon hangs slightly slack.
- **Prompts (8–9, edits of 5 and 6):** Keep the same stork and wing pose. Remove the ribbon, close the beak, tilt the body slightly upward as if climbing back into the sky.

### 10–11 · Box · `box_closed.png`, `box_open.png`

- **Source:** traced in code from **emote 36 (box peek)**, so the colours, outline and proportions are exactly BOBO's own box. At 6.0 s emote 36 replaces the closed box in the same spot, so any difference would jump.
- **Size:** the box exactly as it appears in emote 36 with BOBO at 120 px. I measure it from the sprite (about 94 × 82).
- **Closed:** emote 36's box with the lid shut and BOBO removed.
- **Open:** emote 36's box with the flaps open and nothing inside, for after BOBO jumps out.
- **No ribbon on the box**, because emote 36 has none. The ribbon belongs to the stork.
- If tracing leaves a hole where BOBO was, I fill it with the box's own inner tone. You approve both before integration.

### 12–14 · Effects (recommended: I build these in code)

| ID | File | Frame | Frames | Timing | Anchor | Used |
|---|---|---|---|---|---|---|
| 12 | `fx/fx_puff.png` | 32 × 16 | 4 | 0.08 s each, once | Box bottom centre (216, 720) | Box touches the ground at 4.0 s |
| 13 | Home `fx/fx_sparkle.png` | 14 × 14 | 4 | 0.35 s each | Kingdom twinkle points; 5 points around the box | Kingdom 0–2 s; box 4.4–6.6 s |
| 14 | `fx/fx_heart.png` | 16 × 16 | 4 (pop, float, float, fade) | 0.3 s each, loop | Above BOBO's head | From 8.0 s |

## Storyboard (9 s)

| Time | Stork | Box and BOBO | Effects and text | Sound |
|---|---|---|---|---|
| 0.0–2.0 s | Leaves the kingdom door (330, 340), growing from 40 % to 100 % as it flies closer, frames 5/6 alternating every 0.18 s | Box hangs from the ribbon knot | Kingdom twinkles; story line 1 fades in at 0.2 s | Wing flutter |
| 2.0–4.0 s | Glides down to the landing spot; frame 7 from 3.4 s | Box bottom reaches the ground line at 4.0 s | Story line 2 at 2.0 s; landing puff at 4.0 s | Wing flutter; soft landing at 4.0 s |
| 4.0–5.8 s | Frames 8/9, flies off to the upper left and out of view | Closed box shakes from 4.4 s (±4°) | Sparkles around the box 4.4–6.6 s; story text fades out | Sparkle chimes at 4.6 and 5.6 s |
| 6.0–7.0 s | – | Emote **36** replaces the closed box: BOBO peeks out with a small bob | Sparkles fade | Soft box pop at 6.0 s |
| 7.0–8.0 s | – | Emote **18** jumps out to the left in one arc; `box_open` stays | – | Small hop at 7.0 s |
| 8.0–9.0 s | – | Emote **32** greets | Hearts rise; "Your life grows a little life." and **Meet Your BOBO** fade in at 8.2 s | Warm welcome chime at 8.0 s |
| 9.0 s → | – | Final frame holds until the user taps | – | – |

- **Skip:** always visible, top right, from 0.0 s. Goes straight to Name your BOBO. Stops all sound.
- **Plays:** for every real BOBO arrival (first BOBO and every Welcome a new BOBO). Never for the tutorial BOBO.

## Reduced motion

When the phone or BOBO's own setting asks for reduced motion:

- Nothing moves. The app shows the **final frame** as a still: scene, kingdom, open box, emote 32, two hearts, no stork.
- Both story lines show together above the welcome line, so the story is still told.
- **Meet Your BOBO** and Skip are shown at once.
- Only the welcome chime plays, once, if sound is on.
- The still is composed from the same layers in code; no extra image is needed.

## Sounds (final implementation)

The preview uses synthesised placeholders. The final build uses short recorded sound effects:

| File | Cue | Length | Character | Level |
|---|---|---|---|---|
| `sfx/wing_flutter` | Every second wing-down frame, 0–5.8 s | 0.15 s | Soft feathery whoosh, no bird call | −24 dB |
| `sfx/land_soft` | 4.0 s | 0.3 s | Gentle cushioned "pomf" on grass | −20 dB |
| `sfx/sparkle` | 4.6 s and 5.6 s | 0.4 s | Tiny glassy two-note twinkle | −24 dB |
| `sfx/box_pop` | 6.0 s | 0.15 s | Soft cardboard pop, like a lid lifting | −22 dB |
| `sfx/hop` | 7.0 s | 0.2 s | Light, cute rising "boop" | −22 dB |
| `sfx/welcome_chime` | 8.0 s | 0.8 s | Warm three-note music-box chime | −20 dB |

- **Formats:** `.mp3` plus `.ogg`, mono, 44.1 kHz, trimmed with 10 ms fades so nothing clicks.
- **Source:** CC0 or self-recorded only. Record each file's source and licence in the submission credits.
- **Rules:** no sound before the user's first tap (the Create account tap counts); follows the app's 🔊 setting; Skip stops everything; nothing plays in safety mode. No bird calls or loud whooshes.
- **Not part of this scene:** colour customisation and colour unlocks have **no sound at all**.

## Integration checklist (what I check before showing you)

1. Key colour removed with a clean 1-px edge, no magenta fringe.
2. Every image snapped to the 6-px source grid; one pixel size across all layers and BOBO.
3. The 5 stork frames match pixel for pixel except wings, legs and ribbon; the ribbon knot is at (52, 118) in frames 5–7.
4. The box matches emote 36 so the 6.0 s swap doesn't jump.
5. Nothing in the scene sits in the kingdom space, top UI band, landing spot, jump area or caption zone.
6. No text, BOBO, box or UI in any generated image.
7. The opening runs at 360, 390 and 430 px, with Skip at every second, with sound on and off, and with reduced motion on.
