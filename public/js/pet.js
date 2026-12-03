// BOBO's looks (PRD F02, F08, F13; TRD §11). No DOM here, so `bun test` can check every rule.
//
// D23: BOBO feels WITH the user, never AT them. 25 sad / 26 crying only ever come from the
// user's own check-in (feelWith); BOBO's own state never shows them. Low HP looks tired (23 / 06).

export const EMOTES = {
  1: "01_bobo_shy.png",
  2: "02_bobo_sparkling_happy.png",
  3: "03_bobo_curious.png",
  4: "04_bobo_dizzy.png",
  5: "05_bobo_surprised.png",
  6: "06_bobo_sleepy.png",
  7: "07_bobo_sleeping_blanket.png",
  9: "09_bobo_relieved.png",
  10: "10_bobo_hungry.png",
  11: "11_bobo_eating.png",
  12: "12_bobo_drinking.png",
  13: "13_bobo_studying.png",
  14: "14_bobo_waving.png",
  15: "15_bobo_loving.png",
  16: "16_bobo_party.png",
  17: "17_bobo_snacking.png",
  18: "18_bobo_cheerful.png",
  19: "19_bobo_excited.png",
  20: "20_bobo_heart_eyes.png",
  21: "21_bobo_winking.png",
  22: "22_bobo_shocked.png",
  23: "23_bobo_drowsy.png",
  24: "24_bobo_sleeping.png",
  25: "25_bobo_sad.png",
  26: "26_bobo_crying.png",
  27: "27_bobo_angry.png",
  28: "28_bobo_anxious.png",
  30: "30_bobo_confused.png",
  31: "31_bobo_celebrating.png",
  32: "32_bobo_greeting.png",
  36: "36_bobo_box_peek.png", // S2 stork opening: BOBO peeks out of the box (sprite from first_run_preview_v5; yj, 3 Dec 2026)
};

// Short words for the image's alt text (meaning never by picture alone).
const ALT = {
  1: "shy", 2: "sparkling happy", 3: "curious", 4: "dizzy, fainted", 5: "surprised", 6: "sleepy",
  7: "sleeping under a blanket", 9: "relieved", 10: "hungry", 11: "eating", 12: "drinking", 13: "studying",
  14: "waving", 15: "loving, arms out for a hug", 16: "party", 17: "snacking", 18: "cheerful", 19: "excited",
  20: "heart eyes", 21: "winking", 22: "shocked", 23: "drowsy", 24: "sleeping", 25: "sad", 26: "crying",
  27: "angry", 28: "anxious", 30: "confused", 31: "celebrating", 32: "greeting", 36: "peeking out of a box",
};

export const emoteSrc = (n) => `/assets/emotes/${EMOTES[n]}`;
export const emoteAlt = (n, name = "BOBO") => `${name} looks ${ALT[n] ?? "calm"}`;

// F13: watch stress score → level. The ring colour is never the only signal: each level has a word.
// PRD F13 table, 5 levels (UI · C37, C52; settles U1): the same bands, faces and lines as the server.
export const STRESS_LOOKS = {
  none: { emote: 3, word: "No data", line: "Hi! What are you up to?" },
  relaxed: { emote: 16, word: "Relaxed", line: "Full of energy today!" },
  calm: { emote: 18, word: "Calm", line: "Nice and calm." },
  steady: { emote: 9, word: "Steady", line: "Nice and steady." },
  busy: { emote: 28, word: "Busy", line: "Busy day? A 1-minute stretch could help." },
  high: { emote: 27, word: "High", line: "It's okay to pause. Want to breathe with me?" },
};

/** Same bands as server/body.ts stressLevel: none; 0–20 relaxed; 21–40 calm; 41–60 steady; 61–80 busy; 81–100 high. */
export function stressLevel(score) {
  if (score == null || Number.isNaN(Number(score))) return "none";
  const s = Number(score);
  if (s <= 20) return "relaxed";
  if (s <= 40) return "calm";
  if (s <= 60) return "steady";
  if (s <= 80) return "busy";
  return "high";
}

/**
 * BOBO's resting look for its own state (no reaction playing).
 * state: { status, hp, resting, stressLevel, safety, quiet }
 * Returns an emote number, or null for a dead BOBO (the tomb only, no emote).
 */
