// Body tab data and the 1-tap stress check (prompt 4-B; PRD F13; TRD §5.6; App Flow S16, S17, Journey 5).
//
// Wording rule: "your watch's stress score is high", never "you are stressed". High stress alone never starts
// safety mode. Missing watch data is a gap (null), never 0 (PRD F01).
import { db, writeTx } from "./db";
import { inQuietHours, iso, localDate, localMinutes, now } from "./clock";
import { createMood } from "./care";
import { watchDay } from "./watch_sync";

const MIN = 60_000;
const HIGH = 75; // "above 75"
const SUSTAINED_MS = 30 * MIN;
const STEPS_WINDOW_MS = 20 * MIN;
const STEPS_SPIKE = 1000; // ≥ 1000 steps in one 15-min reading (team decision, 30 Nov)
const FRESH_READING_MS = 15 * MIN;
const MAX_CHECKS = 3;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export type Profile = {
  id: number; is_demo: number; clock_offset_ms: number; timezone: string; quiet_start: string; quiet_end: string; memory_mode: string;
  stress_checks_on: string | null; stress_checks_count: number;
};
export const loadProfile = (id: number) =>
  db.query<Profile, [number]>(
    "SELECT id, is_demo, clock_offset_ms, timezone, quiet_start, quiet_end, memory_mode, stress_checks_on, stress_checks_count FROM profiles WHERE id = ?",
  ).get(id);

// 5 bands (UI · C52, settles U1): 0–20 relaxed (emote 16), 21–40 calm (18), 41–60 steady (09), 61–80 busy (28),
// 81–100 high (27). The 1-tap check still uses its own "above 75" rule (TRD §5.6).
export type StressLevel = "none" | "relaxed" | "calm" | "steady" | "busy" | "high";
export function stressLevel(score: number | null): StressLevel {
  if (score == null) return "none";
  return score <= 20 ? "relaxed" : score <= 40 ? "calm" : score <= 60 ? "steady" : score <= 80 ? "busy" : "high";
}

const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

type Signal = { measured_at: string; stress: number | null; hrv: number | null; sleep_block: number | null; steps: number | null; workout: number | null; source: string };

// Readings whose LOCAL date is `day` (a local day can start up to 14 h before or after UTC midnight).
function signalsOn(profileId: number, day: string, timeZone: string): Signal[] {
  const mid = Date.parse(`${day}T12:00:00Z`);
  return db.query<Signal, [number, string, string]>(
    `SELECT measured_at, stress, hrv, sleep_block, steps, workout, source FROM body_signals
      WHERE profile_id = ? AND measured_at >= ? AND measured_at < ? ORDER BY measured_at`,
  ).all(profileId, iso(mid - 36 * 3600_000), iso(mid + 36 * 3600_000))
    .filter((s) => localDate(Date.parse(s.measured_at), timeZone) === day);
}

