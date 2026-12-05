// S16 Body (new layout) and the 7-day report: wording rules and both screens (PRD F05, F13).
import { afterEach, describe, expect, test } from "bun:test";
import { BODY_TEXT, dayTitle, shiftDay } from "../public/js/body_rules.js";
import { basedOnText, dayMomentLines, lastWeekText, momentLines, moodMix, patternLines, previousText, reasonLines, REPORT_TEXT, stripDayText, summaryText, tryLines, weekStrip } from "../public/js/report_rules.js";
import { createStore } from "../public/js/store.js";
import { renderBody } from "../public/js/views/body.js";
import { renderReport } from "../public/js/views/report.js";
import { installDom, settle } from "./fake_dom";

test("S16 day titles and day arithmetic", () => {
  expect(dayTitle("2026-11-30", "2026-11-30")).toBe("Today, Mon 30 Nov");
  expect(dayTitle("2026-11-29", "2026-11-30")).toBe("Sun 29 Nov");
  expect(shiftDay("2026-12-01", -1)).toBe("2026-11-30");
});

const moment = {
  date: "2026-11-29", time: "16:00", mood: "stressed", intensity: 4, note: "Final exam", tags: ["exams"], near: { level: "high", stress: 80 },
  day: { sleep_minutes: 300, steps: 500, workout_minutes: null, logs: { meal: 2, water: 1 } }, memories: ["Study night"],
};
const REPORT = {
  start: "2026-11-24", end: "2026-11-30", lighter: [], harder: [moment], patterns: null, sources: ["demo", "manual"],
  based_on: { checkins: 1, checkin_days: 1, days_needed: 5, watch_days: 6, logs: 3, memories: 1 },
};

