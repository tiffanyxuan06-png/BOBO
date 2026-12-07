// Every image and sound path the screens use. `placeholder: true` marks art or audio that isn't final.
import { EMOTES, emoteSrc } from "./pet.js";

// BOBO's emotes 01–32 by name, e.g. assets.emotes.cheerful → "/assets/emotes/18_bobo_cheerful.png".
// The number → file and number → mood mapping stays in pet.js (locked: C13, C14, C21).
const emotes = Object.fromEntries(Object.entries(EMOTES).map(([n, file]) => [file.replace(/^\d+_bobo_|\.png$/g, ""), emoteSrc(n)]));

// Home room, Concept F placeholder pixel art (M8): size of each sprite on the 144 × 108 base grid.
const room = {
  f_base: [144, 108], f_scene_day: [52, 36], f_scene_eve: [52, 36], f_scene_night: [52, 36],
  f_wx_none: [52, 36], f_wx_busy: [52, 36], f_wx_high: [52, 36], f_window: [68, 46],
  flamp: [14, 40], f_lamp_off: [14, 40], f_hplant: [16, 24], f_shelf: [22, 52],
  bed: [46, 30], bed_g: [46, 30], moon: [12, 18], moon_g: [12, 18], rug: [58, 16],
  picnic: [46, 16], picnic_g: [46, 16], f_tray: [30, 8], bowl: [16, 9], cup: [10, 12], frame: [16, 13],
  sparkle: [7, 7], steam: [5, 8], zzz: [9, 9],
};

