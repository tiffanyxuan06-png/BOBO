// "My 7-day report" wording, with no DOM so `bun test` can check it (PRD F05, F13; team decision 3 Dec 2026).
// Facts and counts only: "you tagged", "around then", never a cause and never blame (PRD D23).
import { dayTitle, minutesText, shiftDay, weekday, wordFor } from "./body_rules.js";
import { MOODS } from "./pet.js";

export const REPORT_TEXT = {
  happier: "😊 Happier times",
  harder: "🌧️ Harder times",
  together: "🔎 What showed up together",
  based: "📋 What this is based on",
  noHappier: "No happy or calm check-ins yet this week.",
  noHarder: "No harder check-ins this week.",
  nothing: "Nothing stood out this week. That's fine too.",
  // R1 (canvas Report board): headline card and the week strip.
  headlineLabel: "This week",
  weekTitle: "🗓️ Your week",
  legendHappier: "Happier",
  legendHarder: "Harder",
  legendNone: "No check-in",
  stripHint: "Tap a day to see its check-ins.",
  seeIt: "See it",
  more: (n) => `+ ${n} more`,
  stripCaption: "Check-ins each day this week",
  tableDay: "Day",
  noCheckin: "no check-in",
  today: "Today",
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
  if (!p) return [`Patterns show up after check-ins on ${basedOn.days_needed} different days. This week has ${basedOn.checkin_days} so far.`];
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

/**
 * R1 headline: the first branch that holds (tag, harder first → sleep → watch → counts → none). "Things that
 * showed up together" only: never a cause, a prescription or blame (PRD D23).
 */
export function headlineText(r) {
  const p = r.patterns;
  const tag = p?.tags.find((t) => t.group === "harder") ?? p?.tags[0];
  if (tag) {
    const group = groupWord(tag.group);
    return tag.count * 2 >= tag.total
      ? `Most of your ${group} check-ins had “${tag.tag}”.`
      : `“${tag.tag}” came up in ${tag.count} of ${tag.total} ${group} check-ins.`;
  }
  if (p?.sleep) {
    const diff = p.sleep.lighter.minutes - p.sleep.harder.minutes;
    return `You slept about ${minutesText(Math.abs(diff))} more on ${diff >= 0 ? "happier" : "harder"} days.`;
  }
  if (p?.watch) return `Your watch's stress score was busy or high around ${p.watch.harder.count} of ${p.watch.harder.total} harder check-ins.`;
  const total = r.lighter.length + r.harder.length;
  if (!total) return null;
  return `${count(total, "check-in")} this week: ${r.lighter.length} happier, ${r.harder.length} harder.`;
}

/** R2: the count under a "Most of your … had …" headline ("3 of 4 harder check-ins"); null otherwise. */
export function headlineSub(r) {
  const p = r.patterns;
  const tag = p?.tags.find((t) => t.group === "harder") ?? p?.tags[0];
  return tag && tag.count * 2 >= tag.total ? `${tag.count} of ${tag.total} ${groupWord(tag.group)} check-ins` : null;
}

/** R1 week strip: always 7 days from r.start to r.end; a day with no check-in is null, never 0. */
export function weekStrip(r) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = shiftDay(r.start, i);
    const lighter = r.lighter.filter((m) => m.date === date).length;
    const harder = r.harder.filter((m) => m.date === date).length;
    return lighter + harder ? { date, lighter, harder } : { date, lighter: null, harder: null };
  });
}

// R2 canvas ("Tue 1 Dec: 1 harder"): a zero part is left out.
export const stripDayText = (d) =>
  `${dayTitle(d.date)}: ${d.lighter == null ? REPORT_TEXT.noCheckin : [d.lighter && `${d.lighter} happier`, d.harder && `${d.harder} harder`].filter(Boolean).join(", ")}`;

/** R2 tapped day: one line per check-in that day, in time order ("23:40 · Stressed 4/5 · tagged exam"). */
export const dayMoments = (r, date) => [...r.lighter, ...r.harder].filter((m) => m.date === date).sort((a, b) => a.time.localeCompare(b.time));
export const dayMomentLines = (r, date) => dayMoments(r, date).map((m) =>
  [`${m.time} · ${MOODS.find((x) => x.id === m.mood)?.label ?? m.mood} ${m.intensity}/5`, m.tags.length ? `tagged ${m.tags.join(", ")}` : null].filter(Boolean).join(" · "));
export const momentId = (m) => `moment-${m.date}-${m.time.replace(":", "")}`;

export const stripLabel = (r) =>
  `${dayTitle(r.start)} to ${dayTitle(r.end)}: ${r.lighter.length} happier and ${r.harder.length} harder check-ins.`;

export const dayLetter = (day) => weekday(day).slice(0, 1);
