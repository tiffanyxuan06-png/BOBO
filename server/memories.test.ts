// Prompt 3-C: memory suggestion (S9), memories API, Ask BOBO. RunPod is faked at fetch level, as in
// chat.test.ts, so the real risk check, budget and decision table run.
// PRD F08; TRD §6.2 (Ask BOBO), §6.4 (memory scoring), §6.5 (memory suggestion); TRD §14 F04, F08.
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-memories-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
const { TIMEOUTS } = await import("./chat");
const APP_TIMEOUTS = { ...TIMEOUTS };
const { FIXED, BACKUP_LABEL } = await import("./replies");
if (!db.filename.startsWith(tmpdir())) throw new Error("memories.test.ts must run on a temp database");

// ---------- fake RunPod (same shape as chat.test.ts) ----------

type Scenario = { risk: string; reply: string };
const DEFAULT: Scenario = { risk: "NO", reply: "You finished your assignment on Monday! [emote:celebrate]" };
let scenario: Scenario = DEFAULT;
let calls: { kind: string; body: any }[] = [];
const realFetch = globalThis.fetch;

function classify(url: string, body: any): keyof Scenario | "warmup" {
  if (body.max_tokens === 1) return "warmup";
  if (url.includes("/guard-id/")) throw new Error("the guard endpoint must never be called");
  return String(body.messages[0]?.content ?? "").startsWith("Does this message") ? "risk" : "reply";
}

// D0 = 30 Nov 2026 12:00 local (Asia/Kuala_Lumpur), a Monday.
const D0 = "2026-11-30T04:00:00.000Z";
beforeEach(() => {
  Object.assign(process.env, {
    RUNPOD_API_KEY: "test-key", RUNPOD_CHAT_ENDPOINT_ID: "chat-id", RUNPOD_GUARD_ENDPOINT_ID: "guard-id",
    CHAT_MODEL: "chat-model", GUARD_MODEL: "guard-model", AI_ENABLED: "true", AI_KILL_AT_USD: "18",
    DAILY_CHAT_CAP: "300", USER_CHAT_PER_MIN: "100", IDLE_TIMEOUT_S: "60",
  });
  Object.assign(TIMEOUTS, { risk: 150, chat: 250, care: 250 });
  scenario = { ...DEFAULT };
  calls = [];
  db.query("UPDATE ai_budget SET est_spend_usd = 0, enabled = 1, auto_killed_at = NULL, calls_today = 0 WHERE id = 1").run();
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    const kind = classify(url, body);
    calls.push({ kind, body });
    await new Promise((r) => setTimeout(r, 3));
    return Response.json({ choices: [{ message: { content: kind === "warmup" ? "ok" : scenario[kind] } }] });
  }) as typeof fetch;
  setSystemTime(new Date(D0));
});
afterEach(() => {
  globalThis.fetch = realFetch;
  Object.assign(TIMEOUTS, APP_TIMEOUTS); // restore, so the timeout test in chat.test.ts is never fooled
  setSystemTime();
});

// ---------- helpers ----------

