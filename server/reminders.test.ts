// Prompt 4-A: reminders (PRD F03; TRD §5.7; App Flow S7, Journey 3), room items in /api/me (F10).
// Fake clock. Profile timezone Asia/Kuala_Lumpur (UTC+8); default quiet hours 23:00–08:00 local.
// Default times (team decision, 30 Nov): meal 12:30 + 19:00, water 10:00 + 15:00, rest 16:00,
// sleep wind-down 22:30, check-in 20:00.
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-reminders-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
const { checkReply } = await import("./replies");
const { REMINDER_TEXT, FOLLOW_UP } = await import("./reminders");
if (!db.filename.startsWith(tmpdir())) throw new Error("reminders.test.ts must run on a temp database");

const MIN = 60_000;
const local = (hhmm: string, day = "2026-11-30") => { // "12:45" local on that day → ISO
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(Date.parse(`${day}T00:00:00Z`) + ((h - 8) * 60 + m) * MIN).toISOString();
};
const at = (iso: string) => setSystemTime(new Date(iso));
beforeEach(() => at(local("12:45")));
afterEach(() => setSystemTime());

let n = 0;
async function call(method: string, path: string, body?: unknown, cookie?: string, contentType = "application/json") {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = contentType;
  if (cookie) headers.cookie = cookie;
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.4.0.${++n % 250}`);
  return { status: res.status, body: (await res.json()) as any };
}
async function newUser() {
  const name = `rem_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, "10.4.9.1");
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  const id = ((await res.json()) as any).user.id as number;
  await call("POST", "/api/pet/name", { name: "BOBO" }, cookie);
  return { id, cookie };
}
type U = Awaited<ReturnType<typeof newUser>>;
const due = (u: U) => call("GET", "/api/me", undefined, u.cookie).then((r) => (r.body.reminders_due as any[]).map((x) => x.type));
const respond = (u: U, type: string, body: Record<string, unknown>) => call("POST", `/api/reminders/${type}/respond`, body, u.cookie);
const count = (sql: string, ...a: any[]) => (db.query(sql).get(...a) as any).n as number;

describe("due logic from GET /api/me (TRD §5.7)", () => {
  test("a reminder is due once its time has passed today; newest first; each with its text", async () => {
    const u = await newUser();
    const me = (await call("GET", "/api/me", undefined, u.cookie)).body;
    expect(me.reminders_due).toEqual([
      { type: "meal", text: REMINDER_TEXT.meal, slot: "12:30" },
      { type: "water", text: REMINDER_TEXT.water, slot: "10:00" },
    ]);
  });

  test("nothing is due before the first time of the day", async () => {
    const u = await newUser();
    at(local("09:30"));
    expect(await due(u)).toEqual([]);
  });

  test("never in quiet hours (the 22:30 wind-down isn't shown at 23:30)", async () => {
    const u = await newUser();
    at(local("22:40"));
    expect(await due(u)).toContain("sleep_winddown");
    at(local("23:30"));
    expect(await due(u)).toEqual([]);
  });

  test("a disabled type never appears", async () => {
    const u = await newUser();
    await call("PATCH", "/api/settings", { reminders: { water: false } }, u.cookie);
    for (const t of ["10:05", "12:45", "15:30", "20:30"]) {
      at(local(t));
      expect(await due(u)).not.toContain("water");
    }
  });

  test("a disabled water reminder never appears after fast-forward (demo)", async () => {
    const u = await newUser();
    db.query("UPDATE profiles SET is_demo = 1 WHERE id = ?").run(u.id);
    await call("PATCH", "/api/settings", { reminders: { water: false } }, u.cookie);
    for (let d = 1; d <= 3; d++) {
      const r = await call("POST", "/api/demo/fast-forward", { days: 1 }, u.cookie);
      expect(r.status).toBe(200);
      expect(((await call("GET", "/api/me", undefined, u.cookie)).body.reminders_due as any[]).map((x) => x.type)).not.toContain("water");
    }
  });

  test("answered → hidden until the next time today (meal 12:30 → back at 19:00)", async () => {
    const u = await newUser();
    await respond(u, "meal", { reply: "done" });
    expect(await due(u)).not.toContain("meal");
    at(local("18:59"));
    expect(await due(u)).not.toContain("meal");
    at(local("19:05"));
    expect(await due(u)).toContain("meal");
  });

  test("yesterday's unanswered reminder doesn't carry over to the morning", async () => {
    const u = await newUser();
    at(local("09:00", "2026-12-01"));
    expect(await due(u)).toEqual([]);
  });
});

