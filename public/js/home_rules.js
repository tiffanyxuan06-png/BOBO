// Home (S4), S2 and S3 rules with no DOM, so `bun test` can check them (App Flow §3, §4, §7).
import { DEFAULT_COLOUR, stressLevel } from "./pet.js";
import { nudgeLine } from "./friends_rules.js";

// ---------- /api/me → the Home model ----------
//
// The ONE place that knows the GET /api/me shape (server/me.ts buildMe, prompt 2-B):
//   { user, has_pet, is_demo, settings, pet, growth: { points, level, next_at, colours },
//     quests: [{ id, type, status }], stress: { level, value, measured_at }, daily_prompt_due }
//   + reminders_due: [{ type, text, slot }] (4-A); nudges: unread talk / hard-day [{ id, type, from, created_at }] (4-D).
export const SETTINGS_DEFAULTS = {
  quiet_start: "23:00",
  quiet_end: "08:00",
  memory_mode: "ask",
  music_on: true,
  sfx_on: true,
  reduced_motion: false,
  haptics_on: true,
  petals_on: true,
  quiet_days: [0, 1, 2, 3, 4, 5, 6],
  quiet_hugs_through: true,
  follow_focus: false,
  watch_pack: "everyday",
  watch_clock_24h: true,
  watch_night_look: true,
  reminders: { meal: true, water: true, rest: true, sleep_winddown: true, checkin: true, walk: true },
};

export function normalizeMe(me = {}) {
  const pet = me.pet ?? null;
  const s = me.settings ?? {};
  const stressScore = me.stress?.value ?? null;
  return {
    user: me.user ?? null,
    is_demo: !!me.is_demo,
    has_pet: !!me.has_pet,
    pet: pet && {
      name: pet.name ?? "BOBO",
      colour: pet.colour ?? DEFAULT_COLOUR,
      hp: clamp(Number(pet.hp ?? 100), 0, 100),
      revives_left: Number(pet.revives_left ?? 3),
      status: pet.status ?? "alive",
      warning: pet.warning ?? null, // 20 / 40 / null (server already hides it in quiet hours)
      revive: pet.revive ?? null,
      resting_until: pet.resting_until ?? null,
      items: Array.isArray(pet.items) ? pet.items : [], // room unlocks (F10, 4-A)
    },
    quiet: !!me.quiet_now,
    safety: !!me.safety_mode,
    shield_until: me.shield_until ?? null,
    growth_points: Number(me.growth?.points ?? 0),
    colours: {
      unlocked: Array.isArray(me.growth?.colours) ? me.growth.colours : [],
      current: pet?.colour ?? DEFAULT_COLOUR,
    },
    quests: Array.isArray(me.quests) ? me.quests.map((q) => ({ ...q, title: QUEST_INFO[q.type]?.title ?? q.type })) : [],
    reminders_due: Array.isArray(me.reminders_due) ? me.reminders_due : [],
    nudges: Array.isArray(me.nudges) ? me.nudges : [],
    daily_prompt: !!me.daily_prompt_due,
    stress_check_due: !!me.stress_check_due, // 4-B: S17 opens when true (TRD §5.6)
    last_pet: me.last_pet ?? null, // 4-C: after a death, the last BOBO and its tomb (S21b, then S22)
    stress_level: me.stress?.level ?? stressLevel(stressScore),
    stress_value: stressScore,
    has_watch_data: stressScore != null,
    demo_refreshed: !!me.demo_refreshed, // the lazy nightly demo reset ran on this request (2-D)
    // BOBO's clock minus the browser's: 0 for real accounts, + days after a demo fast-forward.
    // Countdowns (revive, rest mode, shield) use Date.now() + clock_offset_ms.
    clock_offset_ms: me.now ? Date.parse(me.now) - Date.now() : 0,
    // 5-A: Me > Rest mode (on until when; this month's one use spent?).
    rest: { active_until: me.rest?.active_until ?? null, used_this_month: !!me.rest?.used_this_month },
    settings: {
      ...SETTINGS_DEFAULTS,
      ...pick(s, ["timezone", "quiet_start", "quiet_end", "memory_mode", "quiet_days", "watch_pack"]),
      ...(s.quiet_hugs_through == null ? {} : { quiet_hugs_through: !!s.quiet_hugs_through }),
      ...(s.follow_focus == null ? {} : { follow_focus: !!s.follow_focus }),
      ...(s.music_on == null ? {} : { music_on: !!s.music_on }),
      ...(s.sfx_on == null ? {} : { sfx_on: !!s.sfx_on }),
      ...(s.reduced_motion == null ? {} : { reduced_motion: !!s.reduced_motion }),
      ...(s.haptics_on == null ? {} : { haptics_on: !!s.haptics_on }),
      ...(s.petals_on == null ? {} : { petals_on: !!s.petals_on }),
      ...(s.watch_clock_24h == null ? {} : { watch_clock_24h: !!s.watch_clock_24h }),
      ...(s.watch_night_look == null ? {} : { watch_night_look: !!s.watch_night_look }),
      reminders: { ...SETTINGS_DEFAULTS.reminders, ...(s.reminders ?? {}) },
    },
  };
}

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : hi));
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] != null).map((k) => [k, o[k]]));