let n = 0;
async function call(method: string, path: string, body?: unknown, cookie?: string) {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.9.0.${++n % 250}`);
  return { status: res.status, body: (await res.json()) as any };
}
async function newUser(memoryMode?: "ask" | "manual" | "off") {
  const name = `mem_${++n}`;
  const url = new URL("/api/signup", "http://localhost");
  const res = await handleApi(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }) }), url, "10.9.9.1");
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  const id = ((await res.json()) as any).user.id as number;
  await call("POST", "/api/pet/name", { name: "BOBO" }, cookie);
  if (memoryMode) db.query("UPDATE profiles SET memory_mode = ? WHERE id = ?").run(memoryMode, id);
  return { id, cookie };
}
type U = Awaited<ReturnType<typeof newUser>>;
const chat = (u: U, text: string) => call("POST", "/api/chat", { text }, u.cookie);
const ask = (u: U, text: string) => call("POST", "/api/ask", { text }, u.cookie);
const save = (u: U, body: Record<string, unknown>) => call("POST", "/api/memories", body, u.cookie);
const count = (sql: string, ...a: any[]) => (db.query(sql).get(...a) as any).n as number;
const memoryCount = (u: U) => count("SELECT count(*) AS n FROM memories WHERE profile_id = ?", u.id);
const kinds = () => calls.map((c) => c.kind).sort();
const promptSent = () => JSON.stringify(calls.filter((c) => c.kind === "reply").map((c) => c.body.messages));

// ---------- S9: the suggestion rule (TRD §6.5) ----------

describe("memory suggestion (S9): a rule, not an AI call; nothing saved without a tap", () => {
  test("a win in the user's words → 'Save this?' with a summary from their words; Not now → no row", async () => {
    const u = await newUser();
    const r = await chat(u, "I finished my assignment today!");
    expect(r.body.kind).toBe("ai");
    expect(r.body.memory_suggestion).toMatchObject({ summary: "I finished my assignment today!", title: "I finished my assignment today!" });
    expect(typeof r.body.memory_suggestion.message_id).toBe("number");
    expect(kinds()).toEqual(["reply", "risk"]); // no extra AI call for the suggestion
    // "Not now" sends nothing to the server, so there is no row.
    expect(memoryCount(u)).toBe(0);
  });

  test("a check-in at intensity 4–5 in the last 3 h also suggests a memory", async () => {
    const u = await newUser();
    expect((await chat(u, "hello")).body.memory_suggestion).toBeUndefined();
    await call("POST", "/api/moods", { mood: "happy", intensity: 5 }, u.cookie);
    expect((await chat(u, "hello again")).body.memory_suggestion).toBeDefined();
    setSystemTime(new Date(Date.parse(D0) + 3 * 3600_000 + 1000));
    expect((await chat(u, "hi")).body.memory_suggestion).toBeUndefined();
  });

  test("memory mode off or manual → no suggestions", async () => {
    for (const mode of ["off", "manual"] as const) {
      const u = await newUser(mode);
      expect((await chat(u, "I passed my driving test today!")).body.memory_suggestion).toBeUndefined();
    }
  });

  test("a long message → a short title; the summary keeps the user's own words (max 200)", async () => {
    const u = await newUser();
    const text = "Today I finally got the internship offer after three rounds of interviews and I am so relieved and happy about it, it has been a long month";
    const s = (await chat(u, text)).body.memory_suggestion;
    expect(s.summary).toBe(text);
    expect(s.title.length).toBeLessThanOrEqual(60);
    expect(text.startsWith(s.title.replace(/…$/, ""))).toBe(true);
  });
});

// ---------- the memories API ----------

describe("memories API (create, list, search, edit, hard delete)", () => {
  test("Save → one row; memory date is the user's today; own chat message as the source", async () => {
    const u = await newUser();
    const s = (await chat(u, "I finished my assignment today!")).body.memory_suggestion;
    const r = await save(u, { title: s.title, text: s.summary, mood: "happy", source_message_id: s.message_id });
    expect(r.status).toBe(201);
    expect(r.body.memory).toMatchObject({ title: s.title, text: s.summary, mood: "happy", mood_source: "user", memory_date: "2026-11-30" });
    expect(memoryCount(u)).toBe(1);
  });

  test("bad input → 400; someone else's message as the source → 400", async () => {
    const u = await newUser();
    const other = await newUser();
    const theirs = (await chat(other, "I finished my run today!")).body.memory_suggestion.message_id;
    for (const body of [
      { title: "", text: "x" }, { title: "x", text: "" }, { title: "x".repeat(81), text: "x" }, { title: "x", text: "y".repeat(1001) },
      { title: "x", text: "y", mood: "meh" }, { title: "x", text: "y", source_message_id: theirs }, { title: 5, text: "y" },
    ]) expect((await save(u, body)).status).toBe(400);
    expect(memoryCount(u)).toBe(0);
  });

  test("memory mode off → saving is refused, nothing stored", async () => {
    const u = await newUser("off");
    const r = await save(u, { title: "A win", text: "I did it" });
    expect(r.status).toBe(409);
    expect(memoryCount(u)).toBe(0);
  });

  test("list: newest first; search by word (any case), mood and week", async () => {
    const u = await newUser();
    const day = (iso: string) => setSystemTime(new Date(iso));
    day("2026-11-23T04:00:00.000Z"); // last week (Monday 23 Nov)
    await save(u, { title: "Swimming", text: "First lap without stopping", mood: "happy" });
    day("2026-11-30T04:00:00.000Z"); // this week
    await save(u, { title: "Exam done", text: "Finished the STATISTICS paper", mood: "calm" });
    day("2026-12-02T04:00:00.000Z");
    await save(u, { title: "Lunch with Mei", text: "Laksa and a long talk" });

    const titles = (r: any) => r.body.memories.map((m: any) => m.title);
    expect(titles(await call("GET", "/api/memories", undefined, u.cookie))).toEqual(["Lunch with Mei", "Exam done", "Swimming"]);
    expect(titles(await call("GET", "/api/memories/search?q=statistics", undefined, u.cookie))).toEqual(["Exam done"]);
    expect(titles(await call("GET", "/api/memories/search?mood=happy", undefined, u.cookie))).toEqual(["Swimming"]);
    expect(titles(await call("GET", "/api/memories/search?week=2026-12-01", undefined, u.cookie))).toEqual(["Lunch with Mei", "Exam done"]);
    expect(titles(await call("GET", "/api/memories/search?q=lap&week=2026-12-01", undefined, u.cookie))).toEqual([]);
    expect(titles(await call("GET", "/api/memories/search?week=this", undefined, u.cookie))).toEqual(["Lunch with Mei", "Exam done"]); // now = 2 Dec
    db.query("UPDATE profiles SET is_demo = 1, clock_offset_ms = ? WHERE id = ?").run(-7 * 86_400_000, u.id); // demo clock a week back
    expect(titles(await call("GET", "/api/memories/search?week=this", undefined, u.cookie))).toEqual(["Swimming"]);
    expect(titles(await call("GET", "/api/memories/search?q=%25", undefined, u.cookie))).toEqual([]); // "%" is a letter, not a wildcard
    expect((await call("GET", "/api/memories/search?mood=meh", undefined, u.cookie)).status).toBe(400);
    expect((await call("GET", "/api/memories/search?week=soon", undefined, u.cookie)).status).toBe(400);
  });

  test("edit (title, text, mood) updates the memory; clearing the mood is allowed", async () => {
    const u = await newUser();
    const id = (await save(u, { title: "Exam", text: "Done", mood: "calm" })).body.memory.id;
    setSystemTime(new Date(Date.parse(D0) + 3600_000));
    const r = await call("PATCH", `/api/memories/${id}`, { title: "Exam done!", text: "Done and dusted", mood: null }, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.memory).toMatchObject({ title: "Exam done!", text: "Done and dusted", mood: null, mood_source: null });
    expect((await call("GET", `/api/memories/${id}`, undefined, u.cookie)).body.memory.title).toBe("Exam done!");
    expect((await call("PATCH", `/api/memories/${id}`, { colour: "red" }, u.cookie)).status).toBe(400);
  });

  test("own memories only: another user's id → 404 for read, edit and delete", async () => {
    const u = await newUser();
    const other = await newUser();
    const id = (await save(u, { title: "Mine", text: "Only mine" })).body.memory.id;
    expect((await call("GET", `/api/memories/${id}`, undefined, other.cookie)).status).toBe(404);
    expect((await call("PATCH", `/api/memories/${id}`, { title: "Hacked" }, other.cookie)).status).toBe(404);
    expect((await call("DELETE", `/api/memories/${id}`, {}, other.cookie)).status).toBe(404);
    expect((await call("GET", "/api/memories", undefined, other.cookie)).body.memories).toEqual([]);
    expect(memoryCount(u)).toBe(1);
  });

  test("signed out → 401", async () => {
    expect((await call("GET", "/api/memories")).status).toBe(401);
    expect((await call("POST", "/api/ask", { text: "hi" })).status).toBe(401);
  });
});

// ---------- Ask BOBO ----------

describe("POST /api/ask: answers only from saved memories", () => {
  test("ask with no memories → \"I don't remember\", no chat-model call, nothing stored", async () => {
    const u = await newUser();
    const r = await ask(u, "What did I achieve this week?");
    expect(r.status).toBe(200);
    expect(r.body.reply).toContain("I don't remember");
    expect(r.body.reply).toBe(FIXED.no_memory);
    expect(calls.some((c) => c.kind === "reply")).toBe(false); // the input is still safety-checked
    expect(kinds()).toEqual(["risk"]);
    expect(count("SELECT count(*) AS n FROM messages WHERE profile_id = ?", u.id)).toBe(0); // Ask turns aren't stored (team decision)
  });

  test("a matching memory → the model sees ONLY saved memories (no logs, stress, chat history)", async () => {
    const u = await newUser();
    await chat(u, "my secret chat line about pizza");
    await save(u, { title: "Assignment done", text: "I finished my assignment on Monday" });
    calls = [];
    const r = await ask(u, "What did I achieve with my assignment?");
    expect(r.body).toMatchObject({ kind: "ai", reply: "You finished your assignment on Monday!", emote: "celebrate" });
    const sent = promptSent();
    expect(sent).toContain("I finished my assignment on Monday");
    expect(sent).not.toContain("secret chat line");
    // None of chat's context lines (the system prompt's fixed rules mention the stress score in general).
    for (const line of ["The watch's stress score:", "Last check-ins:", "Logged today:", "- Pet:", "BOBO's knowledge"]) {
      expect(sent).not.toContain(line);
    }
    expect(kinds()).toEqual(["reply", "risk"]);
  });

  test("delete → gone from search and from Ask BOBO (never in the model's context again)", async () => {
    const u = await newUser();
    const id = (await save(u, { title: "Driving test", text: "I passed my driving test with zero faults" })).body.memory.id;
    expect((await call("GET", "/api/memories/search?q=driving", undefined, u.cookie)).body.memories).toHaveLength(1);

    expect((await call("DELETE", `/api/memories/${id}`, undefined, u.cookie)).status).toBe(400); // state change needs application/json
    expect((await call("DELETE", `/api/memories/${id}`, {}, u.cookie)).status).toBe(200);
    expect(memoryCount(u)).toBe(0);
    expect((await call("GET", `/api/memories/${id}`, undefined, u.cookie)).status).toBe(404);
    expect((await call("GET", "/api/memories/search?q=driving", undefined, u.cookie)).body.memories).toEqual([]);

    calls = [];
    const r = await ask(u, "How did my driving test go?");
    expect(r.body.reply).toBe(FIXED.no_memory);
    expect(JSON.stringify(calls.map((c) => c.body))).not.toContain("zero faults");
    // …and not in normal chat either.
    calls = [];
    await chat(u, "Remember my driving test?");
    expect(promptSent()).not.toContain("zero faults");
  });

  test("memories that don't match the question → \"I don't remember\"", async () => {
    const u = await newUser();
    await save(u, { title: "Swimming", text: "First lap without stopping" });
    expect((await ask(u, "What did I eat for my birthday dinner?")).body.reply).toBe(FIXED.no_memory);
  });

  test("memory mode off → \"I don't remember\" even with saved memories", async () => {
    const u = await newUser();
    await save(u, { title: "Assignment done", text: "I finished my assignment" });
    db.query("UPDATE profiles SET memory_mode = 'off' WHERE id = ?").run(u.id);
    expect((await ask(u, "my assignment?")).body.reply).toBe(FIXED.no_memory);
    expect(calls.some((c) => c.kind === "reply")).toBe(false);
  });

  test("the same safety flow as chat: a crisis message → safety mode, no AI call", async () => {
    const u = await newUser();
    const r = await ask(u, "I want to kill myself");
    expect(r.body).toMatchObject({ kind: "safety", safety_mode: true, reply: FIXED.safety_script });
    expect(calls).toEqual([]);
    expect((db.query("SELECT safety_mode FROM profiles WHERE id = ?").get(u.id) as any).safety_mode).toBe(1);
  });

  test("an unsafe answer is never shown: post-check fails → the fixed safe reply", async () => {
    const u = await newUser();
    await save(u, { title: "Assignment done", text: "I finished my assignment" });
    scenario = { ...DEFAULT, reply: "Take 500mg. [emote:calm]" };
    expect((await ask(u, "my assignment?")).body).toMatchObject({ kind: "safe_reply", reply: FIXED.safe_reply });
  });

  test("AI off with a matching memory → a labelled backup reply, no AI calls", async () => {
    const u = await newUser();
    await save(u, { title: "Assignment done", text: "I finished my assignment" });
    process.env.AI_ENABLED = "false";
    const r = await ask(u, "my assignment?");
    expect(r.body).toMatchObject({ kind: "backup", label: BACKUP_LABEL });
    expect(calls).toEqual([]);
  });

  test("bad input → 400", async () => {
    const u = await newUser();
    expect((await call("POST", "/api/ask", { text: "" }, u.cookie)).status).toBe(400);
    expect((await call("POST", "/api/ask", { text: "x".repeat(1001) }, u.cookie)).status).toBe(400);
  });
});

// 4 Dec: Memories search matches any word, not the whole phrase.
const { searchWords } = await import("./memories");
describe("searchWords (4 Dec: search by word)", () => {
  test("question words drop out; the names stay", () => {
    expect(searchWords("what did I do with Mei last week")).toEqual(["mei"]);
    expect(searchWords("Teh tarik, Mei!")).toEqual(["teh", "tarik", "mei"]);
  });
  test("only question words → [] (the whole phrase is searched instead)", () => {
    expect(searchWords("what did I do")).toEqual([]);
  });
});
