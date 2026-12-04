// One-time reminders on Home (team decision, 5 Dec 2026): date and time helpers in the user's own time zone.
import { expect, test } from "bun:test";
import { addDays, dayWord, localDay, localHm, nextHour } from "../public/js/reminder_rules.js";

const KL = "Asia/Kuala_Lumpur"; // UTC+8
test("local day and time follow the user's time zone, not UTC", () => {
  const ms = Date.parse("2026-11-30T17:30:00Z"); // 01:30 on 1 Dec in KL
  expect(localDay(ms, KL)).toBe("2026-12-01");
  expect(localHm(ms, KL)).toBe("01:30");
});
test("the form starts at the next full hour; after 23:00 it moves to tomorrow", () => {
  expect(nextHour(Date.parse("2026-11-30T04:45:00Z"), KL)).toEqual({ date: "2026-11-30", time: "13:00" });
  expect(nextHour(Date.parse("2026-11-30T15:20:00Z"), KL)).toEqual({ date: "2026-12-01", time: "00:00" });
});
test("today / tomorrow words, and adding days across a month end", () => {
  expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
  expect(dayWord("2026-11-30", "2026-11-30")).toBe("today");
  expect(dayWord("2026-12-01", "2026-11-30")).toBe("tomorrow");
  expect(dayWord("2026-12-03", "2026-11-30")).toBeNull();
});

// The form's limits come from the server (GET /api/reminders → custom.limits): no copy of those numbers in the browser.
import { installDom, settle } from "./fake_dom";
import { myReminders } from "../public/js/views/my_reminders.js";

test("Home reminders form uses the server's limits: letters, how far ahead, and how many at once", async () => {
  installDom();
  const store: any = { state: { model: { settings: { timezone: KL }, reminders_due: [] } }, subscribe: () => () => {} };
  const api: any = { reminders: async () => ({ custom: { upcoming: [{ id: 1, label: "Tea", remind_at: "2026-11-30T08:00:00Z", due: false }], history: [], limits: { label_max: 12, days_ahead: 5, max_active: 1 } } }) };
  const { node, stop } = myReminders({ api, store });
  await settle();
  expect(node.querySelector("#my-rem-label").maxLength).toBe(12);
  expect(node.querySelector("label[for=my-rem-label]").textContent).toContain("12 letters");
  expect(node.querySelector(".my-rem-add").disabled).toBe(true); // 1 waiting = the server's max
  expect(node.querySelector(".my-rem-full").hidden).toBe(false);
  stop();
});