// ---------- HP bar (TRD §11, PRD F14) ----------

/** Green 60–100, amber 21–59, red 0–20. Shown with the number too, so colour is never the only signal. */
export function hpBand(hp) {
  if (hp <= 20) return "low";
  if (hp < 60) return "mid";
  return "high";
}

export function reviveStars(left) {
  const n = clamp(left, 0, 3);
  return { text: "★".repeat(n) + "☆".repeat(3 - n), label: `${n} of 3 revives left` };
}

// ---------- One banner at a time (App Flow §7, decision 5) ----------

const REMINDER_TEXT = { meal: "🍙 Have you eaten yet?" };

function timeLeft(ms) {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h} h ${m} min left` : `${m} min left`;
}

/**
 * The single highest-priority banner, or null.
 *   1 fainted · 2 HP 20% · 3 HP 40% + rest offer · 4 friend nudge · 5 reminder · 6 daily prompt
 * No faint or warning banners during quiet hours (F14).
 */
export function pickBanner(model, nowMs = Date.now()) {
  const pet = model.pet;
  if (pet && pet.status === "fainted" && !model.quiet) {
    const r = pet.revive ?? {};
    let when = "";
    if (r.paused) when = "Countdown paused (rest mode)";
    else if (r.deadline) when = timeLeft(Math.max(0, Date.parse(r.deadline) - nowMs));
    return { kind: "fainted", priority: 1, text: `BOBO fainted. Revive (${pet.revives_left} left)`, detail: when, to: "/body/faint" };
  }
  if (pet && pet.status === "alive" && !model.quiet) {
    if (pet.warning === 20) {
      return { kind: "hp20", priority: 2, text: "BOBO is tired, a snack would help 🌻", to: "/home/log" };
    }
    if (pet.warning === 40) {
      return {
        kind: "hp40",
        priority: 3,
        text: "BOBO is getting hungry and lonely",
        to: "/home/log",
        extra: { label: "Rest mode", to: "/settings/rest" },
      };
    }
  }
  const nudge = model.nudges[0];
  if (nudge) {
    return { kind: "nudge", priority: 4, text: nudgeLine(nudge), to: "/friends/nudge" };
  }
  const reminder = model.reminders_due[0];
  if (reminder) {
    const text = reminder.text ?? REMINDER_TEXT[reminder.type] ?? "BOBO has a reminder for you";
    return { kind: "reminder", priority: 5, text, to: "/home/reminder" };
  }
  if (model.daily_prompt) {
    return { kind: "daily", priority: 6, text: "How are you today?", to: "/home/mood", dismissible: true };
  }
  return null;
}

// ---------- Room (PRD F10; TRD §5.5) ----------

// Server item ids → what Home says. Words for now: the design teammate draws the pixel items.
export const ROOM_ITEMS = {
  picnic_blanket: "🧺 Picnic blanket",
  cozy_bedroom: "🛏️ Cozy bedroom (bed and moon lamp)",
};

// ---------- Quests (App Flow §3: a quest opens the matching log or check-in) ----------

// Server quest types (care.ts QUESTS) → the log that completes them and the PRD F06 wording.
export const QUEST_INFO = {
  eat_meal: { log: "meal", title: "Eat a meal" },
  drink_water: { log: "water", title: "Drink 4 glasses of water" },
  take_rest: { log: "rest", title: "Take a 10-minute rest" },
};

export const questLog = (quest) => QUEST_INFO[quest?.type]?.log ?? null;

export function questTarget(quest) {
  const log = questLog(quest);
  return log ? `/home/log?type=${log}` : "/home/log";
}

// ---------- S6 Quick log ----------

export const LOG_BUTTONS = [
  { type: "meal", label: "Meal" },
  { type: "water", label: "Water" },
  { type: "exercise", label: "Walk / exercise" },
  { type: "sleep", label: "Sleep" },
  { type: "rest", label: "Rest" },
  { type: "study_break", label: "Study break" },
];

// HP each log gives (PRD F14). Used only for the "How HP works" sheet; the server decides real HP.
export const HP_RULES_TEXT = [
  "BOBO starts with 100 HP. The bar always shows the number.",
  "A day with no meal logged costs 20 HP, no sleep logged costs 20 HP, and nothing logged at all costs 10 HP. Never more than 40 HP in a day.",
  "Care brings HP back: meal or sleep +20, walk or exercise +20 (once a day), rest, water or a check-in +10. Each counts once every 3 hours.",
  "Rest mode and quiet hours pause HP loss.",
  "At 0 HP BOBO faints. You have 3 revives: tap Revive, then do one care action within 24 hours.",
];

// ---------- S2 name ----------

export const NAME_MAX = 20;
export const NAME_ERROR = "Keep it under 20 characters.";

/** Empty → "BOBO" (App Flow Journey 1 step 5). Characters, not bytes, so emoji count as one. */
export function petNameFrom(input) {
  return String(input ?? "").trim() || "BOBO";
}
export function nameError(input) {
  return [...petNameFrom(input)].length > NAME_MAX ? NAME_ERROR : null;
}

// ---------- S3 Preferences → PATCH /api/settings ----------
//
// The server owns the allow-list (TRD §10); the browser only ever sends these fields, each checked here.

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const MEMORY_MODES = ["ask", "auto", "manual", "off"];
const WATCH_PACKS = ["everyday", "party", "cozy", "honest"];
const REMINDER_TYPES = Object.keys(SETTINGS_DEFAULTS.reminders);

/** One change on S3 → the request body, or null if the value isn't valid (nothing is sent). */
export function settingsPatch(field, value) {
  switch (field) {
    case "quiet_start":
    case "quiet_end":
      return TIME_RE.test(value) ? { [field]: value } : null;
    case "memory_mode":
      return MEMORY_MODES.includes(value) ? { memory_mode: value } : null;
    case "music_on":
    case "sfx_on":
    case "reduced_motion":
    case "quiet_hugs_through":
    case "follow_focus":
    case "haptics_on":
    case "petals_on":
    case "watch_clock_24h":
    case "watch_night_look":
      return typeof value === "boolean" ? { [field]: value } : null;
    case "colour":
      return typeof value === "string" && value.length <= 20 ? { colour: value } : null;
    case "quiet_days":
      return Array.isArray(value) && value.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) && new Set(value).size === value.length
        ? { quiet_days: [...value].sort() }
        : null;
    case "watch_pack":
      return WATCH_PACKS.includes(value) ? { watch_pack: value } : null;
    default: {
      const m = /^reminder:(\w+)$/.exec(field);
      if (m && REMINDER_TYPES.includes(m[1]) && typeof value === "boolean") return { reminders: { [m[1]]: value } };
      return null;
    }
  }
}

export const MEMORY_MODE_LABELS = { ask: "Ask before saving", manual: "I'll save myself", off: "Off" };
// S14f (UI · C50): the three choices the canvas shows. "ask" = Only what I save (BOBO offers a Save card).
export const MEMORY_CHOICES = [
  { mode: "auto", label: "Everything you share", hint: "BOBO turns chats into memories" },
  { mode: "ask", label: "Only what I save", hint: "Tap 'Save' on a message to keep it" },
  { mode: "off", label: "Nothing", hint: "Chats are forgotten when you close them" },
];
export const REMINDER_LABELS = {
  meal: "Meals",
  water: "Water",
  rest: "Rest and stretch",
  sleep_winddown: "Sleep wind-down",
  checkin: "Gentle check-in",
  walk: "Short walk",
};

// ---------- Copy (App Flow §4) ----------

export const COPY = {
  empty: "No watch data. Load demo week or log something.",
  offline: "You're offline. Changes will be saved when you're back.",
  loadError: "Couldn't load BOBO. Check your connection and try again.",
  saved: "Saved",
  colourLocked: "🔒 Colours unlock as BOBO grows.",
};
