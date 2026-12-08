// Prompt 2-D: demo week seed, lazy nightly reset, Demo Controls routes (fake clock, temp DB).
// Times: Asia/Kuala_Lumpur (UTC+8). NOON = 1 Dec 12:00 MYT, outside the default quiet hours (23:00–08:00).
import { afterEach, beforeAll, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-demo-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
const { resetDemo, loadSeed } = await import("./demo");
const { seedDemo } = await import("../seed/demo");
if (!db.filename.startsWith(tmpdir())) throw new Error("demo.test.ts must run on a temp database");

const H = 3600_000;
const DAY = 24 * H;
const NOON = "2026-12-01T04:00:00.000Z"; // 12:00 MYT
const at = (iso: string) => setSystemTime(new Date(iso));
const plus = (iso: string, ms: number) => new Date(Date.parse(iso) + ms).toISOString();
afterEach(() => setSystemTime());

let n = 0;
async function call(method: string, path: string, body?: unknown, cookie?: string) {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.4.0.${++n % 250}`);
  return { status: res.status, body: (await res.json()) as any };
}
async function demoCookie(slot: "aina" | "jason") {
  const url = new URL("/api/demo-login", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slot }) }), url, "10.5.0.1");
  expect(res.status).toBe(200);
  return res.headers.get("set-cookie")!.split(";")[0];
}
async function realUser() {
  const name = `real_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, "10.6.0.1");
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  const id = ((await res.json()) as any).user.id as number;
  await call("POST", "/api/pet/name", { name: "BOBO" }, cookie);
  return { id, cookie };
}
const idOf = (slot: string) => (db.query("SELECT id FROM profiles WHERE demo_slot = ?").get(slot) as any).id as number;
const count = (sql: string, ...a: any[]) => (db.query(sql).get(...a) as any).n as number;

beforeAll(() => {
  at(NOON);
  seedDemo({ aina: "demo-pass-aina-1", jason: "demo-pass-jason-1", stage_aina: "demo-pass-stage-a", stage_jason: "demo-pass-stage-j" });
  setSystemTime();
});

// ---------- the seed file ----------

describe("seed/demo.json", () => {
  const seed = JSON.parse(readFileSync(join(import.meta.dir, "..", "seed", "demo.json"), "utf8"));
  test("7 days of watch data per account: stress / steps / sleep every 15 min, HRV, workouts", () => {
    for (const slot of ["aina", "jason"]) {
      const a = seed.accounts[slot];
      expect(a.days.map((d: any) => d.day)).toEqual([-6, -5, -4, -3, -2, -1, 0]);
      for (const d of a.days) {
        expect(d.stress).toHaveLength(96);
        expect(d.steps).toHaveLength(96);
        expect(d.sleep).toHaveLength(96);
        expect(typeof d.hrv).toBe("number");
        for (const s of d.stress) if (s !== null) expect(s >= 0 && s <= 100).toBe(true);
      }
      expect(a.days.some((d: any) => d.workouts.length > 0)).toBe(true);
      expect(a.days.some((d: any) => d.sleep.includes(1))).toBe(true);
    }
  });

  test("sleep differs night to night, and nobody walks in their sleep", () => {
    for (const slot of ["aina", "jason"]) {
      const days = seed.accounts[slot].days;
      const hours = days.map((d: any) => d.sleep.filter((v: number) => v === 1).length / 4);
      expect(new Set(hours).size).toBeGreaterThanOrEqual(5);
      for (const d of days) d.sleep.forEach((v: number, b: number) => v === 1 && expect(d.steps[b] ?? 0).toBe(0));
    }
  });

  test("missing data is a gap (null), never 0 (PRD F01)", () => {
    const stress = seed.accounts.aina.days.flatMap((d: any) => d.stress);
    expect(stress.filter((s: any) => s === null).length).toBeGreaterThan(0);
  });

  test("growth 850 (top level), a past pet that passed away from loneliness, Aina ↔ Jason partners", () => {
    for (const slot of ["aina", "jason"]) {
      expect(seed.accounts[slot].growth_points).toBe(850);
      expect(seed.accounts[slot].past_pet.cause).toBe("loneliness");
    }
    expect(seed.partners).toMatchObject({ aina: "jason", jason: "aina", stage_aina: "stage_jason", stage_jason: "stage_aina" });
  });
});