describe("the 4 replies (PRD F03, App Flow S7)", () => {
  test("Done → saves the matching log (meal → meal log, HP and quest as usual)", async () => {
    const u = await newUser();
    db.query("UPDATE pets SET hp = 60 WHERE profile_id = ?").run(u.id);
    const r = await respond(u, "meal", { reply: "done" });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ reminder: { type: "meal", reply: "done" }, log: { type: "meal", hp_given: 20 } });
    expect(count("SELECT count(*) n FROM logs WHERE profile_id = ? AND type = 'meal'", u.id)).toBe(1);
    expect((db.query("SELECT hp FROM pets WHERE profile_id = ?").get(u.id) as any).hp).toBe(80);
    expect(db.query("SELECT last_response FROM reminders WHERE profile_id = ? AND type = 'meal'").get(u.id)).toEqual({ last_response: "done" });
  });

  test("Done twice for the same time (phone, then watch) → one log", async () => {
    const u = await newUser();
    await respond(u, "meal", { reply: "done" });
    await respond(u, "meal", { reply: "done" });
    expect(count("SELECT count(*) n FROM logs WHERE profile_id = ? AND type = 'meal'", u.id)).toBe(1);
  });

  test("Done: water → water log, rest → rest log, wind-down → sleep log, check-in → no log (opens S5)", async () => {
    const u = await newUser();
    at(local("22:40"));
    for (const [type, log] of [["water", "water"], ["rest", "rest"], ["sleep_winddown", "sleep"]] as const) {
      expect((await respond(u, type, { reply: "done" })).body.log.type).toBe(log);
    }
    const r = await respond(u, "checkin", { reply: "done" });
    expect(r.body).toMatchObject({ reminder: { type: "checkin", reply: "done" }, open: "/home/mood" });
    expect(r.body.log).toBeUndefined();
    expect(count("SELECT count(*) n FROM logs WHERE profile_id = ?", u.id)).toBe(3);
  });

  test("Not yet → one follow-up question and smaller steps (App Flow Journey 3 wording for meals)", async () => {
    const u = await newUser();
    const r = await respond(u, "meal", { reply: "not_yet" });
    expect(r.body.follow_up).toEqual(FOLLOW_UP.meal);
    expect(FOLLOW_UP.meal).toEqual({
      question: "Busy or not hungry?",
      options: [
        { label: "Busy", text: "Even a small snack counts. Remind you in 30 min?", action: { kind: "later", minutes: 30, label: "Remind me in 30 min" } },
        { label: "Not hungry", text: "No worries. Maybe a glass of water?", action: { kind: "log", type: "water", label: "Log a glass of water" } },
      ],
    });
    expect(await due(u)).not.toContain("meal");
    expect(count("SELECT count(*) n FROM logs WHERE profile_id = ?", u.id)).toBe(0);
  });

  test("Remind me later 15 / 30 / 60 → back after that time (and not before)", async () => {
    const u = await newUser();
    expect((await respond(u, "meal", { reply: "later", minutes: 30 })).status).toBe(200);
    expect(await due(u)).not.toContain("meal");
    at(new Date(Date.parse(local("12:45")) + 29 * MIN).toISOString());
    expect(await due(u)).not.toContain("meal");
    at(new Date(Date.parse(local("12:45")) + 31 * MIN).toISOString());
    expect(await due(u)).toContain("meal");
    for (const minutes of [0, 10, 45, "15"]) expect((await respond(u, "meal", { reply: "later", minutes })).status).toBe(400);
  });

  test("Chat with BOBO → answered, and the reminder goes into the chat context", async () => {
    const u = await newUser();
    const r = await respond(u, "meal", { reply: "chat" });
    expect(r.body).toMatchObject({ reminder: { type: "meal", reply: "chat" }, open: "/chat" });
    expect(await due(u)).not.toContain("meal");
    const { activeReminderLine } = await import("./reminders");
    expect(activeReminderLine(u.id, Date.now())).toBe(`- Reminder the user wants to talk about: ${REMINDER_TEXT.meal}`);
    expect(activeReminderLine(u.id, Date.now() + 31 * MIN)).toBeNull(); // only for the next half hour
  });

  test("bad requests: unknown type 404, unknown reply 400, disabled type 409, non-JSON 400, signed out 401", async () => {
    const u = await newUser();
    expect((await respond(u, "snack", { reply: "done" })).status).toBe(404);
    expect((await respond(u, "meal", { reply: "maybe" })).status).toBe(400);
    await call("PATCH", "/api/settings", { reminders: { meal: false } }, u.cookie);
    expect((await respond(u, "meal", { reply: "done" })).status).toBe(409);
    expect((await call("POST", "/api/reminders/water/respond", "x", u.cookie, "text/plain")).status).toBe(400);
    expect((await call("POST", "/api/reminders/water/respond", { reply: "done" })).status).toBe(401);
  });
});

