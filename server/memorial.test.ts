// Prompt 4-C: revive, death, "Welcome a new BOBO", Memorial, flowers (PRD F14; TRD §5.3;
// App Flow S21, S21b, S22, S23, Journey 6; Backend Schema transaction rules 1–3). Fake clock.
// Timezone Asia/Kuala_Lumpur (UTC+8); D0 = 30 Nov 12:00 local (outside quiet hours 23:00–08:00).
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-memorial-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
if (!db.filename.startsWith(tmpdir())) throw new Error("memorial.test.ts must run on a temp database");

const H = 3600_000;
const DAY = 24 * H;
const D0 = "2026-11-30T04:00:00.000Z";
const plus = (ms: number) => new Date(Date.parse(D0) + ms).toISOString();
const at = (iso: string) => setSystemTime(new Date(iso));
beforeEach(() => at(D0));
afterEach(() => setSystemTime());

let n = 0;
async function call(method: string, path: string, body?: unknown, cookie?: string) {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.6.0.${++n % 250}`);
  return { status: res.status, body: (await res.json()) as any };
}
async function newUser() {
  const name = `tomb_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, "10.6.9.1");
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  const id = ((await res.json()) as any).user.id as number;
  await call("POST", "/api/pet/name", { name: "BOBO" }, cookie);
  return { id, cookie, name };
}
type U = Awaited<ReturnType<typeof newUser>>;
const me = (u: U) => call("GET", "/api/me", undefined, u.cookie).then((r) => r.body);
const log = (u: U, type: string, iso: string) =>
  db.query("INSERT INTO logs (profile_id, type, logged_at) VALUES (?, ?, ?)").run(u.id, type, iso);
const befriend = (a: U, b: U) =>
  db.query("INSERT INTO friendships (requester_id, addressee_id, status, accepted_at) VALUES (?, ?, 'accepted', ?)").run(a.id, b.id, D0);

// 3 quiet days from D0 → 100 → 60 → 20 → 0: fainted at D0 + 3 days, revive deadline D0 + 4 days.
async function faint(u: U) {
  at(plus(3 * DAY + H));
  const m = await me(u);
  expect(m.pet).toMatchObject({ status: "fainted", hp: 0 });
  return m;
}

describe("revive (TRD §5.3)", () => {
  test("faint → Revive + water → BOBO wakes at 60%", async () => {
    const u = await newUser();
    await faint(u);
    const r = await call("POST", "/api/pet/revive", {}, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.pet).toMatchObject({ status: "fainted", revives_left: 2, revive: { revived: true } });
    const w = await call("POST", "/api/logs", { type: "water", client_time: plus(3 * DAY + H), client_id: "w-1" }, u.cookie);
    expect(w.body.woke).toBe(true);
    expect((await me(u)).pet).toMatchObject({ status: "alive", hp: 60, revives_left: 2 });
  });

  test("Revive is refused when BOBO is awake, already revived, or too late", async () => {
    const u = await newUser();
    expect((await call("POST", "/api/pet/revive", {}, u.cookie)).status).toBe(409);
    await faint(u);
    expect((await call("POST", "/api/pet/revive", {}, u.cookie)).status).toBe(200);
    expect((await call("POST", "/api/pet/revive", {}, u.cookie)).status).toBe(409);
    at(plus(4 * DAY + H)); // deadline passed with no care → dead
    expect((await call("POST", "/api/pet/revive", {}, u.cookie)).status).toBe(409);
    expect((await call("POST", "/api/pet/revive")).status).toBe(401);
  });

  test("rest mode for 1 day while fainted → countdown paused, then resumes the time left", async () => {
    const u = await newUser();
    await faint(u); // deadline D0 + 4 days
    at(plus(3 * DAY + 2 * H)); // 22 h left
    expect((await call("POST", "/api/rest-mode", { action: "start", days: 1 }, u.cookie)).status).toBe(200);
    expect((await me(u)).pet.revive).toMatchObject({ paused: true, remaining_ms: 22 * H, deadline: null });

    at(plus(4 * DAY + H)); // past the original deadline, rest still on
    expect((await me(u)).pet).toMatchObject({ status: "fainted", revive: { paused: true } });

    at(plus(4 * DAY + 3 * H)); // rest ended at D0 + 4 d + 2 h → 22 h from then = D0 + 5 d
    expect((await me(u)).pet.revive).toMatchObject({ paused: false, deadline: plus(5 * DAY) });

    at(plus(5 * DAY + H));
    const m = await me(u);
    expect(m.pet).toBeNull();
    expect(m.last_pet).toMatchObject({ name: "BOBO", status: "dead" });
  });
});

