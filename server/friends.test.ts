// Prompt 4-D: Care Circle P0-lite (PRD F07; TRD §8, §12; App Flow S18–S20, Journeys 5 and 8;
// Backend Schema friendships, nudges, friend_cards_full, §4 rules 4 and 7). Fake clock.
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-friends-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
if (!db.filename.startsWith(tmpdir())) throw new Error("friends.test.ts must run on a temp database");

const H = 3600_000;
const D0 = "2026-11-30T04:00:00.000Z"; // 12:00 local (Asia/Kuala_Lumpur)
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
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.7.0.${++n % 250}`);
  return { status: res.status, body: (await res.json()) as any };
}
async function newUser(prefix = "pal", demo = false) {
  const name = `${prefix}${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, "10.7.9.1");
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  const id = ((await res.json()) as any).user.id as number;
  await call("POST", "/api/pet/name", { name: `Pet${n}` }, cookie);
  if (demo) db.query("UPDATE profiles SET is_demo = 1 WHERE id = ?").run(id);
  return { id, cookie, name };
}
type U = Awaited<ReturnType<typeof newUser>>;
async function friends(a: U, b: U) {
  const r = await call("POST", "/api/friends/request", { username: b.name }, a.cookie);
  expect(r.status).toBe(201);
  const incoming = (await call("GET", "/api/friends", undefined, b.cookie)).body.incoming;
  expect((await call("POST", "/api/friends/accept", { id: incoming.find((x: any) => x.username === a.name).id }, b.cookie)).status).toBe(200);
}
const nudgesTo = (u: U) => db.query("SELECT type, hp_given FROM nudges WHERE to_profile_id = ? ORDER BY id").all(u.id) as any[];
const hpOf = (u: U) => (db.query("SELECT hp FROM pets WHERE profile_id = ? AND status = 'alive'").get(u.id) as any).hp;

describe("search: exact username → username + pet look only", () => {
  test("a non-friend: only the username and the pet's look (name, colour), never anything private", async () => {
    const me = await newUser();
    const other = await newUser();
    db.query("UPDATE pets SET hp = 33 WHERE profile_id = ?").run(other.id);
    const r = await call("GET", `/api/users/search?username=${other.name.toUpperCase()}`, undefined, me.cookie);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ user: { username: other.name, pet: { name: `Pet${other.name.slice(3)}`, colour: "ginger" }, relation: "none" } });
    const text = JSON.stringify(r.body);
    for (const w of ["hp", "33", "email", "stress", "cause", "@example"]) expect(text).not.toContain(w);
  });

  test("exact only: a partial name finds nobody; yourself → 400; demo and real accounts can't find each other", async () => {
    const me = await newUser();
    const other = await newUser("uniqueperson"); // e.g. uniqueperson12
    expect((await call("GET", "/api/users/search?username=uniqueperson", undefined, me.cookie)).body).toEqual({ error: "No one with that username.", field: "username" });
    expect((await call("GET", `/api/users/search?username=${me.name}`, undefined, me.cookie)).status).toBe(400);
    const demo = await newUser("demo", true);
    expect((await call("GET", `/api/users/search?username=${demo.name}`, undefined, me.cookie)).status).toBe(404);
    expect((await call("GET", `/api/users/search?username=${me.name}`, undefined, demo.cookie)).status).toBe(404);
    expect((await call("GET", "/api/users/search?username=x")).status).toBe(401);
  });
});

