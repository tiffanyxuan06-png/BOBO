// Prompt 2-B: logs, moods, HP recovery, growth, quests, /api/me, settings (fake clock).
// Times: profile timezone Asia/Kuala_Lumpur (UTC+8); D0 = 30 Nov 12:00 local (outside quiet hours).
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-care-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
if (!db.filename.startsWith(tmpdir())) throw new Error("care.test.ts must run on a temp database");

const H = 3600_000;
const DAY = 24 * H;
const D0 = "2026-11-30T04:00:00.000Z";
const plus = (base: string, ms: number) => new Date(Date.parse(base) + ms).toISOString();
const at = (iso: string) => setSystemTime(new Date(iso));
beforeEach(() => at(D0));
afterEach(() => setSystemTime());

let n = 0;
async function call(method: string, path: string, body?: unknown, cookie?: string) {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.2.0.${++n % 250}`);
  return { status: res.status, body: await res.json() as any };
}
type U = { id: number; cookie: string; petId: number };
async function newUser(opts: { petHp?: number; noPet?: boolean } = {}): Promise<U> {
  const name = `care_user_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, "10.3.0.1");
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  const id = (await res.json() as any).user.id;
  let petId = 0;
  if (!opts.noPet) {
    await call("POST", "/api/pet/name", { name: "BOBO" }, cookie);
    petId = (db.query("SELECT id FROM pets WHERE profile_id = ?").get(id) as any).id;
    if (opts.petHp !== undefined) db.query("UPDATE pets SET hp = ? WHERE id = ?").run(opts.petHp, petId);
  }
  return { id, cookie, petId };
}
let cid = 0;
const logIt = (u: U, type: string, extra: Record<string, unknown> = {}) =>
  call("POST", "/api/logs", { type, client_time: new Date().toISOString(), client_id: `c-${++cid}`, ...extra }, u.cookie);
const petHp = (u: U) => (db.query("SELECT hp FROM pets WHERE id = ?").get(u.petId) as any).hp;
const growth = (u: U) => (db.query("SELECT growth_points FROM profiles WHERE id = ?").get(u.id) as any).growth_points;
const count = (sql: string, ...a: any[]) => (db.query(sql).get(...a) as any).n;