describe("the 90-day demo history", () => {
  test("older weeks are not copies: sleep changes from day to day, and asleep blocks have no steps", () => {
    for (const slot of ["aina", "jason"]) {
      const rows = db.query(
        `SELECT date(measured_at, '+8 hours') AS d, sum(sleep_block) * 15 AS mins, sum(CASE WHEN sleep_block = 1 AND steps > 0 THEN 1 ELSE 0 END) AS walking
           FROM body_signals WHERE profile_id = ? AND source = 'demo' GROUP BY d`,
      ).all(idOf(slot)) as { d: string; mins: number; walking: number }[];
      expect(rows.length).toBeGreaterThan(60);
      expect(new Set(rows.map((r) => r.mins)).size).toBeGreaterThanOrEqual(10);
      const sameAsWeekBefore = rows.slice(7).filter((r, i) => r.mins === rows[i].mins).length;
      expect(sameAsWeekBefore).toBeLessThan(rows.length / 2); // not one week copied over and over
      expect(rows.every((r) => r.walking === 0)).toBe(true);
    }
  });
});

// ---------- Aina's Home shows the demo week; the next day it is reloaded ----------

describe("Aina's Home shows the demo week", () => {
  test("after the seed, /api/me shows the week: stress look, growth 850: top level, all 7 colours unlocked (team decision 8 Dec), HP 100", async () => {
    at(NOON);
    resetDemo(idOf("aina"));
    const cookie = await demoCookie("aina");
    const me = (await call("GET", "/api/me", undefined, cookie)).body;
    expect(me.is_demo).toBe(true);
    expect(me.pet).toMatchObject({ hp: 100, status: "alive", revives_left: 3 });
    expect(me.growth.points).toBe(850);
    expect(me.growth.level).toBe(7);
    expect(me.growth.next_at).toBeNull();
    expect(me.growth.colours).toEqual(["red", "orange", "yellow", "green", "blue", "indigo", "violet"]); // all 7 levels reached
    expect(me.stress.level).not.toBe("none");
    expect(Date.parse(me.stress.measured_at)).toBeGreaterThan(Date.parse(NOON) - 30 * 60_000);
  });

  test("the week ends now: every row is in the past and labelled demo", () => {
    at(NOON);
    const id = idOf("aina");
    resetDemo(id);
    const now = new Date(NOON).toISOString();
    expect(count("SELECT count(*) AS n FROM body_signals WHERE profile_id = ?", id)).toBeGreaterThan(500);
    expect(count("SELECT count(*) AS n FROM body_signals WHERE profile_id = ? AND source <> 'demo'", id)).toBe(0);
    expect(count("SELECT count(*) AS n FROM body_signals WHERE profile_id = ? AND measured_at > ?", id, now)).toBe(0);
    expect(count("SELECT count(*) AS n FROM logs WHERE profile_id = ? AND source <> 'demo'", id)).toBe(0);
    expect(count("SELECT count(*) AS n FROM logs WHERE profile_id = ? AND logged_at > ?", id, now)).toBe(0);
    expect(count("SELECT count(*) AS n FROM body_signals WHERE profile_id = ? AND measured_at < ?", id, plus(NOON, -90 * DAY))).toBe(0); // 3 months of demo watch (QA 7 Dec)
    expect(count("SELECT count(*) AS n FROM body_signals WHERE profile_id = ? AND measured_at < ?", id, plus(NOON, -80 * DAY))).toBeGreaterThan(0);
    expect(count("SELECT count(*) AS n FROM moods WHERE profile_id = ?", id)).toBeGreaterThan(0);
    expect(count("SELECT count(*) AS n FROM memories WHERE profile_id = ?", id)).toBeGreaterThan(0);
  });

  test("logs and moods go back 90 days like the watch (team request 8 Dec); old moods carry no repeated note; same every reset", () => {
    at(NOON);
    const id = idOf("aina");
    resetDemo(id);
    const old = plus(NOON, -80 * DAY);
    expect(count("SELECT count(*) AS n FROM logs WHERE profile_id = ? AND logged_at < ?", id, old)).toBeGreaterThan(0);
    expect(count("SELECT count(*) AS n FROM logs WHERE profile_id = ? AND logged_at < ?", id, plus(NOON, -91 * DAY))).toBe(0);
    expect(count("SELECT count(*) AS n FROM moods WHERE profile_id = ? AND logged_at < ?", id, old)).toBeGreaterThan(0);
    expect(count("SELECT count(*) AS n FROM moods WHERE profile_id = ? AND logged_at < ? AND note IS NOT NULL", id, plus(NOON, -8 * DAY))).toBe(0);
    const total = count("SELECT count(*) AS n FROM logs WHERE profile_id = ?", id);
    expect(total).toBeGreaterThan(loadSeed().accounts.aina.logs.length * 8);
    resetDemo(id);
    expect(count("SELECT count(*) AS n FROM logs WHERE profile_id = ?", id)).toBe(total);
  });

  test("a past pet in the Memorial (cause loneliness) and Aina ↔ Jason are friends", () => {
    at(NOON);
    resetDemo(idOf("aina"));
    const m = db.query("SELECT m.name, m.cause, p.status FROM memorials m JOIN pets p ON p.id = m.pet_id WHERE m.profile_id = ?").get(idOf("aina")) as any;
    expect(m).toMatchObject({ name: "Kopi", cause: "loneliness", status: "dead" });
    expect(count(
      `SELECT count(*) AS n FROM friendships WHERE status = 'accepted' AND
         min(requester_id, addressee_id) = min(?1, ?2) AND max(requester_id, addressee_id) = max(?1, ?2)`,
      idOf("aina"), idOf("jason"),
    )).toBe(1);
  });

  test("the next day the data is reloaded on the first request (lazy, real MYT midnight)", async () => {
    at(NOON);
    const id = idOf("aina");
    resetDemo(id);
    const cookie = await demoCookie("aina");
    // A judge logs something and moves the clock today.
    await call("POST", "/api/logs", { type: "exercise", client_time: new Date().toISOString(), client_id: "judge-1" }, cookie);
    await call("POST", "/api/demo/fast-forward", { days: 1 }, cookie);
    expect(count("SELECT count(*) AS n FROM logs WHERE profile_id = ? AND client_id = 'judge-1'", id)).toBe(1);

    // Same day: no reset (fast-forward moved only BOBO's clock, not the real date).
    const same = (await call("GET", "/api/me", undefined, cookie)).body;
    expect(same.demo_refreshed).toBeFalsy();

    // Next real day, 00:05 MYT.
    at("2026-12-01T16:05:00.000Z");
    const next = (await call("GET", "/api/me", undefined, cookie)).body;
    expect(next.demo_refreshed).toBe(true);
    expect(next.pet).toMatchObject({ hp: 100, status: "alive" });
    expect(count("SELECT count(*) AS n FROM logs WHERE profile_id = ? AND client_id = 'judge-1'", id)).toBe(0);
    const p = db.query("SELECT clock_offset_ms, last_demo_reset_on FROM profiles WHERE id = ?").get(id) as any;
    expect(p).toEqual({ clock_offset_ms: 0, last_demo_reset_on: "2026-12-02" });
    const latest = (db.query("SELECT max(measured_at) AS t FROM body_signals WHERE profile_id = ?").get(id) as any).t;
    expect(Date.parse(latest)).toBeLessThanOrEqual(Date.parse("2026-12-01T16:05:00.000Z"));
    expect(Date.parse(latest)).toBeGreaterThan(Date.parse("2026-12-01T16:05:00.000Z") - 30 * 60_000);

    // A second request the same day doesn't reset again.
    expect((await call("GET", "/api/me", undefined, cookie)).body.demo_refreshed).toBeFalsy();
  });

  test("the reset is one transaction: if loading fails, nothing is deleted", () => {
    at(NOON);
    const id = idOf("jason");
    resetDemo(id);
    const before = count("SELECT count(*) AS n FROM body_signals WHERE profile_id = ?", id);
    const broken = structuredClone(loadSeed());
    broken.accounts.jason.logs.push({ day: -1, time: "09:00", type: "snack", value: null }); // fails the CHECK
    expect(() => resetDemo(id, broken)).toThrow();
    expect(count("SELECT count(*) AS n FROM body_signals WHERE profile_id = ?", id)).toBe(before);
    expect(count("SELECT count(*) AS n FROM pets WHERE profile_id = ? AND status = 'alive'", id)).toBe(1);
  });

  test("if the nightly reset fails, requests still work with yesterday's data (and it retries next time)", async () => {
    at(NOON);
    const id = idOf("aina");
    resetDemo(id);
    const cookie = await demoCookie("aina");
    const before = count("SELECT count(*) AS n FROM body_signals WHERE profile_id = ?", id);
    db.query("UPDATE profiles SET last_demo_reset_on = '2026-11-01' WHERE id = ?").run(id);
    db.run("CREATE TEMP TRIGGER demo_reset_breaks BEFORE DELETE ON logs BEGIN SELECT RAISE(ABORT, 'broken'); END");
    const errors: unknown[] = [];
    const realError = console.error;
    console.error = (...a: unknown[]) => void errors.push(a);
    try {
      const r = await call("GET", "/api/me", undefined, cookie);
      expect(r.status).toBe(200);
      expect(r.body.demo_refreshed).toBeFalsy();
      expect(count("SELECT count(*) AS n FROM body_signals WHERE profile_id = ?", id)).toBe(before); // rolled back
      expect(JSON.stringify(errors)).not.toContain("aina"); // the log line has no user data
    } finally {
      console.error = realError;
      db.run("DROP TRIGGER demo_reset_breaks");
    }
    expect((await call("GET", "/api/me", undefined, cookie)).body.demo_refreshed).toBe(true); // next request retries
  });

  test("resetting Aina never touches Jason's or a real user's rows", async () => {
    at(NOON);
    const real = await realUser();
    await call("POST", "/api/logs", { type: "meal", client_time: new Date().toISOString(), client_id: "real-1" }, real.cookie);
    const jasonLogs = count("SELECT count(*) AS n FROM logs WHERE profile_id = ?", idOf("jason"));
    resetDemo(idOf("aina"));
    expect(count("SELECT count(*) AS n FROM logs WHERE profile_id = ?", real.id)).toBe(1);
    expect(count("SELECT count(*) AS n FROM logs WHERE profile_id = ?", idOf("jason"))).toBe(jasonLogs);
  });
});