describe("requests: request / accept / decline; max 8", () => {
  test("request → the other side sees it → accept → friends both ways", async () => {
    const a = await newUser();
    const b = await newUser();
    await friends(a, b);
    for (const [x, y] of [[a, b], [b, a]] as const) {
      expect((await call("GET", "/api/friends", undefined, x.cookie)).body.friends.map((f: any) => f.username)).toEqual([y.name]);
    }
    expect((await call("GET", `/api/users/search?username=${b.name}`, undefined, a.cookie)).body.user.relation).toBe("friend");
  });

  test("decline removes the request; duplicate or reverse requests → 409; only the addressee can accept", async () => {
    const a = await newUser();
    const b = await newUser();
    const c = await newUser();
    expect((await call("POST", "/api/friends/request", { username: b.name }, a.cookie)).status).toBe(201);
    expect((await call("POST", "/api/friends/request", { username: b.name }, a.cookie)).status).toBe(409);
    expect((await call("POST", "/api/friends/request", { username: a.name }, b.cookie)).status).toBe(409);
    const req = (await call("GET", "/api/friends", undefined, b.cookie)).body.incoming[0];
    expect((await call("POST", "/api/friends/accept", { id: req.id }, c.cookie)).status).toBe(404);
    expect((await call("POST", "/api/friends/accept", { id: req.id }, a.cookie)).status).toBe(404); // the requester can't accept
    expect((await call("POST", "/api/friends/decline", { id: req.id }, b.cookie)).status).toBe(200);
    expect((db.query("SELECT count(*) n FROM friendships WHERE requester_id = ?").get(a.id) as any).n).toBe(0);
  });

  test("max 8 friends: the 9th request or accept → 409 'Your Care Circle is full (8).'", async () => {
    const me = await newUser();
    for (let i = 0; i < 8; i++) await friends(me, await newUser());
    const ninth = await newUser();
    const r = await call("POST", "/api/friends/request", { username: ninth.name }, me.cookie);
    expect(r).toMatchObject({ status: 409, body: { error: "Your Care Circle is full (8)." } });
    expect((await call("POST", "/api/friends/request", { username: me.name }, ninth.cookie)).status).toBe(201);
    const req = (await call("GET", "/api/friends", undefined, me.cookie)).body.incoming[0];
    expect((await call("POST", "/api/friends/accept", { id: req.id }, me.cookie)).body.error).toBe("Your Care Circle is full (8).");
  });

  test("a demo account can't add a real one (isolated, PRD D17)", async () => {
    const demo = await newUser("demo", true);
    const real = await newUser();
    expect((await call("POST", "/api/friends/request", { username: real.name }, demo.cookie)).status).toBe(404);
  });
});

describe("the friends list = friend_cards_full only (no private fields)", () => {
  test("as Jason, Aina's card shows only username, pet name, colour, look, vibe and last check-in", async () => {
    const aina = await newUser("aina");
    const jason = await newUser("jason");
    await friends(aina, jason);
    db.query("UPDATE pets SET hp = 42 WHERE profile_id = ?").run(aina.id);
    await call("POST", "/api/moods", { mood: "sad", intensity: 5, note: "private note" }, aina.cookie);
    db.query("INSERT INTO body_signals (profile_id, measured_at, stress, source) VALUES (?, ?, 91, 'demo')").run(aina.id, D0);
    const card = (await call("GET", "/api/friends", undefined, jason.cookie)).body.friends[0];
    // unread counts MY unread messages from them (friend chat), nothing private about the friend.
    expect(Object.keys(card).sort()).toEqual(["colour", "last_check_in", "pet_name", "pet_status", "unread", "username", "vibe"]);
    expect(card).toMatchObject({ username: aina.name, vibe: "rain", pet_status: "alive" });
    const text = JSON.stringify(card);
    for (const w of ["42", "private note", "91", "sad", "email", "intensity"]) expect(text).not.toContain(w);
  });

  test("pending requests show only usernames", async () => {
    const a = await newUser();
    const b = await newUser();
    await call("POST", "/api/friends/request", { username: b.name }, a.cookie);
    const out = (await call("GET", "/api/friends", undefined, a.cookie)).body;
    expect(out.outgoing).toEqual([{ id: expect.any(Number), username: b.name }]);
    expect(out.friends).toEqual([]);
  });
});

