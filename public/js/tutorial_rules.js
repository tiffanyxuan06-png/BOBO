// S25 onboarding tutorial (prompt 4-F; PRD F15, D18; App Flow Journey 1 steps 2–3; TRD §7).
// It runs entirely in the browser with a local fake pet and scripted steps. It never calls the server:
// no API, no store, no storage. Refreshing restarts it from Part 1; clear() empties it after sign-up.

/** The tutorial pet is labelled "demo" and is never the user's real BOBO (PRD F15). */
export const TUTORIAL_PET = { name: "BOBO", label: "demo" };

// Part 1: mandatory, no skip. Part 2: starts with the notice, Skip on every step (PRD F15).
export const STEPS = [
  { id: "meet", part: 1, emote: 32, text: "Hi! I'm a practice BOBO. Let me show you how caring for yourself keeps me well." },
  { id: "reminder", part: 1, emote: 10, text: "A reminder appears: “🍙 Have you eaten yet?” Tap Done to log a meal and watch my HP refill." },
  { id: "notice", part: 2, emote: 9, text: "This part shows what happens if BOBO isn't cared for. Skip anytime." },
  { id: "neglect", part: 2, emote: 23, text: "A few quiet days with nothing logged: HP goes 100 → 60 → 20. BOBO looks sleepy, and the app shows a gentle warning." },
  { id: "faint", part: 2, emote: 4, text: "At 0 HP, BOBO faints. There are 3 revives: tap Revive, then do one care action within 24 hours." },
  { id: "revive", part: 2, emote: 18, text: "Revive used, 2 left. One care action wakes BOBO: log a glass of water." },
  {
    id: "tomb",
    part: 2,
    emote: null,
    text: "If no care comes in time, BOBO passes away and gets a tomb in the Memorial, where friends can leave flowers 🌸. Rest mode and the hard-day shield are there for busy or heavy days.",
  },
];

/** Part 1 has no skip; every Part 2 step (the notice included) can be skipped. */
export const canSkip = (step) => step.part === 2;

const START_HP = 70; // the reminder's meal refills it (App Flow Journey 1 step 2: "HP bar fills")

/** The tutorial's local state. In memory only. */
export function createTutorial() {
  const t = {
    step: 0,
    hp: START_HP,
    emote: STEPS[0].emote,
    mealLogged: false,
    revived: false,
    timeline: [],
    get current() {
      return STEPS[t.step];
    },
    /** Part 1: "Done" on the reminder logs a (pretend) meal: HP refills and BOBO celebrates. */
    logMeal() {
      if (t.mealLogged) return;
      t.mealLogged = true;
      t.hp = Math.min(100, t.hp + 20);
      t.emote = 31;
    },
    goTo(id) {
      const i = STEPS.findIndex((s) => s.id === id);
      if (i < 0) return;
      t.step = i;
      const s = STEPS[i];
      if (id === "neglect") {
        // Three quiet days from full: tired, never sad (D23). 23 drowsy, then 06 sleepy.
        t.timeline = [{ hp: 100, emote: 18 }, { hp: 60, emote: 23 }, { hp: 20, emote: 6 }];
        t.hp = 20;
        t.emote = 6;
      } else if (id === "faint") {
        t.hp = 0;
        t.emote = 4;
      } else if (id === "revive") {
        t.emote = t.revived ? 18 : 4;
      } else if (s.emote != null) {
        t.emote = s.emote;
      }
    },
    /** Revive + one care action (water): BOBO wakes at 60 HP (PRD F14). */
    revive() {
      t.revived = true;
      t.hp = 60;
      t.emote = 18;
    },
    next() {
      if (t.step < STEPS.length - 1) t.goTo(STEPS[t.step + 1].id);
    },
    /** Called after sign-up (and on leaving): nothing of the tutorial is kept. */
    clear() {
      Object.assign(t, { step: 0, hp: START_HP, emote: STEPS[0].emote, mealLogged: false, revived: false, timeline: [] });
    },
  };
  return t;
}
