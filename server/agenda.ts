// Body → Month: the agenda of one day (GET /api/agenda?date=YYYY-MM-DD). Own rows only.
// Shows what was planned or noted that day: your one-time reminders, mood check-ins and saved memories.
// Never care logs, and never BOBO's built-in everyday reminders (meal, water, rest, walk, wind-down, check-in):
// they read as daily health tracking and stay in Home and Settings (team, 7 Dec 2026).
// Read only, from the existing tables; times are the user's local "HH:MM"; every comparison uses now(user).
import { db } from "./db";
import { isRealDay, localDate, localMinutes, localToUtc, now } from "./clock";
import { customRows, customState, loadProfile } from "./reminders";

export type AgendaStatus = "completed" | "pending" | "snoozed" | "upcoming" | "not_yet" | "passed";
type Item = { kind: "custom"; id: number; title: string; time: string; status: AgendaStatus };

const DAYS_AHEAD = 365; // Body → Month steps up to a year ahead
const DAY = 86_400_000;
const hm = (ms: number, timeZone: string) => {
  const m = localMinutes(ms, timeZone);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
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

  const reminders = custom.sort((a, b) => a.time.localeCompare(b.time));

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
