// Phase 2 of the UI/UX sync (3 Dec 2026): the backend for the Design canvas (PRD C23–C53; TRD §0 table, §5, §8, §10).
// Fake clock. Profile timezone Asia/Kuala_Lumpur (UTC+8); default quiet hours 23:00–08:00 local.
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-uiux-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
if (!db.filename.startsWith(tmpdir())) throw new Error("uiux.test.ts must run on a temp database");

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const local = (hhmm: string, day = "2026-11-30") => {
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
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.7.0.${++n % 250}`);
  const text = await res.text();
  return { status: res.status, body: (text ? JSON.parse(text) : null) as any, headers: res.headers };
}
async function newUser(pet = true) {
  const name = `ux_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, "10.7.9.1");
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  const id = ((await res.json()) as any).user.id as number;
  if (pet) await call("POST", "/api/pet/name", { name: "Kiko" }, cookie);
  return { id, cookie, name };
}
type U = Awaited<ReturnType<typeof newUser>>;
const hp = (u: U) => (db.query("SELECT hp FROM pets WHERE profile_id = ? AND status IN ('alive','fainted')").get(u.id) as any).hp as number;
const setHp = (u: U, v: number) => db.query("UPDATE pets SET hp = ? WHERE profile_id = ?").run(v, u.id);
const count = (sql: string, ...a: any[]) => (db.query(sql).get(...a) as any).n as number;
async function befriend(a: U, b: U) {
  await call("POST", "/api/friends/request", { username: b.name }, a.cookie);
  const id = (db.query("SELECT id FROM friendships WHERE requester_id = ? AND addressee_id = ?").get(a.id, b.id) as any).id;
  await call("POST", "/api/friends/accept", { id }, b.cookie);
}
function addTomb(u: U, name: string, died: string) {
  const pet = db.query("INSERT INTO pets (profile_id, name, status, born_at, died_at, cause) VALUES (?, ?, 'dead', ?, ?, 'hunger') RETURNING id")
    .get(u.id, name, "2026-01-01T00:00:00.000Z", died) as any;
  return (db.query(
    "INSERT INTO memorials (profile_id, pet_id, name, colour, born_at, died_at, cause, items, revives_used) VALUES (?, ?, ?, 'ginger', ?, ?, 'hunger', '[]', 3) RETURNING id",
  ).get(u.id, pet.id, name, "2026-01-01T00:00:00.000Z", died) as any).id as number;
}
function signal(u: U, iso: string, fields: Record<string, number>) {
  const keys = Object.keys(fields);
  db.query(`INSERT INTO body_signals (profile_id, measured_at, source, ${keys.join(", ")}) VALUES (?, ?, 'demo', ${keys.map(() => "?").join(", ")})`)
    .run(u.id, iso, ...Object.values(fields));
}

describe("quick log: Something else and Undo (C35)", () => {
  test("Something else saves as type other with its short label", async () => {
    const u = await newUser();
    const r = await call("POST", "/api/logs", { type: "other", value: "Stretched", client_time: local("12:45"), client_id: "o-1" }, u.cookie);
    expect(r.status).toBe(201);
    expect(r.body.log.type).toBe("other");
    expect(r.body.log.value).toBe("Stretched");
  });

  test("Undo within 10 s removes the log and gives the energy back", async () => {
    const u = await newUser();
    setHp(u, 50);
    const r = await call("POST", "/api/logs", { type: "meal", client_time: local("12:45"), client_id: "m-1" }, u.cookie);
    expect(hp(u)).toBe(70);
    at(new Date(Date.parse(local("12:45")) + 5000).toISOString());
    const undo = await call("DELETE", `/api/logs/${r.body.log.id}`, {}, u.cookie);
    expect(undo.status).toBe(200);
    expect(hp(u)).toBe(50);
    expect(count("SELECT count(*) AS n FROM logs WHERE profile_id = ?", u.id)).toBe(0);
    expect(count("SELECT count(*) AS n FROM reward_events WHERE profile_id = ? AND ref_id = ?", u.id, `log:${r.body.log.id}`)).toBe(0);
  });

  test("Undo after 10 s is refused (409); someone else's log is 404", async () => {
    const u = await newUser();
    const other = await newUser();
    const r = await call("POST", "/api/logs", { type: "water", client_time: local("12:45"), client_id: "w-1" }, u.cookie);
    expect((await call("DELETE", `/api/logs/${r.body.log.id}`, {}, other.cookie)).status).toBe(404);
    at(new Date(Date.parse(local("12:45")) + 11_000).toISOString());
    expect((await call("DELETE", `/api/logs/${r.body.log.id}`, {}, u.cookie)).status).toBe(409);
  });
});

