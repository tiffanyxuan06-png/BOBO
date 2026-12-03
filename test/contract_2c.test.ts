// 2-C front end ↔ 2-B server contract: the real browser store (public/js/store.js) driven against the
// real API (server/api.ts) on a temp database. Proves the checks 2-C could only fake before 2-B landed.
import { describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-2c-contract-")), "bobo.db");
const { db } = await import("../server/db");
const { handleApi } = await import("../server/api");
if (!db.filename.startsWith(tmpdir())) throw new Error("contract_2c.test.ts must run on a temp database");
const { createStore } = await import("../public/js/store.js");
const { normalizeMe, questTarget, settingsPatch } = await import("../public/js/home_rules.js");
const { TINTS, frameAt } = await import("../public/js/pet.js");

let n = 0;
async function call(method: string, path: string, body: unknown, cookie: string) {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = { cookie };
  if (body !== undefined) headers["content-type"] = "application/json";
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.9.0.${++n % 250}`);
  const data = (await res.json()) as any;
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status, field: data.field });
  return data;
}

/** The same calls public/js/api.js makes, but through handleApi instead of fetch. */
function apiFor(cookie: string) {
  return {
    me: () => call("GET", "/api/me", undefined, cookie),
    log: (entry: unknown) => call("POST", "/api/logs", entry, cookie),
    mood: (m: unknown) => call("POST", "/api/moods", m, cookie),
    settings: (p: unknown) => call("PATCH", "/api/settings", p, cookie),
    skipQuest: (id: number) => call("POST", `/api/quests/${id}/skip`, {}, cookie),
    dismissDailyPrompt: () => call("POST", "/api/daily-prompt/dismiss", {}, cookie),
    petName: (name: string) => call("POST", "/api/pet/name", { name }, cookie),
  };
}

async function newUser(hp?: number) {
  const name = `c2c_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(
    new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }),
    url,
    "10.9.1.1",
  );
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  const api = apiFor(cookie);
  await api.petName("BOBO");
  const id = ((await res.json()) as any)?.user?.id ?? (db.query("SELECT id FROM users WHERE username = ?").get(name) as any).id;
  if (hp !== undefined) db.query("UPDATE pets SET hp = ? WHERE profile_id = ?").run(hp, id);
  return { api, id };
}

const memoryStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe("GET /api/me → normalizeMe (the 2-B shape)", () => {
  test("pet, growth, quests, stress, settings and daily prompt all map", async () => {
    const { api } = await newUser(60);
    const m = normalizeMe(await api.me());
    expect(m.pet).toMatchObject({ name: "BOBO", hp: 60, revives_left: 3, status: "alive" });
    expect(m.growth_points).toBe(0);
    expect(m.quests.map((q: any) => q.title)).toEqual(["Eat a meal", "Drink 4 glasses of water", "Take a 10-minute rest"]);
    expect(m.quests.map((q: any) => questTarget(q))).toEqual(["/home/log?type=meal", "/home/log?type=water", "/home/log?type=rest"]);
    expect(m.stress_level).toBe("none");
    expect(m.has_watch_data).toBe(false);
    expect(m.daily_prompt).toBe(true);
    expect(m.settings).toMatchObject({ quiet_start: "23:00", quiet_end: "08:00", memory_mode: "ask", music_on: true });
  });

  test("a watch reading shows as a stress level (value, not score)", async () => {
    const { api, id } = await newUser();
    db.query("INSERT INTO body_signals (profile_id, measured_at, stress, source) VALUES (?, ?, 60, 'demo')").run(id, new Date(Date.now() - 60_000).toISOString());
    const m = normalizeMe(await api.me());
    expect(m.stress_level).toBe("steady"); // 5 bands (UI · C52): 41–60 steady
    expect(m.has_watch_data).toBe(true);
  });
});

