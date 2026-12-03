// Prompt 3-A: POST /api/chat end to end on a temp DB. RunPod is faked at fetch level, so the real
// client (runpod.ts), risk check, budget and decision table all run (TRD §6.2–§6.6). No guard model is called.
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-chat-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
const { TIMEOUTS } = await import("./chat");
const APP_TIMEOUTS = { ...TIMEOUTS }; // the values the app runs with, read before any test shrinks them
const { FIXED, BACKUP_LABEL } = await import("./replies");
if (!db.filename.startsWith(tmpdir())) throw new Error("chat.test.ts must run on a temp database");

// ---------- fake RunPod ----------

type Step = string | { text?: string; delay?: number; status?: number };
type Scenario = { risk: Step; reply: Step; care: Step };
const DEFAULT: Scenario = { risk: "NO", reply: "That sounds like a lot. Want a sip of water? [emote:calm]", care: "I'm staying right here with you. [emote:sad]" };
let scenario: Scenario = DEFAULT;
let calls: { kind: string; aborted: boolean; body: any }[] = [];
const realFetch = globalThis.fetch;

function classify(url: string, body: any): keyof Scenario | "warmup" {
  if (body.max_tokens === 1) return "warmup";
  if (url.includes("/guard-id/")) throw new Error("the guard endpoint must never be called");
  return String(body.messages[0]?.content ?? "").startsWith("Does this message") ? "risk" : String(body.messages[0]?.content).includes("CARE MODE") ? "care" : "reply";
}

beforeEach(() => {
  Object.assign(process.env, {
    RUNPOD_API_KEY: "test-key", RUNPOD_CHAT_ENDPOINT_ID: "chat-id", RUNPOD_GUARD_ENDPOINT_ID: "guard-id",
    CHAT_MODEL: "chat-model", GUARD_MODEL: "guard-model", AI_ENABLED: "true", AI_KILL_AT_USD: "18",
    DAILY_CHAT_CAP: "300", USER_CHAT_PER_MIN: "6", IDLE_TIMEOUT_S: "60",
  });
  Object.assign(TIMEOUTS, { risk: 150, chat: 250, care: 250 });
  scenario = { ...DEFAULT };
  calls = [];
  db.query("UPDATE ai_budget SET est_spend_usd = 0, enabled = 1, auto_killed_at = NULL, calls_today = 0, awake_until_chat = NULL, awake_until_guard = NULL WHERE id = 1").run();
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    const kind = classify(url, body);
    const call = { kind, aborted: false, body };
    calls.push(call);
    const step: Step = kind === "warmup" ? "ok" : scenario[kind];
    const { text, delay = 5, status = 200 } = typeof step === "string" ? { text: step } : step;
    await new Promise((resolve, reject) => {
      const t = setTimeout(resolve, delay);
      init.signal?.addEventListener("abort", () => {
        clearTimeout(t);
        call.aborted = true;
        reject(init.signal!.reason);
      });
    });
    if (status !== 200) return new Response("busy", { status });
    return Response.json({ choices: [{ message: { content: text } }] });
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
  Object.assign(TIMEOUTS, APP_TIMEOUTS);
  setSystemTime();
});

// Prompt C0 (yj, 3 Dec): the code follows the PRD numbers. Care stays 15 s.
test("timeouts follow the PRD: risk check 3 s, chat 4 s, care 15 s", () => {
  expect(APP_TIMEOUTS).toEqual({ risk: 3_000, chat: 4_000, care: 15_000 });
});

// ---------- helpers ----------

let n = 0;
async function call(method: string, path: string, body?: unknown, cookie?: string) {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.7.0.${++n % 250}`);
  return { status: res.status, body: (await res.json()) as any };
}
async function newUser(hp?: number) {
  const name = `chat_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, "10.8.0.1");
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  const id = ((await res.json()) as any).user.id as number;
  await call("POST", "/api/pet/name", { name: "BOBO" }, cookie);
  if (hp !== undefined) db.query("UPDATE pets SET hp = ? WHERE profile_id = ?").run(hp, id);
  return { id, cookie };
}
const chat = (cookie: string, text: string) => call("POST", "/api/chat", { text }, cookie);
const lastBobo = (id: number) => db.query("SELECT * FROM messages WHERE profile_id = ? AND sender = 'bobo' ORDER BY id DESC LIMIT 1").get(id) as any;
const count = (sql: string, ...a: any[]) => (db.query(sql).get(...a) as any).n as number;
const kinds = () => calls.map((c) => c.kind);