export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** One local day up to `t`: the watch readings and the user's own check-ins. Shared by Body and the report. */
export function dayView(p: Profile, day: string, t: number) {
  const signals = signalsOn(p.id, day, p.timezone).filter((s) => Date.parse(s.measured_at) <= t); // nothing from the future
  const bars = Array.from({ length: 96 }, (_, i) => ({
    time: hhmm(i * 15), stress: null as number | null, level: "none" as string, sleep: false, steps: null as number | null, mood: null as string | null,
  }));
  for (const s of signals) {
    const bar = bars[Math.floor(localMinutes(Date.parse(s.measured_at), p.timezone) / 15)]!;
    if (s.stress != null) { bar.stress = s.stress; bar.level = stressLevel(s.stress); } // the latest reading in the 15 min wins
    if (s.sleep_block) bar.sleep = true;
    if (s.steps != null) bar.steps = (bar.steps ?? 0) + s.steps;
  }

  // Sleep shading: runs of sleep blocks, as local "from"–"to".
  const sleep: { from: string; to: string }[] = [];
  bars.forEach((b, i) => {
    if (!b.sleep) return;
    const last = sleep.at(-1);
    if (last && last.to === b.time) last.to = hhmm((i + 1) * 15);
    else sleep.push({ from: b.time, to: hhmm((i + 1) * 15) });
  });

  // Mood dots on top of the bars (the user's own check-ins that day).
  const mid = Date.parse(`${day}T12:00:00Z`);
  const moods = db.query<{ mood: string; intensity: number; logged_at: string }, [number, string, string, string]>(
    "SELECT mood, intensity, logged_at FROM moods WHERE profile_id = ? AND logged_at >= ? AND logged_at < ? AND logged_at <= ? ORDER BY logged_at",
  ).all(p.id, iso(mid - 36 * 3600_000), iso(mid + 36 * 3600_000), iso(t))
    .filter((m) => localDate(Date.parse(m.logged_at), p.timezone) === day)
    .map((m) => {
      const minutes = localMinutes(Date.parse(m.logged_at), p.timezone);
      const bar = Math.floor(minutes / 15);
      bars[bar]!.mood = m.mood;
      return { time: hhmm(minutes), mood: m.mood, intensity: m.intensity, bar };
    });

  const hrvValues = signals.filter((s) => s.hrv != null).map((s) => s.hrv!); // the day's average; none = a gap
  const hrv = hrvValues.length ? Math.round(hrvValues.reduce((a, b) => a + b, 0) / hrvValues.length) : null;

  const withStress = bars.filter((b) => b.stress != null);
  const byStress = [...withStress].sort((a, b) => a.stress! - b.stress!);
  const stepBars = bars.filter((b) => b.steps != null);
  const sleepMinutes = bars.filter((b) => b.sleep).length * 15;
  const workouts = signals.filter((s) => s.workout != null);
  const summary = {
    sleep_minutes: sleepMinutes || null, // no sleep block is no reading, not "0 min"
    steps: stepBars.length ? stepBars.reduce((a, b) => a + b.steps!, 0) : null,
    workout_minutes: workouts.length ? new Set(workouts.filter((s) => s.workout).map((s) => Math.floor(Date.parse(s.measured_at) / (15 * MIN)))).size * 15 : null,
    calmest: byStress[0] ? { time: byStress[0].time, stress: byStress[0].stress } : null,
    busiest: byStress.at(-1) ? { time: byStress.at(-1)!.time, stress: byStress.at(-1)!.stress } : null,
    readings: withStress.length,
    active_kcal: null as number | null, // only a real watch has it; BOBO's own estimate lives in the front end
  };
  // Real Apple Watch day totals (Shortcut sync, 5 Dec) win over the 15-min readings for the same day.
  const real = watchDay(p.id, day);
  if (real) {
    summary.sleep_minutes = real.sleep_minutes ?? summary.sleep_minutes;
    summary.steps = real.steps ?? summary.steps;
    summary.workout_minutes = real.exercise_minutes ?? summary.workout_minutes;
    summary.active_kcal = real.active_kcal;
  }
  const sources = new Set(signals.map((s) => s.source));
  if (real) sources.add("apple_watch");

  return { signals, bars, sleep, moods, hrv, summary, sources: [...sources].sort() };
}

/** GET /api/body?date= (TRD §10): one day, plus its week. Own data only. */
export function bodyDay(profileId: number, date: string | null) {
  const p = loadProfile(profileId);
  if (!p) return { status: 404 as const };
  const t = now(p).getTime();
  const today = localDate(t, p.timezone);
  const day = date ?? today;
  if (!DATE_RE.test(day) || Number.isNaN(Date.parse(`${day}T00:00:00Z`))) return { status: 400 as const };

  // Any day of the current week shows that same week; another day shows the 7 days ending there.
  const last = day <= today && day >= addDays(today, -6) ? today : day;
  const days = Array.from({ length: 7 }, (_, i) => addDays(last, i - 6)).map((d) => ({ date: d, ...dayView(p, d, t) }));
  const { bars, sleep, moods, summary, sources } = days.find((d) => d.date === day)!;
  return {
    status: 200 as const,
    body: {
      date: day,
      today,
      latest: days.findLast((d) => d.signals.length > 0)?.date ?? null, // the newest day with watch readings
      has_data: days.some((d) => d.signals.length > 0),
      sources, bars, sleep, moods, summary,
      hrv: days.map(({ date, hrv }) => ({ date, hrv })),
      week_sources: [...new Set(days.flatMap((d) => d.sources))].sort(),
      week: days.map((d) => ({
        date: d.date, hrv: d.hrv, sleep_minutes: d.summary.sleep_minutes,
        mood: d.moods.at(-1)?.mood ?? null, intensity: d.moods.at(-1)?.intensity ?? null, // the day's last check-in
      })),
    },
  };
}

