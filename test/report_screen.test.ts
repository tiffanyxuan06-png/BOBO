// S16 Body (new layout) and the 7-day report: wording rules and both screens (PRD F05, F13).
import { afterEach, describe, expect, test } from "bun:test";
import { BODY_TEXT, dayTitle, shiftDay } from "../public/js/body_rules.js";
import { basedOnText, dayMomentLines, headlineSub, headlineText, momentLines, patternLines, REPORT_TEXT, stripDayText, weekStrip } from "../public/js/report_rules.js";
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

describe("R1: the headline (rules only, first branch that holds)", () => {
  const withCounts = (lighter: number, harder: number, patterns: any = null) => ({
    ...REPORT, patterns,
    lighter: Array.from({ length: lighter }, () => ({ ...moment, mood: "happy", date: "2026-11-25" })),
    harder: Array.from({ length: harder }, () => moment),
    based_on: { ...REPORT.based_on, checkins: lighter + harder },
  });
  const none = { tags: [], sleep: null, watch: null };

  test("1. a tag pattern, harder first; 'Most' only at half or more", () => {
    const tags = [{ group: "lighter", tag: "friends", count: 2, total: 3 }, { group: "harder", tag: "exam", count: 3, total: 4 }];
    expect(headlineText(withCounts(3, 4, { ...none, tags }))).toBe("Most of your harder check-ins had “exam”.");
    expect(headlineText(withCounts(3, 5, { ...none, tags: [{ group: "harder", tag: "exam", count: 2, total: 5 }] }))).toBe("“exam” came up in 2 of 5 harder check-ins.");
    expect(headlineText(withCounts(3, 0, { ...none, tags: [tags[0]] }))).toBe("Most of your happier check-ins had “friends”.");
  });
  test("2. a sleep pattern", () => {
    const sleep = { lighter: { minutes: 440, days: 2 }, harder: { minutes: 400, days: 3 } };
    expect(headlineText(withCounts(3, 4, { ...none, sleep }))).toBe("You slept about 40 min more on happier days.");
    expect(headlineText(withCounts(3, 4, { ...none, sleep: { lighter: sleep.harder, harder: sleep.lighter } }))).toBe("You slept about 40 min more on harder days.");
  });
  test("3. a watch pattern", () => {
    expect(headlineText(withCounts(3, 4, { ...none, watch: { harder: { count: 3, total: 4 } } })))
      .toBe("Your watch's stress score was busy or high around 3 of 4 harder check-ins.");
  });
  test("4. no pattern: the week's counts", () => {
    expect(headlineText(withCounts(3, 2))).toBe("5 check-ins this week: 3 happier, 2 harder.");
    expect(headlineText(withCounts(1, 0, none))).toBe("1 check-in this week: 1 happier, 0 harder.");
  });
  test("5. no check-ins: no headline", () => expect(headlineText(withCounts(0, 0))).toBeNull());
  test("never a cause, a prescription or blame", () => {
    const outs = [
      headlineText(withCounts(3, 4, { ...none, tags: [{ group: "harder", tag: "exam", count: 3, total: 4 }] })),
      headlineText(withCounts(3, 4, { ...none, sleep: { lighter: { minutes: 440, days: 2 }, harder: { minutes: 400, days: 3 } } })),
      headlineText(withCounts(3, 4, { ...none, watch: { harder: { count: 3, total: 4 } } })),
      headlineText(withCounts(3, 2)),
    ];
    for (const o of outs) expect(o!.toLowerCase()).not.toMatch(/because|should|\btry\b|need/);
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
  test("R2 headline sub-line only backs the \"Most of\" headline", () => {
    const base = { ...REPORT, lighter: [], harder: [moment, moment, moment, moment] };
    expect(headlineSub({ ...base, patterns: { tags: [{ group: "harder", tag: "exam", count: 3, total: 4 }], sleep: null, watch: null } })).toBe("3 of 4 harder check-ins");
    expect(headlineSub({ ...base, patterns: { tags: [{ group: "harder", tag: "exam", count: 2, total: 5 }], sleep: null, watch: null } })).toBeNull();
    expect(headlineSub(REPORT)).toBeNull();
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
    // Canvas Body Day board (UI · C34): stress word and scale, how you felt (→ check-in), the report, the health note.
    for (const w of ["Your stress today", "How you felt", "Check in", "report", "not a health score", "Relaxed", "Steady"]) expect(root.textContent).toContain(w);
    expect(root.querySelectorAll("a").map((a: any) => a.getAttribute("href"))).toEqual(["/home/mood", "/body/report", "/settings/devices"]);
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

  test("no watch data: the empty state keeps the check-in and the report", async () => {
    undo = installDom("/body");
    const root: any = renderBody(context({ body: async () => ({ ...day("2026-11-30", 0), latest: null, has_data: false }) }));
    await settle();
    expect(root.textContent).toContain(BODY_TEXT.empty);
    expect(root.querySelectorAll("a").map((a: any) => a.getAttribute("href"))).toEqual(["/home/mood", "/body/report", "/settings/devices"]) // + Manage devices (UI · C34);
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
    for (const w of ["Tue 24 Nov – Mon 30 Nov", "Stressed", "You tagged: exams", "Patterns show up after", "6 watch days", "chats are not read", "demo"]) expect(root.textContent).toContain(w);
    expect(root.textContent).not.toMatch(/null|undefined/);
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

  test("R2 canvas: a group shows its 3 newest, then \"+ N more\" shows the rest; See it opens a hidden one", async () => {
    undo = installDom("/body/report");
    const harder = ["2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29"].map((date) => ({ ...moment, date }));
    const root: any = renderReport(context({ report: async () => ({ ...REPORT, harder, based_on: { ...REPORT.based_on, checkins: 5 } }) }));
    await settle();
    const list = () => root.querySelectorAll("section").find((s: any) => s.getAttribute("aria-labelledby") === "report-harder");
    expect(list().querySelectorAll(".report-moment").length).toBe(3);
    expect(list().querySelector(".report-moment").getAttribute("id")).toBe("moment-2026-11-29-1600"); // newest first
    const more = list().querySelector("button.report-more");
    expect(more.textContent).toBe("+ 2 more");
    await more.fire("click");
    expect(list().querySelectorAll(".report-moment").length).toBe(5);
    expect(list().querySelector("button.report-more")).toBeNull();
    undo();
    undo = installDom("/body/report");
    const root2: any = renderReport(context({ report: async () => ({ ...REPORT, harder, based_on: { ...REPORT.based_on, checkins: 5 } }) }));
    await settle();
    await root2.querySelectorAll(".report-strip button")[1].fire("click"); // Wed 25 Nov: the oldest, hidden behind "+ 2 more"
    await root2.querySelector(".report-day-detail button").fire("click");
    expect(root2.querySelector("#moment-2026-11-25-1600")).not.toBeNull();
  });

  test("R1 order: intro, headline, week strip, together, happier, harder, based on", async () => {
    undo = installDom("/body/report");
    const root: any = renderReport(context({ report: async () => REPORT }));
    await settle();
    const ids = root.querySelectorAll("section").map((s: any) => s.getAttribute("aria-labelledby"));
    expect(ids).toEqual(["report-headline", "report-week", "report-together", "report-happier", "report-harder", "report-based"]);
    expect(root.querySelector(".report-headline").textContent).toContain("1 check-in this week: 0 happier, 1 harder.");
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
    const see = root.querySelector(".report-day-detail button");
    expect(see.textContent).toBe("See it");
    expect(see.getAttribute("aria-controls")).toBe("moment-2026-11-29-1600");
    expect(root.querySelector("#moment-2026-11-29-1600").getAttribute("tabindex")).toBe("-1");
    await days[1].fire("click"); // a day with no check-in: no list, no "See it"
    expect(root.querySelector(".report-day-detail p").textContent).toBe("Wed 25 Nov: no check-in");
    expect(root.querySelectorAll(".report-day-detail li").length).toBe(0);
    expect(root.querySelector(".report-day-detail button")).toBeNull();
  });
});

test("report: a calm reading near a check-in is named Calm, never No data", () => {
  expect(momentLines({ ...moment, note: null, tags: [], memories: [], day: { sleep_minutes: null, steps: null, workout_minutes: null, logs: {} }, near: { level: "calm", stress: 40 } }))
    .toEqual(["Your watch's stress score around then: Calm (40)"]);
});