describe("hugs, Want to talk?, hard-day nudge (TRD §8)", () => {
  test("hug → +10 HP for them, up to 3 a day; the 4th is still sent, with no HP", async () => {
    const a = await newUser();
    const b = await newUser();
    await friends(a, b);
    db.query("UPDATE pets SET hp = 50 WHERE profile_id = ?").run(b.id);
    for (let i = 0; i < 4; i++) expect((await call("POST", "/api/nudges", { to: b.name, type: "hug" }, a.cookie)).status).toBe(201);
    expect(hpOf(b)).toBe(80);
    expect(nudgesTo(b).map((x) => x.hp_given)).toEqual([10, 10, 10, 0]);
    at(plus(24 * H)); // the next day (and a quiet day: settle first, 80 − 40 = 40, then the hug)
    await call("POST", "/api/nudges", { to: b.name, type: "hug" }, a.cookie);
    expect(hpOf(b)).toBe(50);
  });

  test("hugs and talk go only to accepted friends", async () => {
    const a = await newUser();
    const b = await newUser();
    expect((await call("POST", "/api/nudges", { to: b.name, type: "hug" }, a.cookie)).status).toBe(404);
    await call("POST", "/api/friends/request", { username: b.name }, a.cookie); // pending isn't enough
    expect((await call("POST", "/api/nudges", { to: b.name, type: "talk" }, a.cookie)).status).toBe(404);
    expect(nudgesTo(b)).toEqual([]);
  });

  test("Want to talk? → the friend sees 'would like to talk' in /api/me", async () => {
    const a = await newUser();
    const b = await newUser();
    await friends(a, b);
    await call("POST", "/api/nudges", { to: b.name, type: "talk" }, a.cookie);
    expect((await call("GET", "/api/me", undefined, b.cookie)).body.nudges).toEqual([{ id: expect.any(Number), type: "talk", from: a.name, created_at: D0 }]);
  });

  test("low check-in → no nudge row until the user sends it from S19", async () => {
    const a = await newUser();
    const b = await newUser();
    const c = await newUser();
    await friends(a, b);
    await friends(a, c);
    const mood = await call("POST", "/api/moods", { mood: "sad", intensity: 5 }, a.cookie);
    expect(mood.body.offerHardDayNudge).toBe(true);
    await call("POST", "/api/stress-check", { answer: "stressed" }, a.cookie);
    expect((db.query("SELECT count(*) n FROM nudges WHERE from_profile_id = ?").get(a.id) as any).n).toBe(0); // nothing sent on its own
    const r = await call("POST", "/api/nudges", { to: [b.name], type: "hard_day" }, a.cookie); // ticked only b
    expect(r).toMatchObject({ status: 201, body: { sent: 1 } });
    expect(nudgesTo(b)).toEqual([{ type: "hard_day", hp_given: 0 }]);
    expect(nudgesTo(c)).toEqual([]);
  });

  test("hard-day nudge: every name must be a friend (all or nothing); 1–8 names", async () => {
    const a = await newUser();
    const b = await newUser();
    const stranger = await newUser();
    await friends(a, b);
    expect((await call("POST", "/api/nudges", { to: [b.name, stranger.name], type: "hard_day" }, a.cookie)).status).toBe(404);
    expect(nudgesTo(b)).toEqual([]);
    expect((await call("POST", "/api/nudges", { to: [], type: "hard_day" }, a.cookie)).status).toBe(400);
    expect((await call("POST", "/api/nudges", { to: b.name, type: "hard_day" }, a.cookie)).status).toBe(400);
    expect((await call("POST", "/api/nudges", { to: b.name, type: "wave" }, a.cookie)).status).toBe(400); // Cheer up is now allowed (UI · C43)
  });

  test("rate limit: 20 nudges an hour → 429", async () => {
    const a = await newUser();
    const b = await newUser();
    await friends(a, b);
    for (let i = 0; i < 20; i++) await call("POST", "/api/nudges", { to: b.name, type: "talk" }, a.cookie);
    expect((await call("POST", "/api/nudges", { to: b.name, type: "talk" }, a.cookie)).status).toBe(429);
    at(plus(H + 60_000));
    expect((await call("POST", "/api/nudges", { to: b.name, type: "talk" }, a.cookie)).status).toBe(201);
  });
});

