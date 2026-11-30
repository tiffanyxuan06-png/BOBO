// Prompt 4-B front-end rules (no DOM): S16 Body graphs and S17 stress check. PRD F13; App Flow S16, S17.
import { describe, expect, test } from "bun:test";
import {
  barDetail, BODY_TEXT, BREATHE, breathePhase, hrvChart, latestBar, rowsOf, STRESS_CHECK, summaryLines,
} from "../public/js/body_rules.js";
import { normalizeMe } from "../public/js/home_rules.js";

const bar = (time: string, stress: number | null, extra: object = {}) => ({
  time, stress, level: stress == null ? "none" : stress <= 25 ? "relaxed" : stress <= 50 ? "steady" : stress <= 75 ? "busy" : "high",
  sleep: false, steps: null, mood: null, ...extra,
});

describe("S16 stress timeline", () => {
  test("96 bars → 4 rows of 6 hours, each labelled", () => {
    const bars = Array.from({ length: 96 }, (_, i) => bar(`${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`, null));
    const rows = rowsOf(bars);
    expect(rows.map((r) => [r.label, r.bars.length, r.start])).toEqual([["00:00–06:00", 24, 0], ["06:00–12:00", 24, 24], ["12:00–18:00", 24, 48], ["18:00–24:00", 24, 72]]);
  });

  test("a bar's detail says the watch's score in words, never \"you are stressed\"", () => {
    const d = barDetail(bar("14:15", 82, { mood: "stressed" }));
    expect(d).toBe("14:15 · Your watch's stress score: High (82) · Mood: Stressed");
    expect(barDetail(bar("09:00", 20))).toBe("09:00 · Your watch's stress score: Relaxed (20)");
    expect(barDetail(bar("03:00", 12, { sleep: true }))).toBe("03:00 · Your watch's stress score: Relaxed (12) · Sleeping");
    for (const x of [d, barDetail(bar("01:00", null))]) expect(x.toLowerCase()).not.toContain("you are stressed");
  });

  test("a gap is a gap, never 0", () => {
    expect(barDetail(bar("01:00", null))).toBe("01:00 · No reading (a gap, not zero)");
  });

  test("the bar picked first is the latest with a reading", () => {
    const bars = [bar("00:00", 10), bar("00:15", null), bar("00:30", 50), bar("00:45", null)];
    expect(latestBar(bars)).toBe(2);
    expect(latestBar([bar("00:00", null)])).toBe(0);
  });
});

describe("S16 HRV: a stepped line over 7 days; gaps break the line", () => {
  const hrv = [
    { date: "2026-11-24", hrv: 50 }, { date: "2026-11-25", hrv: 54 }, { date: "2026-11-26", hrv: null },
    { date: "2026-11-27", hrv: 46 }, { date: "2026-11-28", hrv: 52 }, { date: "2026-11-29", hrv: null }, { date: "2026-11-30", hrv: 48 },
  ];
  test("segments are stepped (flat, then up/down) and stop at gaps", () => {
    const c = hrvChart(hrv, { width: 300, height: 100, pad: 10 });
    expect(c.min).toBe(46);
    expect(c.max).toBe(54);
    expect(c.segments).toHaveLength(2); // 24–25, then 27–28; the 30th stands alone as a point
    for (const seg of c.segments) for (let i = 1; i < seg.length; i++) {
      const [a, b] = [seg[i - 1]!, seg[i]!];
      expect(a[0] === b[0] || a[1] === b[1]).toBe(true); // only horizontal or vertical moves
    }
    expect(c.points.filter((p) => p != null)).toHaveLength(5);
    expect(c.label).toBe("HRV over 7 days: 46 to 54 ms. 2 days have no reading.");
  });
  test("fits the drawing box (readable at 360 px)", () => {
    const c = hrvChart(hrv, { width: 300, height: 100, pad: 10 });
    for (const p of c.points) if (p) { expect(p[0]).toBeGreaterThanOrEqual(10); expect(p[0]).toBeLessThanOrEqual(290); expect(p[1]).toBeGreaterThanOrEqual(10); expect(p[1]).toBeLessThanOrEqual(90); }
  });
  test("no readings → no line and a plain label", () => {
    const c = hrvChart(hrv.map((d) => ({ ...d, hrv: null })), { width: 300, height: 100, pad: 10 });
    expect(c.segments).toEqual([]);
    expect(c.label).toBe("No HRV readings this week.");
    expect(BODY_TEXT.hrvNote).toBe("Long-term trends matter more than single readings.");
  });
});

describe("S16 summary card", () => {
  test("sleep, steps, calmest and busiest time in words; missing → No data", () => {
    expect(summaryLines({ sleep_minutes: 450, steps: 8200, calmest: { time: "09:00", stress: 18 }, busiest: { time: "15:30", stress: 88 }, readings: 40 }))
      .toEqual([["Sleep", "7 h 30 min"], ["Steps", "8,200"], ["Calmest", "09:00 · Relaxed"], ["Busiest", "15:30 · High"]]);
    expect(summaryLines({ sleep_minutes: null, steps: null, calmest: null, busiest: null, readings: 0 }))
      .toEqual([["Sleep", "No data"], ["Steps", "No data"], ["Calmest", "No data"], ["Busiest", "No data"]]);
  });
  test("App Flow empty and error wording", () => {
    expect(BODY_TEXT.empty).toBe("No watch data. Load demo week or import a file.");
    expect(BODY_TEXT.error).toBe("Couldn't load your Body data.");
  });
});

describe("S17 stress check", () => {
  test("PRD F13 wording; chips calm / busy / stressed; Breathe with BOBO; Not now", () => {
    expect(STRESS_CHECK.title).toBe("BOBO noticed a busy body signal. How do you feel?");
    expect(STRESS_CHECK.chips.map((c) => [c.answer, c.label])).toEqual([["calm", "Calm"], ["busy", "Busy"], ["stressed", "Stressed"]]);
    expect(STRESS_CHECK.breathe).toBe("Breathe with BOBO");
    expect(STRESS_CHECK.notNow).toBe("Not now");
    expect(JSON.stringify(STRESS_CHECK).toLowerCase()).not.toContain("you are stressed");
  });
  test("Breathe with BOBO lasts 1 minute: in 4 s, out 6 s", () => {
    expect(BREATHE.seconds).toBe(60);
    expect(breathePhase(0)).toEqual({ phase: "Breathe in", left: 60 });
    expect(breathePhase(4.5)).toEqual({ phase: "Breathe out", left: 56 });
    expect(breathePhase(10)).toEqual({ phase: "Breathe in", left: 50 });
    expect(breathePhase(60)).toEqual({ phase: "Done", left: 0 });
  });
  test("/api/me's stress_check_due reaches the Home model", () => {
    expect(normalizeMe({ stress_check_due: true }).stress_check_due).toBe(true);
    expect(normalizeMe({}).stress_check_due).toBe(false);
  });
});
