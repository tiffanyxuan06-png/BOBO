# BOBO stork opening · asset spec (STORK_ASSET_SPEC, proposed S-2)

Status: **proposed, not final.** It follows Q7 of BOBO_Requirements.md: the official origin story, the 9-second storyboard, Skip and reduced motion. The artwork and sounds are not final. This spec lists every image and sound the opening needs, so you can generate the art with AI, the same way as the Home room. Nothing here changes BOBO's sprites, the team repo, the official canvas, the docs or the handoff ZIP.

Files live in `assets/stork/`. Effects go in `assets/stork/fx/`, sounds in `assets/stork/sfx/`.

## The story (Q7)

In a distant, magical kingdom in the sky, storks deliver newborn BOBOs to their owners. A stork with pure white feathers and a long red beak carries a small box with a newborn BOBO inside. It flies in from the top of the screen and gently sets the box down in the centre. Then it flies away. The box shakes gently while soft sparkles and little hearts appear around it. The box opens, and BOBO peeks out, jumps out and smiles at the user. Their journey together begins.

The kingdom itself is **not drawn**: Q7 asks for a minimal sky, clouds and grass with a fixed camera. The story text tells the kingdom part.

On-screen text (HTML, never in the art):

| Time | Text |
|---|---|
| 0.2–2.0 s | In a magical kingdom in the sky, storks deliver newborn BOBOs. |
| 2.0–4.0 s | Today, one is on its way to you. |
| 8.2 s → | Your life grows a little life. + **Meet Your BOBO** |

**When it plays:** when a user receives their own BOBO for the first time, right after Create account. Never for the tutorial BOBO.

## Summary

| ID | Asset | File | Display px (w × h) | Source px (3×) | Background | Layer |
|---|---|---|---|---|---|---|
| 1 | Sky, clouds and meadow | `stork_scene.png` | 432 × 936 | 1296 × 2808 | Opaque | 0 |
| 2 | Stork carrying, wings up | `stork_carry_up.png` | 168 × 132 | 504 × 396 | Key `#FF00FF` | 3 |
| 3 | Stork carrying, wings down | `stork_carry_down.png` | 168 × 132 | 504 × 396 | Key `#FF00FF` | 3 |
| 4 | Stork landing (setting the box down) | `stork_land.png` | 168 × 132 | 504 × 396 | Key `#FF00FF` | 3 |
| 5 | Stork flying away, wings up | `stork_fly_up.png` | 168 × 132 | 504 × 396 | Key `#FF00FF` | 3 |
| 6 | Stork flying away, wings down | `stork_fly_down.png` | 168 × 132 | 504 × 396 | Key `#FF00FF` | 3 |
| 7 | Box, closed | `box_closed.png` | about 94 × 82 (see 7) | 3× | Traced from emote 36 | 2 |
| 8 | Box, open and empty | `box_open.png` | same as 7 | 3× | Traced from emote 36 | 2 |
| 9 | Landing puff (4 frames) | `fx/fx_puff.png` | 32 × 16 per frame | 384 × 48 sheet | Key `#FF00FF` | 4 |
| 10 | Sparkle (4 frames) | reuse Home `fx/fx_sparkle.png` | 14 × 14 | – | – | 4 |
| 11 | Heart (4 frames) | `fx/fx_heart.png` | 16 × 16 per frame | 192 × 48 sheet | Key `#FF00FF` | 4 |

**6 images to generate** (IDs 1–6). The box (7–8) is traced from emote 36 in code, so it matches BOBO's own box exactly. The effects (9–11) are tiny frame sprites; I recommend I draw them in code at the same pixel size and palette, because AI frame sprites failed in Friends V8.

Not in any image, drawn by the app: BOBO (original sprites 36 → 18 → 32), the story text, every button (Skip, Sound, Meet Your BOBO, Need help), the box shadow and every glow.

## Ribbon and box (kept from S-1)

The stork holds only a pink ribbon loop in its beak. The box is a separate layer that the app hangs from the ribbon's knot. At 6.0 s, emote 36 (box peek) replaces the closed box in exactly the same spot. Because the box comes from emote 36, the two always match, and the swap never jumps. If the box were drawn into the stork art, it would never match emote 36 exactly.

## Canvas, crop and safe area

- **Scene canvas:** 432 × 936 display px, a tall 9:16-style phone frame. It is centred horizontally and anchored to the **bottom** of the screen, so the meadow and box always sit in the same place and only the sky is cropped.
- **Fixed camera:** one scene, no pans, zooms or cuts.
- **Coordinates:** every box below is `x, y, width, height` on this canvas.