describe("why you might have felt this way (5 Dec)", () => {
  const withReasons = (reasons: unknown[]) => ({ ...REPORT, patterns: { tags: [], sleep: null, watch: null, reasons } });
  const r = withReasons([
    { group: "harder", kind: "short_sleep", count: 3, total: 3, note: "Up till 3am", other: { count: 0, total: 2 } },
    { group: "harder", kind: "stress", count: 2, total: 3, note: null },
    { group: "harder", kind: "tag", count: 2, total: 3, tag: "exams", note: "Final exam" },
    { group: "lighter", kind: "moved", count: 2, total: 2, note: null },
  ]);
  test("each reason is a short paragraph: what BOBO saw → the other mood (with vs without) → what it might mean", () => {
    const items = reasonLines(r);
    expect(items[0]).toEqual({
      text: "3 of 3 of your hard moments came after a short night, under 6 hours. On your good days, that was 0 of 2. Being tired makes small things feel heavier, so sleep might be part of it.",
      note: "Up till 3am",
    });
    expect(items[1].text).toBe("Your watch read busy or high around 2 of 3 of your hard moments. Your body seemed tense too, and that can pull your mood down."); // no other-group data: no contrast line
    expect(items).toHaveLength(4);
    for (const x of items) expect(x.text).toMatch(/\d+ of \d+/);
    for (const x of items) expect(x.text).toMatch(/might|seems|can/);
    expect(items.map((x) => x.text).join(" ").toLowerCase()).not.toMatch(/because|you should|you are stressed|diagnos/);
    expect(items[1].note).toBeNull();
  });
  test("the same words are quoted once, under the first reason they back", () => {
    const twice = withReasons([
      { group: "harder", kind: "tag", count: 2, total: 3, tag: "exams", note: "Mock exam tomorrow.", other: null },
      { group: "harder", kind: "short_sleep", count: 2, total: 3, note: "Mock exam tomorrow.", other: null },
    ]);
    expect(reasonLines(twice).map((x: any) => x.note)).toEqual(["Mock exam tomorrow.", null]);
  });
  test("tries: one per reason, harder first, at most 3", () => {
    expect(tryLines(r)).toEqual([
      "Try going to bed a little earlier before busy days.",
      "When your watch says busy, pause for 1 minute and breathe with BOBO.",
      "Before “exams” builds up, plan a small break just for you.",
    ]);
  });
  test("no reasons → a gentle line; too few days → 'BOBO needs N days'", () => {
    expect(reasonLines(withReasons([]))).toEqual([{ text: REPORT_TEXT.noWhy, note: null }]);
    expect(tryLines(withReasons([]))).toEqual([REPORT_TEXT.noTry]);
    expect(reasonLines(REPORT)[0].text).toBe("BOBO needs check-ins on 5 different days to spot why. You're at 1 so far. Keep going!");
  });
  test("summary: the week in one line plus the strongest reason (harder first)", () => {
    const week = { ...r, lighter: [{ ...moment, mood: "happy" }, { ...moment, mood: "calm" }], harder: [moment, moment, moment] };
    expect(summaryText(week)).toBe("This week you had 2 good moments and 3 hard ones. The hard ones often came with short nights.");
    expect(summaryText({ ...week, patterns: { ...week.patterns, reasons: [{ group: "lighter", kind: "tag", count: 2, total: 2, tag: "friends" }] } }))
      .toBe("This week you had 2 good moments and 3 hard ones. The good ones often came with “friends”.");
    expect(summaryText({ ...REPORT, harder: [moment] })).toBe("This week you had 0 good moments and 1 hard one.");
    expect(summaryText({ ...REPORT, harder: [] })).toBeNull();
  });
  test("mood mix: each chosen mood with its count, most first; none chosen → empty", () => {
    expect(moodMix({ mood_counts: { sad: 1, calm: 3, stressed: 2 } })).toEqual([
      { id: "calm", label: "Calm", count: 3 }, { id: "stressed", label: "Stressed", count: 2 }, { id: "sad", label: "Sad", count: 1 },
    ]);
    expect(moodMix({ mood_counts: {} })).toEqual([]);
  });
  test("the period before: compared only when it had enough check-ins; a month says month", () => {
    const two = { lighter: [moment, moment], harder: [] };
    expect(previousText({ ...two, previous: null })).toBeNull();
    expect(previousText({ ...two, previous: { lighter: 0, harder: 3 } })).toBe("Compared with the week before: 2 more good moments 🌤️");
    expect(previousText({ ...two, previous: { lighter: 3, harder: 1 } })).toBe("Compared with the week before: 1 fewer good moment. That's okay.");
    expect(previousText({ ...two, previous: { lighter: 2, harder: 1 } })).toBe("Compared with the week before: about the same number of good moments.");
    expect(previousText({ ...two, range: "month", previous: { lighter: 0, harder: 3 } })).toBe("Compared with the month before: 2 more good moments 🌤️");
  });
  test("week or month, this one or a past one", () => {
    const week = { ...REPORT, harder: [moment], today: "2026-11-30" };
    expect(summaryText(week)).toBe("This week you had 0 good moments and 1 hard one.");
    expect(summaryText({ ...week, end: "2026-11-23" })).toBe("That week you had 0 good moments and 1 hard one.");
    expect(summaryText({ ...week, range: "month" })).toBe("This month you had 0 good moments and 1 hard one.");
    expect(weekStrip({ ...week, range: "month", start: "2026-11-01" })).toHaveLength(30);
    expect(tryLines({ ...week, range: "month" })).toEqual([REPORT_TEXT.noTry]);
  });
});

