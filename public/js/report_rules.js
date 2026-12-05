// "My 7-day report" wording, with no DOM so `bun test` can check it (PRD F05, F13; team decision 3 Dec 2026).
// Facts and counts, plus (5 Dec, Tiffany) "why you might have felt this way": always "may be part of why", with the
// count behind it, never a certain cause and never blame (PRD D23).
import { dayTitle, minutesText, shiftDay, weekday, wordFor } from "./body_rules.js";
import { MOODS } from "./pet.js";

export const REPORT_TEXT = {
  happier: "😊 Happier times",
  harder: "🌧️ Harder times",
  together: "🔎 What showed up together",
  why: "🔎 Why this week felt this way",
  tryTitle: "🌱 Next week you could try",
  noWhy: "BOBO didn't spot a clear reason this week. Feelings don't always need one 💛",
  noTry: "Keep telling BOBO how you feel. Ideas will come once a pattern shows up.",
  needDays: (need, have) => `BOBO needs check-ins on ${need} different days to spot why. You're at ${have} so far. Keep going!`,
  youWrote: (note) => `You wrote: “${note}”`,
  moodMixLabel: "Moods you chose this week",
  based: "📋 What this is based on",
  noHappier: "No happy or calm check-ins yet this week.",
  noHarder: "No harder check-ins this week.",
  nothing: "Nothing stood out this week. That's fine too.",
  // R1 (canvas Report board): headline card and the week strip.
  headlineLabel: "This week",
  yourWeek: "Your week",
  weekTitle: "🗓️ Your week",
  legendHappier: "Happier",
  legendHarder: "Harder",
  stripHint: "Tap a day to see its check-ins.",
  seeIt: "See it",
  more: (n) => `+ ${n} more`,
  stripCaption: "Check-ins each day this week",
  tableDay: "Day",
  noCheckin: "no check-in",
  today: "Today",
  notCause: "These are patterns BOBO noticed, not sure answers. You know yourself best.",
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

// 5 Dec (Tiffany: "as a user, would you like this?"): BOBO talks to you, warm and short. Plain words ("good
// moments", "hard moments", "a short night"), the count in brackets, and always "might / seems", never "because".
// Hybrid (5 Dec, after looking at How We Feel / Bearable / Apple Health): each reason is a short paragraph —
// what BOBO saw (with the count) → the same thing in the other mood (with vs without) → what it might mean.
const REASON = {
  harder: {
    tag: [(r) => `“${r.tag}” came up in ${r.count} of ${r.total} of your hard moments.`, "It might be weighing on you more than you think."],
    short_sleep: [(r) => `${r.count} of ${r.total} of your hard moments came after a short night, under 6 hours.`, "Being tired makes small things feel heavier, so sleep might be part of it."],
    stress: [(r) => `Your watch read busy or high around ${r.count} of ${r.total} of your hard moments.`, "Your body seemed tense too, and that can pull your mood down."],
    moved_little: [(r) => `On ${r.count} of ${r.total} of your hard days you barely moved.`, "Staying still can let a low mood settle in."],
  },
  lighter: {
    tag: [(r) => `“${r.tag}” came up in ${r.count} of ${r.total} of your good moments.`, "It seems to lift you up."],
    good_sleep: [(r) => `${r.count} of ${r.total} of your good moments followed a full night, 7 hours or more.`, "Rest seems to help you feel like yourself."],
    moved: [(r) => `You walked or worked out on ${r.count} of ${r.total} of your good days.`, "Moving seems to help your mood."],
  },
};
const contrast = (r) => !r.other ? null
  : r.group === "harder" ? `On your good days, that was ${r.other.count} of ${r.other.total}.` : `On your hard days, it was ${r.other.count} of ${r.other.total}.`;
const paragraph = (r) => {
  const [seen, meaning] = REASON[r.group][r.kind];
  return [seen(r), contrast(r), meaning].filter(Boolean).join(" ");
};
// The short phrase the summary uses for the strongest reason.
const PHRASE = {
  harder: { tag: (r) => `“${r.tag}”`, short_sleep: () => "short nights", stress: () => "a tense body", moved_little: () => "not moving much" },
  lighter: { tag: (r) => `“${r.tag}”`, good_sleep: () => "good sleep", moved: () => "moving" },
};
const TRY = {
  harder: {
    tag: (r) => `Before “${r.tag}” builds up, plan a small break just for you.`,
    short_sleep: () => "Try going to bed a little earlier before busy days.",
    stress: () => "When your watch says busy, pause for 1 minute and breathe with BOBO.",
    moved_little: () => "On low days, a 10-minute walk outside can help.",
  },
  lighter: {
    tag: (r) => `Make a little more time for “${r.tag}”.`,
    good_sleep: () => "Keep protecting your 7-hour nights.",
    moved: () => "Keep moving on the days you can.",
  },
};

/** "Why this week felt this way": [{ text, note }] — harder reasons first, then what seemed to help; note = your own words. */
export function reasonLines(r) {
  if (!r.patterns) return [{ text: REPORT_TEXT.needDays(r.based_on.days_needed, r.based_on.checkin_days), note: null }];
  const used = new Set(); // one quote is shown once, under the first reason it backs
  const items = (r.patterns.reasons ?? []).filter((x) => REASON[x.group]?.[x.kind]).map((x) => {
    const note = x.note && !used.has(x.note) ? x.note : null;
    if (note) used.add(note);
    return { text: paragraph(x), note };
  });
  return items.length ? items : [{ text: forRange(r, REPORT_TEXT.noWhy), note: null }];
}

/** "Next week you could try": up to 3, one per reason, harder ones first. */
export function tryLines(r) {
  const lines = (r.patterns?.reasons ?? []).map((x) => TRY[x.group][x.kind]?.(x)).filter(Boolean).slice(0, 3);
  return lines.length ? lines : [REPORT_TEXT.noTry];
}

export const basedOnText = (b) =>
  [count(b.checkins, "check-in"), count(b.watch_days, "watch day"), count(b.logs, "log"), count(b.memories, "saved memory", "saved memories")].join(" · ");

/** The summary: how the week went, plus the strongest reason in a few words (harder first). Null with no check-ins. */
export function summaryText(r) {
  const good = r.lighter.length;
  const hard = r.harder.length;
  if (!good && !hard) return null;
  const week = `${periodLabel(r)} you had ${count(good, "good moment")} and ${count(hard, "hard one")}.`;
  const reasons = r.patterns?.reasons ?? [];
  const top = reasons.find((x) => x.group === "harder" && PHRASE.harder[x.kind]) ?? reasons.find((x) => PHRASE.lighter[x.kind]);
  if (!top) return week;
  return `${week} ${top.group === "harder" ? "The hard ones" : "The good ones"} often came with ${PHRASE[top.group][top.kind](top)}.`;
}

/** Mood mix: each mood you chose this week and how many times, most first ("Calm 3"). */
export const moodMix = (r) =>
  MOODS.filter((m) => r.mood_counts?.[m.id]).map((m) => ({ id: m.id, label: m.label, count: r.mood_counts[m.id] }))
    .sort((a, b) => b.count - a.count);

/** Compared with the week (or month) before, when it had 3+ check-ins; null otherwise. */
export function previousText(r) {
  const lw = r.previous;
  if (!lw) return null;
  const diff = r.lighter.length - lw.lighter;
  const change = diff > 0 ? `${count(diff, "more good moment")} 🌤️` : diff < 0 ? `${count(-diff, "fewer good moment")}. That's okay.` : "about the same number of good moments.";
  return `Compared with the ${period(r)} before: ${change}`;
}

// 5 Dec: the report follows Body's Week / Month. "This week" for the current one, "That month" for one in the past.
export const period = (r) => (r.range === "month" ? "month" : "week");
export const periodLabel = (r) => `${!r.today || r.end === r.today ? "This" : "That"} ${period(r)}`;
/** A week wording for a month report ("Next week you could try" → "Next month you could try"). */
export const forRange = (r, s) => (r.range === "month" ? s.replace(/week/g, "month").replace(/Week/g, "Month") : s);

/** R1 strip: every day from r.start to r.end (7 for a week, 30 for a month); a day with no check-in is null, never 0. */
export function weekStrip(r) {
  const days = r.range === "month" ? 30 : 7;
  return Array.from({ length: days }, (_, i) => {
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