describe("POST /api/logs: HP recovery and its limits", () => {
  test("a meal log → HP +20, growth +2; a second meal within 3 h → log saved, HP unchanged", async () => {
    const u = await newUser({ petHp: 60 });
    const first = await logIt(u, "meal", { value: "banana" });
    expect(first.status).toBe(201);
    expect(first.body.log).toMatchObject({ type: "meal", hp_given: 20 });
    expect(petHp(u)).toBe(80);
    expect(growth(u)).toBe(2);

    at(plus(D0, 2 * H));
    const second = await logIt(u, "meal");
    expect(second.status).toBe(201);
    expect(second.body.log.hp_given).toBe(0);
    expect(petHp(u)).toBe(80);
    expect(growth(u)).toBe(2); // the same limit stops the log's growth points (one reward per 3 h)
    expect(count("SELECT count(*) n FROM logs WHERE profile_id = ? AND type = 'meal'", u.id)).toBe(2);

    at(plus(D0, 3 * H + 1));
    expect((await logIt(u, "meal")).body.log.hp_given).toBe(20);
    expect(petHp(u)).toBe(100);
  });

  test("HP never goes above 100; the log is still saved", async () => {
    const u = await newUser({ petHp: 95 });
    await logIt(u, "meal");
    expect(petHp(u)).toBe(100);
  });

  test("water +10, rest +10, sleep +20; study break saves but gives no HP (not in the PRD table)", async () => {
    const u = await newUser({ petHp: 20 });
    expect((await logIt(u, "water")).body.log.hp_given).toBe(10);
    expect((await logIt(u, "rest")).body.log.hp_given).toBe(10);
    expect((await logIt(u, "sleep")).body.log.hp_given).toBe(20);
    expect((await logIt(u, "study_break")).body.log.hp_given).toBe(0);
    expect(petHp(u)).toBe(60);
  });

  test("exercise: once a day", async () => {
    const u = await newUser({ petHp: 20 });
    expect((await logIt(u, "exercise")).body.log.hp_given).toBe(20);
    at(plus(D0, 5 * H)); // same local day (17:00)
    expect((await logIt(u, "exercise")).body.log.hp_given).toBe(0);
    at(plus(D0, 13 * H)); // 1 Dec 01:00 local: a new local day (quiet hours don't block care)
    expect((await logIt(u, "exercise")).body.log.hp_given).toBe(20);
  });

  test("same client_id twice → one log, one reward", async () => {
    const u = await newUser({ petHp: 50 });
    const body = { type: "meal", client_time: D0, client_id: "resent-1" };
    const a = await call("POST", "/api/logs", body, u.cookie);
    const b = await call("POST", "/api/logs", body, u.cookie);
    expect(a.status).toBe(201);
    expect(b.status).toBe(200);
    expect(b.body.duplicate).toBe(true);
    expect(b.body.log.id).toBe(a.body.log.id);
    expect(count("SELECT count(*) n FROM logs WHERE profile_id = ?", u.id)).toBe(1);
    expect(petHp(u)).toBe(70);
    expect(growth(u)).toBe(2);
  });

  test("client_time: up to 2 min ahead or 72 h old is kept; otherwise the server time is used (TRD §10)", async () => {
    const u = await newUser();
    const t = (client_time: unknown) => logIt(u, "water", { client_time }).then((r) => r.body.log.logged_at);
    expect(await t(plus(D0, 90_000))).toBe(plus(D0, 90_000));      // 1.5 min ahead: kept
    expect(await t(plus(D0, 10 * 60_000))).toBe(D0);               // 10 min ahead: server time
    expect(await t(plus(D0, -71 * H))).toBe(plus(D0, -71 * H));    // 71 h old: kept (offline queue)
    expect(await t(plus(D0, -73 * H))).toBe(D0);                   // 73 h old: server time
    expect(await t("yesterday")).toBe(D0);                         // unreadable: server time
  });

  test("bad input → 400", async () => {
    const u = await newUser();
    expect((await logIt(u, "snack")).status).toBe(400);
    expect((await call("POST", "/api/logs", { type: "meal", client_time: D0 }, u.cookie)).status).toBe(400); // no client_id
    expect((await logIt(u, "meal", { value: "x".repeat(101) })).status).toBe(400);
    expect((await call("POST", "/api/logs", { type: "meal", client_id: "z" })).status).toBe(401);
  });

  test("a log with no pet yet is saved and earns growth (no HP to give)", async () => {
    const u = await newUser({ noPet: true });
    const r = await logIt(u, "meal");
    expect(r.status).toBe(201);
    expect(r.body.log.hp_given).toBe(0);
    expect(growth(u)).toBe(2);
  });

  test("a fainted BOBO that was revived wakes at 60 HP on a care log", async () => {
    const u = await newUser();
    db.query("UPDATE pets SET hp = 0, status = 'fainted', fainted_at = ?, revive_deadline = ?, revives_left = 2, revive_tapped_at = ? WHERE id = ?")
      .run(plus(D0, -H), plus(D0, 23 * H), plus(D0, -30 * 60_000), u.petId);
    const r = await logIt(u, "water");
    expect(r.body.woke).toBe(true);
    expect(db.query("SELECT status, hp FROM pets WHERE id = ?").get(u.petId)).toEqual({ status: "alive", hp: 60 });
  });

  test("a log settles first: an overdue window is charged before the log's HP is added", async () => {
    const u = await newUser();
    at(plus(D0, DAY + H)); // one quiet window closed → 100 − 40 = 60
    await logIt(u, "meal");
    expect(petHp(u)).toBe(80);
  });
});

