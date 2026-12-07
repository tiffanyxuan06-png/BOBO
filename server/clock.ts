// Time for every engine (TRD §5.1, rule 8 in CLAUDE.md): one now(user), no cron.
// Times are milliseconds since the epoch inside the engines; ISO-8601 UTC text in the database.

type ClockProfile = { is_demo: number | boolean; clock_offset_ms: number };
// quiet_days (UI · C48): JSON list of weekdays 0 (Sun) – 6 (Sat) the quiet period STARTS on; missing = every day.
export type QuietProfile = { timezone: string; quiet_start: string; quiet_end: string; quiet_days?: string | null };

/** Real time, plus the fast-forward offset for demo profiles only. Real users always have offset 0. */
export function now(p: ClockProfile): Date {
  return new Date(Date.now() + (p.is_demo ? p.clock_offset_ms : 0));
}

const MINUTE = 60_000;
const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", {
      timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    });
    formatters.set(timeZone, f);
  }
  return f;
}

function localParts(ms: number, timeZone: string) {
  const parts = Object.fromEntries(formatter(timeZone).formatToParts(ms).map((p) => [p.type, p.value]));
  return { year: parts.year, month: parts.month, day: parts.day, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** True while the user's local clock is inside their quiet hours (e.g. 23:00–08:00). Equal start and end = none. */
export function inQuietHours(ms: number, p: QuietProfile): boolean {
  const start = toMinutes(p.quiet_start);
  const end = toMinutes(p.quiet_end);
  if (start === end) return false;
  const { year, month, day, minutes: m } = localParts(ms, p.timezone);
  const inside = start < end ? m >= start && m < end : m >= start || m < end;
  if (!inside || !p.quiet_days) return inside;
  const days = JSON.parse(p.quiet_days) as number[];
  if (days.length === 7) return true;
  // The morning part of an overnight period belongs to the evening it started on (yesterday).
  const startedYesterday = start > end && m < end;
  const weekday = (new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))).getUTCDay() + (startedYesterday ? 6 : 0)) % 7;
  return days.includes(weekday);
}

/** `ms` itself if it is outside quiet hours, otherwise the moment those quiet hours end. */
export function quietHoursOverAt(ms: number, p: QuietProfile): number {
  if (!inQuietHours(ms, p)) return ms;
  const minutesLeft = (toMinutes(p.quiet_end) - localParts(ms, p.timezone).minutes + 1440) % 1440;
  let t = Math.floor(ms / MINUTE) * MINUTE + minutesLeft * MINUTE;
  // Guard for daylight-saving zones, where local minutes can jump.
  for (let i = 0; i < 180 && inQuietHours(t, p); i++) t += MINUTE;
  return t;
}

/** First day of the user's local month, "YYYY-MM-01" (rest mode is once a calendar month). */
export function localMonth(ms: number, timeZone: string): string {
  const { year, month } = localParts(ms, timeZone);
  return `${year}-${month}-01`;
}

/** Minutes since local midnight (0–1439) in the user's time zone (reminder times are local "HH:MM"). */
export function localMinutes(ms: number, timeZone: string): number {
  return localParts(ms, timeZone).minutes;
}

/** The user's local calendar day, "YYYY-MM-DD" ("today" for quests, the daily prompt, once-a-day limits). */
export function localDate(ms: number, timeZone: string): string {
  const { year, month, day } = localParts(ms, timeZone);
  return `${year}-${month}-${day}`;
}

/** True if `timeZone` is a name the runtime knows (e.g. "Asia/Kuala_Lumpur"). */
export function isTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export const iso = (ms: number) => new Date(ms).toISOString();

/**
 * A real calendar day "YYYY-MM-DD". Date.parse alone is not enough: Bun rolls "2026-02-30" over to 2 Mar instead
 * of NaN, which crashed GET /api/body (6 Dec bug hunt). The day must come back unchanged.
 */
export function isRealDay(day: unknown): day is string {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const t = Date.parse(`${day}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === day;
}

// ---------- local time → UTC (works for any IANA zone, including ones with daylight saving) ----------

function offsetMs(t: number, timeZone: string): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(t)
      .map((x) => [x.type, x.value]),
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(t / 1000) * 1000;
}

/** UTC ms for local `date` ("YYYY-MM-DD") + `minutes` after local midnight, in `timeZone`. */
export function localToUtc(date: string, minutes: number, timeZone: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, 0, minutes);
  return guess - offsetMs(guess - offsetMs(guess, timeZone), timeZone);
}