describe("GET /api/nudges?since= (polling) and read marks", () => {
  test("only nudges TO me, newer than `since`, with the sender's username; a `now` cursor for the next poll", async () => {
    const a = await newUser();
    const b = await newUser();
    await friends(a, b);
    const first = await call("GET", "/api/nudges", undefined, b.cookie);
    expect(first.body).toEqual({ nudges: [], now: D0, rev: expect.any(String) });
    at(plus(1000));
    await call("POST", "/api/nudges", { to: b.name, type: "hug" }, a.cookie);
    const next = await call("GET", `/api/nudges?since=${encodeURIComponent(first.body.now)}`, undefined, b.cookie);
    expect(next.body.nudges).toEqual([{ id: expect.any(Number), type: "hug", from: a.name, created_at: plus(1000), hp_given: 10, read: false }]);
    expect((await call("GET", `/api/nudges?since=${encodeURIComponent(next.body.now)}`, undefined, b.cookie)).body.nudges).toEqual([]);
    expect((await call("GET", "/api/nudges", undefined, a.cookie)).body.nudges).toEqual([]); // the sender sees none
    expect((await call("GET", "/api/nudges?since=yesterday", undefined, b.cookie)).status).toBe(400);
  });

  test("a hug sent while the friend's app was closed still reaches them: unread in /api/me until opened (6 Dec)", async () => {
    const a = await newUser();
    const b = await newUser();
    await friends(a, b);
    await call("POST", "/api/nudges", { to: b.name, type: "hug" }, a.cookie); // b isn't polling: no toast
    const me = (await call("GET", "/api/me", undefined, b.cookie)).body.nudges;
    expect(me).toEqual([{ id: expect.any(Number), type: "hug", from: a.name, created_at: D0 }]);
    expect((await call("POST", `/api/nudges/${me[0].id}/read`, {}, b.cookie)).status).toBe(200); // opened on S20
    expect((await call("GET", "/api/me", undefined, b.cookie)).body.nudges).toEqual([]);
  });

  test("mark read: only the receiver; read nudges leave /api/me", async () => {
    const a = await newUser();
    const b = await newUser();
    await friends(a, b);
    await call("POST", "/api/nudges", { to: b.name, type: "talk" }, a.cookie);
    const id = (await call("GET", "/api/me", undefined, b.cookie)).body.nudges[0].id;
    expect((await call("POST", `/api/nudges/${id}/read`, {}, a.cookie)).status).toBe(404);
    expect((await call("POST", `/api/nudges/${id}/read`, {}, b.cookie)).status).toBe(200);
    expect((await call("GET", "/api/me", undefined, b.cookie)).body.nudges).toEqual([]);
  });
});

describe("dual device: GET /api/nudges returns rev (4 Dec; TRD §8)", () => {
  test("rev stays the same with no change, changes after a log, and is per account", async () => {
    const a = await newUser("dual");
    const b = await newUser("dual");
    const rev = async (u: U) => (await call("GET", "/api/nudges", undefined, u.cookie)).body.rev as string;
    const first = await rev(a);
    expect(typeof first).toBe("string");
    expect(await rev(a)).toBe(first);
    const otherBefore = await rev(b);
    const log = await call("POST", "/api/logs", { type: "water", client_time: new Date().toISOString(), client_id: "dual-1" }, a.cookie);
    expect(log.status).toBe(201);
    expect(await rev(a)).not.toBe(first);
    expect(await rev(b)).toBe(otherBefore); // another account's log never moves my rev
  });
  test("rev changes when one of your one-time reminders reaches its time, so phone and watch both show it (5 Dec)", async () => {
    const a = await newUser("dual");
    const tz = (db.query("SELECT timezone FROM profiles WHERE id = ?").get(a.id) as any).timezone;
    const when = new Date(Date.now() + 2 * 3_600_000);
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(when).map((x) => [x.type, x.value]));
    const add = await call("POST", "/api/reminders", { label: "Stretch", date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }, a.cookie);
    expect(add.status).toBe(201);
    const rev = async () => (await call("GET", "/api/nudges", undefined, a.cookie)).body.rev as string;
    const before = await rev();
    at(new Date(Date.parse(add.body.reminder.remind_at) - 60_000).toISOString());
    expect(await rev()).toBe(before); // not yet
    at(new Date(Date.parse(add.body.reminder.remind_at) + 1_000).toISOString());
    expect(await rev()).not.toBe(before); // its time came: every device reloads
    setSystemTime();
  });
});

