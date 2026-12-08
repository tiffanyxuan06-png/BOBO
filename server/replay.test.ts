// Prompt 4-E: GET /api/replay, PATCH /api/replay/hidden, GET /api/app-info (fake clock, temp DB).
// NOON = 1 Dec 2026 12:00 MYT (UTC+8).
import { afterEach, beforeAll, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-replay-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
const { resetDemo } = await import("./demo");
const { seedDemo } = await import("../seed/demo");
if (!db.filename.startsWith(tmpdir())) throw new Error("replay.test.ts must run on a temp database");

const NOON = "2026-12-01T04:00:00.000Z";
const at = (iso: string) => setSystemTime(new Date(iso));
afterEach(() => setSystemTime());

let n = 0;
async function call(method: string, path: string, body?: unknown, cookie?: string) {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.11.0.${++n % 250}`);
  return { status: res.status, body: (await res.json()) as any };
}
async function demoCookie(slot: "aina" | "jason") {
  const url = new URL("/api/demo-login", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slot }) }), url, "10.12.0.1");
  return res.headers.get("set-cookie")!.split(";")[0];
}
async function realUser() {
  const name = `replay_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, "10.13.0.1");
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  await call("POST", "/api/pet/name", { name: "Mochi" }, cookie);
  return { cookie, id: ((await res.json()) as any).user.id as number, name };
}
const idOf = (slot: string) => (db.query("SELECT id FROM profiles WHERE demo_slot = ?").get(slot) as any).id as number;
const count = (sql: string, ...a: any[]) => (db.query(sql).get(...a) as any).n as number;

beforeAll(() => {
  at(NOON);
  seedDemo({ aina: "demo-pass-aina-1", jason: "demo-pass-jason-1", stage_aina: "demo-pass-stage-a", stage_jason: "demo-pass-stage-j" });
  setSystemTime();
});

describe("GET /api/replay: the card renders from the demo week", () => {
  test("the last 7 local days ending today, from the data: wins, weather, unlocks, persona", async () => {
    at(NOON);
    resetDemo(idOf("aina"));
    const r = await call("GET", "/api/replay", undefined, await demoCookie("aina"));
    expect(r.status).toBe(200);
    const b = r.body;
    expect(b.week).toEqual({ start: "2026-11-25", end: "2026-12-01" });
    expect(b.enough).toBe(true);
    expect(b.pet).toMatchObject({ name: "BOBO", colour: "ginger" });
    const id = idOf("aina");
    const weekStart = "2026-11-24T16:00:00.000Z"; // 25 Nov 00:00 MYT: the demo history goes back 90 days, the card counts this week only
    expect(b.wins.meals).toBe(count("SELECT count(*) AS n FROM logs WHERE profile_id = ? AND type = 'meal' AND logged_at >= ?", id, weekStart));
    expect(b.wins.rests).toBe(count("SELECT count(*) AS n FROM logs WHERE profile_id = ? AND type = 'rest' AND logged_at >= ?", id, weekStart));
    expect(b.wins.checkins).toBe(count("SELECT count(*) AS n FROM moods WHERE profile_id = ? AND logged_at >= ?", id, weekStart));
    expect(b.wins.quests).toBe(0);
    expect(b.weather).toHaveLength(7);
    expect(b.weather.map((d: any) => d.date)).toEqual(["2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01"]);
    expect(b.weather.some((d: any) => d.icon)).toBe(true);
    expect(b.unlocks.colours).toEqual(["red", "orange", "yellow", "green", "blue", "indigo", "violet"]); // the seed reached the top level (7) this week
    expect(["Cozy Recharger", "Snack Explorer", "Calm Wanderer", "Busy Bee", "Comeback Star", "Gentle Starter"]).toContain(b.persona);
    expect(b.hidden).toEqual(["stress", "hrv", "hp", "chat", "notes"]); // private stats hidden by default (PRD F11)
    expect(b.private.stress).toMatch(/relaxed|steady|busy|high/);
    expect(typeof b.private.hrv).toBe("number");
    expect(b.private.hp).toBe(100);
  });

  test("mood weather uses icons, never scores (PRD F08 table)", async () => {
    at(NOON);
    resetDemo(idOf("aina"));
    const b = (await call("GET", "/api/replay", undefined, await demoCookie("aina"))).body;
    const icons = { happy: "☀️", calm: "⛅", tired: "🌙", stressed: "🌧️", sad: "🌧️", angry: "⛈️" } as Record<string, string>;
    for (const d of b.weather) {
      if (d.mood) expect(d.icon).toBe(icons[d.mood]);
      else expect(d.icon).toBeNull();
      expect(Object.keys(d).sort()).toEqual(["date", "icon", "mood"]); // no intensity, no notes
    }
  });

  test("dates move with the data: a day later the week ends a day later", async () => {
    at("2026-12-05T04:00:00.000Z");
    resetDemo(idOf("aina"));
    const b = (await call("GET", "/api/replay", undefined, await demoCookie("aina"))).body;
    expect(b.week).toEqual({ start: "2026-11-29", end: "2026-12-05" });
    expect(b.enough).toBe(true);
  });

  test("hugs received this week and room items unlocked this week are counted", async () => {
    at(NOON);
    resetDemo(idOf("aina"));
    resetDemo(idOf("jason"));
    const id = idOf("aina");
    db.query("INSERT INTO nudges (from_profile_id, to_profile_id, type, hp_given, created_at) VALUES (?, ?, 'hug', 10, ?)").run(idOf("jason"), id, new Date(NOON).toISOString());
    db.query("INSERT INTO reward_events (profile_id, kind, ref_id, amount, created_at) VALUES (?, 'room_item', 'picnic_blanket', 0, ?)").run(id, new Date(NOON).toISOString());
    const b = (await call("GET", "/api/replay", undefined, await demoCookie("aina"))).body;
    expect(b.hugs).toBe(1);
    expect(b.unlocks.items).toEqual(["picnic_blanket"]);
  });

  test("cards carry no user ids: no username, email or profile id in the reply", async () => {
    at(NOON);
    const u = await realUser();
    const b = (await call("GET", "/api/replay", undefined, u.cookie)).body;
    const text = JSON.stringify(b);
    expect(text).not.toContain(u.name);
    expect(text).not.toContain("@example.invalid");
    for (const key of ["user", "username", "email", "profile_id", "id"]) expect(Object.keys(b)).not.toContain(key);
  });

  test("a new account: not enough yet, weather all gaps", async () => {
    at(NOON);
    const u = await realUser();
    const b = (await call("GET", "/api/replay", undefined, u.cookie)).body;
    expect(b.enough).toBe(false);
    expect(b.weather.every((d: any) => d.icon === null)).toBe(true);
    expect(b.pet.name).toBe("Mochi");
  });

  test("only the caller's own data is counted (Jason's logs never reach Aina's card)", async () => {
    at(NOON);
    resetDemo(idOf("aina"));
    const before = (await call("GET", "/api/replay", undefined, await demoCookie("aina"))).body.wins.meals;
    db.query("INSERT INTO logs (profile_id, type, source, logged_at) VALUES (?, 'meal', 'manual', ?)").run(idOf("jason"), new Date(NOON).toISOString());
    expect((await call("GET", "/api/replay", undefined, await demoCookie("aina"))).body.wins.meals).toBe(before);
  });

  test("?week= picks an earlier week; bad or future dates → 400; signed out → 401", async () => {
    at(NOON);
    const cookie = await demoCookie("aina");
    const r = await call("GET", "/api/replay?week=2026-11-18", undefined, cookie);
    expect(r.body.week).toEqual({ start: "2026-11-18", end: "2026-11-24" });
    for (const w of ["2026-13-01", "yesterday", "2026-12-25"]) {
      expect((await call("GET", `/api/replay?week=${w}`, undefined, cookie)).status).toBe(400);
    }
    expect((await call("GET", "/api/replay")).status).toBe(401);
  });
});

