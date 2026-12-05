// Front-end-only timings, limits and layout numbers. Anything the server or the HP / reminder / memory rules
// decide is NOT here: it stays in the *_rules.js files or on the server.
export const config = {
  toastMs: 3000, // App Flow §6
  hugMs: 1600, // the heart on BOBO after a friend's hug
  storkOpeningMs: 9000, // S2 stork opening (Q7 storyboard, STORK_ASSET_SPEC S-2): 9 s, then the last frame holds
  musicVolume: 0.35, // 30–40% (yj, 5 Dec 2026)
  logIcons: { meal: "wBowl", water: "wDrop", exercise: "logDumbbell", rest: "wBed", sleep: "wMoon", study_break: "logTea", other: "logStar" }, // Quick log pixel icons (assets.icons; yj, 5 Dec 2026)
  restsEmote: 24, // Home after a death: BOBO sleeping (yj, 5 Dec 2026)
  recapCalmEmote: 9, // Memories week card with no memories: relieved, calm (yj, 5 Dec 2026)
  // Sound effects (assets.sfx): which tap makes which sound, first match wins. Back / close and pop-ups stay silent.
  sfx: {
    volume: 0.5,
    gapMs: 80, // a label click also clicks its input: one sound, not two
    quiet: ".stork-skip, [data-sfx='off']",
    kinds: [
      ["toggle", "input[role='switch']"],
      ["flower", ".mg-send, [data-sfx='flower']"], // Send a flower (memorial garden and the watch), before the main-button sound
      ["confirm", ".btn.primary, .btn-p"],
      ["tap", "[role='tab'], .tabbar a, .chip, .mood-tile, .day-chip, .range-tab, .vibe-chip"],
    ],
    storkCues: { drop: [4.0], sparkle: [4.6, 5.6] }, // seconds into the stork opening
  },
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
  bodyRangeBackDays: 90, // how far ‹ can step back on Week / Month (canvas BodyWeek arrows, yj 4 Dec)
  memorialScene: { petals: 4, petalGapS: 1.4, flowerSlots: 64, lawn: { spots: [{ x: 32, y: 85 }, { x: 43, y: 85 }, { x: 57, y: 85 }, { x: 67, y: 85 }, { x: 27, y: 92 }, { x: 39, y: 92 }, { x: 61, y: 92 }, { x: 72, y: 92 }], shiftX: [0, 5, -5, 2.5, -2.5, 7, -7, 0], shiftY: [0, 2, 1, 3, 0.5, 2.5, 1.5, 3.5] }, leftByShown: 7 }, // S22: falling petals, sent flowers on the open lawn below the stone (% of the scene), flowers drawn in Left by friends
  hourChart: { height: 90, min: 6 }, // S16 Day: stress through the day, one bar an hour (px)
  recapHoldMs: 300, // S13: a press longer than this is a hold (pause), not a tap
  logWhen: [0, 30, 60, 180], // S6 "When": minutes ago (the server accepts up to 72 h)
  logLastNightHour: 23, // S6 "When" › Last night: yesterday at this hour, in the user's zone (yj, 5 Dec 2026)
  hpFull: 100, // the server caps HP here (care.ts); a log at full energy says so instead of "+0"
  recapSlideMs: 5000, // S13: each slide plays this long
  recapEmotes: { week: 16, proud: 20 }, // canvas Recap board: party hat on the first slide, heart eyes on the last
  friendSpots: 8, // S18: Care Circle size
  quietDays: [1, 2, 3, 4, 5, 6, 0], // S14b: Mon first; 0 = Sunday on the server
  watchTickMs: 30_000, // S15: watch face refresh
  // Canvas Watch boards (4 Dec 2026): BOBO's emote numbers on each watch screen (pet.js EMOTES), so the faces stay data.
  watch: {
    stepGoal: 6_000, // Home ring: daily steps goal (watch brief, 4 Dec)
    activeGoal: 30, // Home ring: active minutes goal
    liveTickMs: 5_000, // the stress screen refreshes this often (live stress, 4 Dec); other screens every watchTickMs
    cheerMs: 4_000, // Watch 6: the after-Done / after-Later screen, then back to Up next
    lowHp: 20, // Watch 5: "needs care" look, the same line as pet.js emoteFor (HP 20% warning)
    emotes: { detected: 14, hug: 2, resting: 24, clockDay: 18, clockNight: 6, done: 16, later: 14, empty: 9 },
    logEmotes: { meal: 18, water: 12, rest: 9, exercise: 14 },
    logArt: { meal: "bowl", water: "cup", rest: "moon" },
    reminderArt: { meal: "bowl", water: "cup", rest: "moon", sleep_winddown: "moon" },
    reminderEmote: 10,
    hrvBandPct: 15, // Health: today's HRV within ±15% of the 7-day average reads "Within your usual range" (team picture, 4 Dec)
    chart: { w: 120, h: 40, pad: 4 }, // Health: the HRV 7-day line's box (SVG units)
    stars: 3, // every BOBO starts with three revives (PRD F10); the HP card shows this many star slots
    logTypes: ["meal", "water", "rest", "exercise"], // Activity: Quick Log tiles; icon and label come from the phone's (config.logIcons, copy.log.types; yj, 5 Dec 2026)
    loggedMs: 1_500, // Activity: how long a Quick Log tile stays highlighted after a tap
    alertVibrate: [120, 60, 120], // one-time reminder pop-up: a small, short buzz (ms on, off, on) where the device can vibrate
    alertBuzzMs: 700, // ...and the watch frame shakes this long (the simulator's buzz)
    alertLateMs: 60_000, // opening the watch (a reload): a reminder due longer ago than this doesn't pop up again (QA 5 Dec)
    alertLeadMs: 500, // wake this long after a reminder's time, so the server already counts it as due
    maxTimerMs: 2_147_483_647, // setTimeout's longest wait
    // Sticker packs (UI · WatchPacks / WatchPacks2): the face for great, good, okay, low, and the pack's icon.
    packEmotes: { everyday: [16, 18, 9, 23], party: [16, 20, 14, 2], cozy: [13, 12, 10, 6], honest: [1, 3, 28, 25] },
    packIcons: { everyday: 18, party: 16, cozy: 13, honest: 1 },
  },
  dayCheckMs: 60_000, // Home reminders: how often to check whether BOBO's day has changed (Today / Tomorrow wording)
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
    // Memorial card: the garden scene (px), the resting BOBO on the stone and the three lines under it.
    memorialLayout: { pad: 60, sceneH: 520, radius: 36, border: 8, shadow: 10, focusY: 62, petSize: 120, titleGap: 84, lineGap: 58, title: 60, body: 36 },
    memorialPetEmote: 24, // sleeping
    formats: { story: { w: 1080, h: 1920 }, square: { w: 1080, h: 1080 } },
    // Life Replay card, Sunrise look (yj, 5 Dec 2026): px per format; text is a scale of the line sizes.
    replay: {
      story: { top: 110, gap: 50, chip: 40, chipH: 76, chipPad: 32, chipRadius: 18, hero: 600, sunInner: 0.5, sunOuter: 0.7, boxPad: 48, lineGap: 18, text: 1, radius: 32, border: 12 },
      square: { top: 50, gap: 30, chip: 32, chipH: 60, chipPad: 26, chipRadius: 14, hero: 300, sunInner: 0.5, sunOuter: 0.7, boxPad: 30, lineGap: 12, text: 0.8, radius: 26, border: 10 },
    },
    // Saved recap picture (S13): the slide on screen at about 3× the phone's size (story 1080 × 1920), then the footer.
    recap: {
      format: "story", pad: 84, gap: 44, cornerGap: 60,
      pet: { large: 520, medium: 300 },
      text: { label: 46, title: 100, muted: 44, lineGap: 14 },
      strip: { tile: 108, gap: 16, radius: 24, border: 6, face: 0.86, letter: 36, letterGap: 14, dash: [14, 10] },
      memory: { h: 156, gap: 26, radius: 36, border: 6, shadow: 9, blob: 112, face: 0.86, title: 42, line: 32, inset: 30 },
      stat: { h: 220, gap: 26, radius: 30, border: 9, value: 76, label: 34 },
    },
  },
};