describe("friend chat (4 Dec 2026)", () => {
  test("only friends can message; both see the thread in order; reading marks theirs read; unread shows on the card", async () => {
    const a = await newUser("chat");
    const b = await newUser("chat");
    const c = await newUser("chat");
    await friends(a, b);
    expect((await call("POST", `/api/friends/${c.name}/messages`, { text: "hi" }, a.cookie)).status).toBe(404); // not a friend
    const sent = await call("POST", `/api/friends/${b.name}/messages`, { text: "  hey, free to talk later?  " }, a.cookie);
    expect(sent.status).toBe(201);
    expect(sent.body).toMatchObject({ message: { mine: true, text: "hey, free to talk later?" }, safety: false });
    await call("POST", `/api/friends/${a.name}/messages`, { text: "yes!" }, b.cookie);
    expect((await call("GET", "/api/friends", undefined, a.cookie)).body.friends.find((f: any) => f.username === b.name).unread).toBe(1);
    const thread = await call("GET", `/api/friends/${b.name}/messages`, undefined, a.cookie);
    expect(thread.body.messages.map((m: any) => [m.mine, m.text])).toEqual([[true, "hey, free to talk later?"], [false, "yes!"]]);
    expect((await call("GET", "/api/friends", undefined, a.cookie)).body.friends.find((f: any) => f.username === b.name).unread).toBe(0);
    expect((await call("GET", `/api/friends/${a.name}/messages`, undefined, c.cookie)).status).toBe(404); // nobody else reads it
  });
  test("control characters never reach the database: a leading NUL used to crash (500) (6 Dec bug hunt)", async () => {
    // SQLite's length() stops at NUL, so "\u0000hi" was 0 long to the CHECK while JS counted 3.
    const a = await newUser("chat");
    const b = await newUser("chat");
    await friends(a, b);
    const r = await call("POST", `/api/friends/${b.name}/messages`, { text: "\u0000hi" }, a.cookie);
    expect(r.status).toBe(201);
    expect(r.body.message.text).toBe("hi");
    expect((await call("POST", `/api/friends/${b.name}/messages`, { text: "\u0000\u0007" }, a.cookie)).status).toBe(400);
    const lines = await call("POST", `/api/friends/${b.name}/messages`, { text: "line one\nline two" }, a.cookie);
    expect(lines.body.message.text).toBe("line one\nline two"); // new lines are kept
  });
  test("empty or too long → 400; a crisis keyword still sends and returns safety: true", async () => {
    const a = await newUser("chat");
    const b = await newUser("chat");
    await friends(a, b);
    expect((await call("POST", `/api/friends/${b.name}/messages`, { text: "   " }, a.cookie)).status).toBe(400);
    expect((await call("POST", `/api/friends/${b.name}/messages`, { text: "x".repeat(501) }, a.cookie)).status).toBe(400);
    const r = await call("POST", `/api/friends/${b.name}/messages`, { text: "I want to kill myself" }, a.cookie);
    expect(r.status).toBe(201);
    expect(r.body.safety).toBe(true);
  });
  test("Delete chat history removes the messages you sent", async () => {
    const a = await newUser("chat");
    const b = await newUser("chat");
    await friends(a, b);
    await call("POST", `/api/friends/${b.name}/messages`, { text: "mine" }, a.cookie);
    await call("POST", `/api/friends/${a.name}/messages`, { text: "theirs" }, b.cookie);
    expect((await call("DELETE", "/api/data?scope=chats", {}, a.cookie)).status).toBe(200);
    const left = (await call("GET", `/api/friends/${a.name}/messages`, undefined, b.cookie)).body.messages.map((m: any) => m.text);
    expect(left).toEqual(["theirs"]);
  });
});