describe("PATCH /api/replay/hidden: eye toggles are saved per week", () => {
  test("saved and returned; any stat can be hidden or shown", async () => {
    at(NOON);
    const u = await realUser();
    const r = await call("PATCH", "/api/replay/hidden", { week: "2026-11-25", hidden: ["stress", "meals", "persona"] }, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.hidden).toEqual(["stress", "meals", "persona"]);
    expect((await call("GET", "/api/replay", undefined, u.cookie)).body.hidden).toEqual(["stress", "meals", "persona"]);
    await call("PATCH", "/api/replay/hidden", { week: "2026-11-25", hidden: [] }, u.cookie);
    expect((await call("GET", "/api/replay", undefined, u.cookie)).body.hidden).toEqual([]);
  });

  test("unknown stats, bad weeks and bad bodies → 400; signed out → 401", async () => {
    at(NOON);
    const u = await realUser();
    for (const body of [
      { week: "2026-11-25", hidden: ["password"] },
      { week: "2026-11-25", hidden: "stress" },
      { week: "nope", hidden: [] },
      { hidden: [] },
    ]) {
      expect((await call("PATCH", "/api/replay/hidden", body, u.cookie)).status).toBe(400);
    }
    expect((await call("PATCH", "/api/replay/hidden", { week: "2026-11-25", hidden: [] })).status).toBe(401);
  });
});

describe("GET /api/app-info: the card footer link", () => {
  test("APP_PUBLIC_URL when set, null (placeholder) until then; no secrets", async () => {
    delete process.env.APP_PUBLIC_URL;
    expect((await call("GET", "/api/app-info")).body).toEqual({ app_url: null });
    process.env.APP_PUBLIC_URL = "https://bobo.santai.app";
    expect((await call("GET", "/api/app-info")).body).toEqual({ app_url: "https://bobo.santai.app" });
    delete process.env.APP_PUBLIC_URL;
  });
});