describe("reminders (C32–C34)", () => {
  test("Short walk is a reminder type, due at 15:00 by default; Done saves an exercise log and a reaction", async () => {
    const u = await newUser();
    at(local("15:05"));
    const me = (await call("GET", "/api/me", undefined, u.cookie)).body;
    expect(me.reminders_due.map((x: any) => x.type)).toContain("walk");
    const r = await call("POST", "/api/reminders/walk/respond", { reply: "done" }, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.log.type).toBe("exercise");
    expect(r.body.reaction).toEqual({ emote: expect.any(String), text: expect.any(String) });
  });

  test("Later without minutes snoozes for 30 min", async () => {
    const u = await newUser();
    const r = await call("POST", "/api/reminders/meal/respond", { reply: "later" }, u.cookie);
    expect(r.status).toBe(200);
    const row = db.query("SELECT snooze_until FROM reminders WHERE profile_id = ? AND type = 'meal'").get(u.id) as any;
    expect(Date.parse(row.snooze_until) - Date.parse(local("12:45"))).toBe(30 * MIN);
  });

  test("a reminder is held while a workout is detected right now (smart)", async () => {
    const u = await newUser();
    signal(u, local("12:40"), { workout: 1 });
    const me = (await call("GET", "/api/me", undefined, u.cookie)).body;
    expect(me.reminders_due).toEqual([]);
  });

  // One-time reminders (team decision, 5 Dec 2026): added on Home with a date and time; due at that time until
  // answered or the end of that local day; then kept as history under the 🔔. Now is 12:45 local on 30 Nov.
  test("one-time reminder: upcoming → due at its time on phone and watch → Done moves it to history", async () => {
    const u = await newUser();
    const add = await call("POST", "/api/reminders", { label: "Take vitamins", date: "2026-11-30", time: "13:00" }, u.cookie);
    expect(add.status).toBe(201);
    const id = add.body.reminder.id;
    let list = (await call("GET", "/api/reminders", undefined, u.cookie)).body.custom;
    expect(list.upcoming).toEqual([expect.objectContaining({ id, label: "Take vitamins", due: false })]);
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.reminders_due.find((x: any) => x.type === "custom")).toBeUndefined();
    at(local("13:05"));
    const me = (await call("GET", "/api/me", undefined, u.cookie)).body;
    expect(me.reminders_due.find((x: any) => x.type === "custom")).toMatchObject({ id, text: "Take vitamins", slot: "13:00" });
    expect((await call("GET", "/api/watch", undefined, u.cookie)).body.next_reminder).toMatchObject({ type: "custom", id });
    expect((await call("POST", `/api/reminders/custom/${id}/respond`, { reply: "done" }, u.cookie)).status).toBe(200);
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.reminders_due.find((x: any) => x.type === "custom")).toBeUndefined();
    list = (await call("GET", "/api/reminders", undefined, u.cookie)).body.custom;
    expect(list.upcoming).toEqual([]);
    expect(list.history).toEqual([expect.objectContaining({ id, label: "Take vitamins", outcome: "done" })]);
    expect((await call("POST", `/api/reminders/custom/${id}/respond`, { reply: "done" }, u.cookie)).status).toBe(409); // once only
    expect((await call("DELETE", `/api/reminders/custom/${id}`, {}, u.cookie)).status).toBe(200); // clear it from history
    expect(count("SELECT count(*) AS n FROM custom_reminders WHERE profile_id = ?", u.id)).toBe(0);
  });

  test("the watch gets today's one-time reminders only; another day's shows up on its date", async () => {
    const u = await newUser(); // now: 12:45 on 30 Nov
    const today = (await call("POST", "/api/reminders", { label: "Call mum", date: "2026-11-30", time: "17:30" }, u.cookie)).body.reminder.id;
    const later = (await call("POST", "/api/reminders", { label: "Dentist", date: "2026-12-01", time: "09:00" }, u.cookie)).body.reminder.id;
    let w = (await call("GET", "/api/watch", undefined, u.cookie)).body;
    expect(w.reminders_today).toEqual([{ id: today, label: "Call mum", time: "17:30", remind_at: local("17:30"), due: false }]);
    at(local("17:31"));
    w = (await call("GET", "/api/watch", undefined, u.cookie)).body;
    expect(w.reminders_today).toEqual([expect.objectContaining({ id: today, due: true })]);
    await call("POST", `/api/reminders/custom/${today}/respond`, { reply: "done" }, u.cookie);
    expect((await call("GET", "/api/watch", undefined, u.cookie)).body.reminders_today).toEqual([]); // answered → gone
    at(local("00:05", "2026-12-01"));
    w = (await call("GET", "/api/watch", undefined, u.cookie)).body;
    expect(w.reminders_today).toEqual([expect.objectContaining({ id: later, label: "Dentist", time: "09:00", due: false })]);
  });

  test("your own reminder still comes at its time in quiet hours (you chose it); BOBO's nudges stay quiet", async () => {
    const u = await newUser(); // quiet hours 23:00–08:00 by default
    const id = (await call("POST", "/api/reminders", { label: "Take pill", date: "2026-11-30", time: "23:30" }, u.cookie)).body.reminder.id;
    at(local("23:35"));
    const due = (await call("GET", "/api/me", undefined, u.cookie)).body.reminders_due;
    expect(due.map((x: any) => x.id ?? x.type)).toEqual([id]);
    expect((await call("GET", "/api/watch", undefined, u.cookie)).body.next_reminder).toMatchObject({ type: "custom", id });
  });

  test("unanswered, it stays due that day, then moves to history as passed; Later snoozes it", async () => {
    const u = await newUser();
    const id = (await call("POST", "/api/reminders", { label: "Call mum", date: "2026-11-30", time: "13:00" }, u.cookie)).body.reminder.id;
    at(local("13:10"));
    expect((await call("POST", `/api/reminders/custom/${id}/respond`, { reply: "later" }, u.cookie)).status).toBe(200);
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.reminders_due.find((x: any) => x.id === id)).toBeUndefined();
    at(local("13:45"));
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.reminders_due.find((x: any) => x.id === id)).toBeDefined();
    at(local("23:59"));
    expect((await call("GET", "/api/reminders", undefined, u.cookie)).body.custom.upcoming[0]).toMatchObject({ id, due: true });
    at(local("00:01", "2026-12-01"));
    const list = (await call("GET", "/api/reminders", undefined, u.cookie)).body.custom;
    expect(list.upcoming).toEqual([]);
    expect(list.history).toEqual([expect.objectContaining({ id, outcome: "passed" })]);
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.reminders_due.find((x: any) => x.id === id)).toBeUndefined();
  });

  test("validation: a name, a real date, a time not yet passed, within 30 days, up to 6 at a time; own rows only", async () => {
    const u = await newUser();
    const other = await newUser();
    const post = (b: any) => call("POST", "/api/reminders", b, u.cookie);
    expect((await post({ label: "", date: "2026-11-30", time: "13:00" })).status).toBe(400);
    expect((await post({ label: "x".repeat(31), date: "2026-11-30", time: "13:00" })).status).toBe(400);
    expect((await post({ label: "Tea", date: "2026-11-30", time: "25:00" })).status).toBe(400);
    expect((await post({ label: "Tea", date: "30/11", time: "13:00" })).status).toBe(400);
    expect((await post({ label: "Tea", time: "13:00" })).body.field).toBe("date");
    expect((await post({ label: "Tea", date: "2026-11-30", time: "12:00" })).body.field).toBe("time"); // already passed
    expect((await post({ label: "Tea", date: "2027-02-01", time: "12:00" })).body.field).toBe("date"); // too far ahead
    for (let i = 0; i < 6; i++) expect((await post({ label: `Tea ${i}`, date: "2026-12-01", time: "09:00" })).status).toBe(201);
    expect((await post({ label: "One more", date: "2026-12-01", time: "09:00" })).status).toBe(409);
    const id = (await call("GET", "/api/reminders", undefined, u.cookie)).body.custom.upcoming[0].id;
    expect((await call("DELETE", `/api/reminders/custom/${id}`, {}, other.cookie)).status).toBe(404);
    expect((await call("POST", `/api/reminders/custom/${id}/respond`, { reply: "done" }, other.cookie)).status).toBe(404);
  });

  test("GET /api/reminders lists the fixed types and your one-time reminders", async () => {
    const u = await newUser();
    await call("POST", "/api/reminders", { label: "Tea", date: "2026-11-30", time: "16:00" }, u.cookie);
    const r = await call("GET", "/api/reminders", undefined, u.cookie);
    expect(r.status).toBe(200);
    expect(Object.keys(r.body.reminders)).toEqual(expect.arrayContaining(["meal", "water", "checkin", "sleep_winddown", "walk"]));
    expect(r.body.custom.upcoming).toEqual([expect.objectContaining({ label: "Tea", remind_at: local("16:00"), due: false })]);
    expect(r.body.custom.history).toEqual([]);
    // The phone's form takes its limits from here, so phone and server never disagree.
    expect(r.body.custom.limits).toEqual({ label_max: 30, days_ahead: 30, max_active: 6 });
  });
});