describe("death and its cause (PRD F14: missing days over the last 3 windows; ties = loneliness)", () => {
  const tombOf = async (u: U) => (await call("GET", "/api/memorials", undefined, u.cookie)).body.memorials[0];

  test("meal-only days → exhaustion", async () => {
    const u = await newUser();
    for (let d = 0; d < 5; d++) log(u, "meal", plus(d * DAY + 2 * H)); // −20 a day: 100 → 0 after 5 days
    at(plus(6 * DAY + 2 * H));
    expect((await me(u)).last_pet).toMatchObject({ status: "dead" });
    expect(await tombOf(u)).toMatchObject({ name: "BOBO", cause: "exhaustion", died_at: plus(6 * DAY), revives_used: 0 });
  });

  test("sleep-only days → hunger", async () => {
    const u = await newUser();
    for (let d = 0; d < 5; d++) log(u, "sleep", plus(d * DAY + 14 * H));
    at(plus(6 * DAY + 2 * H));
    expect((await tombOf(u)).cause).toBe("hunger");
  });

  test("fully quiet days → loneliness", async () => {
    const u = await newUser();
    at(plus(4 * DAY + 2 * H));
    expect(await tombOf(u)).toMatchObject({ cause: "loneliness", died_at: plus(4 * DAY) });
  });

  test("the tomb keeps the best memory, the room items and the revives used", async () => {
    const u = await newUser();
    db.query("UPDATE pets SET unlocked_items = '[\"picnic_blanket\"]' WHERE profile_id = ?").run(u.id);
    db.query("INSERT INTO memories (profile_id, title, text, memory_date) VALUES (?, 'Exam done', 'I passed', '2026-11-30')").run(u.id);
    await faint(u);
    await call("POST", "/api/pet/revive", {}, u.cookie); // a star used, but no care action
    at(plus(4 * DAY + H));
    expect(await tombOf(u)).toMatchObject({ best_memory: "Exam done", items: ["picnic_blanket"], revives_used: 1 });
  });
});

describe("room items go to the tomb (PRD F10, TRD §14 F10)", () => {
  test("unlock both room items through their quests → let BOBO die → the tomb lists them", async () => {
    const u = await newUser();
    await me(u); // today's quests
    const logIt = (type: string, id: string) => call("POST", "/api/logs", { type, client_time: D0, client_id: id }, u.cookie);
    await logIt("meal", "q-meal"); // Eat a meal → picnic blanket
    await logIt("rest", "q-rest"); // Take a rest → cozy bedroom
    expect((await me(u)).pet.items).toEqual(["picnic_blanket", "cozy_bedroom"]);
    at(plus(5 * DAY + 2 * H)); // quiet days from here: faint, then no care for 24 h
    const tomb = (await call("GET", "/api/memorials", undefined, u.cookie)).body.memorials[0];
    expect(tomb.items).toEqual(["picnic_blanket", "cozy_bedroom"]);
  });
});

