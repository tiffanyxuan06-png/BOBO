// Body → Month calendar and the selected day's agenda; Home's week strip links here (7 Dec 2026).
// Pure rules (no DOM): which 30-day window holds a date, how far ‹ › may step, the link and its query, status words.
import { config } from "./config.js";
import { shiftDay } from "./body_rules.js";

const SPAN = 30; // Body → Month shows 30 days (server/uiux.ts bodyRange)
const AHEAD = 365; // up to a year ahead (the server's agenda allows the same)
const DAY = 86_400_000;
const daysFrom = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);
const isDay = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;

/** The last day of the 30-day window that holds `date`, in the same steps from today as ‹ ›. */
export function windowEnd(date, today) {
  const k = Math.ceil(daysFrom(today, date) / SPAN);
  return shiftDay(today, k * SPAN);
}

/** May ‹ (-1) or › (+1) step from the window ending `end`? 90 days back (config), up to a year ahead. */
export function canStep(end, today, dir) {
  const next = shiftDay(end, dir * SPAN);
  return dir < 0 ? next >= shiftDay(today, -config.bodyRangeBackDays) : next <= shiftDay(today, AHEAD);
}

/** Home's week strip: a day opens Body → Month with it selected. */
export const monthLink = (date) => `/body?range=month&date=${date}`;

/** Body's own query: ?range=month&date=YYYY-MM-DD (a bad value is ignored). */
export function bodyQuery(search) {
  const q = new URLSearchParams(search);
  const range = config.bodyRanges.includes(q.get("range")) ? q.get("range") : "day";
  const date = range === "month" && isDay(q.get("date")) ? q.get("date") : null;
  return { range, date };
}

/** The server's agenda statuses in words. Kind, never blaming (PRD D23): "Passed", never "Missed". */
export const AGENDA_STATUS = {
  completed: "Completed", pending: "Pending", snoozed: "Snoozed", upcoming: "Upcoming", not_yet: "Not yet", passed: "Passed",
};