describe("rest mode 1 / 3 / 7 days (C49)", () => {
  test("7 days is allowed and protects energy; 2 days is refused", async () => {
    const u = await newUser();
    expect((await call("POST", "/api/rest-mode", { action: "start", days: 2 }, u.cookie)).status).toBe(400);
    const r = await call("POST", "/api/rest-mode", { action: "start", days: 7 }, u.cookie);
    expect(r.status).toBe(200);
    expect(Date.parse(r.body.rest.to) - Date.parse(r.body.rest.from)).toBe(7 * DAY);
    at(new Date(Date.parse(local("12:45")) + 6 * DAY + HOUR).toISOString());
    await call("GET", "/api/me", undefined, u.cookie);
    expect(hp(u)).toBe(100);
  });

  test("no reminders are due while resting", async () => {
    const u = await newUser();
    await call("POST", "/api/rest-mode", { action: "start", days: 1 }, u.cookie);
    const me = (await call("GET", "/api/me", undefined, u.cookie)).body;
    expect(me.reminders_due).toEqual([]);
  });
});

describe("quiet hours: delay, with days of the week (C48; user kept delay on 3 Dec)", () => {
  test("a window ending in quiet hours is held: no energy is lost during quiet hours", async () => {
    at(local("01:00")); // Mon 30 Nov 01:00, inside the Sunday-night quiet hours
    const u = await newUser();
    at(local("01:30", "2026-12-01")); // the window ended Tue 01:00, inside Monday night's quiet hours
    await call("GET", "/api/me", undefined, u.cookie);
    expect(hp(u)).toBe(100);
    at(local("08:30", "2026-12-01")); // quiet hours over → the held loss applies
    await call("GET", "/api/me", undefined, u.cookie);
    expect(hp(u)).toBe(60);
  });

  test("quiet days: a night that is not a quiet day is not held", async () => {
    at(local("01:00"));
    const u = await newUser();
    // 30 Nov 2026 is a Monday (1). Quiet only on Sundays → Monday night is not quiet.
    expect((await call("PATCH", "/api/settings", { quiet_days: [0] }, u.cookie)).status).toBe(200);
    at(local("01:30", "2026-12-01"));
    await call("GET", "/api/me", undefined, u.cookie);
    expect(hp(u)).toBe(60);
  });

  test("hugs-through off holds hugs during quiet hours without moving the cursor", async () => {
    const a = await newUser();
    const b = await newUser();
    await befriend(a, b);
    await call("PATCH", "/api/settings", { quiet_hugs_through: false }, b.cookie);
    at(local("23:30"));
    const since = new Date(Date.parse(local("23:30")) - MIN).toISOString();
    await call("POST", "/api/nudges", { to: b.name, type: "hug" }, a.cookie);
    at(local("23:31"));
    const held = await call("GET", `/api/nudges?since=${since}`, undefined, b.cookie);
    expect(held.body.nudges).toEqual([]);
    expect(held.body.now).toBe(new Date(Date.parse(since)).toISOString());
  });
});