describe("Welcome a new BOBO (transaction rule 2)", () => {
  test("new BOBO after death → works (no unique-rule error): 100 HP, 3 stars, the tomb stays", async () => {
    const u = await newUser();
    at(plus(4 * DAY + 2 * H)); // dead
    const r = await call("POST", "/api/pet/new", { name: "Mochi" }, u.cookie);
    expect(r.status).toBe(201);
    expect(r.body.pet).toMatchObject({ name: "Mochi", hp: 100, revives_left: 3, status: "alive", colour: "ginger" });
    expect((db.query("SELECT count(*) n FROM pets WHERE profile_id = ?").get(u.id) as any).n).toBe(2);
    expect((await call("GET", "/api/memorials", undefined, u.cookie)).body.memorials).toHaveLength(1);
    expect((await call("POST", "/api/pet/new", { name: "Again" }, u.cookie)).status).toBe(409); // one living pet
  });

  test("a pet past its revive deadline is set dead first, in the same transaction", async () => {
    const u = await newUser();
    await faint(u);
    at(plus(4 * DAY + 2 * H)); // no request since the faint: still "fainted" in the table until settle runs
    expect((db.query("SELECT status FROM pets WHERE profile_id = ?").get(u.id) as any).status).toBe("fainted");
    expect((await call("POST", "/api/pet/new", {}, u.cookie)).status).toBe(201);
    expect(db.query("SELECT status FROM pets WHERE profile_id = ? ORDER BY id").all(u.id)).toEqual([{ status: "dead" }, { status: "alive" }]);
  });

  test("refused while BOBO is alive or still fainted (it can still be revived)", async () => {
    const u = await newUser();
    expect((await call("POST", "/api/pet/new", {}, u.cookie)).status).toBe(409);
    await faint(u);
    expect((await call("POST", "/api/pet/new", {}, u.cookie)).status).toBe(409);
  });

  test("unlocked colours carry over; a locked colour is refused; empty name → BOBO", async () => {
    const u = await newUser();
    db.query("UPDATE profiles SET unlocked_colours = '[\"red\"]' WHERE id = ?").run(u.id);
    at(plus(4 * DAY + 2 * H));
    expect((await call("POST", "/api/pet/new", { colour: "blue" }, u.cookie)).status).toBe(400);
    const r = await call("POST", "/api/pet/new", { name: "  ", colour: "red" }, u.cookie);
    expect(r.body.pet).toMatchObject({ name: "BOBO", colour: "red" });
    expect((await me(u)).growth.colours).toEqual(["red"]);
  });
});

