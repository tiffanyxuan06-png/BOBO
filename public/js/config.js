// Front-end-only timings, limits and layout numbers. Anything the server or the HP / reminder / memory rules
// decide is NOT here: it stays in the *_rules.js files or on the server.
export const config = {
  toastMs: 3000, // App Flow §6
  hugMs: 1600, // the heart on BOBO after a friend's hug
  storkOpeningMs: 9000, // S2 stork opening (Q7 storyboard, STORK_ASSET_SPEC S-2): 9 s, then the last frame holds
  musicVolume: 0.3,
  searchWaitMs: 300, // S11: search while typing
  faintTickMs: 30_000, // S21 countdown redraw
  faceTickMs: 250, // S8 face frames
  breatheTickMs: 250, // S17
  sliderWaitMs: 150, // S27: send while dragging, so BOBO follows within 1 s
  demoSliderStart: 50,
  stressCheckPauseMs: 120_000, // S17: a closed sheet stays closed this long
  blobUrlMs: 1000, // keep a download's URL alive this long
  petSize: { small: 48, large: 160 }, // image attributes; CSS sets the drawn size
  intensity: { levels: [1, 2, 3, 4, 5], start: 3 }, // S5
  searchMax: 100, // S11 search box
  tags: { max: 5, length: 30 }, // S5 (the server checks tags too)
  // S4 room (Concept F): 3× pixel art on a 144 × 108 base.
  room: {
    px: 3, // whole-number pixel scale at every phone width, so the art stays crisp
    cx: 12, // the 120-wide composition sits in the middle of the 144-wide base
    baseW: 144,
    baseH: 108,
    height: 102, // rows of the base shown (the rest is under the dialogue box)
    petSize: 150, // BOBO is 150 px at 360, 390 and 430
    minTap: 44,
    dragStart: 8, // px moved before a press becomes a drag
    bounceMs: 600,
    glow: 150,
    fallbackWidth: 390,
    cardInset: 64, // Home margins + card border/padding + the room's own border (2 × (16 + 3 + 10 + 3))
    hours: { dayFrom: 6, eveFrom: 17, nightFrom: 19 },
  },
  // UI/UX sync (3 Dec)
  undoMs: 10_000, // S6: the server takes a log back for 10 s
  bodyRanges: ["day", "week", "month"], // S16 tabs (UI · C34)
  hourChart: { height: 90, min: 6 }, // S16 Day: stress through the day, one bar an hour (px)
  recapHoldMs: 300, // S13: a press longer than this is a hold (pause), not a tap
  logWhen: [0, 30, 60, 180], // S6 "When": minutes ago (the server accepts up to 72 h)
  recapSlideMs: 5000, // S13: each slide plays this long
  friendSpots: 8, // S18: Care Circle size
  quietDays: [1, 2, 3, 4, 5, 6, 0], // S14b: Mon first; 0 = Sunday on the server
  watchTickMs: 30_000, // S15: watch face refresh
  exportFile: "bobo-my-data.json", // S14g download name
  // Addresses from before the sync (Me tab, Preferences) → where they live now.
  movedRoutes: {
    "/me": "/profile",
    "/preferences": "/settings",
    "/me/colours": "/settings/look",
    "/me/about": "/settings/about",
    "/me/rest-mode": "/settings/rest",
    "/me/care-circle": "/friends",
    "/me/care-circle/nudge": "/friends/nudge",
    "/me/demo": "/settings/demo",
  },
  // Share cards drawn on a canvas (px of the exported PNG)
  card: {
    pad: 72,
    footer: 260,
    qr: 180,
    memorial: { w: 1080, h: 1080 },
    formats: { story: { w: 1080, h: 1920 }, square: { w: 1080, h: 1080 } },
  },
};