describe("settings allow-list additions (C47–C51, C53)", () => {
  test("memory mode accepts ask / auto / off and reports auto back", async () => {
    const u = await newUser();
    const r = await call("PATCH", "/api/settings", { memory_mode: "auto" }, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.settings.memory_mode).toBe("auto");
    expect((await call("PATCH", "/api/settings", { memory_mode: "everything" }, u.cookie)).status).toBe(400);
  });

  test("quiet days, hugs through, Focus, sound pack are saved; bad values are 400", async () => {
    const u = await newUser();
    const r = await call("PATCH", "/api/settings", { quiet_days: [1, 2, 3, 4, 5], quiet_hugs_through: false, follow_focus: true, watch_pack: "cozy" }, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.settings).toMatchObject({ quiet_days: [1, 2, 3, 4, 5], quiet_hugs_through: false, follow_focus: true, watch_pack: "cozy" });
    expect((await call("PATCH", "/api/settings", { quiet_days: [7] }, u.cookie)).status).toBe(400);
    expect((await call("PATCH", "/api/settings", { watch_pack: "gold" }, u.cookie)).status).toBe(400);
  });

  test("Haptics and Falling petals are account settings (yj, 4 Dec 2026): on by default, saved, bad values are 400", async () => {
    const u = await newUser();
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.settings).toMatchObject({ haptics_on: true, petals_on: true });
    const r = await call("PATCH", "/api/settings", { haptics_on: false, petals_on: false }, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.settings).toMatchObject({ haptics_on: false, petals_on: false });
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.settings).toMatchObject({ haptics_on: false, petals_on: false });
    expect((await call("PATCH", "/api/settings", { petals_on: "no" }, u.cookie)).status).toBe(400);
  });

  test("accessories are gone (4 Dec 2026): not a setting, not in the settings answer, columns dropped", async () => {
    const u = await newUser();
    const r = await call("PATCH", "/api/settings", { accessory: "party_hat" }, u.cookie);
    expect(r.status).toBe(400); // an unknown key is rejected, nothing saved
    const me = (await call("GET", "/api/me", undefined, u.cookie)).body;
    expect(me.settings).not.toHaveProperty("accessory");
    expect(me.settings).not.toHaveProperty("accessories");
    expect(me.growth).not.toHaveProperty("accessories");
    const cols = (db.query("PRAGMA table_info(profiles)").all() as { name: string }[]).map((c) => c.name);
    expect(cols).not.toContain("accessory");
    expect(cols).not.toContain("unlocked_accessories");
  });
});

describe("mood check-in share-as-weather toggle (C36)", () => {
  test("a check-in not shared never reaches a friend's card", async () => {
    const a = await newUser();
    const b = await newUser();
    await befriend(a, b);
    await call("POST", "/api/moods", { mood: "happy", intensity: 3 }, b.cookie);
    at(local("13:00"));
    await call("POST", "/api/moods", { mood: "sad", intensity: 2, share_weather: false }, b.cookie);
    const card = (await call("GET", "/api/friends", undefined, a.cookie)).body.friends[0];
    expect(card.vibe).toBe("sunny");
  });
});

describe("friend code (C44)", () => {
  test("the profile shows a BOBO-XXXX code; a request by code works; a bad code is 404", async () => {
    const a = await newUser();
    const b = await newUser();
    const code = (await call("GET", "/api/profile", undefined, b.cookie)).body.friend_code;
    expect(code).toMatch(/^BOBO-[A-HJ-NP-Z2-9]{4}$/);
    expect((await call("POST", "/api/friends/request", { code: "BOBO-0000" }, a.cookie)).status).toBe(404);
    const r = await call("POST", "/api/friends/request", { code: code.toLowerCase() }, a.cookie);
    expect(r.status).toBe(201);
    expect(count("SELECT count(*) AS n FROM friendships WHERE requester_id = ? AND addressee_id = ?", a.id, b.id)).toBe(1);
  });

  test("a new code replaces the old one", async () => {
    const u = await newUser();
    const old = (await call("GET", "/api/profile", undefined, u.cookie)).body.friend_code;
    const r = await call("POST", "/api/me/friend-code", {}, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.friend_code).not.toBe(old);
  });

  test("too many wrong codes → 429", async () => {
    const u = await newUser();
    let last = 0;
    for (let i = 0; i < 12; i++) last = (await call("POST", "/api/friends/request", { code: "BOBO-ZZZZ" }, u.cookie)).status;
    expect(last).toBe(429);
  });
});

describe("friend's garden and Cheer up (C43)", () => {
  test("a friend's garden shows pet, shared weather and memorials, never cause, HP, stress or notes", async () => {
    const a = await newUser();
    const b = await newUser();
    await befriend(a, b);
    addTomb(b, "Pudding", "2026-04-30T00:00:00.000Z");
    await call("POST", "/api/moods", { mood: "calm", intensity: 2, note: "private" }, b.cookie);
    const r = await call("GET", `/api/friends/${b.name}/garden`, undefined, a.cookie);
    expect(r.status).toBe(200);
    expect(r.body.pet.name).toBe("Kiko");
    expect(r.body.vibe).toBe("partly_cloudy");
    expect(r.body.memorials[0].name).toBe("Pudding");
    const text = JSON.stringify(r.body);
    for (const banned of ["cause", "hunger", "hp", "stress", "private", "note"]) expect(text).not.toContain(`"${banned}`);
  });

  test("a stranger's garden is 404", async () => {
    const a = await newUser();
    const b = await newUser();
    expect((await call("GET", `/api/friends/${b.name}/garden`, undefined, a.cookie)).status).toBe(404);
  });

  test("Cheer up is a nudge to a friend and gives energy like a hug", async () => {
    const a = await newUser();
    const b = await newUser();
    await befriend(a, b);
    setHp(b, 50);
    const r = await call("POST", "/api/nudges", { to: b.name, type: "cheer" }, a.cookie);
    expect(r.status).toBe(201);
    expect(hp(b)).toBe(60);
    expect(count("SELECT count(*) AS n FROM nudges WHERE to_profile_id = ? AND type = 'cheer'", b.id)).toBe(1);
  });
});