describe("Memorial and flowers (friends never see the cause)", () => {
  async function deadPet() {
    const u = await newUser();
    db.query("INSERT INTO memories (profile_id, title, text, memory_date) VALUES (?, 'Private win', 'secret', '2026-11-30')").run(u.id);
    at(plus(4 * DAY + 2 * H));
    await me(u);
    const tomb = (await call("GET", "/api/memorials", undefined, u.cookie)).body.memorials[0];
    return { u, tomb };
  }

  test("no tombs yet → an empty list", async () => {
    const u = await newUser();
    expect((await call("GET", "/api/memorials", undefined, u.cookie)).body).toEqual({ memorials: [], owner: true });
  });

  test("each tap grows another lasting flower (up to 8 a day, UI · C45); the next day → more", async () => {
    const { u, tomb } = await deadPet();
    const first = await call("POST", `/api/memorials/${tomb.id}/flowers`, {}, u.cookie);
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({ flowers: 1, sent_today: true, left_today: 7 });
    const second = await call("POST", `/api/memorials/${tomb.id}/flowers`, {}, u.cookie);
    expect(second.status).toBe(201);
    expect(second.body).toMatchObject({ flowers: 2, left_today: 6 });
    expect(second.body.slot).not.toBe(first.body.slot);
    at(plus(5 * DAY + 2 * H));
    expect((await call("POST", `/api/memorials/${tomb.id}/flowers`, {}, u.cookie)).body.flowers).toBe(3);
  });

  test("a friend can visit and send flowers, but never sees the cause or the best memory", async () => {
    const { u, tomb } = await deadPet();
    const friend = await newUser();
    befriend(friend, u);
    const list = await call("GET", `/api/memorials?user=${u.name}`, undefined, friend.cookie);
    expect(list.status).toBe(200);
    expect(list.body.owner).toBe(false);
    expect(list.body.memorials[0]).not.toHaveProperty("cause");
    expect(list.body.memorials[0]).not.toHaveProperty("best_memory");
    const one = await call("GET", `/api/memorials/${tomb.id}`, undefined, friend.cookie);
    expect(one.body.memorial).not.toHaveProperty("cause");
    expect(one.body.memorial).not.toHaveProperty("best_memory");
    expect(JSON.stringify(one.body)).not.toContain("loneliness");
    expect(JSON.stringify(one.body)).not.toContain("Private win");
    expect((await call("POST", `/api/memorials/${tomb.id}/flowers`, {}, friend.cookie)).body.flowers).toBe(1);
    // The owner sees the cause and the best memory.
    expect((await call("GET", `/api/memorials/${tomb.id}`, undefined, u.cookie)).body.memorial).toMatchObject({ cause: "loneliness", best_memory: "Private win" });
  });

  test("a stranger gets 404 for the tomb, the list and flowers; a pending request isn't a friend", async () => {
    const { u, tomb } = await deadPet();
    const stranger = await newUser();
    expect((await call("GET", `/api/memorials/${tomb.id}`, undefined, stranger.cookie)).status).toBe(404);
    expect((await call("GET", `/api/memorials?user=${u.name}`, undefined, stranger.cookie)).status).toBe(404);
    expect((await call("POST", `/api/memorials/${tomb.id}/flowers`, {}, stranger.cookie)).status).toBe(404);
    db.query("INSERT INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, 'pending')").run(stranger.id, u.id);
    expect((await call("GET", `/api/memorials/${tomb.id}`, undefined, stranger.cookie)).status).toBe(404);
  });

  test("the list is newest first with flower counts", async () => {
    const { u, tomb } = await deadPet();
    await call("POST", `/api/memorials/${tomb.id}/flowers`, {}, u.cookie);
    await call("POST", "/api/pet/new", { name: "Two" }, u.cookie);
    at(plus(8 * DAY + 2 * H)); // the second BOBO dies too
    const list = (await call("GET", "/api/memorials", undefined, u.cookie)).body.memorials;
    expect(list.map((m: any) => [m.name, m.flowers])).toEqual([["Two", 0], ["BOBO", 1]]);
  });

  test("days_resting counts whole days since the BOBO passed, by the viewer's clock (yj, 5 Dec 2026)", async () => {
    const { u, tomb } = await deadPet();
    expect(tomb.days_resting).toBe(0);
    at(plus(9 * DAY + 2 * H));
    expect((await call("GET", "/api/memorials", undefined, u.cookie)).body.memorials[0].days_resting).toBe(5);
  });

  test("a new death puts the newest tomb on the stone, even after the owner chose an older one (yj, 5 Dec 2026)", async () => {
    const { u, tomb } = await deadPet();
    expect((await call("PATCH", "/api/memorials/garden", { featured_id: tomb.id }, u.cookie)).status).toBe(200);
    await call("POST", "/api/pet/new", { name: "Two" }, u.cookie);
    at(plus(8 * DAY + 2 * H)); // the second BOBO dies too
    expect((await call("GET", "/api/memorials/garden", undefined, u.cookie)).body.featured.name).toBe("Two");
  });
});

describe("/api/me around faint and death", () => {
  test("after a death: pet null, has_pet true, last_pet with its memorial", async () => {
    const u = await newUser();
    at(plus(4 * DAY + 2 * H));
    const m = await me(u);
    expect(m).toMatchObject({ has_pet: true, pet: null, last_pet: { name: "BOBO", status: "dead", died_at: plus(4 * DAY) } });
    expect(typeof m.last_pet.memorial_id).toBe("number");
  });

  test("quiet_now, safety_mode and shield_until reach the app (no faint or death shown in quiet hours)", async () => {
    const u = await newUser();
    expect(await me(u)).toMatchObject({ quiet_now: false, safety_mode: false, shield_until: null });
    at("2026-11-30T15:30:00.000Z"); // 23:30 local
    expect((await me(u)).quiet_now).toBe(true);
  });
});
