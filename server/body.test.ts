// Prompt 4-B: GET /api/body, the 1-tap stress check (due rule + POST /api/stress-check).
// PRD F13; TRD §5.6; App Flow S16, S17, Journey 5. Fake clock; timezone Asia/Kuala_Lumpur (UTC+8).
// Team decisions (30 Nov): "busy" saves no mood; a steps spike = ≥ 1000 steps in a 15-min reading; after an
// answer, a FRESH 30 min above 75 is needed; the demo slider writes the value at now, −15 and −30 min.
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-body-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
if (!db.filename.startsWith(tmpdir())) throw new Error("body.test.ts must run on a temp database");

const MIN = 60_000;
const local = (hhmm: string, day = "2026-11-30") => {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(Date.parse(`${day}T00:00:00Z`) + ((h - 8) * 60 + m) * MIN).toISOString();
};
const at = (iso: string) => setSystemTime(new Date(iso));
beforeEach(() => at(local("14:00")));
afterEach(() => setSystemTime());

let n = 0;
async function call(method: string, path: string, body?: unknown, cookie?: string) {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.5.0.${++n % 250}`);
  return { status: res.status, body: (await res.json()) as any };
}
async function newUser() {
  const name = `body_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, "10.5.9.1");
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  const id = ((await res.json()) as any).user.id as number;
  await call("POST", "/api/pet/name", { name: "BOBO" }, cookie);
  return { id, cookie };
}
type U = Awaited<ReturnType<typeof newUser>>;
const signal = (u: U, iso: string, v: { stress?: number | null; hrv?: number | null; sleep?: 0 | 1; steps?: number | null; workout?: 0 | 1 }) =>
  db.query("INSERT INTO body_signals (profile_id, measured_at, stress, hrv, sleep_block, steps, workout, source) VALUES (?, ?, ?, ?, ?, ?, ?, 'demo')")
    .run(u.id, iso, v.stress ?? null, v.hrv ?? null, v.sleep ?? 0, v.steps ?? null, v.workout ?? 0);
const high30 = (u: U, endHHMM: string, value = 82, day?: string) => {
  const end = Date.parse(local(endHHMM, day));
  for (const back of [30, 15, 0]) signal(u, new Date(end - back * MIN).toISOString(), { stress: value, steps: 20 });
};
const due = (u: U) => call("GET", "/api/me", undefined, u.cookie).then((r) => r.body.stress_check_due);
const answer = (u: U, a: string) => call("POST", "/api/stress-check", { answer: a }, u.cookie);

describe("impossible calendar days are a 400, never a crash (6 Dec bug hunt)", () => {
  // Bun's Date.parse rolls 2026-02-30 over to 2 Mar instead of NaN, so the old check let it through and
  // bodyDay crashed looking the day up (500). Every date-taking route now asks isRealDay.
  test("Body day / week / month, report, memories week: 30 Feb, 31 Apr, 29 Feb 2026 → 400; 29 Feb 2028 is fine", async () => {
    const u = await newUser();
    for (const bad of ["2026-02-30", "2026-04-31", "2026-02-29"]) {
      for (const path of [`/api/body?date=${bad}`, `/api/body?range=week&date=${bad}`, `/api/body?range=month&date=${bad}`, `/api/report?date=${bad}`, `/api/memories?week=${bad}`]) {
        expect([path, (await call("GET", path, undefined, u.cookie)).status]).toEqual([path, 400]);
      }
    }
    expect((await call("GET", "/api/body?date=2028-02-29", undefined, u.cookie)).status).toBe(200);
  });
});