| Phone | Visible canvas | Screen y = canvas y − |
|---|---|---|
| 360 × 780 | x 36–396, y 156–936 | 156 |
| 390 × 844 | x 21–411, y 92–936 | 92 |
| 430 × 932 | x 1–431, y 4–936 | 4 |

- **Safe area:** x 36–396, y 156–936.
- **Top UI band:** canvas y 156–270 on the smallest phone holds Sound (left), Skip and Need help (right). Plain sky only.
- **Stork entry:** from beyond the upper-right corner, outside the canvas, so it appears to fly in from the top of the screen.
- **Ground line:** canvas y 720. The box lands with its bottom on this line, centred at x 216.
- **Caption zone:** canvas y 790–900, plain meadow, so the story text is readable.

## Pixel size and style

- Same as Home and Friends V8: **1 art pixel = 2 display px = 6 source px.** Generate at the listed aspect ratio; I snap every image to the 6-px grid with nearest-neighbour scaling.
- **Outline:** 1 art pixel, dark cocoa `#3B2F2A`. Clouds may use a softer outline `#8A7F79`.
- **Rendering:** no anti-aliasing, blur, gradients or soft shadows; 2–4 flat tones per material. The sky is flat horizontal bands.
- **Mood:** cute, comforting, dreamy fairy tale, soft pastels.
- **Light:** soft morning daylight from the top left.
- **View:** side view for the stork; front view, slightly from above, for the meadow and box.
- **Palette:**
  - outline `#3B2F2A`, soft outline `#8A7F79`
  - sky bands `#BFE3FA` `#CFE9F8` `#DCEBF4` `#EAF4F9`
  - clouds `#FFFFFF` `#EEF4F8` `#D7E4EE`
  - meadow (Friends V8) `#A8D98A` `#8CC46F` `#6FA65A`; flowers `#F2B5D4` `#FFD879` `#FFFFFF` `#C9B6EE`
  - stork pure white `#FFFFFF`, shade `#EDE8E2`, wingtips `#8A7F79`, long red beak and legs `#E04B45` `#B9463E`, cheek `#F4B9A6`
  - ribbon `#F2A7B6` `#D9788F`

## Rules for every prompt

- **Never draw BOBO**, a hamster, any other pet, or people.
- **Never draw the box.** The stork holds only the ribbon loop.
- **No castle, kingdom, buildings, text, letters, numbers, signs or UI.**
- **Keep the landing spot and caption zone clear** in the scene.

## Shared style prompt (prefix every asset prompt with this)

