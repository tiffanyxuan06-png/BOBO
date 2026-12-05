// GET /api/report: "My 7-day report" (PRD F05, F13). Facts and counts from the user's own rows; never chat text.
// Fake clock; timezone Asia/Kuala_Lumpur (UTC+8). Today = 30 Nov 2026, so the week is 24–30 Nov.
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-report-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
if (!db.filename.startsWith(tmpdir())) throw new Error("report.test.ts must run on a temp database");

const local = (day: string, hhmm: string) => new Date(Date.parse(`${day}T${hhmm}:00+08:00`)).toISOString();
beforeEach(() => setSystemTime(new Date(local("2026-11-30", "22:00"))));
afterEach(() => setSystemTime());

let n = 0;
async function get(path: string, cookie?: string) {
  const url = new URL(path, "http://localhost");
  const res = await handleApi(new Request(url, { headers: cookie ? { cookie } : {} }), url, `10.6.0.${++n % 250}`);
  return { status: res.status, body: (await res.json()) as any };
}
async function newUser() {
  const name = `report_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, `10.6.9.${n % 250}`);
  return { id: ((await res.clone().json()) as any).user.id as number, cookie: res.headers.get("set-cookie")!.split(";")[0]! };
}
type U = Awaited<ReturnType<typeof newUser>>;
const mood = (u: U, at: string, m: string, o: { i?: number; note?: string; tags?: string[]; source?: string } = {}) =>
  db.query("INSERT INTO moods (profile_id, mood, intensity, note, tags, source, logged_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(u.id, m, o.i ?? 3, o.note ?? null, JSON.stringify(o.tags ?? []), o.source ?? "user", at);
const log = (u: U, at: string, type: string) => db.query("INSERT INTO logs (profile_id, type, logged_at) VALUES (?, ?, ?)").run(u.id, type, at);
const signal = (u: U, at: string, v: { stress?: number; sleep?: number; steps?: number; workout?: number }) =>
  db.query("INSERT INTO body_signals (profile_id, measured_at, stress, sleep_block, steps, workout, source) VALUES (?, ?, ?, ?, ?, ?, 'demo')")
    .run(u.id, at, v.stress ?? null, v.sleep ?? 0, v.steps ?? null, v.workout ?? null);
const sleep = (u: U, day: string, blocks: number) => {
  for (let i = 0; i < blocks; i++) signal(u, new Date(Date.parse(local(day, "00:00")) + i * 900_000).toISOString(), { sleep: 1 });
};
const memory = (u: U, day: string, title: string) =>
  db.query("INSERT INTO memories (profile_id, title, text, memory_date) VALUES (?, ?, 'text', ?)").run(u.id, title, day);
const report = async (u: U) => (await get("/api/report", u.cookie)).body;

describe("GET /api/report", () => {
  test("signed out → 401; no data → an empty report, nothing invented", async () => {
    expect((await get("/api/report")).status).toBe(401);
    const r = await report(await newUser());
    expect(r).toMatchObject({ start: "2026-11-24", end: "2026-11-30", lighter: [], harder: [], patterns: null, sources: [] });
    expect(r.based_on).toEqual({ checkins: 0, checkin_days: 0, days_needed: 5, watch_days: 0, logs: 0, memories: 0 });
  });

  test("a check-in shows the user's own words and that day's data", async () => {
    const u = await newUser();
    mood(u, local("2026-11-29", "16:00"), "stressed", { i: 4, note: "Final exam tomorrow", tags: ["exams", "stress_check"] });
    mood(u, local("2026-11-28", "20:30"), "happy", { tags: ["friends"] });
    sleep(u, "2026-11-29", 20);
    signal(u, local("2026-11-29", "15:30"), { stress: 80, steps: 500 });
    signal(u, local("2026-11-29", "09:00"), { stress: 10, workout: 1 });
    log(u, local("2026-11-29", "12:00"), "meal");
    log(u, local("2026-11-29", "13:00"), "water");
    memory(u, "2026-11-29", "Study night");
    const r = await report(u);
    expect(r.harder).toEqual([{
      date: "2026-11-29", time: "16:00", mood: "stressed", intensity: 4, note: "Final exam tomorrow", tags: ["exams"],
      near: { level: "busy", stress: 80 }, // 5 bands (UI · C52): 61–80 busy
      day: { sleep_minutes: 300, steps: 500, workout_minutes: 15, logs: { meal: 1, water: 1 } },
      memories: ["Study night"],
    }]);
    expect(r.lighter).toHaveLength(1);
    expect(r.lighter[0]).toMatchObject({ mood: "happy", tags: ["friends"], near: null, day: { sleep_minutes: null, steps: null, workout_minutes: null, logs: {} }, memories: [] });
    expect(r.based_on).toEqual({ checkins: 2, checkin_days: 2, days_needed: 5, watch_days: 1, logs: 2, memories: 1 });
    expect(r.patterns).toBeNull(); // under 5 days
    expect(r.sources).toEqual(["demo", "manual"]);
  });

  test("never reads chats or other people; outside the week, AI labels and the future are left out", async () => {
    const u = await newUser();
    const other = await newUser();
    mood(other, local("2026-11-29", "10:00"), "sad", { note: "someone else" });
    mood(u, local("2026-11-23", "10:00"), "sad", { note: "too old" });
    mood(u, local("2026-11-30", "23:00"), "sad", { note: "not yet" });
    mood(u, local("2026-11-29", "10:00"), "sad", { note: "a guess", source: "ai" });
    db.query("INSERT INTO messages (profile_id, sender, text) VALUES (?, 'user', 'secret chat words')").run(u.id);
    const r = await report(u);
    expect([r.lighter, r.harder]).toEqual([[], []]);
    const text = JSON.stringify(r);
    for (const w of ["someone else", "too old", "not yet", "a guess", "secret chat"]) expect(text).not.toContain(w);
  });

  test("memory off → no memories; a crisis note or title is never repeated back", async () => {
    const u = await newUser();
    mood(u, local("2026-11-29", "10:00"), "sad", { note: "I want to end it all", tags: ["kill myself", "exams"] });
    memory(u, "2026-11-29", "I don't want to live");
    memory(u, "2026-11-29", "Beach day");
    const r = await report(u);
    expect(r.harder[0]).toMatchObject({ note: null, tags: ["exams"], memories: ["Beach day"] });
    db.query("UPDATE profiles SET memory_mode = 'off' WHERE id = ?").run(u.id);
    const off = await report(u);
    expect(off.harder[0].memories).toEqual([]);
    expect(off.based_on.memories).toBe(0);
  });

  test("5 check-in days → patterns as counts and averages", async () => {
    const u = await newUser();
    for (const [d, m, t, b] of [["24", "happy", "friends", 30], ["25", "calm", "friends", 28], ["26", "stressed", "exams", 20], ["27", "sad", "exams", 18], ["28", "tired", "work", 22]] as const) {
      mood(u, local(`2026-11-${d}`, "20:00"), m, { tags: [t] });
      sleep(u, `2026-11-${d}`, b);
    }
    signal(u, local("2026-11-26", "19:30"), { stress: 85 });
    const r = await report(u);
    expect(r.patterns).toEqual({
      tags: [{ group: "lighter", tag: "friends", count: 2, total: 2 }, { group: "harder", tag: "exams", count: 2, total: 3 }],
      sleep: { lighter: { minutes: 435, days: 2 }, harder: { minutes: 300, days: 3 } },
      watch: { harder: { count: 1, total: 1 } },
      // 5 Dec: possible reasons — each held for ≥ 2 check-ins and ≥ half of its group (stress: only 1 of 3, so not shown).
      // `other`: the same thing in the other mood group (with vs without), e.g. no short nights on the 2 happier days.
      reasons: [
        { group: "harder", kind: "tag", count: 2, total: 3, tag: "exams", note: null, other: { count: 0, total: 2 } },
        { group: "harder", kind: "short_sleep", count: 3, total: 3, note: null, other: { count: 0, total: 2 } },
        { group: "lighter", kind: "tag", count: 2, total: 2, tag: "friends", note: null, other: { count: 0, total: 3 } },
        { group: "lighter", kind: "good_sleep", count: 2, total: 2, note: null, other: { count: 0, total: 3 } },
      ],
    });
    expect(r.mood_counts).toEqual({ happy: 1, calm: 1, stressed: 1, sad: 1, tired: 1 });
    expect(r.previous).toBeNull(); // no check-ins the week before
  });

  test("a reason carries the user's own words; last week compares only with 3+ check-ins", async () => {
    const u = await newUser();
    for (const [d, m, note] of [["24", "sad", "Exam stress"], ["25", "sad", null], ["26", "happy", null], ["27", "calm", null], ["28", "sad", "So tired"]] as const) {
      mood(u, local(`2026-11-${d}`, "20:00"), m, { tags: [m === "sad" ? "exams" : "friends"], ...(note ? { note } : {}) });
    }
    for (const d of ["18", "19", "20"]) mood(u, local(`2026-11-${d}`, "20:00"), "happy");
    const r = await report(u);
    expect(r.patterns.reasons[0]).toMatchObject({ group: "harder", kind: "tag", tag: "exams", note: "So tired", other: { count: 0, total: 2 } }); // the newest note
    expect(r.previous).toEqual({ lighter: 3, harder: 0 });
  });

  test("with vs without: a tag just as common in good and hard moments is not a reason", async () => {
    const u = await newUser();
    for (const [d, m] of [["24", "sad"], ["25", "sad"], ["26", "happy"], ["27", "calm"], ["28", "sad"]] as const) {
      mood(u, local(`2026-11-${d}`, "20:00"), m, { tags: ["work"] }); // "work" in every check-in, whatever the mood
    }
    expect((await report(u)).patterns.reasons).toEqual([]);
  });

  test("today's unfinished sleep is left out of the sleep comparison", async () => {
    const u = await newUser();
    for (const [d, m, b] of [["25", "happy", 28], ["26", "sad", 28], ["27", "sad", 28], ["28", "calm", 28], ["30", "happy", 4]] as const) {
      mood(u, local(`2026-11-${d}`, "20:00"), m);
      sleep(u, `2026-11-${d}`, b);
    }
    expect((await report(u)).patterns.sleep).toBeNull();
  });

  test("days with both kinds of check-in are left out of the sleep comparison", async () => {
    const u = await newUser();
    for (const d of ["24", "25", "26", "27", "28"]) {
      mood(u, local(`2026-11-${d}`, "09:00"), "happy");
      mood(u, local(`2026-11-${d}`, "20:00"), "sad");
      sleep(u, `2026-11-${d}`, 20);
    }
    expect((await report(u)).patterns.sleep).toBeNull();
  });
});

describe("GET /api/body: the week and workouts", () => {
  test("workout minutes, today, the latest day with readings and a 7-day row of moods and sleep", async () => {
    const u = await newUser();
    sleep(u, "2026-11-28", 24);
    signal(u, local("2026-11-28", "18:00"), { stress: 40, workout: 1 });
    signal(u, local("2026-11-28", "18:15"), { stress: 40, workout: 1 });
    mood(u, local("2026-11-28", "20:00"), "sad", { i: 5 });
    mood(u, local("2026-11-28", "21:00"), "calm", { i: 2 });
    const today = (await get("/api/body", u.cookie)).body;
    expect(today).toMatchObject({ date: "2026-11-30", today: "2026-11-30", latest: "2026-11-28" });
    expect(today.summary.workout_minutes).toBeNull();
    expect(today.week).toHaveLength(7);
    expect(today.week[4]).toEqual({ date: "2026-11-28", hrv: null, sleep_minutes: 360, mood: "calm", intensity: 2 });
    expect(today.week[6]).toEqual({ date: "2026-11-30", hrv: null, sleep_minutes: null, mood: null, intensity: null });
    expect((await get("/api/body?date=2026-11-28", u.cookie)).body.summary.workout_minutes).toBe(30);
  });
});