export const assets = {
  emotes,
  room: {
    placeholder: true,
    sprites: Object.fromEntries(Object.entries(room).map(([name, size]) => [name, { src: `/img/room/${name}.png`, size }])),
  },
  // Care Circle V8 island (env_friends_v8, ASSET_SPEC_V8.md): two friends per section, sections alternate A, B.
  // Slot boxes are the spec's anchor points as % of the 344 × 330 card (BOBO button 120 px wide; the image is
  // drawn at x −23 of a 390 px wide picture).
  island: [
    { src: "/assets/friends_v8/island/island_page_a.png", wfMask: "/assets/friends_v8/fx/wfmask_a.png", slots: [{ x: 6.977, y: 33.939 }, { x: 58.721, y: 33.939 }] },
    { src: "/assets/friends_v8/island/island_page_b.png", wfMask: "/assets/friends_v8/fx/wfmask_b.png", slots: [{ x: 6.395, y: 41.818 }, { x: 58.721, y: 40.606 }] },
  ],
  // Island effects (ASSET_SPEC_V8 16–18, canvas Friends board): butterfly and petals as % of the card, under the cherry trees.
  islandFx: { butterfly: { x: 65.698, y: 21.212 }, petals: [{ x: 12, y: 20, delay: 0 }, { x: 80, y: 16, delay: 2.4 }, { x: 90, y: 24, delay: 4.6 }] },
  // S29 friend's garden (ASSET_SPEC_V8 3–5): one cottage per friend, picked from the username so it never changes.
  // Positions are % of the 366 × 364 card (canvas Friends board): their BOBO on the lawn, yours during a hug, the heart.
  friendGarden: {
    srcs: ["/assets/friends_v8/garden/garden_blue.png", "/assets/friends_v8/garden/garden_red.png", "/assets/friends_v8/garden/garden_green.png"],
    pet: { x: 27.322, y: 43.956, w: 48.087 },
    heart: { x: 15.301, y: 83.516 },
    received: { x: 70.492, y: 46.154 },
    butterfly: { x: 40.984, y: 16.484 },
    petals: [{ x: 79.235, y: 32.967, delay: 0 }, { x: 64.481, y: 28.571, delay: 2.4 }, { x: 90.164, y: 38.462, delay: 4.6 }],
  },
  fx: { petal: "/assets/friends_v8/fx/fx_petal_px.png", butterfly: "/assets/friends_v8/fx/fx_butterfly_px.png" },
  // S2 stork opening (STORK_ASSET_SPEC S-2): placeholder art from first_run_preview_v5 until the final art exists (M8).
  stork: {
    placeholder: true,
    scene: "/img/stork/scene.png",
    stork: { up: "/img/stork/stork_up.png", down: "/img/stork/stork_down.png", upEmpty: "/img/stork/stork_up_nb.png", downEmpty: "/img/stork/stork_down_nb.png" },
    box: "/img/stork/box.png",
    boxOpen: "/img/stork/box_open.png",
    sparkle: "/img/stork/sparkle.png",
    heart: "/img/stork/heart.png",
    // Wing flaps: "large wings flap" by AntumDeluge, CC0 (opengameart.org/content/large-wings-flap); yj, 4 Dec 2026.
    wings: "/audio/stork_wings.ogg",
    // Box lands (4.0 s) and magic sparkle (4.6 s, 5.6 s): Kenney "Interface Sounds" drop_002 and glass_004, CC0 (kenney.nl); chosen 4 Dec 2026.
    drop: "/audio/stork_drop.ogg",
    sparkleSound: "/audio/stork_sparkle.ogg",
  },
  // Sound effects (Settings › Sound effects): Kenney "Interface Sounds", CC0 (kenney.nl); chosen 4 Dec 2026 from the shortlist.
  // confirm = main buttons (confirmation_001), tap = tabs, chips, mood tiles (select_001), toggle = settings switches (toggle_001).
  // Back / close and pop-up opens have no sound (chosen). flower = Send a flower (pluck_001, soft; 4 Dec 2026).
  sfx: { confirm: "/audio/sfx_confirm.ogg", tap: "/audio/sfx_tap.ogg", toggle: "/audio/sfx_toggle.ogg", flower: "/audio/sfx_flower.ogg" },
  // Used by css/app.css through --image-memorial-garden (tokens.css): CSS can't read this map.
  memorialGarden: "/assets/friends_v8/garden/memorial_garden.png",
  // S22 canvas Memorial board: the garden with R.I.P. carved on the stone, falling petals, a butterfly (4 frames
  // of 13 × 9 in one strip).
  memorialScene: {
    src: "/assets/friends_v8/garden/memorial_garden_rip.png",
    petal: "/assets/friends_v8/fx/fx_petal_px.png",
    butterfly: "/assets/friends_v8/fx/fx_butterfly_px.png",
    stone: { x: 50, y: 59, w: 18 }, // where BOBO rests: % of the scene, on the stone; w = BOBO's width (% of the scene) so it fits the stone
    size: { w: 1170, h: 990 }, // the picture's pixels, so a cropped scene (the watch) can still find the stone
  },
  // S22 pixel flowers, from the canvas Memorial board. icon: the one-colour 12×12 flower (button, Left by friends).
  // bloom: the 9×12 flower planted on the lawn (ink outline, petals, centre, stem); it grows sprout → bud → bloom.
  flower: {
    icon: { viewBox: "0 0 12 12", d: "M5 1h2v1h-2zM4 2h1v1h-1zM7 2h1v1h-1zM3 3h1v1h-1zM5 3h2v1h-2zM8 3h1v1h-1zM4 4h1v1h-1zM7 4h1v1h-1zM5 5h2v1h-2zM5 6h2v1h-2zM2 7h2v1h-2zM5 7h2v1h-2zM3 8h4v1h-4zM5 9h2v1h-2z" },
    viewBox: "0 0 9 12",
    sprout: { stem: "M4 7h1v1h-1zM3 8h2v1h-2zM4 9h1v1h-1zM6 9h2v1h-2zM4 10h2v1h-2zM4 11h1v1h-1z" },
    bud: { outline: "M4 3h1v1h-1zM3 4h1v1h-1zM5 4h1v1h-1zM3 5h1v1h-1zM5 5h1v1h-1zM4 6h1v1h-1z", petals: "M4 4h1v1h-1zM4 5h1v1h-1z", stem: "M4 7h1v1h-1zM3 8h2v1h-2zM6 8h1v1h-1zM4 9h3v1h-3zM2 10h3v1h-3zM4 11h1v1h-1z" },
    bloom: { outline: "M2 0h2v1h-2zM5 0h2v1h-2zM1 1h1v1h-1zM4 1h1v1h-1zM7 1h1v1h-1zM1 2h1v1h-1zM7 2h1v1h-1zM2 3h1v1h-1zM6 3h1v1h-1zM1 4h1v1h-1zM7 4h1v1h-1zM1 5h1v1h-1zM4 5h1v1h-1zM7 5h1v1h-1zM2 6h2v1h-2zM5 6h2v1h-2z", petals: "M2 1h2v1h-2zM5 1h2v1h-2zM2 2h5v1h-5zM3 3h1v1h-1zM5 3h1v1h-1zM2 4h5v1h-5zM2 5h2v1h-2zM5 5h2v1h-2z", centre: "M4 3h1v1h-1z", stem: "M4 7h1v1h-1zM3 8h2v1h-2zM6 8h1v1h-1zM4 9h3v1h-3zM2 10h3v1h-3zM4 11h1v1h-1z" },
  },
  // Settings and Profile pixel icons (12 x 12, currentColor), from the canvas Me and Profile boards; quiet is a PNG there.
  icons: {
    viewBox: "0 0 12 12",
    share: "M5 0h2v1h-2zM4 1h4v1h-4zM3 2h6v1h-6zM5 3h2v5h-2zM1 5h3v1h-3zM8 5h3v1h-3zM1 6h1v5h-1zM10 6h1v5h-1zM1 11h10v1h-10z", // box with an arrow out (7 Dec)
    eye: "M3 3h6v1h-6zM1 4h2v1h-2zM9 4h2v1h-2zM0 5h1v2h-1zM11 5h1v2h-1zM5 5h2v2h-2zM1 7h2v1h-2zM9 7h2v1h-2zM3 8h6v1h-6z",
    filter: "M1 2h10v1h-10zM3 1h2v3h-2zM1 6h10v1h-10zM7 5h2v3h-2zM1 9h10v1h-10zM4 8h2v3h-2z",
    send: "M3 1h2v1h-2zM4 2h2v1h-2zM5 3h2v1h-2zM6 4h2v1h-2zM7 5h2v2h-2zM6 7h2v1h-2zM5 8h2v1h-2zM4 9h2v1h-2zM3 10h2v1h-2z",
    search: "M3 1h3v1h-3zM2 2h1v1h-1zM6 2h1v1h-1zM1 3h1v3h-1zM7 3h1v3h-1zM2 6h1v1h-1zM6 6h1v1h-1zM3 7h3v1h-3zM7 7h2v1h-2zM8 8h2v1h-2zM9 9h2v1h-2zM10 10h1v1h-1z",
    gear: "M5 1h2v1h-2zM2 2h1v1h-1zM4 2h4v1h-4zM9 2h1v1h-1zM3 3h6v1h-6zM1 4h4v1h-4zM7 4h4v1h-4zM0 5h4v1h-4zM8 5h4v1h-4zM0 6h4v1h-4zM8 6h4v1h-4zM1 7h4v1h-4zM7 7h4v1h-4zM3 8h6v1h-6zM2 9h1v1h-1zM4 9h4v1h-4zM9 9h1v1h-1zM5 10h2v1h-2z",
    devices: "M3 1h6v1h-6zM2 2h2v1h-2zM8 2h2v1h-2zM1 3h2v1h-2zM9 3h1v1h-1zM1 4h1v1h-1zM8 4h3v1h-3zM1 5h1v1h-1zM9 5h1v1h-1zM2 6h1v1h-1zM10 6h1v1h-1zM1 7h3v1h-3zM10 7h1v1h-1zM2 8h1v1h-1zM9 8h2v1h-2zM2 9h2v1h-2zM8 9h2v1h-2zM3 10h6v1h-6z",
    reminders: "M5 1h2v1h-2zM4 2h4v1h-4zM3 3h6v1h-6zM3 4h6v1h-6zM3 5h6v1h-6zM2 6h8v1h-8zM1 7h10v1h-10zM5 9h2v1h-2z",
    rest: "M0 4h1v1h-1zM0 5h1v1h-1zM2 5h2v1h-2zM0 6h1v1h-1zM2 6h2v1h-2zM5 6h7v1h-7zM0 7h12v1h-12zM0 8h12v1h-12zM0 9h1v1h-1zM11 9h1v1h-1z",
    look: "M2 2h2v1h-2zM8 2h2v1h-2zM1 3h4v1h-4zM7 3h4v1h-4zM1 4h10v1h-10zM1 5h10v1h-10zM2 6h8v1h-8zM3 7h6v1h-6zM4 8h4v1h-4zM5 9h2v1h-2z",
    memory: "M0 1h12v1h-12zM0 2h1v1h-1zM11 2h1v1h-1zM0 3h1v1h-1zM2 3h2v1h-2zM11 3h1v1h-1zM0 4h1v1h-1zM2 4h2v1h-2zM11 4h1v1h-1zM0 5h1v1h-1zM7 5h1v1h-1zM11 5h1v1h-1zM0 6h1v1h-1zM6 6h3v1h-3zM11 6h1v1h-1zM0 7h1v1h-1zM3 7h1v1h-1zM5 7h5v1h-5zM11 7h1v1h-1zM0 8h1v1h-1zM2 8h10v1h-10zM0 9h12v1h-12z",
    data: "M4 1h4v1h-4zM3 2h2v1h-2zM7 2h2v1h-2zM3 3h1v1h-1zM8 3h1v1h-1zM3 4h1v1h-1zM8 4h1v1h-1zM2 5h8v1h-8zM2 6h8v1h-8zM2 7h3v1h-3zM7 7h3v1h-3zM2 8h8v1h-8zM2 9h8v1h-8z",
    tutorial: "M2 1h8v1h-8zM2 2h1v1h-1zM9 2h2v1h-2zM2 3h1v1h-1zM4 3h4v1h-4zM9 3h2v1h-2zM2 4h1v1h-1zM9 4h2v1h-2zM2 5h1v1h-1zM4 5h4v1h-4zM9 5h2v1h-2zM2 6h1v1h-1zM9 6h2v1h-2zM2 7h1v1h-1zM9 7h2v1h-2zM2 8h9v1h-9zM3 9h8v1h-8z",
    about: "M3 1h6v1h-6zM2 2h1v1h-1zM9 2h1v1h-1zM1 3h1v1h-1zM10 3h1v1h-1zM1 4h1v1h-1zM4 4h1v1h-1zM7 4h1v1h-1zM10 4h1v1h-1zM1 5h1v1h-1zM10 5h1v1h-1zM1 6h1v1h-1zM3 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM1 7h1v1h-1zM4 7h4v1h-4zM10 7h1v1h-1zM2 8h1v1h-1zM9 8h1v1h-1zM3 9h6v1h-6z",
    quiet: "/assets/ui/icon_quiet.png",
    // Canvas Memories / Recap boards (yj, 4 Dec 2026)
    play: "M3 2h2v1h2v1h2v1h2v2h-2v1h-2v1h-2v1h-2z",
    pause: "M3 2h2v8h-2zM7 2h2v8h-2z",
    chevron: "M4 2h2v1h-2zM5 3h2v1h-2zM6 4h2v1h-2zM7 5h2v2h-2zM6 7h2v1h-2zM5 8h2v1h-2zM4 9h2v1h-2z", // ">" for open/close rows (yj, 5 Dec 2026)
    sparkle: "M5 1h1v2h1v1h2v1h-2v1h-1v2h-1v-2h-1v-1h-2v-1h2v-1h1z",
    close: "M2 2h2v1h1v1h2v-1h1v-1h2v2h-1v1h-1v2h1v1h1v2h-2v-1h-1v-1h-2v1h-1v1h-2v-2h1v-1h1v-2h-1v-1h-1z",
    // Watch screens (team picture, 4 Dec 2026): health and log icons, 12 × 12 pixels.
    wHeart: "M1 1h3v1h-3zM8 1h3v1h-3zM0 2h5v1h-5zM7 2h5v1h-5zM0 3h12v1h-12zM0 4h12v1h-12zM0 5h12v1h-12zM1 6h10v1h-10zM2 7h8v1h-8zM3 8h6v1h-6zM4 9h4v1h-4zM5 10h2v1h-2z",
    wWalk: "M5 0h2v1h-2zM5 1h2v1h-2zM4 3h3v1h-3zM3 4h5v1h-5zM2 5h1v1h-1zM4 5h3v1h-3zM8 5h1v1h-1zM4 6h3v1h-3zM4 7h1v1h-1zM6 7h2v1h-2zM3 8h2v1h-2zM7 8h1v1h-1zM3 9h1v1h-1zM7 9h2v1h-2zM2 10h2v1h-2zM8 10h1v1h-1z",
    wMoon: "M4 0h4v1h-4zM2 1h4v1h-4zM1 2h4v1h-4zM1 3h3v1h-3zM0 4h4v1h-4zM0 5h4v1h-4zM0 6h4v1h-4zM0 7h5v1h-5zM1 8h5v1h-5zM10 8h1v1h-1zM1 9h10v1h-10zM2 10h8v1h-8zM4 11h4v1h-4z",
    wBed: "M0 1h1v1h-1zM0 2h1v1h-1zM0 3h1v1h-1zM2 3h2v1h-2zM0 4h1v1h-1zM2 4h2v1h-2zM5 4h6v1h-6zM0 5h12v1h-12zM0 6h12v1h-12zM0 7h1v1h-1zM11 7h1v1h-1zM0 8h1v1h-1zM11 8h1v1h-1z",
    wShoe: "M3 2h3v1h-3zM3 3h1v1h-1zM5 3h2v1h-2zM3 4h1v1h-1zM6 4h2v1h-2zM2 5h2v1h-2zM7 5h3v1h-3zM1 6h2v1h-2zM9 6h2v1h-2zM0 7h2v1h-2zM10 7h2v1h-2zM0 8h12v1h-12zM1 9h10v1h-10z",
    wDrop: "M5 0h2v1h-2zM5 1h2v1h-2zM4 2h4v1h-4zM4 3h4v1h-4zM3 4h6v1h-6zM2 5h8v1h-8zM2 6h8v1h-8zM1 7h10v1h-10zM1 8h10v1h-10zM1 9h10v1h-10zM2 10h8v1h-8zM4 11h4v1h-4z",
    wFire: "M5 0h1v1h-1zM5 1h2v1h-2zM4 2h3v1h-3zM4 3h4v1h-4zM3 4h5v1h-5zM9 4h1v1h-1zM3 5h7v1h-7zM2 6h4v1h-4zM7 6h4v1h-4zM2 7h3v1h-3zM8 7h3v1h-3zM1 8h3v1h-3zM9 8h2v1h-2zM1 9h3v1h-3zM9 9h2v1h-2zM2 10h3v1h-3zM8 10h2v1h-2zM3 11h6v1h-6z",
    wPulse: "M4 2h1v1h-1zM4 3h1v1h-1zM3 4h1v1h-1zM5 4h1v1h-1zM3 5h1v1h-1zM5 5h1v1h-1zM9 5h1v1h-1zM0 6h3v1h-3zM5 6h1v1h-1zM8 6h1v1h-1zM10 6h2v1h-2zM5 7h1v1h-1zM8 7h1v1h-1zM6 8h2v1h-2zM6 9h1v1h-1z",
    wLeaf: "M10 0h2v1h-2zM6 1h5v1h-5zM4 2h7v1h-7zM3 3h8v1h-8zM2 4h7v1h-7zM10 4h1v1h-1zM2 5h6v1h-6zM9 5h2v1h-2zM2 6h5v1h-5zM8 6h3v1h-3zM2 7h4v1h-4zM7 7h3v1h-3zM3 8h1v1h-1zM5 8h4v1h-4zM2 9h1v1h-1zM1 10h1v1h-1zM0 11h1v1h-1z",
    wBowl: "M3 0h1v1h-1zM5 0h1v1h-1zM7 0h1v1h-1zM2 1h1v1h-1zM4 1h1v1h-1zM6 1h1v1h-1zM3 2h1v1h-1zM5 2h1v1h-1zM7 2h1v1h-1zM0 4h12v1h-12zM0 5h12v1h-12zM1 6h1v1h-1zM10 6h1v1h-1zM1 7h2v1h-2zM9 7h2v1h-2zM2 8h2v1h-2zM8 8h2v1h-2zM3 9h6v1h-6zM4 10h4v1h-4z",
    wWind: "M6 1h3v1h-3zM10 2h1v1h-1zM0 3h10v1h-10zM0 5h11v1h-11zM11 6h1v1h-1zM0 7h9v1h-9zM11 7h1v1h-1zM9 8h2v1h-2zM2 9h5v1h-5z",
    wChart: "M10 1h2v1h-2zM10 2h2v1h-2zM7 3h2v1h-2zM10 3h2v1h-2zM7 4h2v1h-2zM10 4h2v1h-2zM4 5h2v1h-2zM7 5h2v1h-2zM10 5h2v1h-2zM4 6h2v1h-2zM7 6h2v1h-2zM10 6h2v1h-2zM1 7h2v1h-2zM4 7h2v1h-2zM7 7h2v1h-2zM10 7h2v1h-2zM1 8h2v1h-2zM4 8h2v1h-2zM7 8h2v1h-2zM10 8h2v1h-2z",
    // Quick log (yj picked A1 / B2 / C1, 5 Dec 2026): dumbbell, steaming tea cup, star.
    logDumbbell: "M1 2h2v1h-2zM9 2h2v1h-2zM0 3h3v1h-3zM9 3h3v1h-3zM0 4h3v1h-3zM9 4h3v1h-3zM0 5h12v1h-12zM0 6h12v1h-12zM0 7h3v1h-3zM9 7h3v1h-3zM0 8h3v1h-3zM9 8h3v1h-3zM1 9h2v1h-2zM9 9h2v1h-2z",
    logTea: "M3 0h1v1h-1zM6 0h1v1h-1zM4 1h1v1h-1zM7 1h1v1h-1zM3 2h1v1h-1zM6 2h1v1h-1zM0 4h10v1h-10zM0 5h1v1h-1zM9 5h3v1h-3zM0 6h1v1h-1zM9 6h1v1h-1zM11 6h1v1h-1zM0 7h1v1h-1zM9 7h3v1h-3zM1 8h1v1h-1zM8 8h1v1h-1zM2 9h6v1h-6zM0 10h12v1h-12z",
    logStar: "M5 0h2v1h-2zM5 1h2v1h-2zM4 2h4v1h-4zM0 3h12v1h-12zM1 4h10v1h-10zM2 5h8v1h-8zM3 6h6v1h-6zM3 7h6v1h-6zM2 8h3v1h-3zM7 8h3v1h-3zM2 9h2v1h-2zM8 9h2v1h-2zM1 10h2v1h-2zM9 10h2v1h-2z",
    wBack: "M7 1h2v1h-2zM6 2h2v1h-2zM5 3h2v1h-2zM4 4h2v1h-2zM3 5h2v1h-2zM3 6h2v1h-2zM4 7h2v1h-2zM5 8h2v1h-2zM6 9h2v1h-2zM7 10h2v1h-2z",
  },
  // Home bell (5 Dec 2026): pixel art in the bell's own gold; three layers coloured by CSS tokens (edge, gold, shine).
  bell: { viewBox: "0 0 12 12", layers: [
    { cls: "px-bell-edge", d: "M5 0h2v1h-2zM4 1h1v1h-1zM7 1h1v1h-1zM3 2h1v1h-1zM8 2h1v1h-1zM2 3h1v1h-1zM9 3h1v1h-1zM2 4h1v1h-1zM9 4h1v1h-1zM2 5h1v1h-1zM9 5h1v1h-1zM1 6h1v1h-1zM10 6h1v1h-1zM1 7h1v1h-1zM10 7h1v1h-1zM0 8h1v1h-1zM11 8h1v1h-1zM0 9h12v1h-12zM4 10h1v1h-1zM7 10h1v1h-1zM5 11h2v1h-2z" },
    { cls: "px-bell-gold", d: "M5 1h2v1h-2zM4 2h1v1h-1zM6 2h2v1h-2zM3 3h1v1h-1zM5 3h4v1h-4zM3 4h1v1h-1zM5 4h4v1h-4zM3 5h1v1h-1zM5 5h4v1h-4zM2 6h2v1h-2zM5 6h5v1h-5zM2 7h8v1h-8zM1 8h10v1h-10zM5 10h2v1h-2z" },
    { cls: "px-bell-shine", d: "M5 2h1v1h-1zM4 3h1v1h-1zM4 4h1v1h-1zM4 5h1v1h-1zM4 6h1v1h-1z" },
  ] },
  // Settings gear on Profile (5 Dec 2026): 16 x 16, a round body with eight short teeth (redrawn, Tiffany picked "C"); currentColor.
  gear: { viewBox: "0 0 16 16", d: "M6 0h4v1h-4zM3 1h1v1h-1zM6 1h4v1h-4zM12 1h1v1h-1zM2 2h3v1h-3zM6 2h4v1h-4zM11 2h3v1h-3zM1 3h14v1h-14zM2 4h12v1h-12zM2 5h5v1h-5zM9 5h5v1h-5zM0 6h6v1h-6zM10 6h6v1h-6zM0 7h5v1h-5zM11 7h5v1h-5zM0 8h5v1h-5zM11 8h5v1h-5zM0 9h6v1h-6zM10 9h6v1h-6zM2 10h5v1h-5zM9 10h5v1h-5zM2 11h12v1h-12zM1 12h14v1h-14zM2 13h3v1h-3zM6 13h4v1h-4zM11 13h3v1h-3zM3 14h1v1h-1zM6 14h4v1h-4zM12 14h1v1h-1zM6 15h4v1h-4z" },
  // Pixel heart from the V8 boards (11 × 9 grid), drawn in currentColor.
  heart: { viewBox: "0 0 11 9", path: "M1 0h2v1H1zM6 0h2v1H6zM0 1h4v1H0zM5 1h5v1H5zM0 2h11v2H0zM1 4h9v1H1zM2 5h7v1H2zM3 6h5v1H3zM4 7h3v1H4zM5 8h1v1H5z" },
  // Generated by the team once APP_PUBLIC_URL exists; the card draws a marked placeholder until then (PRD F11).
  qr: { src: "/img/qr.png", placeholder: false }, // made 7 Dec for the live link (APP_PUBLIC_URL); remake it if the link changes
  // "Cozy Puzzle In-Game 1" mix by glitchart (MintoDog, FrancisLeeMusic, Trevor Lentz, migfus20), CC-BY-SA 4.0
  // (opengameart.org/content/cozy-puzzle-in-game-1-mintodog-congusbongus-migfus20-trevor-lentz); yj chose it, 5 Dec 2026.
  // Credited in About › Credits and public/audio/CREDITS-cozy_puzzlemix.txt. Was "Flowerbed Fields" (CC0).
  music: { src: "/audio/cozy_puzzlemix.ogg", placeholder: false },
  // "Vampire's Piano" by TAD, CC0 (opengameart.org/content/vampires-piano); the team chose it, 4 Dec 2026.
  // Loops in the memorial garden and while BOBO rests after a death (safety_rules.musicTrack).
  musicRest: { src: "/audio/music_rest.mp3" },
};