describe("GET /api/body?date=", () => {
  test("96 bars (15 min); missing data is a gap (null), never 0; levels in words", async () => {
    const u = await newUser();
    signal(u, local("09:00"), { stress: 20, steps: 300 });
    signal(u, local("09:15"), { stress: 60, steps: 150 });
    signal(u, local("13:30"), { stress: 90, steps: 40 });
    const r = await call("GET", "/api/body?date=2026-11-30", undefined, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.bars).toHaveLength(96);
    expect(r.body.bars[36]).toEqual({ time: "09:00", stress: 20, level: "relaxed", sleep: false, steps: 300, mood: null });
    expect(r.body.bars[37]).toMatchObject({ time: "09:15", stress: 60, level: "steady" }); // 5 bands (UI · C52)
    expect(r.body.bars[54]).toMatchObject({ time: "13:30", stress: 90, level: "high" });
    expect(r.body.bars[0]).toEqual({ time: "00:00", stress: null, level: "none", sleep: false, steps: null, mood: null });
    expect(r.body.bars.filter((b: any) => b.stress === 0)).toEqual([]);
    expect(r.body.sources).toEqual(["demo"]);
  });

  test("sleep blocks, mood dots, 7-day HRV (gaps null) and the summary", async () => {
    const u = await newUser();
    for (const t of ["00:00", "00:15", "00:30", "06:45"]) signal(u, local(t), { stress: 15, sleep: 1, steps: 0 });
    signal(u, local("10:00"), { stress: 70, steps: 900 });
    signal(u, local("11:00"), { stress: 30, steps: 100 });
    signal(u, local("07:00", "2026-11-28"), { hrv: 52 });
    signal(u, local("07:00", "2026-11-30"), { hrv: 48 });
    db.query("INSERT INTO moods (profile_id, mood, intensity, logged_at) VALUES (?, 'calm', 2, ?)").run(u.id, local("10:05"));
    const b = (await call("GET", "/api/body?date=2026-11-30", undefined, u.cookie)).body;
    expect(b.sleep).toEqual([{ from: "00:00", to: "00:45" }, { from: "06:45", to: "07:00" }]);
    expect(b.moods).toEqual([{ time: "10:05", mood: "calm", intensity: 2, bar: 40 }]);
    expect(b.bars[40].mood).toBe("calm");
    expect(b.hrv).toEqual([
      { date: "2026-11-24", hrv: null }, { date: "2026-11-25", hrv: null }, { date: "2026-11-26", hrv: null },
      { date: "2026-11-27", hrv: null }, { date: "2026-11-28", hrv: 52 }, { date: "2026-11-29", hrv: null }, { date: "2026-11-30", hrv: 48 },
    ]);
    expect(b.summary).toEqual({
      sleep_minutes: 60, steps: 1000, workout_minutes: 0, calmest: { time: "00:00", stress: 15 }, busiest: { time: "10:00", stress: 70 }, readings: 6,
      active_kcal: null, // only a real Apple Watch sync has it (5 Dec)
    });
  });

  test("no data → empty bars and a null summary (the screen shows its empty state)", async () => {
    const u = await newUser();
    const b = (await call("GET", "/api/body", undefined, u.cookie)).body;
    expect(b.date).toBe("2026-11-30"); // default: the user's today
    expect(b.has_data).toBe(false);
    expect(b.summary).toEqual({ sleep_minutes: null, steps: null, workout_minutes: null, calmest: null, busiest: null, readings: 0, active_kcal: null });
  });

  test("own data only; bad date → 400; signed out → 401", async () => {
    const u = await newUser();
    const other = await newUser();
    signal(other, local("09:00"), { stress: 99 });
    expect((await call("GET", "/api/body?date=2026-11-30", undefined, u.cookie)).body.has_data).toBe(false);
    expect((await call("GET", "/api/body?date=30-11-2026", undefined, u.cookie)).status).toBe(400);
    expect((await call("GET", "/api/body")).status).toBe(401);
  });
});