describe("memorial garden (C45)", () => {
  test("up to 8 flowers per person per day across all tombs; they stay; next day is allowed again", async () => {
    const u = await newUser();
    const t1 = addTomb(u, "Pudding", "2026-04-30T00:00:00.000Z");
    const t2 = addTomb(u, "Mochi", "2026-03-02T00:00:00.000Z");
    for (let i = 0; i < 8; i++) {
      const r = await call("POST", `/api/memorials/${i % 2 ? t2 : t1}/flowers`, {}, u.cookie);
      expect(r.status).toBe(201);
    }
    const ninth = await call("POST", `/api/memorials/${t1}/flowers`, {}, u.cookie);
    expect(ninth.status).toBe(429);
    expect(ninth.body.error).toBe("8 flowers today. Come back tomorrow");
    at(local("12:45", "2026-12-01"));
    expect((await call("POST", `/api/memorials/${t1}/flowers`, {}, u.cookie)).status).toBe(201);
    expect(count("SELECT count(*) AS n FROM flowers WHERE from_profile_id = ?", u.id)).toBe(9);
  });

  test("garden: choose who rests on the stone; friends see no cause; Left by friends counts", async () => {
    const a = await newUser();
    const b = await newUser();
    await befriend(a, b);
    const t1 = addTomb(a, "Pudding", "2026-04-30T00:00:00.000Z");
    const t2 = addTomb(a, "Mochi", "2026-03-02T00:00:00.000Z");
    await call("POST", `/api/memorials/${t2}/flowers`, {}, b.cookie);
    const own = await call("GET", "/api/memorials/garden", undefined, a.cookie);
    expect(own.body.featured.id).toBe(t1); // newest by default
    expect(own.body.memorials[0].cause).toBe("hunger");
    expect(own.body.left_by_friends).toBe(1);
    expect((await call("PATCH", "/api/memorials/garden", { featured_id: t2 }, a.cookie)).status).toBe(200);
    expect((await call("GET", "/api/memorials/garden", undefined, a.cookie)).body.featured.id).toBe(t2);
    expect((await call("PATCH", "/api/memorials/garden", { featured_id: t2 }, b.cookie)).status).toBe(404);
    const visit = await call("GET", `/api/memorials/garden?user=${a.name}`, undefined, b.cookie);
    expect(visit.status).toBe(200);
    expect(JSON.stringify(visit.body)).not.toContain("hunger");
  });
});

describe("Body Day / Week / Month (C37)", () => {
  test("week and month give one row per day; days without readings are gaps (null)", async () => {
    const u = await newUser();
    signal(u, local("10:00"), { stress: 30, steps: 500 });
    signal(u, local("11:00"), { stress: 50, steps: 700 });
    const week = await call("GET", "/api/body?range=week", undefined, u.cookie);
    expect(week.status).toBe(200);
    expect(week.body.days).toHaveLength(7);
    const today = week.body.days.at(-1);
    expect(today).toMatchObject({ date: "2026-11-30", avg_stress: 40, level: "calm", steps: 1200 });
    expect(week.body.days[0].avg_stress).toBeNull();
    const month = await call("GET", "/api/body?range=month", undefined, u.cookie);
    expect(month.body.days).toHaveLength(30);
    expect((await call("GET", "/api/body?range=year", undefined, u.cookie)).status).toBe(400);
  });

  test("each day says whether BOBO was cared for (a care log or a check-in; the Week board's row)", async () => {
    const u = await newUser();
    let week = await call("GET", "/api/body?range=week", undefined, u.cookie);
    expect(week.body.days.map((d: any) => d.cared)).toEqual([false, false, false, false, false, false, false]);
    await call("POST", "/api/logs", { type: "water", client_time: new Date().toISOString(), client_id: "cared-1" }, u.cookie);
    week = await call("GET", "/api/body?range=week", undefined, u.cookie);
    expect(week.body.days.at(-1).cared).toBe(true);
    expect(week.body.days.slice(0, 6).every((d: any) => d.cared === false)).toBe(true);
  });
});

describe("5 stress levels (C52)", () => {
  test("bands 0–20 relaxed, 21–40 calm, 41–60 steady, 61–80 busy, 81–100 high", async () => {
    const { stressLevel } = await import("./body");
    expect([0, 20, 21, 40, 41, 60, 61, 80, 81, 100].map(stressLevel)).toEqual(
      ["relaxed", "relaxed", "calm", "calm", "steady", "steady", "busy", "busy", "high", "high"],
    );
  });
});