// ---------- Demo Controls ----------

describe("stress slider changes BOBO within 1 s", () => {
  test("POST /api/demo/stress writes a demo reading at now(user); /api/me shows the new look", async () => {
    at(NOON);
    resetDemo(idOf("aina"));
    const cookie = await demoCookie("aina");
    const t0 = performance.now();
    const r = await call("POST", "/api/demo/stress", { value: 90 }, cookie);
    expect(performance.now() - t0).toBeLessThan(1000);
    expect(r.status).toBe(200);
    expect(r.body.stress).toMatchObject({ level: "high", value: 90 });
    for (const [value, level] of [[10, "relaxed"], [40, "calm"], [60, "steady"], [70, "busy"]] as const) { // 5 bands (UI · C52)
      expect((await call("POST", "/api/demo/stress", { value }, cookie)).body.stress.level).toBe(level);
    }
    const row = db.query("SELECT source, stress FROM body_signals WHERE profile_id = ? ORDER BY id DESC LIMIT 1").get(idOf("aina")) as any;
    expect(row).toEqual({ source: "demo", stress: 70 });
  });

  test("the front-end store shows BOBO's new face (27 high, PRD F13) within 1 s of the slider", async () => {
    at(NOON);
    resetDemo(idOf("aina"));
    const cookie = await demoCookie("aina");
    const { createStore } = await import("../public/js/store.js");
    const { emoteFor } = await import("../public/js/pet.js");
    const api = { me: async () => (await call("GET", "/api/me", undefined, cookie)).body };
    const store = createStore({ api, storage: null, online: () => true });
    await store.load();
    const t0 = performance.now();
    const r = await call("POST", "/api/demo/stress", { value: 95 }, cookie);
    store.applyMe(r.body);
    const m = store.state.model!;
    expect(performance.now() - t0).toBeLessThan(1000);
    expect(emoteFor({ hp: m.pet!.hp, status: m.pet!.status, stressLevel: m.stress_level })).toBe(27);
  });

  test("stress value must be a whole number 0–100", async () => {
    at(NOON);
    const cookie = await demoCookie("aina");
    for (const value of [-1, 101, 50.5, "50", null]) {
      expect((await call("POST", "/api/demo/stress", { value }, cookie)).status).toBe(400);
    }
  });
});