describe("POST /api/moods", () => {
  test("6 moods, intensity 1–5: growth +5, HP +10 (once per 3 h)", async () => {
    const u = await newUser({ petHp: 50 });
    const r = await call("POST", "/api/moods", { mood: "calm", intensity: 2, note: "ok day", tags: ["study"] }, u.cookie);
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ hp_given: 10, offerHardDayNudge: false });
    expect(petHp(u)).toBe(60);
    expect(growth(u)).toBe(5);
    at(plus(D0, H));
    expect((await call("POST", "/api/moods", { mood: "happy", intensity: 3 }, u.cookie)).body.hp_given).toBe(0);
    expect(petHp(u)).toBe(60);
    expect(growth(u)).toBe(5); // same limit as its HP: one check-in reward per 3 h (no farming colour unlocks)
  });

  test("low check-in (Sad / Stressed / Angry 4–5) starts the 72 h shield and offers the hard-day nudge", async () => {
    const u = await newUser();
    for (const mood of ["sad", "stressed", "angry"]) {
      const r = await call("POST", "/api/moods", { mood, intensity: 4 }, u.cookie);
      expect(r.body.offerHardDayNudge).toBe(true);
    }
    expect((db.query("SELECT shield_until FROM profiles WHERE id = ?").get(u.id) as any).shield_until).toBe(plus(D0, 72 * H));
  });

  test("stressed at 3 offers the nudge but no shield; sad at 3 neither", async () => {
    const u = await newUser();
    expect((await call("POST", "/api/moods", { mood: "stressed", intensity: 3 }, u.cookie)).body.offerHardDayNudge).toBe(true);
    expect((await call("POST", "/api/moods", { mood: "sad", intensity: 3 }, u.cookie)).body.offerHardDayNudge).toBe(false);
    expect((db.query("SELECT shield_until FROM profiles WHERE id = ?").get(u.id) as any).shield_until).toBeNull();
  });

  test("bad input → 400", async () => {
    const u = await newUser();
    for (const body of [
      { mood: "meh", intensity: 2 }, { mood: "sad", intensity: 0 }, { mood: "sad", intensity: 6 }, { mood: "sad", intensity: 2.5 },
      { mood: "sad", intensity: 2, note: "x".repeat(501) }, { mood: "sad", intensity: 2, tags: "x" }, { mood: "sad", intensity: 2, tags: [1] },
    ]) expect((await call("POST", "/api/moods", body, u.cookie)).status).toBe(400);
  });
});

describe("growth and colour unlocks", () => {
  test("growth 79 → +2 → the next colour (at 80) unlocks once, silently", async () => {
    const u = await newUser();
    // At 79 the account already passed level 1 (30) and holds its colour; 80 is level 2.
    db.query("UPDATE profiles SET growth_points = 79, unlocked_colours = '[\"red\"]' WHERE id = ?").run(u.id);
    db.query("INSERT INTO reward_events (profile_id, kind, ref_id) VALUES (?, 'colour', 'level:1')").run(u.id);
    const r = await logIt(u, "meal");
    expect(r.body.unlocked).toEqual({ colours: ["orange"], items: [] });
    expect(growth(u)).toBe(81);
    expect(JSON.parse((db.query("SELECT unlocked_colours FROM profiles WHERE id = ?").get(u.id) as any).unlocked_colours)).toEqual(["red", "orange"]);
    at(plus(D0, 4 * H));
    expect((await logIt(u, "meal")).body.unlocked.colours).toEqual([]);
    expect(count("SELECT count(*) n FROM reward_events WHERE profile_id = ? AND kind = 'colour' AND ref_id = 'level:2'", u.id)).toBe(1);
  });

  test("a jump past several thresholds unlocks each colour once, in order", async () => {
    const u = await newUser();
    db.query("UPDATE profiles SET growth_points = 145 WHERE id = ?").run(u.id); // crossed 30, 80 already? no colours recorded
    db.query("UPDATE profiles SET unlocked_colours = '[\"red\",\"orange\"]' WHERE id = ?").run(u.id);
    db.query("INSERT INTO reward_events (profile_id, kind, ref_id) VALUES (?, 'colour', 'level:1'), (?, 'colour', 'level:2')").run(u.id, u.id);
    await call("POST", "/api/moods", { mood: "happy", intensity: 2 }, u.cookie); // +5 → 150
    expect(JSON.parse((db.query("SELECT unlocked_colours FROM profiles WHERE id = ?").get(u.id) as any).unlocked_colours)).toEqual(["red", "orange", "yellow"]);
  });
});

