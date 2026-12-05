// S7 Reminder card and S15 watch simulator rules, with no DOM so `bun test` can check them (prompt 4-A).
// PRD F03, F09; App Flow S7, S15, Journey 3. The server decides what is due (TRD §5.7); this only draws it.
import { emoteFor } from "./pet.js";
import { nudgeLine } from "./friends_rules.js";

export const WATCH_LABEL = "simulated"; // App Flow §6: "the watch shows simulated"

// App Flow S7 "I've eaten". Kind, short and never blaming (PRD D23).
const DONE_LABELS = {
  meal: "I've eaten",
  water: "I had some water",
  rest: "I stretched",
  sleep_winddown: "I'm winding down",
  checkin: "Check in now",
};
export const doneLabel = (type) => DONE_LABELS[type] ?? "Done";

export const LATER_CHOICES = [15, 30, 60]; // "Remind me later ▾" (PRD F03)
export const WATCH_LATER_MINUTES = 15; // the watch's Later is one tap (team decision, 30 Nov)

export const REMINDER_COPY = {
  none: "No reminders waiting. BOBO will let you know.",
  later: "Later", // "Later ▾" on Home and the bell screen alike (yj, option B, 5 Dec 2026)
  notYet: "Not yet",
  chat: "Chat with BOBO",
  snoozed: (m) => `Okay, I'll remind you in ${m} min.`,
};


/**
 * What the watch shows (PRD F09 P0-lite): BOBO's current look, HP with its number, ONE reminder (the
 * newest due) with Done / Later, and friend nudges with Send hug. Built from the same model as the phone.
 */
// The server's reminder words start with an emoji ("\u{1f4a7} How about\u2026"); where a pixel picture stands in, drop it.
export const dropLeadEmoji = (text) => text.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, "");

export function watchModel(model) {
  const pet = model?.pet;
  if (!pet) return null;
  const reminder = model.reminders_due?.[0] ?? null;
  return {
    label: WATCH_LABEL,
    name: pet.name,
    colour: pet.colour,
    emote: emoteFor({ status: pet.status, hp: pet.hp, stressLevel: model.stress_level, safety: model.safety }) ?? 18,
    hp: pet.hp,
    hpText: `${pet.hp}%`,
    status: pet.status,
    reminder: reminder && { type: reminder.type, text: reminder.text, ...(reminder.id != null ? { id: reminder.id } : {}) },
    nudges: (model.nudges ?? []).map((n) => ({ id: n.id, from: n.from ?? null, text: nudgeLine(n) })),
  };
}

// ---------- Your own one-time reminders (Home, 5 Dec 2026): dates and times in the user's own time zone ----------
const parts = (ms, timeZone) => Object.fromEntries(
  new Intl.DateTimeFormat("en-GB", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(ms).map((x) => [x.type, x.value]),
);
/** "YYYY-MM-DD" of `ms` in `timeZone`. */
export const localDay = (ms, timeZone) => { const p = parts(ms, timeZone); return `${p.year}-${p.month}-${p.day}`; };
// BOBO's today for the account in /api/me: its time zone and BOBO's clock (a demo runs ahead after a fast-forward).
export const bobosDay = (model) => (model ? localDay(Date.now() + (model.clock_offset_ms ?? 0), model.settings?.timezone) : null);
/** "HH:MM" of `ms` in `timeZone`. */
export const localHm = (ms, timeZone) => { const p = parts(ms, timeZone); return `${p.hour}:${p.minute}`; };
/** A "YYYY-MM-DD" date `n` days after `day`. */
export const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** The form's starting date and time: the next full hour (tomorrow if that crosses midnight). */
export function nextHour(ms, timeZone) {
  const [h] = localHm(ms, timeZone).split(":").map(Number);
  const day = localDay(ms, timeZone);
  return h >= 23 ? { date: addDays(day, 1), time: "00:00" } : { date: day, time: `${String(h + 1).padStart(2, "0")}:00` };
}
/** "today" / "tomorrow" / null for a reminder's local day, compared with today's. */
export const dayWord = (day, today) => (day === today ? "today" : day === addDays(today, 1) ? "tomorrow" : null);