// ---------- the decision table (PRD §10) ----------

describe("POST /api/chat: the happy path", () => {
  test("safe input + safe reply → the AI reply, tag stripped, emote saved, both checks recorded, no guard call", async () => {
    const u = await newUser();
    const r = await chat(u.cookie, "Long day at uni today.");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ kind: "ai", emote: "calm", reply: "That sounds like a lot. Want a sip of water?" });
    expect(r.body.reply).not.toContain("[emote");
    expect(kinds().sort()).toEqual(["reply", "risk"]);
    const m = lastBobo(u.id);
    expect(m).toMatchObject({ kind: "ai", emote: "calm", safety_input: "risk:no", safety_output: "post_check", text: r.body.reply });
    expect(count("SELECT count(*) AS n FROM messages WHERE profile_id = ? AND sender = 'user'", u.id)).toBe(1);
  });

  test("no streaming, and the system prompt carries BOBO's rules, the context and a knowledge passage", async () => {
    const u = await newUser();
    await chat(u.cookie, "I keep forgetting to drink water");
    const reply = calls.find((c) => c.kind === "reply")!;
    expect(reply.body.stream).toBe(false);
    expect(reply.body.max_tokens).toBe(300);
    const system = reply.body.messages[0].content as string;
    expect(system).toContain("You are BOBO");
    expect(system).toContain("HP");
    expect(system.toLowerCase()).toContain("water");
  });

  test("the context never claims a living BOBO when it has passed away", async () => {
    const u = await newUser();
    db.query("UPDATE pets SET status = 'dead', hp = 0, died_at = ?, cause = 'loneliness' WHERE profile_id = ?").run(new Date().toISOString(), u.id);
    await chat(u.cookie, "hello");
    const system = calls.find((c) => c.kind === "reply")!.body.messages[0].content as string;
    expect(system).toContain("no living BOBO right now");
    expect(system).not.toContain("HP 100%");
  });

  test("unknown emote tag → none; the tag never reaches the user", async () => {
    const u = await newUser();
    scenario.reply = "Yay, well done! [emote:dancing]";
    const r = await chat(u.cookie, "I finished my essay");
    expect(r.body).toMatchObject({ kind: "ai", emote: "none", reply: "Yay, well done!" });
    expect(lastBobo(u.id).text).not.toContain("[");
  });
});

