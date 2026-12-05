// S25 onboarding tutorial (PRD v3.3 C26, F15, D18; App Flow Journey 1; TRD §7; UI · Onboard1–4).
// It runs entirely in the browser with a local fake pet and scripted steps. It never calls the server:
// no API, no store, no storage. Refreshing restarts it from step 1; clear() empties it after sign-up.

/** The tutorial pet is labelled "demo" and is never the user's real BOBO (PRD F15). */
export const TUTORIAL_PET = { name: "BOBO", label: "Preview" }; // was "demo": read as "not your real sign-up" (UX review, yj 5 Dec 2026)

// 4 steps, Skip on each (C26): Meet BOBO · How care works · First check-in · Create account.
// Part 2 (neglect, faint, tomb) is removed; About BOBO explains faint and the Memorial.
export const STEPS = [
  { id: "meet", emote: 32, title: "Hi~ I'm BOBO!", text: "A stork brought me here, just for you. I grow when you take care of yourself." },
  { id: "care", emote: 10, title: "Care for you is care for BOBO", text: "Each tiny thing you log refills BOBO's energy." },
  { id: "checkin", emote: 9, title: "How are you feeling right now?", text: "It's okay to feel what you feel. BOBO will remember it with you." },
  { id: "account", emote: 18, title: "Save your BOBO", text: "So your progress is here tomorrow." },
];

/** Every step has Skip (C26). */
export const canSkip = (step) => STEPS.includes(step);

/** Energy a care action gives (shown on step 2; same numbers as the server's HP rules). */
export const CARE_GAINS = [
  { type: "meal", gain: 20 },
  { type: "water", gain: 10 },
  { type: "rest", gain: 10 },
];

const START_HP = 70; // "BOBO's energy 70%"; "I've eaten · +20" refills it

/** The tutorial's local state. In memory only. */
export function createTutorial() {
  const t = {
    step: 0,
    hp: START_HP,
    emote: STEPS[0].emote,
    mealLogged: false,
    mood: null,
    get current() {
      return STEPS[t.step];
    },
    /** Step 2 "Try it": I've eaten logs a (pretend) meal: energy +20 and BOBO celebrates. */
    logMeal() {
      if (t.mealLogged) return;
      t.mealLogged = true;
      t.hp = Math.min(100, t.hp + 20);
      t.emote = 31;
    },
    /** Step 3: a pretend check-in. Kept in memory only, never sent. */
    pickMood(id, emote) {
      t.mood = id;
      t.emote = emote;
    },
    goTo(id) {
      const i = STEPS.findIndex((s) => s.id === id);
      if (i < 0) return;
      t.step = i;
      if (!(id === "care" && t.mealLogged)) t.emote = STEPS[i].emote;
    },
    next() {
      if (t.step < STEPS.length - 1) t.goTo(STEPS[t.step + 1].id);
    },
    /** The back arrow (canvas Onboard2–4): one step back; nothing on step 1. */
    prev() {
      if (t.step > 0) t.goTo(STEPS[t.step - 1].id);
    },
    /** Called after sign-up (and on leaving): nothing of the tutorial is kept. */
    clear() {
      Object.assign(t, { step: 0, hp: START_HP, emote: STEPS[0].emote, mealLogged: false, mood: null });
    },
  };
  return t;
}