describe("daily quests", () => {
  const quests = (u: U) => call("GET", "/api/me", undefined, u.cookie).then((r) => r.body.quests as any[]);

  test("3 quests a day, created lazily on /api/me, unique per day", async () => {
    const u = await newUser();
    const q = await quests(u);
    expect(q.map((x) => x.type)).toEqual(["eat_meal", "drink_water", "take_rest"]);
    await quests(u);
    expect(count("SELECT count(*) n FROM quests WHERE profile_id = ?", u.id)).toBe(3);
    at(plus(D0, DAY));
    expect((await quests(u)).every((x) => x.status === "open")).toBe(true);
    expect(count("SELECT count(*) n FROM quests WHERE profile_id = ?", u.id)).toBe(6);
  });

  test("complete checks the matching log exists", async () => {
    const u = await newUser();
    const meal = (await quests(u)).find((x) => x.type === "eat_meal");
    const r = await call("POST", `/api/quests/${meal.id}/complete`, {}, u.cookie);
    expect(r.status).toBe(409);
    expect(r.body.error).toBe("Log a meal and this quest is done.");
  });

  test("a meal log completes 'Eat a meal': +10 growth, picnic blanket (App Flow S6)", async () => {
    const u = await newUser();
    await quests(u);
    const r = await logIt(u, "meal");
    expect(r.body.unlocked.items).toEqual(["picnic_blanket"]);
    expect((await quests(u)).find((x) => x.type === "eat_meal").status).toBe("done");
    expect(growth(u)).toBe(12);
    expect(JSON.parse((db.query("SELECT unlocked_items FROM pets WHERE id = ?").get(u.petId) as any).unlocked_items)).toEqual(["picnic_blanket"]);
  });

  test("'Drink 4 glasses of water' completes on the 4th water log of the day", async () => {
    const u = await newUser();
    await quests(u);
    for (let i = 0; i < 3; i++) await logIt(u, "water");
    expect((await quests(u)).find((x) => x.type === "drink_water").status).toBe("open");
    await logIt(u, "water");
    expect((await quests(u)).find((x) => x.type === "drink_water").status).toBe("done");
  });

  test("each quest says how far today's logs go (the Home tile's '1/4'; UI · C30), capped at need", async () => {
    const u = await newUser();
    const pick = (q: any[]) => Object.fromEntries(q.map((x) => [x.type, [x.progress, x.need]]));
    expect(pick(await quests(u))).toEqual({ eat_meal: [0, 1], drink_water: [0, 4], take_rest: [0, 1] });
    await logIt(u, "water");
    expect(pick(await quests(u)).drink_water).toEqual([1, 4]);
    for (let i = 0; i < 4; i++) await logIt(u, "water");
    expect(pick(await quests(u)).drink_water).toEqual([4, 4]); // 5 glasses still shows 4/4
  });

  test("quest complete called 5 times in parallel → one reward", async () => {
    const u = await newUser();
    const meal = (await quests(u)).find((x) => x.type === "eat_meal");
    db.query("INSERT INTO logs (profile_id, type, logged_at) VALUES (?, 'meal', ?)").run(u.id, D0); // a meal saved without the route
    const before = growth(u);
    const results = await Promise.all(Array.from({ length: 5 }, () => call("POST", `/api/quests/${meal.id}/complete`, {}, u.cookie)));
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
    expect(results.filter((r) => r.body.already === false)).toHaveLength(1);
    expect(growth(u)).toBe(before + 10);
    expect(count("SELECT count(*) n FROM reward_events WHERE profile_id = ? AND kind = 'growth' AND ref_id = ?", u.id, `quest:${meal.id}`)).toBe(1);
    expect(JSON.parse((db.query("SELECT unlocked_items FROM pets WHERE id = ?").get(u.petId) as any).unlocked_items)).toEqual(["picnic_blanket"]);
  });

  test("skip marks a quest skipped with no penalty; someone else's quest → 404", async () => {
    const u = await newUser();
    const other = await newUser();
    const rest = (await quests(u)).find((x) => x.type === "take_rest");
    const before = growth(u);
    expect((await call("POST", `/api/quests/${rest.id}/skip`, {}, u.cookie)).status).toBe(200);
    expect((await quests(u)).find((x) => x.type === "take_rest").status).toBe("skipped");
    expect(growth(u)).toBe(before);
    expect((await call("POST", `/api/quests/${rest.id}/complete`, {}, other.cookie)).status).toBe(404);
    expect((await call("POST", `/api/quests/${rest.id}/skip`, {}, other.cookie)).status).toBe(404);
  });

  test("unskip (Undo on the Skip toast) reopens today's skipped quest only (UX review, 5 Dec)", async () => {
    const u = await newUser();
    const other = await newUser();
    const rest = (await quests(u)).find((x) => x.type === "take_rest");
    expect((await call("POST", `/api/quests/${rest.id}/unskip`, {}, u.cookie)).status).toBe(409); // still open
    await call("POST", `/api/quests/${rest.id}/skip`, {}, u.cookie);
    expect((await call("POST", `/api/quests/${rest.id}/unskip`, {}, other.cookie)).status).toBe(404);
    expect((await call("POST", `/api/quests/${rest.id}/unskip`, {}, u.cookie)).status).toBe(200);
    expect((await quests(u)).find((x) => x.type === "take_rest").status).toBe("open");
  });
});