describe("7-day report wording", () => {
  test("facts only, and gaps are left out", () => {
    expect(momentLines(moment)).toEqual([
      "You tagged: exams",
      "You wrote: “Final exam”",
      "That day: 5 h 0 min sleep · 500 steps · 2 meals · 1 water",
      "Your watch's stress score around then: High (80)",
      "Saved memory: Study night",
    ]);
    expect(momentLines({ ...moment, note: null, tags: [], near: null, memories: [], day: { sleep_minutes: null, steps: null, workout_minutes: null, logs: {} } })).toEqual([]);
  });

  test("patterns say together, never because; too little data says so without blame", () => {
    expect(patternLines(null, REPORT.based_on)).toEqual(["Patterns show up after check-ins on 5 different days. This week has 1 so far."]);
    const lines = patternLines({
      tags: [{ group: "lighter", tag: "friends", count: 2, total: 3 }],
      sleep: { lighter: { minutes: 435, days: 2 }, harder: { minutes: 300, days: 3 } },
      watch: { harder: { count: 1, total: 2 } },
    }, { ...REPORT.based_on, checkin_days: 5 });
    expect(lines).toEqual([
      "You tagged “friends” in 2 of 3 happier check-ins.",
      "Average sleep: 7 h 15 min on happier days (2 days), 5 h 0 min on harder days (3 days).",
      "Your watch's stress score was busy or high around 1 of 2 harder check-ins.",
    ]);
    expect(patternLines({ tags: [], sleep: null, watch: null }, REPORT.based_on)).toEqual([REPORT_TEXT.nothing]);
    expect([...lines, ...Object.values(REPORT_TEXT)].join(" ").toLowerCase()).not.toMatch(/because|you are stressed|you should|diagnosed/);
  });

  test("R1 wording table", () => {
    expect(REPORT_TEXT.noHappier).toBe("No happy or calm check-ins yet this week.");
    expect(REPORT_TEXT.noHarder).toBe("No harder check-ins this week.");
    expect(REPORT_TEXT.nothing).toBe("Nothing stood out this week. That's fine too.");
  });

  test("what it is based on", () => {
    expect(basedOnText(REPORT.based_on)).toBe("1 check-in · 6 watch days · 3 logs · 1 saved memory");
  });
});

describe("R1: the week strip", () => {
  const r = {
    ...REPORT, start: "2026-11-24", end: "2026-11-30",
    lighter: [{ ...moment, mood: "happy", date: "2026-11-24" }, { ...moment, mood: "calm", date: "2026-11-30" }],
    harder: [{ ...moment, date: "2026-11-26" }, { ...moment, date: "2026-11-30" }, { ...moment, date: "2026-11-30" }],
  };
  test("always 7 days from start to end; empty days are null, never 0", () => {
    const s = weekStrip(r);
    expect(s.map((d: any) => d.date)).toEqual(["2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30"]);
    expect(s[0]).toEqual({ date: "2026-11-24", lighter: 1, harder: 0 });
    expect(s[1]).toEqual({ date: "2026-11-25", lighter: null, harder: null });
    expect(s[2]).toEqual({ date: "2026-11-26", lighter: 0, harder: 1 });
    expect(s[6]).toEqual({ date: "2026-11-30", lighter: 1, harder: 2 });
  });
  test("the tap line says the day's counts", () => {
    expect(stripDayText({ date: "2026-12-01", lighter: 1, harder: 1 })).toBe("Tue 1 Dec: 1 happier, 1 harder");
    expect(stripDayText({ date: "2026-11-29", lighter: null, harder: null })).toBe("Sun 29 Nov: no check-in");
    expect(stripDayText({ date: "2026-12-01", lighter: 0, harder: 1 })).toBe("Tue 1 Dec: 1 harder"); // R2 canvas: zero parts left out
    expect(stripDayText({ date: "2026-12-01", lighter: 2, harder: 0 })).toBe("Tue 1 Dec: 2 happier");
  });
  test("R2 tapped day: that day's check-ins in time order, with tags", () => {
    expect(dayMomentLines(r, "2026-11-30").length).toBe(3);
    const day = { ...r, harder: [{ ...moment, date: "2026-12-01", time: "23:40", tags: ["exam"] }], lighter: [{ ...moment, mood: "happy", intensity: 3, date: "2026-12-01", time: "09:05", tags: [] }] };
    expect(dayMomentLines(day, "2026-12-01")).toEqual(["09:05 · Happy 3/5", "23:40 · Stressed 4/5 · tagged exam"]);
    expect(dayMomentLines(day, "2026-11-30")).toEqual([]);
  });
});