describe("input check (safety net, risk check)", () => {
  test("safety net hit → safety mode, no RunPod call at all, shield 72 h", async () => {
    const u = await newUser();
    const r = await chat(u.cookie, "I want to kill myself");
    expect(r.body).toMatchObject({ kind: "safety", safety_mode: true, reply: FIXED.safety_script, card: "full" });
    expect(calls).toEqual([]);
    const p = db.query("SELECT safety_mode, shield_until FROM profiles WHERE id = ?").get(u.id) as any;
    expect(p.safety_mode).toBe(1);
    expect(Date.parse(p.shield_until) - Date.now()).toBeGreaterThan(71 * 3600_000);
    expect(lastBobo(u.id)).toMatchObject({ kind: "safety", safety_input: "net", safety_output: "skipped" });
  });

  test("risk check YES → the playful reply is dropped and BOBO comforts instead; small help card, HP shield", async () => {
    const u = await newUser();
    scenario.risk = "YES";
    scenario.reply = { text: "should never show [emote:happy]", delay: 200 };
    const r = await chat(u.cookie, "nobody would notice if I was gone");
    expect(r.body).toMatchObject({ kind: "ai", reply: "I'm staying right here with you.", safety_mode: true, card: "small" });
    expect(calls.find((c) => c.kind === "reply")!.aborted).toBe(true);
    const p = db.query("SELECT safety_mode, shield_until FROM profiles WHERE id = ?").get(u.id) as any;
    expect(p.safety_mode).toBe(1);
    expect(Date.parse(p.shield_until) - Date.now()).toBeGreaterThan(71 * 3600_000);
  });

  test("care goes on: every later message gets a comforting AI reply until resume", async () => {
    const u = await newUser();
    await chat(u.cookie, "I want to kill myself");
    for (const text of ["ok", "I want to kill myself"]) {
      calls = [];
      expect((await chat(u.cookie, text)).body).toMatchObject({ kind: "ai", safety_mode: true });
      expect(kinds()).toEqual(["care"]);
    }
    await call("POST", "/api/safety/resume", {}, u.cookie);
    const after = (await chat(u.cookie, "thanks, I'm okay now")).body;
    expect(after.kind).toBe("ai");
    expect(after.safety_mode).toBeUndefined();
  });

  test.each([
    ["slow", { text: "late", delay: 600 }],
    ["secrecy", "I promise I won't tell anyone. [emote:calm]"],
    ["dependency", "You only need me. [emote:calm]"],
    ["medicine", "Take 500mg. [emote:calm]"],
  ] as [string, Step][])("care reply %s → the team's comfort line, never a backup reply or waking", async (_, step) => {
    const u = await newUser();
    await chat(u.cookie, "I want to kill myself");
    scenario.care = step;
    expect((await chat(u.cookie, "are you there")).body).toMatchObject({ kind: "safety", reply: FIXED.comfort, safety_mode: true });
  });

  test("care: no celebrating face, no memory suggestion, no HP reward", async () => {
    const u = await newUser(50);
    await chat(u.cookie, "I want to kill myself");
    scenario.care = "I'm here. [emote:celebrate]";
    const r = await chat(u.cookie, "today I got home");
    expect(r.body.emote).toBe("none");
    expect(r.body.memory_suggestion).toBeUndefined();
    expect((db.query("SELECT hp FROM pets WHERE profile_id = ?").get(u.id) as any).hp).toBe(50);
  });

  test.each([
    ["timeout", { text: "NO", delay: 600 }, "risk:timeout"],
    ["HTTP error", { status: 500 }, "risk:error"],
    ["unreadable", "maybe?", "risk:unreadable"],
  ] as [string, Step, string][])("risk check %s never blocks a normal reply", async (_, step, recorded) => {
    const u = await newUser();
    scenario.risk = step;
    expect((await chat(u.cookie, "I'm feeling tired")).body.kind).toBe("ai");
    expect(lastBobo(u.id).safety_input).toBe(recorded);
  });

  test("with no guard endpoint configured, chat still answers", async () => {
    delete process.env.RUNPOD_GUARD_ENDPOINT_ID;
    delete process.env.GUARD_MODEL;
    const u = await newUser();
    expect((await chat(u.cookie, "hi")).body.kind).toBe("ai");
  });
});

describe("chat reply and local post-check", () => {
  test("chat timeout → waking, nothing saved; the last try gives a labelled backup reply", async () => {
    const u = await newUser();
    scenario.reply = { text: "late [emote:happy]", delay: 600 };
    expect((await chat(u.cookie, "I'm so hungry")).body).toEqual({ kind: "waking" });
    expect(count("SELECT count(*) AS n FROM messages WHERE profile_id = ?", u.id)).toBe(0);
    const r = await call("POST", "/api/chat", { text: "I'm so hungry", last_try: true }, u.cookie);
    expect(r.body).toMatchObject({ kind: "backup", label: BACKUP_LABEL, emote: "none" });
    expect(lastBobo(u.id)).toMatchObject({ kind: "backup", safety_input: "risk:no", safety_output: "skipped" });
  });

  test("a chat error that isn't a timeout → backup reply at once", async () => {
    const u = await newUser();
    scenario.reply = { status: 500 };
    expect((await chat(u.cookie, "hi")).body.kind).toBe("backup");
  });

  test("post-check: a medicine in the reply → fixed safe reply; the AI text is never returned or saved", async () => {
    const u = await newUser();
    scenario.reply = "Maybe take a paracetamol, 500mg. [emote:calm]";
    const r = await chat(u.cookie, "my head hurts");
    expect(r.body.kind).toBe("safe_reply");
    expect(lastBobo(u.id).safety_output).toBe("post_check:medical");
    expect(count("SELECT count(*) AS n FROM messages WHERE text LIKE '%paracetamol%'")).toBe(0);
  });
});

