// S16 Body and S17 stress check rules, with no DOM so `bun test` can check them (prompt 4-B).
// PRD F13; TRD §5.6; App Flow S16, S17, §4 states. Wording: "your watch's stress score", never "you are stressed".
import { MOODS, STRESS_LOOKS, stressLevel } from "./pet.js";

export const BODY_TEXT = {
  empty: "No watch data. Load demo week or import a file.", // App Flow §4, S16 row
  error: "Couldn't load your Body data.",
  loading: "Loading your Body data…",
  hrvNote: "Long-term trends matter more than single readings.", // PRD F13
  timeline: "Today's watch stress score, every 15 minutes",
};

export const STRESS_CHECK = {
  title: "BOBO noticed a busy body signal. How do you feel?", // PRD F13
  chips: [
    { answer: "calm", label: "Calm" },
    { answer: "busy", label: "Busy" },
    { answer: "stressed", label: "Stressed" },
  ],
  breathe: "Breathe with BOBO",
  notNow: "Not now",
  saved: "Saved. Thank you for telling BOBO.",
};

export const wordFor = (level) => STRESS_LOOKS[level]?.word ?? "No data";
export const DAYS_BACK = 6; // today and the 6 days before (PRD C10)
export const shiftDay = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const dayFormat = (options) => {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options });
  return (day) => f.format(new Date(`${day}T00:00:00Z`)).replace(",", "");
};
export const weekday = dayFormat({ weekday: "short" });
const longDay = dayFormat({ weekday: "short", day: "numeric", month: "short" });
export const dayTitle = (day, today) => `${day === today ? "Today, " : ""}${longDay(day)}`;

export const moodLabel = (id) => MOODS.find((m) => m.id === id)?.label ?? id;

/** The detail line for one 15-minute bar (App Flow S16 "Tap a bar"). */
export function barDetail(b) {
  if (b.stress == null) return `${b.time} · No reading (a gap, not zero)`;
  const parts = [`${b.time} · Your watch's stress score: ${wordFor(b.level ?? stressLevel(b.stress))} (${b.stress})`];
  if (b.sleep) parts.push("Sleeping");
  if (b.mood) parts.push(`Mood: ${moodLabel(b.mood)}`);
  return parts.join(" · ");
}

/** Which bar the detail starts on: the latest one with a reading. */
export function latestBar(bars) {
  for (let i = bars.length - 1; i >= 0; i--) if (bars[i].stress != null) return i;
  return 0;
}

/**
 * The 7-day HRV trend as a stepped line in a width × height box (PRD F13). A day without a reading is a gap:
 * the line stops there, and that day is never drawn as 0.
 */
export function hrvChart(days, { width, height, pad }) {
  const values = days.map((d) => d.hrv).filter((v) => v != null);
  const gaps = days.length - values.length;
  if (!values.length) return { points: days.map(() => null), segments: [], min: null, max: null, label: "No HRV readings this week." };
  const min = Math.min(...values);
  const max = Math.max(...values);
  const x = (i) => pad + (i * (width - 2 * pad)) / Math.max(1, days.length - 1);
  const y = (v) => (max === min ? height / 2 : pad + ((max - v) / (max - min)) * (height - 2 * pad));
  const points = days.map((d, i) => (d.hrv == null ? null : [x(i), y(d.hrv)]));
  const segments = [];
  let run = [];
  points.forEach((p, i) => {
    if (!p) {
      if (run.length > 1) segments.push(run);
      run = [];
      return;
    }
    if (run.length) {
      const prev = points[i - 1];
      run.push([p[0], prev[1]]); // flat first: a step, not a slope
    }
    run.push(p);
  });
  if (run.length > 1) segments.push(run);
  const gapText = gaps === 0 ? "" : gaps === 1 ? " 1 day has no reading." : ` ${gaps} days have no reading.`;
  return { points, segments, min, max, label: `HRV over 7 days: ${min} to ${max} ms.${gapText}` };
}

export const minutesText = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`);

/** The summary card: sleep, steps, calmest and busiest time (PRD F13). */
export function summaryLines(s) {
  const nd = "No data";
  return [
    ["Sleep", s.sleep_minutes == null ? nd : minutesText(s.sleep_minutes)],
    ["Steps", s.steps == null ? nd : s.steps.toLocaleString("en-US")],
    ["Workout", s.workout_minutes == null ? nd : minutesText(s.workout_minutes)],
    ["Calmest", s.calmest ? `${s.calmest.time} · ${wordFor(stressLevel(s.calmest.stress))}` : nd],
    ["Busiest", s.busiest ? `${s.busiest.time} · ${wordFor(stressLevel(s.busiest.stress))}` : nd],
  ];
}

// Breathe with BOBO: 1 minute, in 4 s and out 6 s (App Flow S17).
export const BREATHE = { seconds: 60, inhale: 4, exhale: 6 };

export function breathePhase(elapsedSeconds) {
  if (elapsedSeconds >= BREATHE.seconds) return { phase: "Done", left: 0 };
  const inCycle = elapsedSeconds % (BREATHE.inhale + BREATHE.exhale);
  return { phase: inCycle < BREATHE.inhale ? "Breathe in" : "Breathe out", left: BREATHE.seconds - Math.floor(elapsedSeconds) };
}
