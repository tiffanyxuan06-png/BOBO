// S21 faint, S21b death, S22 Memorial, S23 tomb and the memorial card: rules with no DOM (prompt 4-C).
// PRD F14 (tomb wording describes the pet, never the user; the cause is never on a card or shown to friends),
// F11 (card footer); App Flow S21–S23, Journey 6, Journey 8, §4.

export const MEMORIAL_TEXT = {
  empty: "No tombs. Long may BOBO live 💛", // App Flow §4, S22 row
  error: "Couldn't load the Memorial.",
  loading: "Loading the Memorial…",
  welcome: "Welcome a new BOBO",
  flowersSent: "Flowers sent 🌸",
  flowersAlready: "You already sent flowers today 🌸", // App Flow Journey 8
  quietNote: "It's quiet hours. BOBO will see you in the morning 🌙",
  revived: "BOBO is awake! 💛",
  pickCare: "Now pick one care action",
  resting: "BOBO is resting with you · revive window paused", // App Flow Journey 6 step 4
};

// The "Snack / Water / Rest" care tiles on S21 (App Flow Journey 6): each saves a normal log.
export const CARE_TILES = [
  { label: "Snack", type: "meal", value: "snack" },
  { label: "Water", type: "water", value: null },
  { label: "Rest", type: "rest", value: null },
];

const dayFormat = (tz) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: tz });
const day = (iso, tz) => dayFormat(tz).format(new Date(iso));

// PRD F14 "Cause of death": the tomb text describes the pet. Owner only: a friend's tomb has no cause.
const CAUSE_TEXT = {
  hunger: (name, date) => `${name} passed away from hunger on ${date}, after 3 days with no meals logged.`,
  exhaustion: (name, date) => `${name} passed away from exhaustion on ${date}, after 3 days with no rest logged.`,
  loneliness: (name, date) => `${name} passed away from loneliness on ${date}, after 3 quiet days.`,
};
export function tombText(m, tz) {
  const text = CAUSE_TEXT[m.cause];
  return text ? text(m.name, day(m.died_at, tz)) : null;
}

// formatRange shortens a shared month and year: "20 – 24 Dec 2027" (yj, 5 Dec 2026)
export const lifeSpan = (m, tz) => dayFormat(tz).formatRange(new Date(m.born_at), new Date(m.died_at));

/** S21b (App Flow Journey 6 step 5; PRD F14 death screen). */
export function deathText(name) {
  return {
    message: `${name}'s journey has ended. Thank you for caring for ${name}. Its memory stays in your Memorial.`,
    question: "How are you doing?",
    answers: ["I'm okay", "Not great", "Need help"],
  };
}

const hm = (ms) => {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
};

/** S21: the revive countdown, or "paused" while rest mode is on (TRD §5.3). */
export function reviveStatus(revive, nowMs) {
  if (revive?.paused) return `Revive window paused (rest mode) · ${hm(Math.max(0, revive.remaining_ms ?? 0))} left`;
  if (revive?.deadline) return `${hm(Math.max(0, Date.parse(revive.deadline) - nowMs))} left to revive`;
  return "";
}

// S21b opens by itself only once per death (yj, 4 Dec 2026); after that Home shows a calm "rests in your Memorial" card.
// Remembered in this browser only, keyed by the memorial (no server change).
export const deathId = (last) => String(last?.memorial_id ?? last?.died_at ?? "");
const seenKey = (userId) => `bobo:death-seen:${userId}`;
export function deathSeen(userId, storage = globalThis.localStorage) {
  try { return storage?.getItem(seenKey(userId)) ?? null; } catch { return null; }
}
export function markDeathSeen(userId, last, storage = globalThis.localStorage) {
  try { storage?.setItem(seenKey(userId), deathId(last)); } catch { /* private mode: S21b may open again, which is harmless */ }
}

/** Home → S21b after a death (App Flow §4), the first time only — and never in quiet hours (PRD F14). */
export function homeRedirect(model, seenId = null) {
  if (!model?.pet && model?.last_pet?.status === "dead" && !model.quiet && seenId !== deathId(model.last_pet)) return "/death";
  return null;
}

/** S21 opens by itself once per app open when BOBO has fainted — never in quiet hours (App Flow Journey 6). */
export function faintBannerTo(model, { shownThisVisit }) {
  if (shownThisVisit || model?.quiet || model?.pet?.status !== "fainted") return null;
  return "/body/faint";
}

// The footer on every card (PRD F11; Replay cards reuse it in prompt 4-E). No user ids on cards.
export const CARD_FOOTER = {
  meet: "Meet your own BOBO",
  intro: "Meet BOBO, your virtual companion for everyday care, emotional check-ins and little moments of connection.",
};

/**
 * What the memorial card shows, made for this BOBO: its name and colour (the card draws it resting on the stone),
 * its life span and days, and the flowers it was given. It NEVER carries the cause (PRD F14), and nothing private
 * (no best memory, no revives).
 */
export function cardData(m, tz) {
  return { name: m.name, colour: m.colour ?? null, span: lifeSpan(m, tz), days: m.days_lived ?? null, flowers: m.flowers ?? 0 };
}

// Phone and watch in step (team, 4 Dec 2026): after a flower is sent, the sender announces it on the page and the
// other side reloads its garden from the server. detail.from is "phone" or "watch", so nobody reloads for its own.
export const FLOWERS_SENT = "bobo:flowers";

/** Lawn spots of flowers in `after` that were not in `before` (counted, since spots repeat after 64): they grow in. */
export function newFlowerSlots(before, after) {
  const seen = new Map();
  for (const f of before) seen.set(f.slot, (seen.get(f.slot) ?? 0) + 1);
  const grow = [];
  for (const f of after) {
    const left = seen.get(f.slot) ?? 0;
    if (left) seen.set(f.slot, left - 1);
    else grow.push(f.slot);
  }
  return grow;
}