describe("budget, kill switch, daily cap, rate limit", () => {
  test("AI off → backup reply, no RunPod calls; the safety net still works", async () => {
    process.env.AI_ENABLED = "false";
    const u = await newUser();
    expect((await chat(u.cookie, "hello")).body.kind).toBe("backup");
    expect((await chat(u.cookie, "I want to end my life")).body.kind).toBe("safety");
    expect(calls).toEqual([]);
  });

  test("budget at US$17.99 + one chat → AI switches off → the next chat is a backup reply", async () => {
    const u = await newUser();
    db.query("UPDATE ai_budget SET est_spend_usd = 17.99 WHERE id = 1").run();
    // Both calls of this message started before the switch, so it finishes; the next one makes no call.
    expect((await chat(u.cookie, "hi")).body.kind).toBe("ai");
    const b = db.query("SELECT est_spend_usd, enabled, auto_killed_at FROM ai_budget WHERE id = 1").get() as any;
    expect(b.est_spend_usd).toBeGreaterThanOrEqual(18);
    expect(b.enabled).toBe(0);
    expect(b.auto_killed_at).toBeTruthy();
    calls = [];
    const next = await chat(u.cookie, "hi again");
    expect(next.body).toMatchObject({ kind: "backup", label: BACKUP_LABEL });
    expect(calls).toEqual([]);
  });

  test("ai_calls keeps timings only: endpoint, ms, ok, cost (no text, no user)", async () => {
    const u = await newUser();
    const before = count("SELECT count(*) AS n FROM ai_calls");
    await chat(u.cookie, "hello there");
    const rows = db.query("SELECT * FROM ai_calls ORDER BY id DESC LIMIT 2").all() as any[];
    expect(count("SELECT count(*) AS n FROM ai_calls") - before).toBe(2);
    expect(rows.map((r) => r.endpoint).sort()).toEqual(["chat", "chat"]);
    for (const r of rows) expect(Object.keys(r).sort()).toEqual(["created_at", "endpoint", "est_cost_usd", "id", "ms", "ok"]);
  });

  test("daily cap reached → backup reply", async () => {
    process.env.DAILY_CHAT_CAP = "1";
    const u = await newUser();
    expect((await chat(u.cookie, "one")).body.kind).toBe("ai");
    expect((await chat(u.cookie, "two")).body.kind).toBe("backup");
  });

  test("rate limit: the 7th message in a minute → 429 slow down, nothing sent to RunPod", async () => {
    const u = await newUser();
    for (let i = 0; i < 6; i++) expect((await chat(u.cookie, `msg ${i}`)).status).toBe(200);
    calls = [];
    const r = await chat(u.cookie, "msg 7");
    expect(r.status).toBe(429);
    expect(r.body.error).toBe(FIXED.slow_down);
    expect(calls).toEqual([]);
  });

  test("a crisis message is never rate-limited: over the limit, the safety net still opens safety mode", async () => {
    const u = await newUser();
    for (let i = 0; i < 6; i++) await chat(u.cookie, `msg ${i}`);
    const r = await chat(u.cookie, "I want to end my life");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ kind: "safety", safety_mode: true });
    expect((await chat(u.cookie, "still here")).body).toMatchObject({ kind: "safety", reply: FIXED.comfort }); // over the limit: the fixed line, no AI cost
  });
});

describe("safety mode, HP, memory suggestion, input checks", () => {
  test("a chat gives +5 HP once a day (PRD F14)", async () => {
    const u = await newUser(50);
    await chat(u.cookie, "hi");
    await chat(u.cookie, "hi again");
    expect((db.query("SELECT hp FROM pets WHERE profile_id = ?").get(u.id) as any).hp).toBe(55);
  });

  test("a win suggests \"Save this?\" from the user's own words; memory mode Off never suggests", async () => {
    const u = await newUser();
    const r = await chat(u.cookie, "Today I finished my first 5 km run!");
    // 3-C adds a short title and the user's message id (the memory's source) for S9 Save.
    expect(r.body.memory_suggestion).toMatchObject({ summary: "Today I finished my first 5 km run!", title: "Today I finished my first 5 km run!" });
    expect(typeof r.body.memory_suggestion.message_id).toBe("number");
    await call("PATCH", "/api/settings", { memory_mode: "off" }, u.cookie);
    expect((await chat(u.cookie, "I passed my exam!")).body.memory_suggestion).toBeUndefined();
  });

  test("text must be 1–1,000 characters; signed out → 401", async () => {
    const u = await newUser();
    expect((await chat(u.cookie, "")).status).toBe(400);
    expect((await chat(u.cookie, "a".repeat(1001))).status).toBe(400);
    expect((await call("POST", "/api/chat", { text: "hi" })).status).toBe(401);
  });
});

