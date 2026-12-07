// Body → Month calendar and the selected day's agenda (Home week strip → Body → Month): front-end rules, no DOM.
import { describe, expect, test } from "bun:test";
import { AGENDA_STATUS, bodyQuery, canStep, monthLink, windowEnd } from "../public/js/agenda_rules.js";

const TODAY = "2026-12-07";

describe("which 30-day window holds a date (the same steps as ‹ ›)", () => {
  test("today and the 29 days before are the first window", () => {
    expect(windowEnd("2026-12-07", TODAY)).toBe("2026-12-07");
    expect(windowEnd("2026-12-01", TODAY)).toBe("2026-12-07");
    expect(windowEnd("2026-11-08", TODAY)).toBe("2026-12-07"); // 29 days back, the window's first day
  });
  test("older days and future days land in the window ‹ or › would show", () => {
    expect(windowEnd("2026-11-07", TODAY)).toBe("2026-11-07"); // 30 days back: one step back
    expect(windowEnd("2026-12-08", TODAY)).toBe("2027-01-06"); // tomorrow: one step ahead
    expect(windowEnd("2027-01-06", TODAY)).toBe("2027-01-06");
    expect(windowEnd("2027-01-07", TODAY)).toBe("2027-02-05");
  });
});

describe("month navigation: 90 days back, up to a year ahead", () => {
  test("‹ stops after 90 days back; › stops before a window that ends over a year ahead", () => {
    expect(canStep("2026-12-07", TODAY, -1)).toBe(true);
    expect(canStep("2026-09-08", TODAY, -1)).toBe(false); // the next window back would start before 90 days
    expect(canStep("2026-12-07", TODAY, 1)).toBe(true);
    expect(canStep("2027-11-02", TODAY, 1)).toBe(true); // the next window ends 2 Dec 2027, within 365 days
    expect(canStep("2027-12-02", TODAY, 1)).toBe(false);
  });
});

describe("Home → Body → Month link", () => {
  test("every Home day opens Body → Month with that date selected", () => {
    expect(monthLink("2026-12-03")).toBe("/body?range=month&date=2026-12-03");
  });
  test("the Body screen reads range and date from the link; anything else is ignored", () => {
    expect(bodyQuery("?range=month&date=2026-12-03")).toEqual({ range: "month", date: "2026-12-03" });
    expect(bodyQuery("?range=month")).toEqual({ range: "month", date: null });
    expect(bodyQuery("?range=year&date=2026-12-03")).toEqual({ range: "day", date: null });
    expect(bodyQuery("?range=month&date=2026-02-30")).toEqual({ range: "month", date: null });
    expect(bodyQuery("")).toEqual({ range: "day", date: null });
  });
});

describe("agenda status words: kind, never blaming (PRD D23)", () => {
  test("each status from the server has a short word", () => {
    expect(AGENDA_STATUS).toEqual({
      completed: "Completed", pending: "Pending", snoozed: "Snoozed", upcoming: "Upcoming", not_yet: "Not yet", passed: "Passed",
    });
    for (const w of Object.values(AGENDA_STATUS)) expect(w.toLowerCase()).not.toMatch(/miss|fail|skip|late/);
  });
});