describe("GET /api/me", () => {
  test("runs settle and returns settings, pet, warnings, growth, colours, quests and stress state", async () => {
    const u = await newUser();
    db.query("INSERT INTO body_signals (profile_id, measured_at, stress, source) VALUES (?, ?, 82, 'demo')").run(u.id, plus(D0, 30 * H));
    at(plus(D0, 2 * DAY + H)); // two quiet windows → 100 → 60 → 20
    const me = (await call("GET", "/api/me", undefined, u.cookie)).body;
    expect(me.pet).toMatchObject({ hp: 20, revives_left: 3, status: "alive", warning: 20, colour: "ginger", name: "BOBO" });
    expect(me.settings).toEqual({
      timezone: "Asia/Kuala_Lumpur", quiet_start: "23:00", quiet_end: "08:00", memory_mode: "ask",
      quiet_days: [0, 1, 2, 3, 4, 5, 6], quiet_hugs_through: true, follow_focus: false,
      music_on: true, sfx_on: true, reduced_motion: false, haptics_on: true, petals_on: true,
      watch_pack: "everyday", watch_clock_24h: true, watch_night_look: true, // UI · C47–C52; Watch 7 clock (4 Dec 2026)
      reminders: { meal: true, water: true, rest: true, sleep_winddown: true, checkin: true, walk: true },
    });
    expect(me.growth).toEqual({ points: 0, level: 0, next_at: 30, colours: [] });
    expect(me.quests).toHaveLength(3);
    expect(me.stress).toEqual({ level: "high", value: 82, measured_at: plus(D0, 30 * H) });
    expect(me).toMatchObject({ has_pet: true, is_demo: false, daily_prompt_due: true });
  });

  test("no watch data → stress level 'none'; signed out → user: null", async () => {
    const u = await newUser();
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.stress).toEqual({ level: "none", value: null, measured_at: null });
    expect((await call("GET", "/api/me")).body).toEqual({ user: null });
  });
});