describe("per-friend settings: mute nudges, hide my mood weather (yj, 7 Dec 2026; PRD F07 P1 per-friend settings)", () => {
  test("defaults are off; only a friend; PATCH changes only my own setting for that friend", async () => {
    const a = await newUser();
    const b = await newUser();
    const stranger = await newUser();
    await friends(a, b);
    expect((await call("GET", `/api/friends/${b.name}/garden`, undefined, a.cookie)).body.settings).toEqual({ mute_nudges: false, hide_vibe: false });
    const r = await call("PATCH", `/api/friends/${b.name}/settings`, { mute_nudges: true }, a.cookie);
    expect(r.status).toBe(200);
    expect(r.body.settings).toEqual({ mute_nudges: true, hide_vibe: false });
    expect((await call("GET", `/api/friends/${a.name}/garden`, undefined, b.cookie)).body.settings).toEqual({ mute_nudges: false, hide_vibe: false }); // b's own, untouched
    expect((await call("PATCH", `/api/friends/${stranger.name}/settings`, { mute_nudges: true }, a.cookie)).status).toBe(404);
    expect((await call("PATCH", `/api/friends/${b.name}/settings`, { mute_nudges: "yes" }, a.cookie)).status).toBe(400);
    expect((await call("PATCH", `/api/friends/${b.name}/settings`, {}, a.cookie)).status).toBe(400);
  });

  test("muted: their nudges still arrive (and the hug's energy is given) but never show to me: not in /api/me, the poll or the watch", async () => {
    const a = await newUser();
    const b = await newUser();
    const c = await newUser();
    await friends(a, b);
    await friends(c, b);
    await call("PATCH", `/api/friends/${a.name}/settings`, { mute_nudges: true }, b.cookie); // b mutes a
    const first = await call("GET", "/api/nudges", undefined, b.cookie);
    at(plus(1000));
    const hp = hpOf(b);
    const sent = await call("POST", "/api/nudges", { to: b.name, type: "hug" }, a.cookie);
    expect(sent.status).toBe(201); // a is never told
    expect(hpOf(b)).toBe(Math.min(100, hp + 10));
    await call("POST", "/api/nudges", { to: b.name, type: "talk" }, c.cookie);
    expect((await call("GET", "/api/me", undefined, b.cookie)).body.nudges.map((x: any) => x.from)).toEqual([c.name]);
    const poll = await call("GET", `/api/nudges?since=${encodeURIComponent(first.body.now)}`, undefined, b.cookie);
    expect(poll.body.nudges.map((x: any) => x.from)).toEqual([c.name]);
    const watch = (await call("GET", "/api/watch", undefined, b.cookie)).body;
    expect(JSON.stringify(watch)).not.toContain(a.name);
  });

  test("hide my mood weather from one friend: they see no weather or check-in time; other friends still do", async () => {
    const a = await newUser();
    const b = await newUser();
    const c = await newUser();
    await friends(a, b);
    await friends(a, c);
    await call("POST", "/api/moods", { mood: "happy", intensity: 3 }, a.cookie);
    expect((await call("GET", `/api/friends/${a.name}/garden`, undefined, b.cookie)).body.vibe).toBe("sunny");
    await call("PATCH", `/api/friends/${b.name}/settings`, { hide_vibe: true }, a.cookie);
    const seen = (await call("GET", `/api/friends/${a.name}/garden`, undefined, b.cookie)).body;
    expect(seen.vibe).toBeNull();
    expect(seen.last_check_in).toBeNull();
    expect((await call("GET", "/api/friends", undefined, b.cookie)).body.friends.find((f: any) => f.username === a.name).vibe).toBeNull();
    expect((await call("GET", `/api/friends/${a.name}/garden`, undefined, c.cookie)).body.vibe).toBe("sunny");
    await call("PATCH", `/api/friends/${b.name}/settings`, { hide_vibe: false }, a.cookie);
    expect((await call("GET", `/api/friends/${a.name}/garden`, undefined, b.cookie)).body.vibe).toBe("sunny");
  });
});

