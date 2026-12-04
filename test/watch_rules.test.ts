// Watch screens redesign (team picture, 4 Dec 2026): pure rules behind Health and Stress.
import { describe, expect, test } from "bun:test";
import { hrvRange, hrvChart, waterDrops } from "../public/js/watch_rules.js";

const week = (values: (number | null)[]) => values.map((hrv, i) => ({ date: `2026-12-0${i + 1}`, hrv }));

describe("HRV against your own week (Health: 'Within your usual range')", () => {
  test("close to the week's average is usual; well above or below says so", () => {
    const w = week([50, 48, 52, 50, 49, 51, 50]); // average 50
    expect(hrvRange(52, w, 15)).toBe("usual");
    expect(hrvRange(60, w, 15)).toBe("higher");
    expect(hrvRange(40, w, 15)).toBe("lower");
  });
  test("no reading, or fewer than 3 days to compare with, says nothing (never a guess)", () => {
    expect(hrvRange(null, week([50, 50, 50]), 15)).toBeNull();
    expect(hrvRange(50, week([50, null, null, 48, null, null, null]), 15)).toBeNull();
  });
});

describe("HRV 7-day chart points", () => {
  test("one point per day with a reading, scaled into the box (higher HRV sits higher)", () => {
    const pts = hrvChart(week([40, null, 60, 50, null, null, 45]), 120, 40, 4);
    expect(pts.length).toBe(4);
    expect(pts[0].x).toBe(4); // first day at the left edge
    expect(pts.at(-1)!.x).toBe(116); // last day at the right edge
    const top = pts.find((p) => p.hrv === 60)!;
    const bottom = pts.find((p) => p.hrv === 40)!;
    expect(top.y).toBe(4);
    expect(bottom.y).toBe(36);
  });
  test("a flat week draws a flat line in the middle; no data → no points", () => {
    expect(hrvChart(week([50, 50]), 100, 40, 4).every((p) => p.y === 20)).toBe(true);
    expect(hrvChart(week([null, null]), 100, 40, 4)).toEqual([]);
  });
});

test("water drops: filled up to today's count, one per reminder time; no goal → no drops", () => {
  expect(waterDrops(5, 8)).toEqual([true, true, true, true, true, false, false, false]);
  expect(waterDrops(10, 8).every(Boolean)).toBe(true);
  expect(waterDrops(3, null)).toEqual([]);
});
