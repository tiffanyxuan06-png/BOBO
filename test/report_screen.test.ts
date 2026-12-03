// S16 Body (new layout) and the 7-day report: wording rules and both screens (PRD F05, F13).
import { afterEach, describe, expect, test } from "bun:test";
import { BODY_TEXT, dayTitle, shiftDay } from "../public/js/body_rules.js";
import { basedOnText, momentLines, patternLines, REPORT_TEXT } from "../public/js/report_rules.js";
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
    expect(patternLines(null, REPORT.based_on)).toEqual(["Not enough data yet. Patterns need check-ins on 5 different days; this week has 1."]);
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

  test("what it is based on", () => {
    expect(basedOnText(REPORT.based_on)).toBe("1 check-in · 6 watch days · 3 logs · 1 saved memory");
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
    const root: any = renderBody(context({ body: async (d: any) => day(d ?? "2026-11-30", 20), bodyRange: async () => ({ range: "week", connected: true, days }) }));
    await settle();
    await root.querySelector("#range-week").fire("click");
    await settle();
    expect(root.querySelectorAll(".day-dots .dot.on").length).toBe(3);
    expect(root.textContent).toContain("24 Nov – 30 Nov");
    expect(root.textContent).toContain("4 days without a check-in. That's okay.");
    expect(root.textContent).toContain("46–52");
    const toggle = root.querySelector(".table-toggle");
    expect(root.querySelector(".sleep-table").hidden).toBe(true);
    await toggle.fire("click");
    expect([root.querySelector(".sleep-table").hidden, toggle.getAttribute("aria-expanded")]).toEqual([false, "true"]);
    expect(root.textContent).not.toMatch(/null|undefined/);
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
    for (const w of ["Tue 24 Nov – Mon 30 Nov", "Stressed", "You tagged: exams", "Not enough data yet", "6 watch days", "chats are not read", "demo"]) expect(root.textContent).toContain(w);
    expect(root.textContent).not.toMatch(/null|undefined/);
  });

  test("no check-ins: a gentle empty report with a way to check in", async () => {
    undo = installDom("/body/report");
    const root: any = renderReport(context({ report: async () => ({ ...REPORT, harder: [], based_on: { ...REPORT.based_on, checkins: 0, checkin_days: 0 } }) }));
    await settle();
    expect(root.textContent).toContain(REPORT_TEXT.empty);
    expect(root.querySelectorAll("a").map((a: any) => a.getAttribute("href"))).toContain("/home/mood");
  });
});
