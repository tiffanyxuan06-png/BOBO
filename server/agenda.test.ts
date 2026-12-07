// Body → Month: the selected day's agenda (GET /api/agenda?date=). Fake clock. Profile timezone Asia/Kuala_Lumpur
// (UTC+8). Reminders, check-ins and saved memories of one local day; never care logs (water, meals, sleep...).
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-agenda-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
if (!db.filename.startsWith(tmpdir())) throw new Error("agenda.test.ts must run on a temp database");

const MIN = 60_000;
const TODAY = "2026-11-30";
const local = (hhmm: string, day = TODAY) => {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(Date.parse(`${day}T00:00:00Z`) + ((h - 8) * 60 + m) * MIN).toISOString();
};
const at = (iso: string) => setSystemTime(new Date(iso));
beforeEach(() => at(local("12:45")));
afterEach(() => setSystemTime());

let n = 0;
async function call(method: string, path: string, body?: unknown, cookie?: string) {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.8.0.${++n % 250}`);
  const text = await res.text();
  return { status: res.status, body: (text ? JSON.parse(text) : null) as any };
}
async function newUser() {
  const name = `ag_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, "10.8.9.1");
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  const id = ((await res.json()) as any).user.id as number;
  await call("POST", "/api/pet/name", { name: "Kiko" }, cookie);
  return { id, cookie, name };
}
type U = Awaited<ReturnType<typeof newUser>>;
const agenda = (u: U, date: string) => call("GET", `/api/agenda?date=${date}`, undefined, u.cookie);
const titles = (r: any) => r.body.reminders.map((x: any) => `${x.time} ${x.title} ${x.status}`);

describe("GET /api/agenda: guards", () => {
  test("signed in only; a real day; up to a year ahead", async () => {
    const u = await newUser();
    expect((await call("GET", `/api/agenda?date=${TODAY}`)).status).toBe(401);
    for (const bad of ["", "2026-02-30", "yesterday", "2026-11-30T00:00"]) {
      expect((await call("GET", `/api/agenda?date=${encodeURIComponent(bad)}`, undefined, u.cookie)).status).toBe(400);
    }
    expect((await agenda(u, "2027-11-30")).status).toBe(200); // 365 days ahead
    expect((await agenda(u, "2027-12-02")).status).toBe(400);
  });

  test("an empty day is a friendly empty agenda, with today's date for the screen", async () => {
    const u = await newUser();
    const r = await agenda(u, "2026-10-01");
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ date: "2026-10-01", today: TODAY, reminders: [], checkins: [], memories: [] });
  });
});

describe("your one-time reminders: title, time and status on their own day", () => {
  test("upcoming → pending → snoozed → completed; another day's stays on its day", async () => {
    const u = await newUser();
    expect((await call("POST", "/api/reminders", { label: "Call mum", date: TODAY, time: "13:00" }, u.cookie)).status).toBe(201);
    expect((await call("POST", "/api/reminders", { label: "Dentist", date: "2026-12-03", time: "09:15" }, u.cookie)).status).toBe(201);
    const mine = (r: any) => r.body.reminders.filter((x: any) => x.kind === "custom");

    expect(mine(await agenda(u, TODAY))).toEqual([expect.objectContaining({ kind: "custom", title: "Call mum", time: "13:00", status: "upcoming" })]);
    expect(mine(await agenda(u, "2026-12-03"))).toEqual([expect.objectContaining({ title: "Dentist", time: "09:15", status: "upcoming" })]);

    at(local("13:05"));
    const id = mine(await agenda(u, TODAY))[0].id;
    expect(mine(await agenda(u, TODAY))[0].status).toBe("pending");
    expect((await call("POST", `/api/reminders/custom/${id}/respond`, { reply: "later", minutes: 30 }, u.cookie)).status).toBe(200);
    expect(mine(await agenda(u, TODAY))[0].status).toBe("snoozed");
    at(local("13:40"));
    expect(mine(await agenda(u, TODAY))[0].status).toBe("pending"); // the snooze ended
    expect((await call("POST", `/api/reminders/custom/${id}/respond`, { reply: "done" }, u.cookie)).status).toBe(200);
    expect(mine(await agenda(u, TODAY))[0].status).toBe("completed");
  });

  test("Not yet is its own status; a day that ended unanswered says passed (no blame words)", async () => {
    const u = await newUser();
    await call("POST", "/api/reminders", { label: "Stretch", date: TODAY, time: "13:00" }, u.cookie);
    await call("POST", "/api/reminders", { label: "Read", date: TODAY, time: "14:00" }, u.cookie);
    at(local("14:10"));
    const list = (await agenda(u, TODAY)).body.reminders.filter((x: any) => x.kind === "custom");
    await call("POST", `/api/reminders/custom/${list[0].id}/respond`, { reply: "not_yet" }, u.cookie);
    at(local("09:00", "2026-12-01"));
    const past = (await agenda(u, TODAY)).body.reminders.filter((x: any) => x.kind === "custom");
    expect(past.map((x: any) => [x.title, x.status])).toEqual([["Stretch", "not_yet"], ["Read", "passed"]]);
  });
});