describe("watch simulator state (C52)", () => {
  test("HP in 10 segments, stars, stress face, next reminder, today's numbers; labelled simulated", async () => {
    const u = await newUser();
    setHp(u, 76);
    signal(u, local("12:30"), { stress: 85, steps: 900 });
    const r = await call("GET", "/api/watch", undefined, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ simulated: true, hp: 76, hp_segments: 8, revives_left: 3, stress: { level: "high" }, pack: "everyday" });
    expect(r.body.today.steps).toBe(900);
    expect(r.body.today.kcal_est).toBe(36); // the server estimates calories from steps; the watch only shows it
    expect(r.body.next_reminder).toMatchObject({ type: "meal" });
  });

  // Canvas Watch boards (4 Dec 2026): the stress score for the slider, today's logs against the user's own
  // reminder times, the newest friend nudge with the friend's BOBO, and the clock settings.
  test("canvas boards: stress score, today's logs, clock settings", async () => {
    const u = await newUser();
    signal(u, local("12:30"), { stress: 48, hrv: 40, workout: 1 });
    await call("POST", "/api/logs", { type: "meal", client_time: local("12:40"), client_id: "w-m1" }, u.cookie);
    await call("POST", "/api/logs", { type: "water", client_time: local("12:41"), client_id: "w-w1" }, u.cookie);
    await call("POST", "/api/logs", { type: "water", client_time: local("12:42"), client_id: "w-w2" }, u.cookie);
    const w = (await call("GET", "/api/watch", undefined, u.cookie)).body;
    expect(w.stress).toMatchObject({ level: "steady", value: 48, hrv: 40 });
    expect(w.logs_today).toMatchObject({ meal: { count: 1, goal: 2 }, water: { count: 2, goal: 4 }, rest: { count: 0, goal: 1 }, exercise: { count: 0 } });
    expect(w.clock).toEqual({ h24: true, night_look: true });
  });

  test("yesterday's logs and another person's logs never count", async () => {
    const u = await newUser();
    const other = await newUser();
    at(local("12:45", "2026-11-29"));
    await call("POST", "/api/logs", { type: "meal", client_time: local("12:40", "2026-11-29"), client_id: "y-m1" }, u.cookie);
    at(local("12:45"));
    await call("POST", "/api/logs", { type: "meal", client_time: local("12:40"), client_id: "o-m1" }, other.cookie);
    expect((await call("GET", "/api/watch", undefined, u.cookie)).body.logs_today.meal.count).toBe(0);
  });

  test("the newest unread nudge comes with the friend's BOBO (friend card fields only)", async () => {
    const a = await newUser();
    const b = await newUser();
    await befriend(a, b);
    await call("POST", "/api/nudges", { to: a.name, type: "hug" }, b.cookie);
    const w = (await call("GET", "/api/watch", undefined, a.cookie)).body;
    expect(w.friend).toMatchObject({ type: "hug", from: b.name, pet: { name: "Kiko", colour: "ginger" } });
    expect(Object.keys(w.friend.pet).sort()).toEqual(["colour", "name"]);
    await call("POST", `/api/nudges/${w.friend.id}/read`, {}, a.cookie);
    expect((await call("GET", "/api/watch", undefined, a.cookie)).body.friend).toBeNull();
  });

  test("12h / 24h and the night look are saved on the account and validated", async () => {
    const u = await newUser();
    const r = await call("PATCH", "/api/settings", { watch_clock_24h: false, watch_night_look: false }, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.settings).toMatchObject({ watch_clock_24h: false, watch_night_look: false });
    expect((await call("GET", "/api/watch", undefined, u.cookie)).body.clock).toEqual({ h24: false, night_look: false });
    expect((await call("PATCH", "/api/settings", { watch_night_look: "off" }, u.cookie)).status).toBe(400);
  });

  test("Done on the watch is the same reminder route and updates /api/me", async () => {
    const u = await newUser();
    await call("POST", "/api/reminders/meal/respond", { reply: "done" }, u.cookie);
    const me = (await call("GET", "/api/me", undefined, u.cookie)).body;
    expect(me.reminders_due.map((x: any) => x.type)).not.toContain("meal");
  });
});

describe("detected activity (C52 #1)", () => {
  test("a workout block in watch data is offered once; Yes logs exercise; Not me dismisses", async () => {
    const u = await newUser();
    for (const t of ["11:00", "11:15"]) signal(u, local(t), { workout: 1 });
    const list = await call("GET", "/api/detected", undefined, u.cookie);
    expect(list.status).toBe(200);
    expect(list.body.detected).toEqual([expect.objectContaining({ kind: "workout", minutes: 30, status: "pending" })]);
    const id = list.body.detected[0].id;
    const ok = await call("POST", `/api/detected/${id}`, { action: "confirm" }, u.cookie);
    expect(ok.status).toBe(200);
    expect(ok.body.log.type).toBe("exercise");
    expect((await call("GET", "/api/detected", undefined, u.cookie)).body.detected).toEqual([]);
    expect((await call("POST", `/api/detected/${id}`, { action: "confirm" }, u.cookie)).status).toBe(409);
  });

  test("someone else's detection is 404", async () => {
    const u = await newUser();
    const other = await newUser();
    signal(u, local("11:00"), { workout: 1 });
    const id = (await call("GET", "/api/detected", undefined, u.cookie)).body.detected[0].id;
    expect((await call("POST", `/api/detected/${id}`, { action: "dismiss" }, other.cookie)).status).toBe(404);
  });
});

describe("devices (C38, simulated)", () => {
  // Watch screens redesign (team picture, 4 Dec 2026): Health draws HRV over the last 7 days (one average a day).
  test("HRV week: 7 days ending today, each day's average or null; none when heart data is off", async () => {
    const u = await newUser();
    signal(u, local("09:00", "2026-11-28"), { stress: 30, hrv: 50 });
    signal(u, local("10:00", "2026-11-30"), { stress: 40, hrv: 40 });
    signal(u, local("11:00", "2026-11-30"), { stress: 40, hrv: 44 });
    const w = (await call("GET", "/api/watch", undefined, u.cookie)).body;
    expect(w.stress.hrv_week.length).toBe(7);
    expect(w.stress.hrv_week.at(-1)).toEqual({ date: "2026-11-30", hrv: 42 });
    expect(w.stress.hrv_week.at(-3)).toEqual({ date: "2026-11-28", hrv: 50 });
    expect(w.stress.hrv_week.at(-2).hrv).toBeNull();
    await call("PATCH", "/api/devices", { data: { heart: false } }, u.cookie);
    expect((await call("GET", "/api/watch", undefined, u.cookie)).body.stress.hrv_week).toEqual([]);
  });

  test("toggles and disconnect are saved; disconnected watch shows no readings", async () => {
    const u = await newUser();
    signal(u, local("12:30"), { stress: 40, steps: 100 });
    const d = await call("GET", "/api/devices", undefined, u.cookie);
    expect(d.body).toMatchObject({ simulated: true, connected: true, data: { sleep: true, heart: true, steps: true, workouts: true } });
    expect((await call("PATCH", "/api/devices", { data: { steps: false } }, u.cookie)).body.data.steps).toBe(false);
    expect((await call("PATCH", "/api/devices", { data: { gps: true } }, u.cookie)).status).toBe(400);
    expect((await call("POST", "/api/devices/disconnect", {}, u.cookie)).body.connected).toBe(false);
    const w = (await call("GET", "/api/watch", undefined, u.cookie)).body;
    expect(w.stress.level).toBe("none");
    expect(w.today.steps).toBeNull();
    expect(w.today.kcal_est).toBeNull();
  });
});

