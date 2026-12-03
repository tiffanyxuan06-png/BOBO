// Front-end-only timings, limits and layout numbers. Anything the server or the HP / reminder / memory rules
// decide is NOT here: it stays in the *_rules.js files or on the server.
export const config = {
  toastMs: 3000, // App Flow §6
  hugMs: 1600, // the heart on BOBO after a friend's hug
  storkMs: 1500, // S2 still images before the name form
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
  hrvBox: { width: 300, height: 90, pad: 20, dot: 4, labelUp: 8, labelDown: 16 }, // S16: 7-day HRV
  sleepBox: { width: 300, height: 70, pad: 20, bar: 18, top: 14, labelUp: 4, round: 4 }, // S16: 7-day sleep
  stressBox: { step: 3.5, bar: 2.5, width: 336, plot: 90, top: 16, axis: 16, minBar: 2, mark: 5, markY: 8 }, // S16: 96 bars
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
    hours: { dayFrom: 6, eveFrom: 17, nightFrom: 19 },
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