> Cozy pixel-art game asset, 16-bit style, crisp hard-edged pixels on a regular grid, 1-pixel dark cocoa outline (#3B2F2A), flat 2–4 tone shading, no anti-aliasing, no blur, no gradients, no glow, soft morning daylight from the top left, dreamy fairy-tale mood, soft pastel palette of sky blue, cream, blush pink, lilac and fresh green, matching a cozy healing life-sim game. Cute, comforting and wholesome. No characters, no animals unless described, no people, no text, no letters, no numbers, no UI.

## Layer order (bottom to top)

| Layer | What | IDs |
|---|---|---|
| 0 | Sky, clouds and meadow | 1 |
| 1 | Box shadow (code) | – |
| 2 | Box, then BOBO (original sprites, code) | 7–8 |
| 3 | Stork | 2–6 |
| 4 | Effects | 9–11 |
| 5 | Story text, buttons (HTML) | – |

## Assets

### 1 · Sky, clouds and meadow · `stork_scene.png`

- **Display:** 432 × 936 at (0, 0). **Aspect:** 6:13 (use 9:16 and I'll extend the sky). **Background:** opaque.

| Element | Box | Notes |
|---|---|---|
| Sky | 0, 0, 432, 640 | 4 flat bands, lightest near the horizon |
| Top UI band | 0, 0, 432, 270 | Plain sky only |
| Clouds | anywhere in 0, 280, 432, 300 | 3–4 small soft clouds, none in the upper-right corner where the stork enters (x 300–432, y 156–340) |
| Cloud bank | 0, 560, 432, 90 | A low soft layer of round clouds along the horizon |
| Far hills | 0, 610, 432, 70 | Two soft rounded green hills |
| Meadow | 0, 680, 432, 256 | Friends V8 grass, small flowers and tufts at the sides |
| Landing spot | 150, 690, 132, 60 | **Plain short grass, nothing on it** |
| BOBO jump area | 60, 600, 180, 140 | No tall plants above the grass line |
| Caption zone | 36, 790, 360, 110 | Plain grass, low contrast, no flowers |

- **Prompt:**

> [shared style] Tall portrait background, aspect 9:16. Top two thirds: calm pastel morning sky in four flat horizontal bands of light blue, lightest near the horizon, with three or four small soft white clouds in the middle of the sky and the upper-right corner left empty. Across the horizon, a soft low bank of round white clouds. Below, two gentle rounded green hills. The bottom quarter is a soft meadow of fresh green grass with small pink, yellow, white and lilac flowers along the left and right edges only. The centre of the meadow is plain short grass, and the lowest strip is plain grass with no flowers. No buildings, no castle, no birds, no characters, no text.

### 2–6 · Stork · `stork_carry_up/down.png`, `stork_land.png`, `stork_fly_up/down.png`

- **Display:** 168 × 132 per frame. **Source:** 504 × 396. **Aspect:** 14:11. **Background:** key `#FF00FF`.
- **All five frames share one box.** The body stays in the same place in every frame; only wings, legs and the ribbon move. Generate 2 first, then make 3–6 by **editing 2** (image-to-image).
- **Facing:** left. It enters from the upper right and leaves to the upper left.
- **Anchors (inside the frame):** beak tip at (40, 52). Ribbon knot (box top centre) at (52, 118) in frames 2–4.
- **Character (Q7):** a stork with **pure white feathers and a long red beak**, drawn cute and round in BOBO's style: big round head, small round body, short neck, small dark eye with a white highlight, a blush-pink cheek, grey wingtips, red-orange legs. Gentle, never realistic or scary.

| ID | Pose | Wings | Legs | Ribbon |
|---|---|---|---|---|
| 2 | Carry, wings up | Raised high | Tucked back | Hanging from beak |
| 3 | Carry, wings down | Swept low | Tucked back | Hanging from beak |
| 4 | Landing | Spread wide, angled back to brake | Reaching forward and down | Slightly slack |
| 5 | Flying away, wings up | Raised high | Tucked back | None, beak closed, body tilted up |
| 6 | Flying away, wings down | Swept low | Tucked back | None, beak closed, body tilted up |

- **Prompt (2):**

> [shared style] A cute round chibi stork with pure white feathers flying to the left, side view, aspect 14:11, on a flat magenta (#FF00FF) background. Big round white head, small round body, short neck, small dark eye with a white highlight, a blush-pink cheek, a long red beak (#E04B45), wings raised high with soft grey tips, red-orange legs tucked back. In its beak it holds a soft pink ribbon loop that hangs straight down below the stork and ends in a small knot. Nothing hangs from the ribbon. Gentle storybook style.

- **Prompt (3, edit of 2):** Keep the same stork, size and pixel positions of the head, body and ribbon. Change only the wings: swept down low below the body.
- **Prompt (4, edit of 2):** Keep the same head and ribbon. The stork is landing: body more upright, wings spread wide and angled back, legs reaching forward and down. The ribbon hangs slightly slack.
- **Prompts (5–6, edits of 2 and 3):** Keep the same stork and wing pose. Remove the ribbon, close the beak, tilt the body slightly upward as if climbing back into the sky.

### 7–8 · Box · `box_closed.png`, `box_open.png`

- **Source:** traced in code from **emote 36 (box peek)**, so the colours, outline and proportions are exactly BOBO's own box.
- **Size:** the box exactly as it appears in emote 36 with BOBO at 120 px (about 94 × 82).
- **Closed:** emote 36's box with the lid shut and BOBO removed. **Open:** flaps open, empty, for after BOBO jumps out.
- No ribbon on the box. You approve both before integration.

### 9–11 · Effects (recommended: I build these in code)

| ID | File | Frame | Frames | Timing | Anchor | Used |
|---|---|---|---|---|---|---|
| 9 | `fx/fx_puff.png` | 32 × 16 | 4 | 0.08 s each, once | Box bottom centre (216, 720) | Box touches the ground at 4.0 s |
| 10 | Home `fx/fx_sparkle.png` | 14 × 14 | 4 | 0.35 s each | 4 points circling the box | 4.4–6.6 s |
| 11 | `fx/fx_heart.png` | 16 × 16 | 4 (pop, float, float, fade) | 0.3 s each | 2 points circling the box; 3 above BOBO's head | Around the box 4.4–6.6 s; above BOBO from 8.0 s |

## Storyboard (Q7, 9 s)

| Time | Stork | Box and BOBO | Effects and text | Sound |
|---|---|---|---|---|
| 0.0–2.0 s | Flies in from the upper-right corner carrying the box; frames 2/3 alternate every 0.18 s | Box hangs from the ribbon knot | Story line 1 fades in at 0.2 s | Wing flapping |
| 2.0–4.0 s | Descends to the centre; frame 4 from 3.4 s | Box gently set down, bottom on the ground line at 4.0 s | Story line 2 at 2.0 s; landing puff at 4.0 s | Wing flapping; box landing at 4.0 s |
| 4.0–6.0 s | Frames 5/6, flies away to the upper left and out of view by 5.8 s | Closed box shakes gently from 4.4 s (±4°) | Sparkles and little hearts around the box 4.4–6.6 s; story text gone | Magical sparkle at 4.6 and 5.6 s |
| 6.0–8.0 s | – | Box opens: emote **36** peeks out (6.0–7.0 s), then emote **18** jumps out to the left in one arc, blinks and smiles (7.0–8.0 s); `box_open` stays | – | – |
| 8.0–9.0 s | – | Emote **32** smiles at the user | Hearts rise above BOBO; "Your life grows a little life." and **Meet Your BOBO** fade in at 8.2 s | – |
| 9.0 s → | – | Final frame holds until the user taps | – | – |

- **Skip:** always visible, top right, from 0.0 s. Goes straight to Name your BOBO and stops all sound.

## Reduced motion

When the phone or BOBO's own setting asks for reduced motion:

- Nothing moves. The app shows the **final frame** as a still: scene, open box, emote 32, two hearts, no stork.
- Both story lines show together above the welcome message, so the story is still told.
- **Meet Your BOBO** and Skip appear at once.
- No sound plays.
- The still is composed from the same layers in code; no extra image is needed.

## Sounds (final implementation)

Q7 asks for gentle wing-flapping, box-landing and magical sparkling sounds. The preview uses synthesised placeholders; the final build uses short recorded files:

| File | Cue | Length | Character | Level |
|---|---|---|---|---|
| `sfx/wing_flap` | Every second wing-down frame, 0–5.8 s | 0.15 s | Soft feathery flap, no bird call | −24 dB |
| `sfx/box_land` | 4.0 s | 0.3 s | Gentle cushioned landing on grass | −20 dB |
| `sfx/sparkle` | 4.6 s and 5.6 s | 0.4 s | Tiny glassy magical twinkle | −24 dB |

- **Formats:** `.mp3` plus `.ogg`, mono, 44.1 kHz, trimmed with 10 ms fades.
- **Source:** CC0 or self-recorded only. Record each file's source and licence in the submission credits.
- **Rules:** no sound before the user's first tap (the Create account tap counts); follows the app's 🔊 setting; Skip stops everything; nothing plays in safety mode.
- **Not part of this scene:** colour customisation and colour unlocks have **no sound at all**.

## Integration checklist (what I check before showing you)

1. Key colour removed with a clean 1-px edge, no magenta fringe.
2. Every image snapped to the 6-px source grid; one pixel size across all layers and BOBO.
3. The 5 stork frames match pixel for pixel except wings, legs and ribbon; the ribbon knot is at (52, 118) in frames 2–4.
4. The box matches emote 36, so the 6.0 s swap doesn't jump.
5. Nothing in the scene sits in the top UI band, the stork's entry corner, the landing spot, the jump area or the caption zone.
6. No text, castle, BOBO, box or UI in any generated image.
7. The opening runs at 360, 390 and 430 px, with Skip at every second, with sound on and off, and with reduced motion on.

## Changes from S-1

- Removed the sky-kingdom asset and the drifting clouds: Q7 asks for a minimal sky, clouds and grass with a fixed camera, and the stork enters from the upper-right corner. The kingdom is told in the story text.
- Added little hearts around the shaking box (Q7: "soft sparkles and heart-shaped effects").
- Sounds reduced to the three Q7 names: wing flapping, box landing, magical sparkle. The box pop, hop and welcome chime are gone.
- Stork described as in Q7: pure white feathers, long red beak.
- Plays for the user's first BOBO (Q7).