describe("profile (C46; days with BOBO, yj 5 Dec 2026)", () => {
  test("profile has stats, pet card, week moods and code, and days with BOBO (no streak)", async () => {
    const u = await newUser();
    await call("POST", "/api/moods", { mood: "happy", intensity: 3 }, u.cookie);
    const r = await call("GET", "/api/profile", undefined, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ username: u.name, stats: { days: 1, checkins: 1, memories: 0, friends: 0 }, pet: { name: "Kiko", level: 0, revives_left: 3, level_pct: 17 } });
    expect(r.body.stats.streak).toBeUndefined();
    expect(r.body.week_moods).toHaveLength(7);
    // a new account: the 6 days before it existed are before_start (Home greys them); today has a check-in (yj, 5 Dec 2026)
    expect(r.body.week_moods.map((d: any) => d.before_start)).toEqual([true, true, true, true, true, true, false]);
  });

  test("edit name and avatar letter; bad values are 400", async () => {
    const u = await newUser();
    const r = await call("PATCH", "/api/profile", { name: "Aina", avatar_letter: "a" }, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ name: "Aina", avatar_letter: "A" });
    expect((await call("PATCH", "/api/profile", { name: "x".repeat(25) }, u.cookie)).status).toBe(400);
    expect((await call("PATCH", "/api/profile", { username: "hack" }, u.cookie)).status).toBe(400);
  });
});

describe("weekly recap (C41)", () => {
  test("4 slides from the user's own week; never stress, HRV, HP, chat or notes", async () => {
    const u = await newUser();
    await call("POST", "/api/moods", { mood: "happy", intensity: 3, note: "secret note" }, u.cookie);
    await call("POST", "/api/logs", { type: "water", client_time: local("12:45"), client_id: "rw-1" }, u.cookie);
    await call("POST", "/api/memories", { title: "Mock exam done", text: "felt good" }, u.cookie);
    const r = await call("GET", "/api/recap", undefined, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.slides.map((s: any) => s.kind)).toEqual(["week", "mood", "memories", "proud"]);
    expect(r.body.slides[1]).toMatchObject({ word: "Happy", days_checked: 1 });
    expect(r.body.slides[1].strip).toHaveLength(7);
    expect(r.body.slides[2]).toMatchObject({ count: 1, titles: ["Mock exam done"] });
    expect(Object.keys(r.body.slides[2].items[0]).sort()).toEqual(["memory_date", "mood", "mood_source", "title"]);
    expect(r.body.slides[3]).toMatchObject({ checkins: 1, water: 1 });
    const text = JSON.stringify(r.body);
    for (const banned of ["stress", "hrv", "\"hp\"", "secret note", "felt good"]) expect(text).not.toContain(banned);
  });
});

describe("your data: export (C53)", () => {
  test("export is the user's own rows only, as a download, with no password or sessions", async () => {
    const a = await newUser();
    const b = await newUser();
    await call("POST", "/api/moods", { mood: "happy", intensity: 3, note: "mine" }, a.cookie);
    await call("POST", "/api/moods", { mood: "sad", intensity: 2, note: "theirs" }, b.cookie);
    const r = await call("GET", "/api/data/export", undefined, a.cookie);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-disposition")).toContain("attachment");
    const text = JSON.stringify(r.body);
    expect(text).toContain("mine");
    expect(text).not.toContain("theirs");
    expect(text).not.toMatch(/password|token_hash|argon/i);
    expect(r.body.account.username).toBe(a.name);
  });

  test("export includes your friend-chat messages (sent by you only) and your Apple Watch day totals (6 Dec)", async () => {
    const a = await newUser();
    const b = await newUser();
    await call("POST", "/api/friends/request", { username: b.name }, a.cookie);
    const reqId = (await call("GET", "/api/friends", undefined, b.cookie)).body.incoming[0].id;
    await call("POST", "/api/friends/accept", { id: reqId }, b.cookie);
    await call("POST", `/api/friends/${b.name}/messages`, { text: "hello from a" }, a.cookie);
    await call("POST", `/api/friends/${a.name}/messages`, { text: "reply from b" }, b.cookie);
    db.query("INSERT INTO watch_days (profile_id, day, steps, active_kcal, synced_at) VALUES (?, '2026-11-30', 6400, 310, '2026-11-30T10:00:00.000Z')").run(a.id);
    const r = (await call("GET", "/api/data/export", undefined, a.cookie)).body;
    expect(r.friend_messages).toEqual([{ to: b.name, text: "hello from a", created_at: expect.any(String) }]);
    expect(JSON.stringify(r)).not.toContain("reply from b"); // the friend's words are theirs
    expect(r.watch_days).toEqual([{ day: "2026-11-30", steps: 6400, active_kcal: 310, exercise_minutes: null, sleep_minutes: null, synced_at: "2026-11-30T10:00:00.000Z" }]);
  });

  test("signed out → 401 on every new route", async () => {
    for (const [m, p] of [["GET", "/api/profile"], ["GET", "/api/watch"], ["GET", "/api/detected"], ["GET", "/api/devices"], ["GET", "/api/recap"], ["GET", "/api/data/export"], ["GET", "/api/memorials/garden"], ["GET", "/api/reminders"]]) {
      expect((await call(m, p)).status).toBe(401);
    }
  });
});