describe("stress check due rule (TRD §5.6)", () => {
  test("seeded 30 min above 75 → due; with a steps spike → not due", async () => {
    const u = await newUser();
    high30(u, "14:00");
    expect(await due(u)).toBe(true);
    const v = await newUser();
    high30(v, "14:00");
    signal(v, local("13:50"), { stress: 85, steps: 1200 }); // walking: "probably from moving"
    expect(await due(v)).toBe(false);
  });

  test("not due: only 15 min high, one reading at 75, no recent reading, asleep, quiet hours", async () => {
    const short = await newUser();
    signal(short, local("13:45"), { stress: 90 });
    signal(short, local("14:00"), { stress: 90 });
    expect(await due(short)).toBe(false);

    const dip = await newUser();
    high30(dip, "14:00");
    signal(dip, local("13:50"), { stress: 75 });
    expect(await due(dip)).toBe(false);

    const old = await newUser();
    high30(old, "13:00");
    expect(await due(old)).toBe(false); // the last reading is an hour old

    const asleep = await newUser();
    high30(asleep, "14:00");
    signal(asleep, local("13:55"), { stress: 80, sleep: 1 });
    expect(await due(asleep)).toBe(false);

    const night = await newUser();
    at(local("23:30"));
    high30(night, "23:30");
    expect(await due(night)).toBe(false);
  });

  test("max 3 a day (every shown sheet counts, Not now too); a new day starts again", async () => {
    const u = await newUser();
    for (const [i, t] of ["10:00", "11:00", "12:00"].entries()) {
      at(local(t));
      high30(u, t);
      expect(await due(u)).toBe(true);
      expect((await answer(u, i === 0 ? "not_now" : "calm")).status).toBe(200);
    }
    at(local("14:00"));
    high30(u, "14:00");
    expect(await due(u)).toBe(false);
    expect((db.query("SELECT stress_checks_count FROM profiles WHERE id = ?").get(u.id) as any).stress_checks_count).toBe(3);
    at(local("10:00", "2026-12-01"));
    high30(u, "10:00", 82, "2026-12-01");
    expect(await due(u)).toBe(true);
  });

  test("after an answer, a FRESH 30 min above 75 is needed before asking again", async () => {
    const u = await newUser();
    high30(u, "14:00");
    await answer(u, "not_now");
    at(local("14:15"));
    signal(u, local("14:15"), { stress: 88 });
    expect(await due(u)).toBe(false); // still high, but not 30 fresh minutes yet
    at(local("14:31"));
    for (const t of ["14:01", "14:16", "14:31"]) signal(u, local(t), { stress: 88 });
    expect(await due(u)).toBe(true);
  });

  test("high stress alone never triggers safety mode", async () => {
    const u = await newUser();
    high30(u, "14:00", 100);
    await call("GET", "/api/me", undefined, u.cookie);
    await answer(u, "stressed");
    expect((db.query("SELECT safety_mode FROM profiles WHERE id = ?").get(u.id) as any).safety_mode).toBe(0);
  });

  test("the demo slider writes 30 minutes (now, −15, −30), so the check appears in demo scene 2", async () => {
    const u = await newUser();
    db.query("UPDATE profiles SET is_demo = 1 WHERE id = ?").run(u.id);
    const r = await call("POST", "/api/demo/stress", { value: 90 }, u.cookie);
    expect(r.status).toBe(200);
    expect((db.query("SELECT count(*) n FROM body_signals WHERE profile_id = ? AND stress = 90").get(u.id) as any).n).toBe(3);
    expect(await due(u)).toBe(true);
  });

  test("…even when the demo week already has calm readings in those 30 minutes (the slider overrides them)", async () => {
    const u = await newUser();
    db.query("UPDATE profiles SET is_demo = 1 WHERE id = ?").run(u.id);
    for (const t of ["13:30", "13:45", "14:00"]) signal(u, local(t), { stress: 30, steps: 200 }); // the seed's own week
    signal(u, local("13:00"), { stress: 30, steps: 200 }); // older than the window: left as it was
    await call("POST", "/api/demo/stress", { value: 90 }, u.cookie);
    expect(await due(u)).toBe(true);
    const kept = db.query("SELECT stress, steps FROM body_signals WHERE profile_id = ? AND measured_at = ?").get(u.id, local("13:45")) as any;
    expect(kept).toEqual({ stress: 90, steps: 200 }); // stress overridden, steps kept
    expect((db.query("SELECT stress FROM body_signals WHERE profile_id = ? AND measured_at = ?").get(u.id, local("13:00")) as any).stress).toBe(30);
  });
});

describe("POST /api/stress-check (S17 chips save intensity 3)", () => {
  const moods = (u: U) => db.query("SELECT mood, intensity, source FROM moods WHERE profile_id = ?").all(u.id);
  const shield = (u: U) => (db.query("SELECT shield_until FROM profiles WHERE id = ?").get(u.id) as any).shield_until;

  test("calm → mood calm at intensity 3 (user-reported)", async () => {
    const u = await newUser();
    const r = await answer(u, "calm");
    expect(r.body).toMatchObject({ answer: "calm", offerHardDayNudge: false });
    expect(moods(u)).toEqual([{ mood: "calm", intensity: 3, source: "user" }]);
  });

  test("stressed → mood stressed at 3; offers the hard-day nudge; never starts the shield", async () => {
    const u = await newUser();
    const r = await answer(u, "stressed");
    expect(r.body).toMatchObject({ answer: "stressed", offerHardDayNudge: true });
    expect(moods(u)).toEqual([{ mood: "stressed", intensity: 3, source: "user" }]);
    expect(shield(u)).toBeNull();
  });

  test("busy and not now save no mood (team decision), but each counts toward 3 a day", async () => {
    const u = await newUser();
    await answer(u, "busy");
    await answer(u, "not_now");
    expect(moods(u)).toEqual([]);
    expect((db.query("SELECT stress_checks_count FROM profiles WHERE id = ?").get(u.id) as any).stress_checks_count).toBe(2);
    expect(shield(u)).toBeNull();
  });

  test("bad answer → 400; signed out → 401", async () => {
    const u = await newUser();
    expect((await answer(u, "panicking")).status).toBe(400);
    expect((await call("POST", "/api/stress-check", { answer: "calm" })).status).toBe(401);
  });
});