describe("PATCH /api/settings (allow-list)", () => {
  test("growth_points → 400 and nothing is saved", async () => {
    const u = await newUser();
    const r = await call("PATCH", "/api/settings", { quiet_start: "22:00", growth_points: 999 }, u.cookie);
    expect(r).toMatchObject({ status: 400, body: { field: "growth_points" } });
    expect(db.query("SELECT growth_points, quiet_start FROM profiles WHERE id = ?").get(u.id)).toEqual({ growth_points: 0, quiet_start: "23:00" });
  });

  test("every server-only column is refused", async () => {
    const u = await newUser();
    for (const key of ["growth_points", "stress_checks_count", "stress_checks_on", "unlocked_colours", "is_demo", "clock_offset_ms", "shield_until", "safety_mode", "failed_signins", "id", "mode"]) {
      expect((await call("PATCH", "/api/settings", { [key]: 1 }, u.cookie)).status).toBe(400);
    }
  });

  test("allowed settings save (S3: quiet hours, memory mode, music, reminders on/off)", async () => {
    const u = await newUser();
    const r = await call("PATCH", "/api/settings", {
      timezone: "Asia/Singapore", quiet_start: "22:30", quiet_end: "07:00", memory_mode: "manual",
      music_on: false, sfx_on: false, reduced_motion: true, reminders: { meal: false, checkin: false },
    }, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.settings).toEqual({
      timezone: "Asia/Singapore", quiet_start: "22:30", quiet_end: "07:00", memory_mode: "manual",
      quiet_days: [0, 1, 2, 3, 4, 5, 6], quiet_hugs_through: true, follow_focus: false,
      music_on: false, sfx_on: false, reduced_motion: true, haptics_on: true, petals_on: true,
      watch_pack: "everyday", watch_clock_24h: true, watch_night_look: true,
      reminders: { meal: false, water: true, rest: true, sleep_winddown: true, checkin: false, walk: true },
    });
    expect(count("SELECT count(*) n FROM reminders WHERE profile_id = ? AND enabled = 0", u.id)).toBe(2);
  });

  test("bad values → 400 with the field", async () => {
    const u = await newUser();
    for (const [body, field] of [
      [{ timezone: "Mars/Olympus" }, "timezone"], [{ quiet_start: "25:00" }, "quiet_start"], [{ memory_mode: "always" }, "memory_mode"],
      [{ music_on: "yes" }, "music_on"], [{ reminders: { lunch: true } }, "reminders"], [{ reminders: { meal: 1 } }, "reminders"], [{}, undefined],
    ] as const) {
      const r = await call("PATCH", "/api/settings", body, u.cookie);
      expect(r.status).toBe(400);
      if (field) expect(r.body.field).toBe(field);
    }
  });

  test("colour: only 'ginger' or an unlocked colour", async () => {
    const u = await newUser();
    expect((await call("PATCH", "/api/settings", { colour: "red" }, u.cookie)).status).toBe(400);
    db.query("UPDATE profiles SET unlocked_colours = '[\"red\"]' WHERE id = ?").run(u.id);
    expect((await call("PATCH", "/api/settings", { colour: "red" }, u.cookie)).status).toBe(200);
    expect((db.query("SELECT colour FROM pets WHERE id = ?").get(u.petId) as any).colour).toBe("red");
    expect((await call("PATCH", "/api/settings", { colour: "ginger" }, u.cookie)).status).toBe(200);
  });
});

describe("POST /api/daily-prompt/dismiss", () => {
  test("dismissing the daily prompt hides it until tomorrow", async () => {
    const u = await newUser();
    const due = () => call("GET", "/api/me", undefined, u.cookie).then((r) => r.body.daily_prompt_due);
    expect(await due()).toBe(true);
    expect((await call("POST", "/api/daily-prompt/dismiss", {}, u.cookie)).status).toBe(200);
    expect(await due()).toBe(false);
    at(plus(D0, 11 * H)); // 23:00 local, still today
    expect(await due()).toBe(false);
    at(plus(D0, 12 * H)); // 1 Dec 00:00 local: tomorrow
    expect(await due()).toBe(true);
  });

  test("a check-in today also means no prompt", async () => {
    const u = await newUser();
    await call("POST", "/api/moods", { mood: "calm", intensity: 2 }, u.cookie);
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.daily_prompt_due).toBe(false);
  });
});