describe("the 40% warning (team decision 30 Nov)", () => {
  // Exercise gives +20 once a day; a day with no meal and no sleep logged costs 40, so each day is −20 net.
  test("log only a walk / exercise each day: 100 → 60 → 40, the 40% warning (23 drowsy + rest mode offer) shows", async () => {
    at(NOON);
    resetDemo(idOf("jason"));
    const cookie = await demoCookie("jason");
    const days: { hp: number; warning: number | null }[] = [];
    for (let day = 1; day <= 2; day++) {
      const me = (await call("GET", "/api/me", undefined, cookie)).body;
      const log = await call("POST", "/api/logs", { type: "exercise", client_time: me.now, client_id: `walk-day-${day}` }, cookie);
      expect(log.status).toBe(201);
      const r = await call("POST", "/api/demo/fast-forward", { days: 1 }, cookie);
      days.push({ hp: r.body.pet.hp, warning: r.body.pet.warning });
    }
    expect(days).toEqual([{ hp: 60, warning: null }, { hp: 40, warning: 40 }]);

    // What Home shows at 40%: 23 drowsy and the 40% banner with the rest mode offer.
    const { normalizeMe, pickBanner } = await import("../public/js/home_rules.js");
    const { emoteFor } = await import("../public/js/pet.js");
    const model = normalizeMe((await call("GET", "/api/me", undefined, cookie)).body);
    expect(emoteFor({ hp: model.pet!.hp, status: model.pet!.status, stressLevel: model.stress_level })).toBe(23);
    const banner = pickBanner(model, Date.now() + model.clock_offset_ms)!;
    expect(banner.kind).toBe("hp40");
    expect(banner.extra!.label).toBe("Rest mode");
  });
});