export function emoteFor(state = {}) {
  const { status = "alive", hp = 100, resting = false, stressLevel: level = "none", safety = false, quiet = false } = state;
  if (status === "dead") return null;
  if (status === "fainted") return 4; // 04 dizzy
  if (safety) return 9; // safety mode: 09 relieved, still
  if (quiet) return 24; // quiet hours: 24 sleeping (Emotion v2.2; PRD F02 "asleep 24")
  if (hp <= 20) return 6; // HP 20% warning: 06 sleepy (tired, never sad)
  if (hp <= 40) return 23; // HP 40% warning: 23 drowsy
  if (resting) return 6; // rest mode: sleepy
  return (STRESS_LOOKS[level] ?? STRESS_LOOKS.none).emote;
}

// ---------- Reactions: a short list of frames, each shown for `ms` ----------

export const FEEL_MS = 1500; // "about 1.5 s" before BOBO moves to comfort (PRD F02)

export const MOODS = [
  { id: "happy", label: "Happy", emote: 18 },
  { id: "calm", label: "Calm", emote: 9 },
  { id: "tired", label: "Tired", emote: 23 },
  { id: "stressed", label: "Stressed", emote: 28 },
  { id: "sad", label: "Sad", emote: 25 },
  { id: "angry", label: "Angry", emote: 27 },
];

/** S5 tile face: Sad shows 26 crying at intensity 4–5 ("crying" is not a separate mood). */
export function moodTileEmote(mood, intensity) {
  if (mood === "sad" && intensity >= 4) return 26;
  return MOODS.find((m) => m.id === mood)?.emote ?? 18;
}

/** "Feel with, then comfort" (App Flow Journey 3 step 4). */
export function feelWith(mood, intensity) {
  switch (mood) {
    case "sad":
      return [{ emote: intensity >= 4 ? 26 : 25, ms: FEEL_MS }, { emote: 15, ms: FEEL_MS }];
    case "angry":
      return [{ emote: 27, ms: FEEL_MS }, { emote: 9, ms: FEEL_MS }];
    case "stressed":
      return [{ emote: 28, ms: FEEL_MS }, { emote: 9, ms: FEEL_MS }];
    case "happy":
    case "calm":
    case "tired":
      return [{ emote: moodTileEmote(mood, intensity), ms: FEEL_MS * 2 }];
    default:
      return [];
  }
}

// S6 reactions (PRD F02): meal 11 eating, water 12 drinking. 17 snacking has no log type yet
// (open question in the 2-C report); other logs show 18 cheerful.
export function logReaction(type) {
  const emote = { meal: 11, water: 12, snack: 17 }[type] ?? 18;
  return [{ emote, ms: FEEL_MS }];
}

export const TAP_EMOTES = [1, 21, 5]; // tap BOBO: random shy / winking / surprised
export function tapReaction(random = Math.random) {
  return [{ emote: TAP_EMOTES[Math.floor(random() * TAP_EMOTES.length) % TAP_EMOTES.length], ms: 1000 }];
}
export const celebrateReaction = () => [{ emote: 31, ms: FEEL_MS }];
export const unlockReaction = () => [{ emote: 16, ms: FEEL_MS }];

/** The frame showing `elapsed` ms after a reaction started, or null when it has finished. */
export function frameAt(frames, elapsed) {
  let t = 0;
  for (const f of frames ?? []) {
    t += f.ms;
    if (elapsed < t) return f.emote;
  }
  return null;
}
export const reactionLength = (frames) => (frames ?? []).reduce((sum, f) => sum + f.ms, 0);

// ---------- Growth (PRD F02, TRD §5.4) ----------

export const GROWTH_LEVELS = [30, 80, 150, 250, 400, 600, 850];
export const POINTS = { quest: 10, checkin: 5, log: 2 };

/** { level 0–7, points, prev, next } — next is null at the top level. Growth never goes down. */
export function growthLevel(points = 0) {
  const p = Math.max(0, Math.floor(points));
  let level = 0;
  while (level < GROWTH_LEVELS.length && p >= GROWTH_LEVELS[level]) level++;
  return { level, points: p, prev: level === 0 ? 0 : GROWTH_LEVELS[level - 1], next: GROWTH_LEVELS[level] ?? null };
}

// 7 rainbow hue shifts (CSS hue-rotate on the PNG), one per growth level. The degrees live in tokens.css
// as --tint-1 … --tint-7 so the design teammate can tune them. IDs are the server's (care.ts COLOURS),
// stored in profiles.unlocked_colours and pets.colour.
export const DEFAULT_COLOUR = "ginger";
export const TINTS = ["red", "orange", "yellow", "green", "blue", "indigo", "violet"];
export const tintLabel = (id) => (id === DEFAULT_COLOUR ? "Ginger-cream" : id.charAt(0).toUpperCase() + id.slice(1));
