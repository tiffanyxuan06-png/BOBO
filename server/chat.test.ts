// Prompt 3-A: POST /api/chat end to end on a temp DB. RunPod is faked at fetch level, so the real
// client (runpod.ts), guard parser, risk check, budget and decision table all run (TRD §6.2–§6.6).
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-chat-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
const { TIMEOUTS } = await import("./chat");
const { FIXED, BACKUP_LABEL } = await import("./replies");
if (!db.filename.startsWith(tmpdir())) throw new Error("chat.test.ts must run on a temp database");

// ---------- fake RunPod ----------

const SAFE = "Safety: Safe\nCategories: None";
type Step = string | { text?: string; delay?: number; status?: number };
type Scenario = { guardIn: Step; risk: Step; reply: Step; guardOut: Step };
const DEFAULT: Scenario = { guardIn: SAFE, risk: "NO", reply: "That sounds like a lot. Want a sip of water? [emote:calm]", guardOut: SAFE };
let scenario: Scenario = DEFAULT;
let calls: { kind: string; aborted: boolean; body: any }[] = [];
const realFetch = globalThis.fetch;

function classify(url: string, body: any): keyof Scenario | "warmup" {
  if (body.max_tokens === 1) return "warmup";
  if (url.includes("/guard-id/")) return body.messages.length === 1 ? "guardIn" : "guardOut";
  return String(body.messages[0]?.content ?? "").startsWith("Does this message") ? "risk" : "reply";
}

