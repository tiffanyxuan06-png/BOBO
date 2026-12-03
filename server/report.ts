// GET /api/report: "My 7-day report" (PRD F05, F13; team decision 3 Dec 2026, pending review).
//
// Rules only, no AI: what the user tagged or wrote at a check-in, next to that day's own data. It shows what
// happened together and never says why. Chat messages are never read. Missing data stays missing, never 0.
import { db } from "./db";
import { localDate, now } from "./clock";
import { addDays, dayView, loadProfile } from "./body";
import { safetyNetHit } from "./safety_net";

const DAYS_NEEDED = 5; // PRD F05: needs 5+ days
const NEAR_BARS = 4; // an hour each side of a check-in
const SLEEP_GAP = 30; // minutes; a smaller difference says nothing
const LIGHTER = new Set(["happy", "calm"]);
const APP_TAGS = new Set(["stress_check"]); // written by the app, not by the user

type MoodRow = { mood: string; intensity: number; note: string | null; tags: string; logged_at: string };
type Moment = {
  date: string; time: string; mood: string; intensity: number; note: string | null; tags: string[];
  near: { level: string; stress: number } | null;
  day: { sleep_minutes: number | null; steps: number | null; workout_minutes: number | null; logs: Record<string, number> };
  memories: string[];
};

const mean = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);

/** The tag used most in a group, when it came up at least twice. */
function topTag(group: "lighter" | "harder", moments: Moment[]) {
  const counts = new Map<string, number>();
  for (const m of moments) for (const t of new Set(m.tags.map((x) => x.toLowerCase()))) counts.set(t, (counts.get(t) ?? 0) + 1);
  const best = [...counts].sort((a, b) => b[1] - a[1])[0];
  return best && best[1] >= 2 ? [{ group, tag: best[0], count: best[1], total: moments.length }] : [];
}

function findPatterns(lighter: Moment[], harder: Moment[], today: string) {
  // Sleep: only finished days that were all lighter or all harder, 2 or more of each.
  const hardDays = new Set(harder.map((m) => m.date));
  const lightDays = new Set(lighter.map((m) => m.date));
  const sleepOf = (moments: Moment[], not: Set<string>) =>
    [...new Map(moments.filter((m) => m.date !== today && !not.has(m.date) && m.day.sleep_minutes != null).map((m) => [m.date, m.day.sleep_minutes!])).values()];
  const a = sleepOf(lighter, hardDays);
  const b = sleepOf(harder, lightDays);
  const sleep = a.length >= 2 && b.length >= 2 && Math.abs(mean(a) - mean(b)) >= SLEEP_GAP
    ? { lighter: { minutes: mean(a), days: a.length }, harder: { minutes: mean(b), days: b.length } }
    : null;
  const near = harder.filter((m) => m.near);
  const watch = near.length
    ? { harder: { count: near.filter((m) => m.near!.level === "busy" || m.near!.level === "high").length, total: near.length } }
    : null;
  return { tags: [...topTag("lighter", lighter), ...topTag("harder", harder)], sleep, watch };
}

export function buildReport(profileId: number) {
  const p = loadProfile(profileId);
  if (!p) return null;
  const t = now(p).getTime();
  const end = localDate(t, p.timezone);
  const days = Array.from({ length: 7 }, (_, i) => addDays(end, i - 6));
  const start = days[0]!;
  const views = new Map(days.map((d) => [d, dayView(p, d, t)]));

  // Wide UTC bounds, then the exact local-day filter (works for any time zone).
  const from = new Date(Date.parse(`${start}T00:00:00Z`) - 14 * 3600_000).toISOString();
  const until = new Date(t).toISOString();
  const inWeek = (at: string) => views.has(localDate(Date.parse(at), p.timezone));

  const moods = db.query<MoodRow, [number, string, string]>(
    "SELECT mood, intensity, note, tags, logged_at FROM moods WHERE profile_id = ? AND source = 'user' AND logged_at >= ? AND logged_at <= ? ORDER BY logged_at",
  ).all(profileId, from, until).filter((m) => inWeek(m.logged_at));
  const logs = db.query<{ type: string; source: string; logged_at: string }, [number, string, string]>(
    "SELECT type, source, logged_at FROM logs WHERE profile_id = ? AND logged_at >= ? AND logged_at <= ? ORDER BY logged_at",
  ).all(profileId, from, until).filter((l) => inWeek(l.logged_at));
  // Memory off: saved memories are not used (PRD F08).
  const memories = p.memory_mode === "off" ? [] : db.query<{ title: string; memory_date: string }, [number, string, string]>(
    "SELECT title, memory_date FROM memories WHERE profile_id = ? AND memory_date >= ? AND memory_date <= ? ORDER BY id",
  ).all(profileId, start, end);

  const time = new Intl.DateTimeFormat("en-GB", { timeZone: p.timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const moments = moods.map((m): Moment => {
    const ms = Date.parse(m.logged_at);
    const date = localDate(ms, p.timezone);
    const hhmm = time.format(ms);
    const { bars, summary } = views.get(date)!;
    const i = Number(hhmm.slice(0, 2)) * 4 + Math.floor(Number(hhmm.slice(3)) / 15);
    const near = bars.slice(Math.max(0, i - NEAR_BARS), i + NEAR_BARS + 1).filter((b) => b.stress != null)
      .sort((x, y) => y.stress! - x.stress!)[0];
    const counts: Record<string, number> = {};
    for (const l of logs) if (localDate(Date.parse(l.logged_at), p.timezone) === date) counts[l.type] = (counts[l.type] ?? 0) + 1;
    return {
      date, time: hhmm, mood: m.mood, intensity: m.intensity,
      // Crisis words are never repeated back on a page; Need help stays in the top bar.
      note: m.note && !safetyNetHit(m.note) ? m.note : null,
      tags: (JSON.parse(m.tags) as string[]).filter((x) => !APP_TAGS.has(x) && !safetyNetHit(x)),
      near: near ? { level: near.level, stress: near.stress! } : null,
      day: { sleep_minutes: summary.sleep_minutes, steps: summary.steps, workout_minutes: summary.workout_minutes, logs: counts },
      memories: memories.filter((x) => x.memory_date === date && !safetyNetHit(x.title)).map((x) => x.title),
    };
  });

  const lighter = moments.filter((m) => LIGHTER.has(m.mood));
  const harder = moments.filter((m) => !LIGHTER.has(m.mood));
  const checkinDays = new Set(moments.map((m) => m.date)).size;
  return {
    start, end, lighter, harder,
    patterns: checkinDays >= DAYS_NEEDED ? findPatterns(lighter, harder, end) : null,
    based_on: {
      checkins: moments.length, checkin_days: checkinDays, days_needed: DAYS_NEEDED,
      watch_days: [...views.values()].filter((v) => v.signals.length > 0).length,
      logs: logs.length, memories: memories.length,
    },
    sources: [...new Set([...[...views.values()].flatMap((v) => v.sources), ...logs.map((l) => l.source), ...(moments.length ? ["manual"] : [])])].sort(),
  };
}