// ---------- the 1-tap stress check ----------

/** The last check's time (a full ISO time in stress_checks_on; its local date is "the day"). */
function lastCheck(p: Profile): { at: number | null; countToday: number; today: string; t: number } {
  const t = now(p).getTime();
  const today = localDate(t, p.timezone);
  const at = p.stress_checks_on ? Date.parse(p.stress_checks_on.length === 10 ? `${p.stress_checks_on}T00:00:00Z` : p.stress_checks_on) : null;
  const sameDay = at != null && localDate(at, p.timezone) === today;
  return { at, countToday: sameDay ? p.stress_checks_count : 0, today, t };
}

/**
 * Due (TRD §5.6): every reading in the last 30 min above 75 (and newer than the last check, so a fresh 30 min
 * is needed after each answer), the latest reading ≤ 15 min old, no steps spike in the last 20 min, fewer than
 * 3 checks today, not asleep (no sleep block in the last 15 min) and not in quiet hours.
 */
export function stressCheckDue(profileId: number): boolean {
  const p = loadProfile(profileId);
  if (!p) return false;
  const { at, countToday, t } = lastCheck(p);
  if (countToday >= MAX_CHECKS || inQuietHours(t, p)) return false;

  const recent = db.query<Signal, [number, string, string]>(
    `SELECT measured_at, stress, hrv, sleep_block, steps, workout, source FROM body_signals
      WHERE profile_id = ? AND measured_at > ? AND measured_at <= ? ORDER BY measured_at`,
  ).all(profileId, iso(t - SUSTAINED_MS - 15 * MIN), iso(t));

  if (recent.some((s) => s.sleep_block && Date.parse(s.measured_at) > t - FRESH_READING_MS)) return false; // asleep
  if (recent.some((s) => (s.steps ?? 0) >= STEPS_SPIKE && Date.parse(s.measured_at) > t - STEPS_WINDOW_MS)) return false; // moving

  const stress = recent.filter((s) => s.stress != null && (at == null || Date.parse(s.measured_at) > at));
  const latest = stress.at(-1);
  if (!latest || Date.parse(latest.measured_at) < t - FRESH_READING_MS) return false;
  const end = Date.parse(latest.measured_at);
  const window = stress.filter((s) => Date.parse(s.measured_at) >= end - SUSTAINED_MS);
  const covers = Date.parse(window[0]!.measured_at) <= end - SUSTAINED_MS; // 30 minutes of readings, not just one
  return covers && window.every((s) => s.stress! > HIGH);
}

export const STRESS_ANSWERS = ["calm", "busy", "stressed", "not_now"] as const;
export type StressAnswer = (typeof STRESS_ANSWERS)[number];

/**
 * POST /api/stress-check (S17). Every answer counts toward 3 a day (Not now too). calm / stressed are saved as
 * the user's own mood at intensity 3, which always wins; "stressed" offers the hard-day nudge but, at 3, never
 * starts the shield (TRD §5.2). "busy" saves no mood (team decision, 30 Nov: there is no "busy" mood).
 */
export function answerStressCheck(profileId: number, answer: StressAnswer) {
  const counted = writeTx(() => {
    const p = loadProfile(profileId);
    if (!p) return false;
    const { countToday, t } = lastCheck(p);
    db.query("UPDATE profiles SET stress_checks_on = ?, stress_checks_count = ?, updated_at = ? WHERE id = ?")
      .run(iso(t), Math.min(MAX_CHECKS, countToday + 1), new Date().toISOString(), profileId);
    return true;
  });
  if (!counted) return null;
  if (answer !== "calm" && answer !== "stressed") return { answer, offerHardDayNudge: false };
  const r = createMood(profileId, { mood: answer, intensity: 3, note: null, tags: ["stress_check"] });
  return { answer, offerHardDayNudge: answer === "stressed", hp_given: r?.hp_given ?? 0, pet: r?.pet ?? null };
}