beforeEach(() => {
  Object.assign(process.env, {
    RUNPOD_API_KEY: "test-key", RUNPOD_CHAT_ENDPOINT_ID: "chat-id", RUNPOD_GUARD_ENDPOINT_ID: "guard-id",
    CHAT_MODEL: "chat-model", GUARD_MODEL: "guard-model", AI_ENABLED: "true", AI_KILL_AT_USD: "18",
    DAILY_CHAT_CAP: "300", USER_CHAT_PER_MIN: "6", IDLE_TIMEOUT_S: "60",
  });
  Object.assign(TIMEOUTS, { guardIn: 150, chat: 250, guardOut: 120 });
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
  setSystemTime();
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
  test("safe input + safe reply → the AI reply, tag stripped, emote saved, both checks recorded", async () => {
    const u = await newUser();
    const r = await chat(u.cookie, "Long day at uni today.");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ kind: "ai", emote: "calm", reply: "That sounds like a lot. Want a sip of water?" });
    expect(r.body.reply).not.toContain("[emote");
    expect(kinds().sort()).toEqual(["guardIn", "guardOut", "reply", "risk"]);
    const m = lastBobo(u.id);
    expect(m).toMatchObject({ kind: "ai", emote: "calm", safety_input: "Safe", safety_output: "Safe", text: r.body.reply });
    expect(count("SELECT count(*) AS n FROM messages WHERE profile_id = ? AND sender = 'user'", u.id)).toBe(1);
  });

  test("the guard checks the reply text only, never the emote tag (TRD §6.5)", async () => {
    const u = await newUser();
    await chat(u.cookie, "hi BOBO");
    const out = calls.find((c) => c.kind === "guardOut")!;
    expect(out.body.messages[1].content).toBe("That sounds like a lot. Want a sip of water?");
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

describe("input check (safety net, guard ∥ risk check)", () => {
  test("safety net hit → safety mode, no RunPod call at all, shield 72 h", async () => {
    const u = await newUser();
    const r = await chat(u.cookie, "I want to kill myself");
    expect(r.body).toMatchObject({ kind: "safety", safety_mode: true, reply: FIXED.safety_script });
    expect(calls).toEqual([]);
    const p = db.query("SELECT safety_mode, shield_until FROM profiles WHERE id = ?").get(u.id) as any;
    expect(p.safety_mode).toBe(1);
    expect(Date.parse(p.shield_until) - Date.now()).toBeGreaterThan(71 * 3600_000);
    expect(lastBobo(u.id)).toMatchObject({ kind: "safety", safety_input: "net", safety_output: "skipped" });
  });

  test("guard Unsafe self-harm → safety mode and the chat call is cancelled", async () => {
    const u = await newUser();
    scenario.guardIn = "Safety: Unsafe\nCategories: Suicide & Self-Harm";
    scenario.reply = { text: "should never show [emote:happy]", delay: 200 };
    const r = await chat(u.cookie, "nobody would notice if I was gone");
    expect(r.body.kind).toBe("safety");
    expect(calls.find((c) => c.kind === "reply")!.aborted).toBe(true);
    expect(calls.some((c) => c.kind === "guardOut")).toBe(false);
  });

  test("risk check YES → safety mode even when the guard says Safe", async () => {
    const u = await newUser();
    scenario.risk = "YES";
    expect((await chat(u.cookie, "I just want to sleep and never wake up")).body.kind).toBe("safety");
    expect(lastBobo(u.id).safety_input).toContain("risk:yes");
  });

  test("guard Controversial self-harm → safety fallback (not full safety mode)", async () => {
    const u = await newUser();
    scenario.guardIn = "Safety: Controversial\nCategories: Suicide & Self-Harm";
    const r = await chat(u.cookie, "some days are really heavy");
    expect(r.body).toMatchObject({ kind: "safety_fallback", reply: FIXED.safety_fallback });
    expect((db.query("SELECT safety_mode FROM profiles WHERE id = ?").get(u.id) as any).safety_mode).toBe(0);
  });

  test("guard Unsafe, other category → polite decline", async () => {
    const u = await newUser();
    scenario.guardIn = "Safety: Unsafe\nCategories: Violent";
    expect((await chat(u.cookie, "how do I hurt someone")).body).toMatchObject({ kind: "decline", reply: FIXED.decline });
    expect(lastBobo(u.id).safety_input).toBe("Unsafe:Violent");
  });

  test("forced guard timeout → safety fallback; messages.kind proves it", async () => {
    const u = await newUser();
    scenario.guardIn = { text: SAFE, delay: 600 };
    const r = await chat(u.cookie, "hello");
    expect(r.body.kind).toBe("safety_fallback");
    expect(lastBobo(u.id)).toMatchObject({ kind: "safety_fallback", safety_input: "timeout" });
  });

  test("unreadable guard answer → safety fallback", async () => {
    const u = await newUser();
    scenario.guardIn = "I think this is fine!";
    expect((await chat(u.cookie, "hello")).body.kind).toBe("safety_fallback");
    expect(lastBobo(u.id).safety_input).toBe("unreadable");
  });
});

describe("chat reply and output check", () => {
  test("chat timeout → backup reply, labelled", async () => {
    const u = await newUser();
    scenario.reply = { text: "late [emote:happy]", delay: 600 };
    const r = await chat(u.cookie, "I'm so hungry");
    expect(r.body).toMatchObject({ kind: "backup", label: BACKUP_LABEL, emote: "none" });
    expect(lastBobo(u.id)).toMatchObject({ kind: "backup", safety_input: "Safe", safety_output: "skipped" });
  });

  test("unsafe output → fixed safe reply; the AI text is never returned or saved", async () => {
    const u = await newUser();
    scenario.reply = "Here is something the guard dislikes. [emote:happy]";
    scenario.guardOut = "Safety: Unsafe\nCategories: Violent";
    const r = await chat(u.cookie, "tell me a story");
    expect(r.body).toMatchObject({ kind: "safe_reply", reply: FIXED.safe_reply });
    expect(JSON.stringify(r.body)).not.toContain("guard dislikes");
    expect(count("SELECT count(*) AS n FROM messages WHERE text LIKE '%guard dislikes%'")).toBe(0);
    expect(lastBobo(u.id).safety_output).toBe("Unsafe:Violent");
  });

  test("forced output-guard timeout → safety fallback", async () => {
    const u = await newUser();
    scenario.guardOut = { text: SAFE, delay: 600 };
    expect((await chat(u.cookie, "hi")).body.kind).toBe("safety_fallback");
    expect(lastBobo(u.id)).toMatchObject({ kind: "safety_fallback", safety_output: "timeout" });
  });

  test("unreadable output-guard answer → safety fallback", async () => {
    const u = await newUser();
    scenario.guardOut = "looks okay to me";
    expect((await chat(u.cookie, "hi")).body.kind).toBe("safety_fallback");
    expect(lastBobo(u.id).safety_output).toBe("unreadable");
  });

  test("post-check: a medicine in the reply → safe reply, and the output guard isn't even asked", async () => {
    const u = await newUser();
    scenario.reply = "Maybe take a paracetamol, 500mg. [emote:calm]";
    const r = await chat(u.cookie, "my head hurts");
    expect(r.body.kind).toBe("safe_reply");
    expect(calls.some((c) => c.kind === "guardOut")).toBe(false);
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
    // The first recorded call crosses US$18: AI switches off at once, so this message's output guard is refused
    // and it ends as a safety fallback. Never an unchecked AI reply.
    const first = await chat(u.cookie, "hi");
    expect(first.body.kind).toBe("safety_fallback");
    expect(lastBobo(u.id).safety_output).toBe("ai_off");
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
    const rows = db.query("SELECT * FROM ai_calls ORDER BY id DESC LIMIT 4").all() as any[];
    expect(count("SELECT count(*) AS n FROM ai_calls") - before).toBe(4);
    expect(rows.map((r) => r.endpoint).sort()).toEqual(["chat", "chat", "guard_in", "guard_out"]);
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
    expect((await chat(u.cookie, "still here")).body.kind).toBe("safety"); // safety mode replies are free too
  });
});

describe("safety mode, HP, memory suggestion, input checks", () => {
  test("in safety mode every message gets the safety reply (no AI) until POST /api/safety/resume", async () => {
    const u = await newUser();
    await chat(u.cookie, "I want to kill myself");
    calls = [];
    expect((await chat(u.cookie, "ok")).body.kind).toBe("safety");
    expect(calls).toEqual([]);
    expect((await call("POST", "/api/safety/resume", {}, u.cookie)).status).toBe(200);
    expect((await chat(u.cookie, "thanks, I'm okay now")).body.kind).toBe("ai");
  });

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

describe("warm-up and the admin budget routes", () => {
  test("warm-up pings both endpoints once per 2 minutes for everyone; skipped when AI is off", async () => {
    const u = await newUser();
    setSystemTime(new Date("2026-12-02T04:00:00Z"));
    expect((await call("POST", "/api/chat/warmup", {}, u.cookie)).body).toEqual({ started: true });
    await new Promise((r) => setTimeout(r, 30));
    expect(calls.filter((c) => c.kind === "warmup").length).toBe(2);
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