describe("fast-forward 3 days from 100% → fainted", () => {
  test("+1 day each: 100 → 60 → 20 → 0: only the 20% warning shows (team decision 30 Nov), then fainted (04 dizzy)", async () => {
    at(NOON);
    resetDemo(idOf("jason"));
    const cookie = await demoCookie("jason");
    const hps: any[] = [];
    for (let i = 0; i < 3; i++) {
      const r = await call("POST", "/api/demo/fast-forward", { days: 1 }, cookie);
      expect(r.status).toBe(200);
      hps.push({ hp: r.body.pet.hp, status: r.body.pet.status, warning: r.body.pet.warning });
    }
    expect(hps).toEqual([
      { hp: 60, status: "alive", warning: null },
      { hp: 20, status: "alive", warning: 20 },
      { hp: 0, status: "fainted", warning: null },
    ]);
  });

  test("+3 days at once: fainted, with a revive countdown", async () => {
    at(NOON);
    resetDemo(idOf("jason"));
    const cookie = await demoCookie("jason");
    const r = await call("POST", "/api/demo/fast-forward", { days: 3 }, cookie);
    expect(r.body.pet).toMatchObject({ hp: 0, status: "fainted" });
    expect(r.body.pet.revive.deadline).toBeTruthy();
    expect((db.query("SELECT clock_offset_ms AS o FROM profiles WHERE id = ?").get(idOf("jason")) as any).o).toBe(3 * DAY);
  });

  test("/api/me reports BOBO's clock (now(user)), so the revive countdown reads 24 h, not 96 h", async () => {
    at(NOON);
    resetDemo(idOf("jason"));
    const cookie = await demoCookie("jason");
    const me = (await call("POST", "/api/demo/fast-forward", { days: 3 }, cookie)).body;
    expect(Date.parse(me.now)).toBe(Date.parse(NOON) + 3 * DAY);
    const { normalizeMe, pickBanner } = await import("../public/js/home_rules.js");
    const model = normalizeMe(me);
    const banner = pickBanner(model, Date.now() + model.clock_offset_ms);
    expect(banner!.detail).toBe("24 h 0 min left");
  });

  test("+N hours moves BOBO's clock by whole hours (1–23)", async () => {
    at(NOON);
    resetDemo(idOf("jason"));
    const cookie = await demoCookie("jason");
    const me = (await call("POST", "/api/demo/fast-forward", { hours: 6 }, cookie)).body;
    expect(Date.parse(me.now)).toBe(Date.parse(NOON) + 6 * H);
    for (const hours of [0, 24, 1.5, "2", -1]) {
      expect((await call("POST", "/api/demo/fast-forward", { hours }, cookie)).status).toBe(400);
    }
  });

  test("at night +1 day lands in quiet hours, so the loss waits; Skip to morning applies it", async () => {
    const NIGHT = "2026-12-01T17:30:00.000Z"; // 01:30 MYT
    at(NIGHT);
    resetDemo(idOf("jason"));
    const cookie = await demoCookie("jason");
    const night = (await call("POST", "/api/demo/fast-forward", { days: 1 }, cookie)).body;
    expect(night.quiet_now).toBe(true);
    expect(night.pet.hp).toBe(100);
    const morning = (await call("POST", "/api/demo/fast-forward", { to: "quiet_end" }, cookie)).body;
    expect(morning.quiet_now).toBe(false);
    expect(morning.pet.hp).toBeLessThan(100); // the held loss came off
    expect(Date.parse(morning.now)).toBe(Date.parse(NIGHT) + DAY + 6.5 * H); // 08:00 MYT the next day
  });

  test("Skip to morning outside quiet hours leaves the clock where it is", async () => {
    at(NOON);
    resetDemo(idOf("jason"));
    const cookie = await demoCookie("jason");
    const me = (await call("POST", "/api/demo/fast-forward", { to: "quiet_end" }, cookie)).body;
    expect(Date.parse(me.now)).toBe(Date.parse(NOON));
    expect((await call("POST", "/api/demo/fast-forward", { to: "tomorrow" }, cookie)).status).toBe(400);
  });

  test("days must be a whole number 1–7", async () => {
    at(NOON);
    const cookie = await demoCookie("jason");
    for (const days of [0, 8, 1.5, "1", -3]) {
      expect((await call("POST", "/api/demo/fast-forward", { days }, cookie)).status).toBe(400);
    }
  });
});

