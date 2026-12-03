// Prompt 5-A: safety mode start / resume (HP frozen 72 h), delete controls, and logs without user data.
// Fake clock + temp DB. NOON = 1 Dec 2026 12:00 MYT.
import { afterEach, beforeAll, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-privacy-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
const { resetDemo } = await import("./demo");
const { seedDemo } = await import("../seed/demo");
if (!db.filename.startsWith(tmpdir())) throw new Error("privacy.test.ts must run on a temp database");

const NOON = "2026-12-01T04:00:00.000Z";
const DAY = 24 * 3600_000;
const at = (iso: string) => setSystemTime(new Date(iso));
afterEach(() => setSystemTime());

let n = 0;
async function raw(method: string, path: string, body?: unknown, cookie?: string) {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  return handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.14.0.${++n % 250}`);
}
async function call(method: string, path: string, body?: unknown, cookie?: string) {
  const res = await raw(method, path, body, cookie);
  return { status: res.status, body: (await res.json()) as any, headers: res.headers };
}
async function newUser(prefix = "priv") {
  const name = `${prefix}_${++n}`;
  const r = await call("POST", "/api/signup", { username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true });
  const cookie = r.headers.get("set-cookie")!.split(";")[0]!;
  await call("POST", "/api/pet/name", { name: "BOBO" }, cookie);
  return { id: r.body.user.id as number, cookie, name };
}
async function demoCookie(slot: "aina" | "jason") {
  const res = await raw("POST", "/api/demo-login", { slot });
  return res.headers.get("set-cookie")!.split(";")[0]!;
}
const idOf = (slot: string) => (db.query("SELECT id FROM profiles WHERE demo_slot = ?").get(slot) as any).id as number;
const count = (sql: string, ...a: any[]) => (db.query(sql).get(...a) as any).n as number;
const petHp = (id: number) => (db.query("SELECT hp FROM pets WHERE profile_id = ? AND status IN ('alive','fainted')").get(id) as any)?.hp;

beforeAll(() => {
  at(NOON);
  seedDemo({ aina: "demo-pass-aina-1", jason: "demo-pass-jason-1", stage_aina: "demo-pass-stage-a", stage_jason: "demo-pass-stage-j" });
  setSystemTime();
});

// ---------- safety mode ----------

describe("Need help → safety mode on the server, with no AI call", () => {
  test("POST /api/safety/start: safety mode on + 72 h shield; nothing is sent to RunPod", async () => {
    at(NOON);
    const realFetch = globalThis.fetch;
    let aiCalls = 0;
    globalThis.fetch = (async () => { aiCalls++; return new Response("{}"); }) as unknown as typeof fetch;
    try {
      const u = await newUser();
      const r = await call("POST", "/api/safety/start", {}, u.cookie);
      expect(r.status).toBe(200);
      expect(r.body.safety_mode).toBe(true);
      const p = db.query("SELECT safety_mode, shield_until FROM profiles WHERE id = ?").get(u.id) as any;
      expect(p.safety_mode).toBe(1);
      expect(Date.parse(p.shield_until)).toBe(Date.parse(NOON) + 72 * 3600_000);
      expect(aiCalls).toBe(0);
      expect((await call("GET", "/api/me", undefined, u.cookie)).body.safety_mode).toBe(true);
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  test("leave only by choice: POST /api/safety/resume turns safety mode off; the shield keeps HP frozen", async () => {
    at(NOON);
    const u = await newUser();
    await call("POST", "/api/safety/start", {}, u.cookie);
    expect((await call("POST", "/api/safety/resume", {}, u.cookie)).body.safety_mode).toBe(false);
    const p = db.query("SELECT safety_mode, shield_until FROM profiles WHERE id = ?").get(u.id) as any;
    expect(p.safety_mode).toBe(0);
    expect(p.shield_until).toBeTruthy();
  });

  test("safety mode freezes HP for 72 h (quiet days during the shield cost nothing), then the rules apply again", async () => {
    at(NOON);
    resetDemo(idOf("jason"));
    const cookie = await demoCookie("jason");
    await call("POST", "/api/safety/start", {}, cookie);
    const hps: number[] = [];
    for (let d = 0; d < 4; d++) hps.push((await call("POST", "/api/demo/fast-forward", { days: 1 }, cookie)).body.pet.hp);
    // Windows touching the 72 h shield (days 1–3) are protected; day 4 is a normal quiet day.
    expect(hps).toEqual([100, 100, 100, 60]);
  });

  test("signed out → 401; the safety reply never depends on the server for the crisis numbers", async () => {
    expect((await call("POST", "/api/safety/start", {})).status).toBe(401);
  });
});

// ---------- delete controls ----------

const OWNED: [string, string][] = [
  ["profiles", "id"], ["sessions", "user_id"], ["pets", "profile_id"], ["logs", "profile_id"], ["body_signals", "profile_id"],
  ["moods", "profile_id"], ["reminders", "profile_id"], ["quests", "profile_id"], ["reward_events", "profile_id"],
  ["messages", "profile_id"], ["memories", "profile_id"], ["memorials", "profile_id"], ["replays", "profile_id"],
  ["team_admins", "profile_id"], ["users", "id"],
];

async function fullUser() {
  at(NOON);
  const u = await newUser("full");
  const other = await newUser("other");
  const t = new Date(NOON).toISOString();
  await call("POST", "/api/logs", { type: "meal", client_time: t, client_id: "del-1" }, u.cookie);
  await call("POST", "/api/moods", { mood: "sad", intensity: 2, note: "SECRET-NOTE-123" }, u.cookie);
  db.query("INSERT INTO messages (profile_id, sender, text, kind, emote, created_at) VALUES (?, 'user', 'SECRET-CHAT-123', NULL, NULL, ?)").run(u.id, t);
  const msgId = (db.query("SELECT id FROM messages WHERE profile_id = ? ORDER BY id DESC LIMIT 1").get(u.id) as any).id;
  db.query("INSERT INTO memories (profile_id, title, text, memory_date, source_message_id) VALUES (?, 'SECRET-MEM', 'x', '2026-12-01', ?)").run(u.id, msgId);
  db.query("INSERT INTO body_signals (profile_id, measured_at, stress, source) VALUES (?, ?, 40, 'demo')").run(u.id, t);
  db.query("INSERT INTO replays (profile_id, week_start) VALUES (?, '2026-11-25')").run(u.id);
  db.query("INSERT INTO team_admins (profile_id) VALUES (?)").run(u.id);
  // A friend on both sides, a hug each way, and flowers on the other person's tomb.
  db.query("INSERT INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, 'accepted')").run(u.id, other.id);
  db.query("INSERT INTO nudges (from_profile_id, to_profile_id, type) VALUES (?, ?, 'hug'), (?, ?, 'hug')").run(u.id, other.id, other.id, u.id);
  const otherPet = (db.query("SELECT id FROM pets WHERE profile_id = ?").get(other.id) as any).id;
  db.query("UPDATE pets SET status = 'dead', hp = 0, died_at = ?, cause = 'loneliness' WHERE id = ?").run(t, otherPet);
  db.query("INSERT INTO memorials (profile_id, pet_id, name, colour, born_at, died_at, cause, revives_used) VALUES (?, ?, 'Old', 'ginger', ?, ?, 'loneliness', 3)").run(other.id, otherPet, t, t);
  const tomb = (db.query("SELECT id FROM memorials WHERE profile_id = ?").get(other.id) as any).id;
  db.query("INSERT INTO flowers (memorial_id, from_profile_id, sent_on) VALUES (?, ?, '2026-12-01')").run(tomb, u.id);
  return { u, other };
}

describe("Delete everything → 0 rows for that user in every table; other users untouched", () => {
  test("DELETE /api/data?scope=all: every owned row, both sides of friendships, nudges, flowers, sessions; signed out", async () => {
    const { u, other } = await fullUser();
    const otherBefore = { logs: count("SELECT count(*) AS n FROM pets WHERE profile_id = ?", other.id), memorials: count("SELECT count(*) AS n FROM memorials WHERE profile_id = ?", other.id) };
    const r = await call("DELETE", "/api/data?scope=all", {}, u.cookie);
    expect(r.status).toBe(200);
    expect(r.headers.get("set-cookie")).toMatch(/bobo_session=;|Max-Age=0/i);
    for (const [table, col] of OWNED) {
      expect({ table, n: count(`SELECT count(*) AS n FROM ${table} WHERE ${col} = ?`, u.id) }).toEqual({ table, n: 0 });
    }
    expect(count("SELECT count(*) AS n FROM friendships WHERE requester_id = ?1 OR addressee_id = ?1", u.id)).toBe(0);
    expect(count("SELECT count(*) AS n FROM nudges WHERE from_profile_id = ?1 OR to_profile_id = ?1", u.id)).toBe(0);
    expect(count("SELECT count(*) AS n FROM flowers WHERE from_profile_id = ?", u.id)).toBe(0);
    expect(count("SELECT count(*) AS n FROM hp_windows WHERE pet_id NOT IN (SELECT id FROM pets)")).toBe(0);
    // The other person keeps their own data.
    expect(count("SELECT count(*) AS n FROM pets WHERE profile_id = ?", other.id)).toBe(otherBefore.logs);
    expect(count("SELECT count(*) AS n FROM memorials WHERE profile_id = ?", other.id)).toBe(otherBefore.memorials);
    expect(count("SELECT count(*) AS n FROM users WHERE id = ?", other.id)).toBe(1);
    // The old session no longer works.
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.user).toBeNull();
  });

  test("Delete chat history: messages gone, memories stay (their link to the message is cleared)", async () => {
    const { u } = await fullUser();
    expect((await call("DELETE", "/api/data?scope=chats", {}, u.cookie)).status).toBe(200);
    expect(count("SELECT count(*) AS n FROM messages WHERE profile_id = ?", u.id)).toBe(0);
    expect(count("SELECT count(*) AS n FROM memories WHERE profile_id = ?", u.id)).toBe(1);
    expect(count("SELECT count(*) AS n FROM logs WHERE profile_id = ?", u.id)).toBe(1);
  });

  test("Delete all memories: memories gone, chats and everything else stay", async () => {
    const { u } = await fullUser();
    expect((await call("DELETE", "/api/data?scope=memories", {}, u.cookie)).status).toBe(200);
    expect(count("SELECT count(*) AS n FROM memories WHERE profile_id = ?", u.id)).toBe(0);
    expect(count("SELECT count(*) AS n FROM messages WHERE profile_id = ?", u.id)).toBe(1);
  });

  test("demo accounts can't delete everything (403, nothing deleted)", async () => {
    at(NOON);
    resetDemo(idOf("aina"));
    const cookie = await demoCookie("aina");
    const before = count("SELECT count(*) AS n FROM logs WHERE profile_id = ?", idOf("aina"));
    expect((await call("DELETE", "/api/data?scope=all", {}, cookie)).status).toBe(403);
    expect(count("SELECT count(*) AS n FROM users WHERE id = ?", idOf("aina"))).toBe(1);
    expect(count("SELECT count(*) AS n FROM logs WHERE profile_id = ?", idOf("aina"))).toBe(before);
  });

  test("bad scope → 400; signed out → 401; a state change needs a JSON body", async () => {
    const u = await newUser();
    expect((await call("DELETE", "/api/data?scope=everything", {}, u.cookie)).status).toBe(400);
    expect((await call("DELETE", "/api/data?scope=all", {})).status).toBe(401);
    expect((await raw("DELETE", "/api/data?scope=all", undefined, u.cookie)).status).toBe(400);
    expect(count("SELECT count(*) AS n FROM users WHERE id = ?", u.id)).toBe(1);
  });
});

// ---------- rest mode state on /api/me (for the Me > Rest mode screen) ----------

describe("rest mode state for Me > Rest mode", () => {
  test("/api/me says whether rest mode is on and whether it was used this month", async () => {
    at(NOON);
    const u = await newUser();
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.rest).toEqual({ active_until: null, used_this_month: false });
    await call("POST", "/api/rest-mode", { action: "start", days: 3 }, u.cookie);
    const r = (await call("GET", "/api/me", undefined, u.cookie)).body.rest;
    expect(r.used_this_month).toBe(true);
    expect(Date.parse(r.active_until)).toBeGreaterThan(Date.parse(NOON));
  });
});

// ---------- logs and error reports never contain user data ----------

describe("logs and error reports never contain message text, moods, memories or passwords", () => {
  test("a run of sign-up, wrong password, mood note, memory, chat, delete and a server error logs none of it", async () => {
    at(NOON);
    const lines: string[] = [];
    const keep = { log: console.log, info: console.info, warn: console.warn, error: console.error };
    for (const k of Object.keys(keep) as (keyof typeof keep)[]) (console as any)[k] = (...a: unknown[]) => lines.push(a.map(String).join(" "));
    try {
      const u = await newUser("logs");
      await call("POST", "/api/signin", { username: u.name, password: "WRONG-PASSWORD-SECRET" });
      await call("POST", "/api/moods", { mood: "sad", intensity: 4, note: "SECRET-MOOD-NOTE" }, u.cookie);
      await call("POST", "/api/memories", { title: "SECRET-MEMORY-TITLE", text: "SECRET-MEMORY-TEXT" }, u.cookie);
      process.env.AI_ENABLED = "false";
      await call("POST", "/api/chat", { text: "SECRET-CHAT-TEXT" }, u.cookie);
      await call("DELETE", "/api/data?scope=all", {}, u.cookie);
      const server = (await import("../index")).default as { error: (e: Error) => Response };
      const res = server.error(Object.assign(new Error("boom with SECRET-CHAT-TEXT inside"), { code: "SQLITE_ERROR" }));
      expect(res.status).toBe(500);
      expect(await res.text()).not.toContain("SECRET");
    } finally {
      Object.assign(console, keep);
    }
    const all = lines.join("\n");
    for (const s of ["SECRET-MOOD-NOTE", "SECRET-MEMORY", "SECRET-CHAT-TEXT", "WRONG-PASSWORD-SECRET", "correct-horse-9"]) {
      expect({ s, logged: all.includes(s) }).toEqual({ s, logged: false });
    }
  });
});