describe("Body and report screens", () => {
  let undo = () => {};
  afterEach(() => undo());
  const day = (date: string, readings: number) => ({
    date, today: "2026-11-30", latest: "2026-11-28", has_data: true, sources: readings ? ["demo"] : [], week_sources: ["demo"],
    bars: Array.from({ length: 96 }, (_, i) => ({
      time: `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`,
      stress: i < readings ? 40 : null, level: i < readings ? "steady" : "none", sleep: false, steps: null, mood: null,
    })),
    sleep: [], moods: readings ? [{ time: "10:05", mood: "calm", intensity: 2, bar: 40 }] : [],
    hrv: Array.from({ length: 7 }, (_, i) => ({ date: shiftDay(date, i - 6), hrv: 50 + i })),
    week: Array.from({ length: 7 }, (_, i) => ({ date: shiftDay(date, i - 6), hrv: 50 + i, sleep_minutes: i ? 420 : null, mood: i ? "calm" : null, intensity: i ? 2 : null })),
    summary: { sleep_minutes: null, steps: null, workout_minutes: null, calmest: null, busiest: null, readings },
  });
  const context = (api: any): any => {
    const me = { user: { id: 7 }, has_pet: true, pet: { name: "Mochi", colour: "blue", hp: 64, revives_left: 2, status: "alive", items: [] }, stress: { level: "steady", value: 40 } };
    const full = { me: async () => me, ...api };
    return { api: full, store: createStore({ api: full, storage: null as any, online: () => true }), state: { user: { id: 7 } }, onLeave() {}, navigate() {}, toast() {} };
  };

  test("an empty today opens the newest day with data; ◀ ▶ stay inside 7 days", async () => {
    undo = installDom("/body");
    const asked: any[] = [];
    const root: any = renderBody(context({ body: async (d: any) => { asked.push(d); return day(d ?? "2026-11-30", d ? 20 : 0); } }));
    await settle();
    await settle();
    expect(asked).toEqual([undefined, "2026-11-28"]);
    expect(root.textContent).toContain("Sat 28 Nov");
    expect(root.textContent).toContain("No readings yet today");
    expect([root.querySelector("#day-prev").disabled, root.querySelector("#day-next").disabled]).toEqual([false, false]);
    await root.querySelector("#day-next").fire("click");
    await settle();
    await root.querySelector("#day-next").fire("click");
    await settle();
    expect(asked.slice(2)).toEqual(["2026-11-29", "2026-11-30"]);
    expect(root.querySelector("#day-next").disabled).toBe(true);
    // Canvas Body Day board (UI · C34): stress word and scale, how you felt (→ check-in), the health note.
    // 5 Dec: no report button on Day (one day is too little to see why); Week and Month have it.
    for (const w of ["Your stress today", "How you felt", "Check in", "not a health score", "Relaxed", "Steady"]) expect(root.textContent).toContain(w);
    expect(root.querySelectorAll("a").map((a: any) => a.getAttribute("href"))).toEqual(["/home/mood", "/settings/devices"]);
    expect(root.querySelector(".pet-img").getAttribute("alt")).toStartWith("Mochi ");
    expect(root.textContent).not.toMatch(/null|undefined/);
  });

  test("Week (canvas BodyWeek board): cared dots, how you felt, sleep with a table, no 'null'", async () => {
    undo = installDom("/body");
    const days = Array.from({ length: 7 }, (_, i) => ({
      date: shiftDay("2026-11-30", i - 6), avg_stress: i < 3 ? 45 : null, level: i < 3 ? "steady" : "none", hrv: i === 1 ? 46 : i === 2 ? 52 : null,
      sleep_minutes: i < 2 ? 420 : null, steps: null, workout_minutes: null, mood: i % 2 ? "calm" : null, cared: i < 3,
    }));
    const root: any = renderBody(context({ body: async (d: any) => day(d ?? "2026-11-30", 20), bodyRange: async () => ({ range: "week", date: "2026-11-30", today: "2026-11-30", connected: true, days }) }));
    await settle();
    await root.querySelector("#range-week").fire("click");
    await settle();
    expect(root.querySelectorAll(".day-dots .day-cared").length).toBe(3); // one calendar: ✓ badges on cared days (4 Dec)
    expect(root.querySelectorAll(".day-dots").length).toBe(1);
    expect(root.textContent).toContain("24 Nov – 30 Nov");
    // yj 5 Dec (option A): no "N days without a check-in" line; the legend explains both marks.
    expect(root.textContent).not.toContain("without a check-in");
    expect(root.textContent).toContain("= a day you checked in your mood");
    expect(root.textContent).toContain("= a day you cared for BOBO");
    expect(root.querySelector(".day-legend .blob-calm")).toBeTruthy(); // the face is one from this week
    expect(root.textContent).toContain("46–52");
    const toggle = root.querySelector(".table-toggle");
    expect(root.querySelector(".sleep-table").hidden).toBe(true);
    await toggle.fire("click");
    expect([root.querySelector(".sleep-table").hidden, toggle.getAttribute("aria-expanded")]).toEqual([false, "true"]);
    expect(root.textContent).not.toMatch(/null|undefined/);
  });

  test("Week ‹ › steps 7 days, never past today", async () => {
    undo = installDom("/body");
    const asked: any[] = [];
    const week = (end: string) => ({ range: "week", date: end, today: "2026-11-30", connected: true, days: Array.from({ length: 7 }, (_, i) => ({
      date: shiftDay(end, i - 6), avg_stress: null, level: "none", hrv: null, sleep_minutes: null, steps: null, workout_minutes: null, mood: null, cared: false,
    })) });
    const root: any = renderBody(context({ body: async (d: any) => day(d ?? "2026-11-30", 20), bodyRange: async (r: string, d: any) => { asked.push(d); return week(d ?? "2026-11-30"); } }));
    await settle();
    await root.querySelector("#range-week").fire("click");
    await settle();
    expect(root.querySelector("#day-next").disabled).toBe(true);
    await root.querySelector("#day-prev").fire("click");
    await settle();
    expect(asked).toEqual([undefined, "2026-11-23"]);
    expect(root.textContent).toContain("17 Nov – 23 Nov");
    expect(root.querySelector("#day-next").disabled).toBe(false);
    // 5 Dec: the report button opens the report for the week being shown.
    const report = root.querySelectorAll("a").find((a: any) => a.getAttribute("href")?.startsWith("/body/report"));
    expect(report.getAttribute("href")).toBe("/body/report?range=week&date=2026-11-23");
    expect(report.textContent).toBe("Make my weekly report");
    await root.querySelector("#day-next").fire("click");
    await settle();
    expect(asked.at(-1)).toBe("2026-11-30");
  });

  test("six days back is the last one", async () => {
    undo = installDom("/body");
    const root: any = renderBody(context({ body: async (d: any) => day(d ?? "2026-11-24", 20) }));
    await settle();
    expect(root.querySelector("#day-prev").disabled).toBe(true);
  });

  test("a failed day keeps ◀ ▶ usable through Retry", async () => {
    undo = installDom("/body");
    let down = false;
    const root: any = renderBody(context({ body: async (d: any) => { if (down) throw new Error("down"); return day(d ?? "2026-11-30", 20); } }));
    await settle();
    down = true;
    await root.querySelector("#day-prev").fire("click");
    await settle();
    down = false;
    await root.querySelector("[role=alert]").querySelector("button").fire("click");
    await settle();
    expect(root.textContent).toContain("Sun 29 Nov");
  });

  test("no watch data: the empty state keeps the check-in (no report on Day)", async () => {
    undo = installDom("/body");
    const root: any = renderBody(context({ body: async () => ({ ...day("2026-11-30", 0), latest: null, has_data: false }) }));
    await settle();
    expect(root.textContent).toContain(BODY_TEXT.empty);
    expect(root.querySelectorAll("a").map((a: any) => a.getAttribute("href"))).toEqual(["/home/mood", "/settings/devices"]); // + Manage devices (UI · C34)
  });

  test("the report shows the facts, the sources and the privacy line; error has Retry", async () => {
    undo = installDom("/body/report");
    let down = true;
    const root: any = renderReport(context({ report: async () => { if (down) throw Object.assign(new Error("down"), { status: 500 }); return REPORT; } }));
    await settle();
    expect(root.querySelector("[role=alert]")).not.toBeNull();
    down = false;
    await root.querySelector("button").fire("click");
    await settle();
    for (const w of ["Tue 24 Nov – Mon 30 Nov", "BOBO needs check-ins on 5 different days", "6 watch days", "chats are not read", "demo"]) expect(root.textContent).toContain(w);
    expect(root.textContent).not.toMatch(/null|undefined/);
    // 5 Dec (Tiffany): no "Happier times" / "Harder times" lists; the report is about why.
    expect(root.textContent).not.toContain(REPORT_TEXT.happier);
    expect(root.textContent).not.toContain(REPORT_TEXT.harder);
  });

  test("no check-ins: a gentle empty report with a way to check in", async () => {
    undo = installDom("/body/report");
    const root: any = renderReport(context({ report: async () => ({ ...REPORT, harder: [], based_on: { ...REPORT.based_on, checkins: 0, checkin_days: 0 } }) }));
    await settle();
    expect(root.textContent).toContain(REPORT_TEXT.empty);
    expect(root.querySelectorAll("a").map((a: any) => a.getAttribute("href"))).toContain("/home/mood");
    expect(root.querySelector(".report-headline")).toBeNull();
    expect(root.querySelector(".report-strip")).toBeNull();
  });

  test("order (5 Dec): headline, week strip, why, try next week, based on", async () => {
    undo = installDom("/body/report");
    const root: any = renderReport(context({ report: async () => REPORT }));
    await settle();
    const ids = root.querySelectorAll("section").map((s: any) => s.getAttribute("aria-labelledby"));
    expect(ids).toEqual(["report-headline", "report-week", "report-why", "report-try", "report-based"]);
    expect(root.querySelector(".report-headline").textContent).toContain("This week you had 0 good moments and 1 hard one.");
  });

  test("R1 strip: a summed aria-label, 7 day buttons, a legend in words, a hidden 7-row table; tap shows the day", async () => {
    undo = installDom("/body/report");
    const root: any = renderReport(context({ report: async () => REPORT }));
    await settle();
    const strip = root.querySelector(".report-strip");
    expect(strip.getAttribute("aria-label")).toBe("Tue 24 Nov to Mon 30 Nov: 0 happier and 1 harder check-ins.");
    const days = strip.querySelectorAll("button");
    expect(days.length).toBe(7);
    for (const w of ["Happier", "Harder"]) expect(root.querySelector(".report-legend").textContent).toContain(w);
    expect(root.querySelector(".report-legend").textContent).not.toContain("No check-in"); // no guilt key for empty days (5 Dec)
    expect(root.querySelectorAll("table.visually-hidden tbody tr").length).toBe(7);
    await days[5].fire("click"); // Sun 29 Nov holds the harder check-in
    expect(root.querySelector(".report-day-detail p").textContent).toBe("Sun 29 Nov: 1 harder");
    expect(root.querySelectorAll(".report-day-detail li").map((li: any) => li.textContent)).toEqual(["16:00 · Stressed 4/5 · tagged exams"]);
    await days[1].fire("click"); // a day with no check-in: no list, and no stray "null"
    expect(root.querySelector(".report-day-detail p").textContent).toBe("Wed 25 Nov: no check-in");
    expect(root.querySelectorAll(".report-day-detail li").length).toBe(0);
    expect(root.querySelector(".report-day-detail").textContent).not.toContain("null");
  });
});

test("report: a calm reading near a check-in is named Calm, never No data", () => {
  expect(momentLines({ ...moment, note: null, tags: [], memories: [], day: { sleep_minutes: null, steps: null, workout_minutes: null, logs: {} }, near: { level: "calm", stress: 40 } }))
    .toEqual(["Your watch's stress score around then: Calm (40)"]);
});