describe("routine reminders: scheduled times, never activity logs", () => {
  test("today: each time with its status; Done shows completed", async () => {
    const u = await newUser();
    const r = await agenda(u, TODAY);
    const meal = r.body.reminders.filter((x: any) => x.type === "meal");
    expect(meal.map((x: any) => [x.time, x.status])).toEqual([["12:30", "pending"], ["19:00", "upcoming"]]);
    const water = r.body.reminders.filter((x: any) => x.type === "water");
    expect(water.map((x: any) => [x.time, x.status])).toEqual([["10:00", "pending"], ["15:00", "upcoming"]]);
    expect(meal[0]).toMatchObject({ kind: "routine", title: "🍙 Have you eaten yet?" });

    await call("POST", "/api/reminders/meal/respond", { reply: "done" }, u.cookie);
    await call("POST", "/api/reminders/water/respond", { reply: "later", minutes: 30 }, u.cookie);
    const after = await agenda(u, TODAY);
    expect(after.body.reminders.find((x: any) => x.type === "meal" && x.time === "12:30").status).toBe("completed");
    expect(after.body.reminders.find((x: any) => x.type === "water" && x.time === "10:00").status).toBe("snoozed");
    // sorted by time
    const times = after.body.reminders.map((x: any) => x.time);
    expect(times).toEqual([...times].sort());
  });

  test("an earlier time today that was never answered says passed", async () => {
    const u = await newUser();
    at(local("16:30"));
    const water = (await agenda(u, TODAY)).body.reminders.filter((x: any) => x.type === "water");
    expect(water.map((x: any) => [x.time, x.status])).toEqual([["10:00", "passed"], ["15:00", "pending"]]);
  });

  test("a future day lists the turned-on times as upcoming; a turned-off type is left out", async () => {
    const u = await newUser();
    await call("PATCH", "/api/reminders/walk", { enabled: false }, u.cookie);
    const r = await agenda(u, "2026-12-05");
    expect(r.body.reminders.every((x: any) => x.status === "upcoming")).toBe(true);
    expect(r.body.reminders.some((x: any) => x.type === "walk")).toBe(false);
    expect(r.body.reminders.some((x: any) => x.type === "meal" && x.time === "19:00")).toBe(true);
  });

  test("a past day shows only the reminder times answered Done (BOBO keeps no other history)", async () => {
    const u = await newUser();
    await call("POST", "/api/reminders/meal/respond", { reply: "done" }, u.cookie);
    await call("POST", "/api/logs", { type: "water", client_time: local("12:40"), client_id: "w-1" }, u.cookie); // a care log, not a reminder
    at(local("10:00", "2026-12-01"));
    const r = await agenda(u, TODAY);
    expect(titles(r)).toEqual(["12:30 🍙 Have you eaten yet? completed"]);
  });
});

describe("check-ins and saved memories of the day; no health logs", () => {
  test("the day's check-ins (time, mood, intensity) and memories (id, title); care logs never appear", async () => {
    const u = await newUser();
    expect((await call("POST", "/api/moods", { mood: "calm", intensity: 3 }, u.cookie)).status).toBe(201);
    const mem = await call("POST", "/api/memories", { title: "Beach walk", text: "Sunset with Ana", mood: "happy" }, u.cookie);
    expect(mem.status).toBe(201);
    await call("POST", "/api/logs", { type: "meal", value: "Nasi lemak", client_time: local("12:40"), client_id: "m-1" }, u.cookie);

    const r = await agenda(u, TODAY);
    expect(r.body.checkins).toEqual([{ time: "12:45", mood: "calm", intensity: 3 }]);
    expect(r.body.memories).toEqual([{ id: mem.body.memory.id, title: "Beach walk", mood: "happy" }]);
    const raw = JSON.stringify(r.body);
    expect(raw).not.toContain("Nasi lemak");
    expect(raw).not.toContain("Sunset with Ana"); // the memory's text stays on its own page
    expect(Object.keys(r.body).sort()).toEqual(["checkins", "date", "memories", "reminders", "today"]);
    expect((await agenda(u, "2026-11-29")).body.checkins).toEqual([]);
  });

  test("own rows only: another account's reminders, check-ins and memories never show", async () => {
    const a = await newUser();
    const b = await newUser();
    await call("POST", "/api/moods", { mood: "sad", intensity: 4 }, a.cookie);
    await call("POST", "/api/memories", { title: "Private thing", text: "secret", mood: "sad" }, a.cookie);
    await call("POST", "/api/reminders", { label: "A's plan", date: TODAY, time: "18:00" }, a.cookie);
    const r = await agenda(b, TODAY);
    expect(r.body.checkins).toEqual([]);
    expect(r.body.memories).toEqual([]);
    expect(JSON.stringify(r.body)).not.toContain("A's plan");
  });
});
