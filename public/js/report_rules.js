// "My 7-day report" wording, with no DOM so `bun test` can check it (PRD F05, F13; team decision 3 Dec 2026).
// Facts and counts only: "you tagged", "around then", never a cause and never blame (PRD D23).
import { minutesText, wordFor } from "./body_rules.js";

export const REPORT_TEXT = {
  happier: "😊 Happier times",
  harder: "🌧️ Harder times",
  together: "🔎 What showed up together",
  based: "📋 What this is based on",
  noHappier: "No happy or calm check-ins this week.",
  noHarder: "No tired, stressed, sad or angry check-ins this week.",
  nothing: "Nothing stood out this week.",
  notCause: "Things that show up together are not always the reason. You know your week best.",
  privacy: "Made from your own check-ins, logs, saved memories and watch. Your chats are not read. Only you can see this. It is not a medical report.",
  empty: "No check-ins this week yet. Tell BOBO how you feel, and your report starts there.",
  checkIn: "How do I feel today?",
  loading: "Making your report…",
  error: "Couldn't make your report.",
};

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const LOG_WORDS = {
  meal: ["meal"], water: ["water", "waters"], exercise: ["exercise", "exercises"],
  sleep: ["sleep log"], rest: ["rest"], study_break: ["study break"],
};

/** The lines under one check-in. Missing data is left out, never shown as 0. */
export function momentLines(m) {
  const day = [
    m.day.sleep_minutes == null ? null : `${minutesText(m.day.sleep_minutes)} sleep`,
    m.day.steps == null ? null : `${m.day.steps.toLocaleString("en-US")} steps`,
    m.day.workout_minutes ? `${minutesText(m.day.workout_minutes)} workout` : null,
    ...Object.entries(m.day.logs).map(([type, n]) => count(n, ...(LOG_WORDS[type] ?? [type]))),
  ].filter(Boolean);
  return [
    m.tags.length ? `You tagged: ${m.tags.join(", ")}` : null,
    m.note ? `You wrote: “${m.note}”` : null,
    day.length ? `That day: ${day.join(" · ")}` : null,
    m.near ? `Your watch's stress score around then: ${wordFor(m.near.level)} (${m.near.stress})` : null,
    ...m.memories.map((title) => `Saved memory: ${title}`),
  ].filter(Boolean);
}

const groupWord = (group) => (group === "lighter" ? "happier" : "harder");
const daysText = (d) => count(d, "day");

export function patternLines(p, basedOn) {
  if (!p) return [`Not enough data yet. Patterns need check-ins on ${basedOn.days_needed} different days; this week has ${basedOn.checkin_days}.`];
  const lines = p.tags.map((t) => `You tagged “${t.tag}” in ${t.count} of ${t.total} ${groupWord(t.group)} check-ins.`);
  if (p.sleep) {
    const { lighter, harder } = p.sleep;
    lines.push(`Average sleep: ${minutesText(lighter.minutes)} on happier days (${daysText(lighter.days)}), ${minutesText(harder.minutes)} on harder days (${daysText(harder.days)}).`);
  }
  if (p.watch) lines.push(`Your watch's stress score was busy or high around ${p.watch.harder.count} of ${p.watch.harder.total} harder check-ins.`);
  return lines.length ? lines : [REPORT_TEXT.nothing];
}

export const basedOnText = (b) =>
  [count(b.checkins, "check-in"), count(b.watch_days, "watch day"), count(b.logs, "log"), count(b.memories, "saved memory", "saved memories")].join(" · ");