describe("review fixes (3 Dec)", () => {
  test("Undo takes back only the energy that was really added (95 + 10 → 100, undo → 95)", async () => {
    const u = await newUser();
    setHp(u, 95);
    const r = await call("POST", "/api/logs", { type: "water", client_time: local("12:45"), client_id: "rf-1" }, u.cookie);
    expect(r.body.log.hp_given).toBe(5);
    expect(hp(u)).toBe(100);
    await call("DELETE", `/api/logs/${r.body.log.id}`, {}, u.cookie);
    expect(hp(u)).toBe(95);
  });

  test("an old block is not offered again as the 36 h window slides past its first readings", async () => {
    const u = await newUser();
    for (let i = 0; i < 8; i++) signal(u, new Date(Date.parse(local("01:00")) + i * 15 * MIN).toISOString(), { sleep_block: 1 });
    const first = (await call("GET", "/api/detected", undefined, u.cookie)).body.detected;
    expect(first).toHaveLength(1);
    await call("POST", `/api/detected/${first[0].id}`, { action: "dismiss" }, u.cookie);
    at(new Date(Date.parse(local("01:00")) + 36 * HOUR + 45 * MIN).toISOString()); // the first 3 readings fall out
    expect((await call("GET", "/api/detected", undefined, u.cookie)).body.detected).toEqual([]);
    expect(count("SELECT count(*) AS n FROM detected_activities WHERE profile_id = ?", u.id)).toBe(1);
  });

  test("turning off workouts in Devices hides and blocks workout detections", async () => {
    const u = await newUser();
    signal(u, local("11:00"), { workout: 1 });
    const id = (await call("GET", "/api/detected", undefined, u.cookie)).body.detected[0].id;
    await call("PATCH", "/api/devices", { data: { workouts: false } }, u.cookie);
    expect((await call("GET", "/api/detected", undefined, u.cookie)).body.detected).toEqual([]);
    expect((await call("POST", `/api/detected/${id}`, { action: "confirm" }, u.cookie)).status).toBe(409);
  });

  test("the migration is safe to run again (a second process at boot)", async () => {
    const { migrate } = await import("./migrate");
    expect(() => migrate(db)).not.toThrow();
    expect((db.query("PRAGMA user_version").get() as any).user_version).toBe(9); // V6: one-time reminders, V7: real Apple Watch sync (5 Dec), V8: per-friend settings, V9: Supabase link (7 Dec)
  });

  test("V2 drops the accessory columns from a database made before 4 Dec, keeping its rows", async () => {
    const { Database } = await import("bun:sqlite");
    const { migrate } = await import("./migrate");
    const old = new Database(":memory:");
    old.exec("CREATE TABLE profiles (id INTEGER PRIMARY KEY, accessory TEXT CHECK (accessory IN ('party_hat','glasses')), unlocked_accessories TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(unlocked_accessories)))");
    old.exec("INSERT INTO profiles (id, accessory) VALUES (1, 'party_hat')");
    old.exec("CREATE TABLE body_signals (id INTEGER PRIMARY KEY, profile_id INTEGER, measured_at TEXT, stress INTEGER, hrv INTEGER, sleep_block INTEGER, steps INTEGER, workout INTEGER, source TEXT NOT NULL CHECK (source IN ('demo','import')))");
    old.exec("INSERT INTO body_signals (profile_id, measured_at, stress, source) VALUES (1, '2026-12-01T00:00:00.000Z', 40, 'demo')");
    old.exec("PRAGMA user_version = 1");
    migrate(old);
    const cols = (old.query("PRAGMA table_info(profiles)").all() as { name: string }[]).map((c) => c.name);
    expect(cols).toEqual(["id", "haptics_on", "petals_on", "watch_clock_24h", "watch_night_look", "watch_token_hash"]); // accessory columns gone; V3, V4 add switches; V7 the sync token
    expect((old.query("SELECT count(*) n FROM profiles").get() as any).n).toBe(1);
    // V7 rebuilds body_signals with its rows and now accepts 'apple_watch'
    expect((old.query("SELECT count(*) n FROM body_signals").get() as any).n).toBe(1);
    expect(() => old.exec("INSERT INTO body_signals (profile_id, measured_at, source) VALUES (1, '2026-12-05T00:00:00.000Z', 'apple_watch')")).not.toThrow();
    expect((old.query("PRAGMA user_version").get() as any).user_version).toBe(9);
  });

  test("V6 turns an old daily reminder into a one-time reminder at its next time", async () => {
    const { Database } = await import("bun:sqlite");
    const { migrate } = await import("./migrate");
    const old = new Database(":memory:");
    old.exec("CREATE TABLE profiles (id INTEGER PRIMARY KEY, timezone TEXT NOT NULL, clock_offset_ms INTEGER NOT NULL DEFAULT 0)");
    old.exec("CREATE TABLE custom_reminders (id INTEGER PRIMARY KEY, profile_id INTEGER, label TEXT, time TEXT, enabled INTEGER DEFAULT 1, snooze_until TEXT, last_response TEXT, last_response_at TEXT)");
    old.exec("INSERT INTO profiles VALUES (1, 'Asia/Kuala_Lumpur', 0)");
    old.exec("INSERT INTO custom_reminders (id, profile_id, label, time) VALUES (1, 1, 'Tea', '16:00'), (2, 1, 'Pills', '09:00')");
    old.exec("PRAGMA user_version = 5");
    migrate(old);
    const rows = old.query("SELECT id, remind_at FROM custom_reminders ORDER BY id").all() as any[];
    expect(rows[0].remind_at).toBe(local("16:00")); // later today
    expect(rows[1].remind_at).toBe(local("09:00", "2026-12-01")); // 09:00 has passed: tomorrow
  });
});

describe("watch active minutes (review, 4 Dec)", () => {
  test("an activity timed on the watch (exercise log with minutes) counts; a phone exercise log without minutes adds nothing", async () => {
    const u = await newUser();
    const log = (value: string | null, n: number) => call("POST", "/api/logs", { type: "exercise", value, client_time: new Date().toISOString(), client_id: `am-${n}` }, u.cookie);
    expect((await call("GET", "/api/watch", undefined, u.cookie)).body.today.workout_minutes).toBeNull();
    expect((await log(null, 1)).status).toBe(201);
    expect((await call("GET", "/api/watch", undefined, u.cookie)).body.today.workout_minutes).toBeNull();
    expect((await log("12", 2)).status).toBe(201);
    const w = (await call("GET", "/api/watch", undefined, u.cookie)).body;
    expect(w.today.workout_minutes).toBe(12);
    expect(w.logs_today.exercise).toEqual({ count: 2, minutes: 12 });
  });
});