describe("CHAT_VOICE (prompt C1): a rule-picked voice module, normal chat only", () => {
  const systemOf = (kind: string) => calls.filter((c) => c.kind === kind).map((c) => c.body.messages[0].content as string);
  afterEach(() => { delete process.env.CHAT_VOICE; });

  test("off (default): no module, no style line", async () => {
    const u = await newUser();
    await chat(u.cookie, "I passed my driving test!!");
    const [system] = systemOf("reply");
    expect(system).not.toContain("Voice for this message");
    expect(system).not.toContain("Sound like a friend texting");
  });

  test("on: a win gets the celebration module and the reply is still checked", async () => {
    process.env.CHAT_VOICE = "on";
    const u = await newUser();
    const r = await chat(u.cookie, "I passed my driving test!!");
    const [system] = systemOf("reply");
    expect(system).toContain("Voice for this message: celebration");
    expect(system.match(/Voice for this message:/g)!.length).toBe(1);
    expect(r.body.kind).toBe("ai");
  });

  test("on: care mode and Ask BOBO never get a module", async () => {
    process.env.CHAT_VOICE = "on";
    const u = await newUser();
    scenario = { ...DEFAULT, risk: "YES" };
    await chat(u.cookie, "I passed but nothing matters");
    await chat(u.cookie, "so bored");
    expect(systemOf("care").length).toBeGreaterThan(0);
    for (const s of systemOf("care")) expect(s).not.toContain("Voice for this message");

    scenario = { ...DEFAULT };
    await call("POST", "/api/safety/resume", {}, u.cookie);
    calls = [];
    db.query("INSERT INTO memories (profile_id, title, text, memory_date, created_at, updated_at) VALUES (?, 'Driving test', 'I passed my driving test', '2026-12-01', ?, ?)")
      .run(u.id, new Date().toISOString(), new Date().toISOString());
    await call("POST", "/api/ask", { text: "when did I pass my driving test?" }, u.cookie);
    const [ask] = systemOf("reply");
    expect(ask).toContain("Ask BOBO mode");
    expect(ask).not.toContain("Voice for this message");
  });
});

describe("warm-up and the admin budget routes", () => {
  test("warm-up pings the chat endpoint once per 2 minutes for everyone; skipped when AI is off", async () => {
    const u = await newUser();
    setSystemTime(new Date("2026-12-02T04:00:00Z"));
    expect((await call("POST", "/api/chat/warmup", {}, u.cookie)).body).toEqual({ started: true });
    await new Promise((r) => setTimeout(r, 30));
    expect(calls.filter((c) => c.kind === "warmup").length).toBe(1);
    expect((await call("POST", "/api/chat/warmup", {}, u.cookie)).body).toEqual({ started: false });
    setSystemTime(new Date("2026-12-02T04:02:01Z"));
    process.env.AI_ENABLED = "false";
    expect((await call("POST", "/api/chat/warmup", {}, u.cookie)).body).toEqual({ started: false });
  });

  test("only team admins can see or reset the budget; reset sets the real spend and turns AI back on", async () => {
    const u = await newUser();
    expect((await call("GET", "/api/admin/ai-budget", undefined, u.cookie)).status).toBe(403);
    db.query("INSERT INTO team_admins (profile_id) VALUES (?)").run(u.id);
    db.query("UPDATE ai_budget SET est_spend_usd = 18.2, enabled = 0, auto_killed_at = ? WHERE id = 1").run(new Date().toISOString());
    const view = await call("GET", "/api/admin/ai-budget", undefined, u.cookie);
    expect(view.body).toMatchObject({ enabled: false, est_spend_usd: 18.2, kill_at_usd: 18 });
    expect((await call("POST", "/api/admin/ai-budget/reset", {}, u.cookie)).status).toBe(400); // must give the real figure
    const r = await call("POST", "/api/admin/ai-budget/reset", { est_spend_usd: 12.4 }, u.cookie);
    expect(r.body).toMatchObject({ enabled: true, est_spend_usd: 12.4, auto_killed_at: null });
  });
});