describe("logging a meal updates HP, growth and BOBO's face within 1 s (real server)", () => {
  test("face at once; HP +20, growth +2 (+10 for the quest), quest done, all within 1 s", async () => {
    const { api } = await newUser(60);
    const store = createStore({ api, storage: memoryStorage(), online: () => true });
    await store.load();
    const t0 = performance.now();
    const pending = store.log("meal");
    expect(performance.now() - t0).toBeLessThan(100);
    expect(frameAt(store.state.reaction!.frames, 0)).toBe(11);
    await pending;
    expect(performance.now() - t0).toBeLessThan(1000);
    expect(store.state.model!.pet!.hp).toBe(80);
    expect(store.state.model!.growth_points).toBe(12); // log 2 + quest 10 (eat_meal done by the log)
    expect(store.state.model!.quests.find((q: any) => q.type === "eat_meal")!.status).toBe("done");
  });

  test("a second meal within 3 h: log saved, HP unchanged, no flicker", async () => {
    const { api } = await newUser(60);
    const store = createStore({ api, storage: memoryStorage(), online: () => true });
    await store.load();
    await store.log("meal");
    const p = store.log("meal");
    expect(store.state.model!.pet!.hp).toBe(80);
    await p;
    expect(store.state.model!.pet!.hp).toBe(80);
  });

  test("Sad 4 check-in: BOBO shows 26 then 15; the server saves it (+5 growth)", async () => {
    const { api } = await newUser(60);
    const store = createStore({ api, storage: memoryStorage(), online: () => true });
    await store.load();
    const p = store.checkIn({ mood: "sad", intensity: 4, tags: ["exams"] });
    const r = store.state.reaction!;
    expect(frameAt(r.frames, 0)).toBe(26);
    expect(frameAt(r.frames, 1500)).toBe(15);
    expect(await p).toEqual({ ok: true, offerHardDayNudge: true }); // 4-D: Sad 4 offers S19 (nothing is sent)
    expect(store.state.model!.growth_points).toBe(5);
  });

  test("Skip on a quest goes through the real route", async () => {
    const { api } = await newUser();
    const store = createStore({ api, storage: memoryStorage(), online: () => true });
    await store.load();
    const rest = store.state.model!.quests.find((q: any) => q.type === "take_rest")!;
    expect(await store.skipQuest(rest.id)).toEqual({ ok: true });
    expect(store.state.model!.quests.find((q: any) => q.id === rest.id)!.status).toBe("skipped");
  });
});

describe("S3 saves quiet hours and memory mode (real PATCH /api/settings)", () => {
  test("each S3 change is saved and comes back from /api/me", async () => {
    const { api } = await newUser();
    for (const [field, value] of [["quiet_start", "22:30"], ["quiet_end", "07:00"], ["memory_mode", "manual"], ["music_on", false], ["reminder:water", false]] as const) {
      await api.settings(settingsPatch(field, value));
    }
    const s = normalizeMe(await api.me()).settings;
    expect(s).toMatchObject({ quiet_start: "22:30", quiet_end: "07:00", memory_mode: "manual", music_on: false });
    expect(s.reminders.water).toBe(false);
  });

  test("a field not on the allow-list is refused (400) and nothing changes", async () => {
    const { api, id } = await newUser();
    await expect(api.settings({ growth_points: 999 })).rejects.toMatchObject({ status: 400 });
    expect((db.query("SELECT growth_points FROM profiles WHERE id = ?").get(id) as any).growth_points).toBe(0);
  });

  test("Me > Colours: the front end's colour ids are the server's", async () => {
    const { api, id } = await newUser();
    db.query("UPDATE profiles SET unlocked_colours = ? WHERE id = ?").run(JSON.stringify([TINTS[0]]), id);
    const r = await api.settings(settingsPatch("colour", TINTS[0]));
    expect(r.pet.colour).toBe("red");
    await expect(api.settings(settingsPatch("colour", TINTS[1]))).rejects.toMatchObject({ status: 400 }); // still locked
  });
});
