// Real Apple Watch sync through an iOS Shortcut (5 Dec 2026). Temp database, fake clock, KL time (UTC+8).
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-watchsync-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
const { stressFromHrv } = await import("./watch_sync");
if (!db.filename.startsWith(tmpdir())) throw new Error("watch_sync.test.ts must run on a temp database");

beforeEach(() => setSystemTime(new Date("2026-12-05T02:30:00.000Z"))); // 10:30 in KL
afterEach(() => setSystemTime());

let n = 0;
async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const url = new URL(path, "http://localhost");
  if (body !== undefined) headers["content-type"] = "application/json";
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.9.0.${++n % 250}`);
  const text = await res.text();
  return { status: res.status, body: (text ? JSON.parse(text) : null) as any };
}
async function newUser() {
  const name = `ws_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, "10.9.9.1");
  const cookie = res.headers.get("set-cookie")!.split(";")[0]!;
  const id = ((await res.json()) as any).user.id as number;
  await call("POST", "/api/pet/name", { name: "Kiko" }, { cookie });
  return { cookie, id };
}
const sync = (token: string | null, body: unknown) => call("POST", "/api/watch/sync", body, token ? { authorization: `Bearer ${token}` } : {});

describe("Apple Watch Shortcut sync", () => {
  test("a token is shown once and only its hash is stored; a new token replaces the old one", async () => {
    const u = await newUser();
    const first = (await call("POST", "/api/devices/watch-token", {}, { cookie: u.cookie })).body.token as string;
    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const stored = (db.query("SELECT watch_token_hash h FROM profiles WHERE id = ?").get(u.id) as any).h;
    expect(stored).toMatch(/^[0-9a-f]{64}$/);
    expect(stored).not.toContain(first);
    const second = (await call("POST", "/api/devices/watch-token", {}, { cookie: u.cookie })).body.token;
    expect((await sync(first, { steps: 10 })).status).toBe(401);
    expect((await sync(second, { steps: 10 })).status).toBe(200);
  });

  test("401 without a valid token, 400 for bad values or nothing to save", async () => {
    const u = await newUser();
    const token = (await call("POST", "/api/devices/watch-token", {}, { cookie: u.cookie })).body.token;
    expect((await sync(null, { steps: 1 })).status).toBe(401);
    expect((await sync("x".repeat(43), { steps: 1 })).status).toBe(401);
    expect((await sync(token, { steps: -1 })).body.field).toBe("steps");
    expect((await sync(token, { hrv: "lots" })).body.field).toBe("hrv");
    expect((await sync(token, { hrv: "", nope: 3 })).status).toBe(400); // an empty Health value is a gap; nothing left to save
  });

  test("a sync fills today on the watch and Body: real kcal, steps, sleep, active minutes, stress from HRV", async () => {
    const u = await newUser();
    const before = (await call("GET", "/api/watch", undefined, { cookie: u.cookie })).body;
    expect(before.simulated).toBe(true);
    const token = (await call("POST", "/api/devices/watch-token", {}, { cookie: u.cookie })).body.token;
    const r = await sync(token, { hrv: "52.4", steps: 4210.6, active_kcal: 312, exercise_minutes: 25, sleep_minutes: 410 });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ day: "2026-12-05", stress: stressFromHrv(52) });

    const w = (await call("GET", "/api/watch", undefined, { cookie: u.cookie })).body;
    expect(w.simulated).toBe(false);
    expect(w.synced_at).toBe("2026-12-05T02:30:00.000Z");
    expect(w.today).toMatchObject({ steps: 4211, active_kcal: 312, sleep_minutes: 410, workout_minutes: 25 });
    expect(w.stress).toMatchObject({ value: stressFromHrv(52), hrv: 52, measured_at: "2026-12-05T02:30:00.000Z" });

    const body = (await call("GET", "/api/body?date=2026-12-05", undefined, { cookie: u.cookie })).body;
    expect(body.sources).toContain("apple_watch");
    expect(body.summary).toMatchObject({ steps: 4211, sleep_minutes: 410, workout_minutes: 25, active_kcal: 312 });

    // A later sync that leaves a field out keeps the earlier value.
    await sync(token, { steps: 5000 });
    expect((await call("GET", "/api/watch", undefined, { cookie: u.cookie })).body.today).toMatchObject({ steps: 5000, active_kcal: 312 });
  });

  test("Disconnect unlinks the Shortcut; Devices shows the link state", async () => {
    const u = await newUser();
    const token = (await call("POST", "/api/devices/watch-token", {}, { cookie: u.cookie })).body.token;
    expect((await call("GET", "/api/devices", undefined, { cookie: u.cookie })).body.watch_link).toEqual({ linked: true, synced_at: null });
    await call("POST", "/api/devices/disconnect", {}, { cookie: u.cookie });
    expect((await sync(token, { steps: 1 })).status).toBe(401);
    expect((await call("GET", "/api/devices", undefined, { cookie: u.cookie })).body.watch_link.linked).toBe(false);
  });

  test("409 while BOBO is disconnected even with a fresh token", async () => {
    const u = await newUser();
    await call("POST", "/api/devices/disconnect", {}, { cookie: u.cookie });
    const token = (await call("POST", "/api/devices/watch-token", {}, { cookie: u.cookie })).body.token;
    expect((await sync(token, { steps: 1 })).status).toBe(409);
  });

  test("stress from HRV stays in 0–100 (low HRV = high stress)", () => {
    expect(stressFromHrv(20)).toBe(100);
    expect(stressFromHrv(100)).toBe(0);
    expect(stressFromHrv(5)).toBe(100);
    expect(stressFromHrv(250)).toBe(0);
    expect(stressFromHrv(60)).toBe(50);
  });
});