describe("remove friend (Mei · settings sheet, approved Friends canvas; 7 Dec 2026)", () => {
  test("either friend can remove; both lose each other; chat, nudges and per-friend settings between them go; others stay", async () => {
    const a = await newUser();
    const b = await newUser();
    const c = await newUser();
    await friends(a, b);
    await friends(a, c);
    await call("POST", `/api/friends/${b.name}/messages`, { text: "hi" }, a.cookie);
    await call("POST", `/api/friends/${a.name}/messages`, { text: "hey" }, b.cookie);
    await call("POST", `/api/friends/${c.name}/messages`, { text: "yo" }, a.cookie);
    await call("POST", "/api/nudges", { to: b.name, type: "hug" }, a.cookie);
    await call("PATCH", `/api/friends/${b.name}/settings`, { mute_nudges: true }, a.cookie);
    await call("PATCH", `/api/friends/${a.name}/settings`, { hide_vibe: true }, b.cookie);

    const r = await call("DELETE", `/api/friends/${a.name}`, {}, b.cookie);
    expect(r.status).toBe(200);
    const names = async (u: U) => (await call("GET", "/api/friends", undefined, u.cookie)).body.friends.map((f: any) => f.username);
    expect(await names(a)).toEqual([c.name]);
    expect(await names(b)).toEqual([]);
    expect((await call("GET", `/api/friends/${b.name}/garden`, undefined, a.cookie)).status).toBe(404);
    expect((await call("GET", `/api/friends/${b.name}/messages`, undefined, a.cookie)).status).not.toBe(200);
    const pair = [a.id, b.id, b.id, a.id] as const;
    const left = (sql: string) => (db.query(sql).get(...pair) as any).n;
    expect(left("SELECT count(*) AS n FROM friend_messages WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)")).toBe(0);
    expect(left("SELECT count(*) AS n FROM nudges WHERE (from_profile_id = ? AND to_profile_id = ?) OR (from_profile_id = ? AND to_profile_id = ?)")).toBe(0);
    expect(left("SELECT count(*) AS n FROM friend_settings WHERE (owner_id = ? AND friend_id = ?) OR (owner_id = ? AND friend_id = ?)")).toBe(0);
    expect((db.query("SELECT count(*) AS n FROM friend_messages WHERE from_id = ? AND to_id = ?").get(a.id, c.id) as any).n).toBe(1);

    // They can be friends again later with a new request.
    expect((await call("POST", "/api/friends/request", { username: b.name }, a.cookie)).status).toBe(201);
  });

  test("not a friend, a pending request or a stranger → 404; signed out → 401", async () => {
    const a = await newUser();
    const b = await newUser();
    const stranger = await newUser();
    expect((await call("DELETE", `/api/friends/${stranger.name}`, {}, a.cookie)).status).toBe(404);
    await call("POST", "/api/friends/request", { username: b.name }, a.cookie);
    expect((await call("DELETE", `/api/friends/${b.name}`, {}, a.cookie)).status).toBe(404);
    expect((await call("DELETE", `/api/friends/${b.name}`, {})).status).toBe(401);
  });
});
