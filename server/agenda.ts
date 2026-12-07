// Body → Month: the agenda of one day (GET /api/agenda?date=YYYY-MM-DD). Own rows only.
// Shows what was planned or noted that day: your one-time reminders, BOBO's routine reminder times, mood check-ins
// and saved memories. Never care logs (water, meals, sleep, steps...): those stay in their own sections.
// Read only, from the existing tables; times are the user's local "HH:MM"; every comparison uses now(user).
//
// What BOBO keeps decides what a day can show: a routine reminder keeps only its latest answer, and Done saves a
// care log keyed to its time ("rem-<type>-<date>-<HHMM>"). So a past day lists only the routine times answered Done;
// today lists every time with its status; a future day lists the turned-on times as upcoming.
import { db } from "./db";
import { isRealDay, localDate, localMinutes, localToUtc, now } from "./clock";
import { REMINDER_TYPES } from "./care";
import { customRows, customState, loadProfile, REMINDER_TEXT, reminderSettings, rows as reminderRows } from "./reminders";

export type AgendaStatus = "completed" | "pending" | "snoozed" | "upcoming" | "not_yet" | "passed";
type Item = { kind: "custom" | "routine"; id?: number; type?: string; title: string; time: string; status: AgendaStatus };

const DAYS_AHEAD = 365; // Body → Month steps up to a year ahead
const DAY = 86_400_000;
const hm = (ms: number, timeZone: string) => {
  const m = localMinutes(ms, timeZone);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);

/** GET /api/agenda?date= */
export function dayAgenda(profileId: number, date: unknown) {
  if (!isRealDay(date)) return { status: 400 as const, error: "Choose a day.", field: "date" };
  const p = loadProfile(profileId);
  if (!p) return { status: 404 as const, error: "Account not found." };
  const t = now(p).getTime();
  const tz = p.timezone;
  const today = localDate(t, tz);
  if (daysBetween(today, date) > DAYS_AHEAD) return { status: 400 as const, error: "Choose a day within a year.", field: "date" };
  const from = new Date(localToUtc(date, 0, tz)).toISOString();
  const to = new Date(localToUtc(date, 24 * 60, tz)).toISOString();

  // Your one-time reminders set for this day.
  const custom: Item[] = customRows(profileId)
    .filter((c) => c.remind_at && localDate(Date.parse(c.remind_at), tz) === date)
    .map((c) => {
      const state = customState(c, t, tz);
      const status: AgendaStatus = state === "upcoming" ? "upcoming"
        : state === "due" ? (c.snooze_until && Date.parse(c.snooze_until) > t ? "snoozed" : "pending")
        : c.outcome === "done" ? "completed" : c.outcome === "not_yet" ? "not_yet" : "passed";
      return { kind: "custom", id: c.id, title: c.label, time: hm(Date.parse(c.remind_at!), tz), status };
    });

  // Routine reminder times answered Done that day (the care log Done saved, keyed to the time).
  const doneSlots = new Set(db.query<{ client_id: string }, [number, string]>(
    "SELECT client_id FROM logs WHERE profile_id = ? AND client_id LIKE ?",
  ).all(profileId, `rem-%-${date}-%`).map((l) => l.client_id));
  const isDone = (type: string, time: string) => doneSlots.has(`rem-${type}-${date}-${time.replace(":", "")}`);

  const routine: Item[] = [];
  const settings = reminderSettings(profileId);
  const answers = new Map(reminderRows(profileId).map((r) => [r.type, r]));
  for (const type of REMINDER_TYPES) {
    const s = settings[type];
    const item = (time: string, status: AgendaStatus): Item => ({ kind: "routine", type, title: REMINDER_TEXT[type], time, status });
    if (date < today) {
      for (const time of s.times) if (isDone(type, time)) routine.push(item(time, "completed"));
      continue;
    }
    if (!s.enabled) continue;
    if (date > today) {
      for (const time of s.times) routine.push(item(time, "upcoming"));
      continue;
    }
    // Today: the latest time that has passed is the one waiting; earlier ones are done or passed.
    const nowMin = localMinutes(t, tz);
    const passed = s.times.filter((x) => toMinutes(x) <= nowMin).sort();
    const current = passed.at(-1);
    const r = answers.get(type);
    for (const time of s.times) {
      if (toMinutes(time) > nowMin) { routine.push(item(time, "upcoming")); continue; }
      if (isDone(type, time)) { routine.push(item(time, "completed")); continue; }
      if (time !== current) { routine.push(item(time, "passed")); continue; }
      const start = localToUtc(date, toMinutes(time), tz);
      const answeredAt = r?.last_response_at ? Date.parse(r.last_response_at) : 0;
      const status: AgendaStatus = r?.snooze_until && Date.parse(r.snooze_until) > t ? "snoozed"
        : answeredAt >= start && r?.last_response === "not_yet" ? "not_yet"
        : answeredAt >= start ? "completed" // Done (check-in) or Chat: answered
        : "pending";
      routine.push(item(time, status));
    }
  }

  const reminders = [...custom, ...routine].sort((a, b) => a.time.localeCompare(b.time) || a.kind.localeCompare(b.kind));

  // Mood check-ins that day (none from BOBO's future: the demo clock can be behind real time).
  const checkins = db.query<{ mood: string; intensity: number; logged_at: string }, [number, string, string, string]>(
    "SELECT mood, intensity, logged_at FROM moods WHERE profile_id = ? AND logged_at >= ? AND logged_at < ? AND logged_at <= ? ORDER BY logged_at",
  ).all(profileId, from, to, new Date(t).toISOString()).map((m) => ({ time: hm(Date.parse(m.logged_at), tz), mood: m.mood, intensity: m.intensity }));

  // Saved memories of that day: the title only; the text stays on the memory's own page.
  const memories = db.query<{ id: number; title: string; mood: string | null }, [number, string]>(
    "SELECT id, title, mood FROM memories WHERE profile_id = ? AND memory_date = ? ORDER BY id",
  ).all(profileId, date);

  return { status: 200 as const, body: { date, today, reminders, checkins, memories } };
}