// ---------- Real accounts can never reach demo routes ----------

describe("real account → 403 on every /api/demo/* route except load-week", () => {
  test("reset, stress, fast-forward and any other demo path are refused by the server", async () => {
    at(NOON);
    const real = await realUser();
    for (const [method, path, body] of [
      ["POST", "/api/demo/reset", {}],
      ["POST", "/api/demo/stress", { value: 50 }],
      ["POST", "/api/demo/fast-forward", { days: 3 }],
      ["GET", "/api/demo/reset", undefined],
      ["POST", "/api/demo/anything-else", {}],
    ] as const) {
      expect({ path, status: (await call(method, path, body, real.cookie)).status }).toEqual({ path, status: 403 });
    }
    expect((db.query("SELECT clock_offset_ms AS o FROM profiles WHERE id = ?").get(real.id) as any).o).toBe(0);
  });

  test("signed out → 401 on demo routes", async () => {
    for (const path of ["/api/demo/reset", "/api/demo/stress", "/api/demo/fast-forward", "/api/demo/load-week"]) {
      expect((await call("POST", path, {})).status).toBe(401);
    }
  });

  test("load-week: a real account gets the labelled watch week only (no logs, moods or memories), once", async () => {
    at(NOON);
    const real = await realUser();
    const r = await call("POST", "/api/demo/load-week", {}, real.cookie);
    expect(r.status).toBe(201);
    expect(r.body.stress.level).not.toBe("none");
    expect(count("SELECT count(*) AS n FROM body_signals WHERE profile_id = ? AND source = 'demo'", real.id)).toBeGreaterThan(500);
    expect(count("SELECT count(*) AS n FROM body_signals WHERE profile_id = ? AND measured_at > ?", real.id, new Date(NOON).toISOString())).toBe(0);
    for (const table of ["logs", "moods", "memories", "memorials"]) {
      expect({ table, n: count(`SELECT count(*) AS n FROM ${table} WHERE profile_id = ?`, real.id) }).toEqual({ table, n: 0 });
    }
    expect((await call("POST", "/api/demo/load-week", {}, real.cookie)).status).toBe(409); // not empty any more
  });

  test("Demo Login cookies still can't reach another account's demo data: routes act on the caller only", async () => {
    at(NOON);
    resetDemo(idOf("aina"));
    resetDemo(idOf("jason"));
    const aina = await demoCookie("aina");
    await call("POST", "/api/demo/fast-forward", { days: 2 }, aina);
    expect((db.query("SELECT clock_offset_ms AS o FROM profiles WHERE id = ?").get(idOf("jason")) as any).o).toBe(0);
  });
});

describe("friend chat and the demo reset (review, 4 Dec)", () => {
  test("a reset clears the demo account's friend chat, so one judge's messages never reach the next", async () => {
    at(NOON);
    resetDemo(idOf("aina"));
    resetDemo(idOf("jason"));
    const aina = await demoCookie("aina");
    const jason = await demoCookie("jason");
    expect((await call("POST", "/api/friends/jason/messages", { text: "hello from judge 1" }, aina)).status).toBe(201);
    expect((await call("GET", "/api/friends/aina/messages", undefined, jason)).body.messages.length).toBe(1);
    resetDemo(idOf("aina"));
    resetDemo(idOf("jason"));
    expect((await call("GET", "/api/friends/aina/messages", undefined, jason)).body.messages).toEqual([]);
  });
});