describe("settings per type (PATCH /api/reminders/:type)", () => {
  test("times and on/off; the due list follows the new times", async () => {
    const u = await newUser();
    const r = await call("PATCH", "/api/reminders/water", { times: ["14:00", "13:00"] }, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.reminder).toEqual({ type: "water", enabled: true, times: ["13:00", "14:00"] });
    expect(await due(u)).not.toContain("water"); // the default 10:00 is gone; 13:00 hasn't come yet
    at(local("13:05"));
    expect(await due(u)).toContain("water");
    expect((await call("PATCH", "/api/reminders/water", { enabled: false }, u.cookie)).body.reminder.enabled).toBe(false);
    expect(await due(u)).not.toContain("water");
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.settings.reminders.water).toBe(false);
  });

  test("bad times → 400; unknown keys → 400", async () => {
    const u = await newUser();
    for (const body of [{ times: [] }, { times: ["25:00"] }, { times: ["08:00", "08:00"] }, { times: ["1", "2", "3", "4", "5"] }, { times: "08:00" }, { enabled: "yes" }, { colour: "red" }, {}]) {
      expect((await call("PATCH", "/api/reminders/water", body, u.cookie)).status).toBe(400);
    }
  });
});

describe("no shaming words in any reminder text (PRD F03, D23)", () => {
  test("every reminder line and follow-up passes the same word lists as AI replies", () => {
    const texts = [
      ...Object.values(REMINDER_TEXT),
      ...Object.values(FOLLOW_UP).flatMap((f: any) => [f.question, ...f.options.flatMap((o: any) => [o.label, o.text, o.action?.label ?? ""])]),
    ].filter(Boolean);
    expect(texts.length).toBeGreaterThan(20);
    for (const t of texts) expect(checkReply(t)).toMatchObject({ ok: true });
    for (const t of texts) expect(t.toLowerCase()).not.toMatch(/\b(skipped|forgot|failed|lazy|should have|you didn't|missed)\b/);
  });
});

describe("room items (F10) in /api/me", () => {
  test("eating a meal unlocks the picnic blanket, shown on the pet", async () => {
    const u = await newUser();
    await call("GET", "/api/me", undefined, u.cookie); // today's quests
    await respond(u, "meal", { reply: "done" });
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.pet.items).toEqual(["picnic_blanket"]);
  });
});
