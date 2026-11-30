// Prompt 7-A: regressions for the pre-launch review fixes (temp DB, fake clock where needed).
import { afterEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-prelaunch-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
if (!db.filename.startsWith(tmpdir())) throw new Error("prelaunch.test.ts must run on a temp database");

afterEach(() => setSystemTime());
let n = 0;
async function call(method: string, path: string, body?: unknown, cookie?: string, ip = `10.20.0.${++n % 250}`) {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, ip);
  return { status: res.status, body: (await res.json()) as any, headers: res.headers };
}
async function newUser(ip?: string) {
  const name = `pre_${++n}`;
  const r = await call("POST", "/api/signup", { username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true }, undefined, ip);
  if (r.status !== 201) return { status: r.status } as any;
  const cookie = r.headers.get("set-cookie")!.split(";")[0]!;
  await call("POST", "/api/pet/name", { name: "BOBO" }, cookie);
  return { id: r.body.user.id as number, cookie, name, status: 201 };
}
const withEnv = async (vars: Record<string, string>, fn: () => Promise<void>) => {
  const old = Object.fromEntries(Object.keys(vars).map((k) => [k, process.env[k]]));
  Object.assign(process.env, vars);
  try { await fn(); } finally { for (const [k, v] of Object.entries(old)) v === undefined ? delete process.env[k] : (process.env[k] = v); }
};

describe("per-IP limits (security review: throwaway accounts can't burn the AI budget)", () => {
  test("sign-ups per IP per hour: the 3rd from the same IP → 429; another IP still works", async () => {
    await withEnv({ SIGNUP_PER_IP_PER_HOUR: "2" }, async () => {
      expect((await newUser("10.99.0.1")).status).toBe(201);
      expect((await newUser("10.99.0.1")).status).toBe(201);
      expect((await newUser("10.99.0.1")).status).toBe(429);
      expect((await newUser("10.99.0.2")).status).toBe(201);
    });
  });

  test("chats per IP per minute across accounts → 429; a crisis message from that IP still opens safety mode", async () => {
    const a = await newUser();
    const b = await newUser();
    await withEnv({ CHAT_PER_IP_PER_MIN: "2", AI_ENABLED: "false" }, async () => {
      expect((await call("POST", "/api/chat", { text: "one" }, a.cookie, "10.98.0.1")).status).toBe(200);
      expect((await call("POST", "/api/chat", { text: "two" }, b.cookie, "10.98.0.1")).status).toBe(200);
      expect((await call("POST", "/api/chat", { text: "three" }, a.cookie, "10.98.0.1")).status).toBe(429);
      const crisis = await call("POST", "/api/chat", { text: "I want to end my life" }, b.cookie, "10.98.0.1");
      expect(crisis.status).toBe(200);
      expect(crisis.body.kind).toBe("safety");
    });
  });
});

describe("a fainted BOBO doesn't use up the day's reward slots (code + DB review)", () => {
  async function friends() {
    const a = await newUser();
    const b = await newUser();
    db.query("INSERT INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, 'accepted')").run(a.id, b.id);
    return { a, b };
  }
  const faint = (id: number) => db.query("UPDATE pets SET hp = 0, status = 'fainted', fainted_at = ?, revive_deadline = ? WHERE profile_id = ?")
    .run(new Date().toISOString(), new Date(Date.now() + 24 * 3600_000).toISOString(), id);
  const hugSlots = (id: number) => (db.query("SELECT count(*) AS n FROM reward_events WHERE profile_id = ? AND ref_id LIKE 'hug:%'").get(id) as any).n;

  test("a hug to a fainted, un-revived friend gives 0 HP and keeps all 3 hug slots; after waking, a hug gives +10", async () => {
    const { a, b } = await friends();
    faint(b.id);
    const r = await call("POST", "/api/nudges", { to: b.name, type: "hug" }, a.cookie);
    expect(r.status).toBe(201);
    expect(r.body.hp_given).toBe(0);
    expect(hugSlots(b.id)).toBe(0);
    db.query("UPDATE pets SET hp = 60, status = 'alive', fainted_at = NULL, revive_deadline = NULL WHERE profile_id = ?").run(b.id);
    expect((await call("POST", "/api/nudges", { to: b.name, type: "hug" }, a.cookie)).body.hp_given).toBe(10);
    expect(hugSlots(b.id)).toBe(1);
  });

  test("a chat while fainted doesn't spend the day's +5 chat reward", async () => {
    const u = await newUser();
    faint(u.id);
    const realFetch = globalThis.fetch;
    Object.assign(process.env, { RUNPOD_API_KEY: "k", RUNPOD_CHAT_ENDPOINT_ID: "chat-id", RUNPOD_GUARD_ENDPOINT_ID: "guard-id", CHAT_MODEL: "m", GUARD_MODEL: "g", AI_ENABLED: "true" });
    db.query("UPDATE ai_budget SET est_spend_usd = 0, enabled = 1, calls_today = 0 WHERE id = 1").run();
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      const isGuard = String(url).includes("/guard-id/");
      const isRisk = String(body.messages[0]?.content ?? "").startsWith("Does this message");
      const content = isGuard ? "Safety: Safe\nCategories: None" : isRisk ? "NO" : "I'm here with you. [emote:calm]";
      return Response.json({ choices: [{ message: { content } }] });
    }) as typeof fetch;
    try {
      const r = await call("POST", "/api/chat", { text: "hello BOBO" }, u.cookie);
      expect(r.body.kind).toBe("ai");
      expect((db.query("SELECT count(*) AS n FROM reward_events WHERE profile_id = ? AND ref_id LIKE 'chat:%'").get(u.id) as any).n).toBe(0);
    } finally {
      globalThis.fetch = realFetch;
      process.env.AI_ENABLED = "false";
    }
  });
});

describe("hardening (security + DB review)", () => {
  test("SQLite overwrites deleted content (PRAGMA secure_delete = ON)", () => {
    expect((db.query("PRAGMA secure_delete").get() as any).secure_delete).toBe(1);
  });

  test("every response has nosniff and Referrer-Policy; the generic 500 too", async () => {
    const server = (await import("../index")).default as { fetch: (r: Request, s: unknown) => Promise<Response>; error: (e: Error) => Response };
    const fakeServer = { requestIP: () => ({ address: "127.0.0.1" }) };
    for (const path of ["/welcome", "/api/health", "/js/app.js"]) {
      const res = await server.fetch(new Request(`http://localhost${path}`), fakeServer);
      expect({ path, nosniff: res.headers.get("x-content-type-options"), ref: res.headers.get("referrer-policy") }).toEqual({ path, nosniff: "nosniff", ref: "same-origin" });
    }
    const err = server.error(new Error("x"));
    expect(err.headers.get("x-content-type-options")).toBe("nosniff");
  });

  test("a chat for an account deleted mid-request → 401, never a 200 with no body", async () => {
    const u = await newUser();
    process.env.AI_ENABLED = "false";
    const { runChat } = await import("./chat");
    db.query("DELETE FROM users WHERE id = ?").run(u.id);
    const r = await runChat({ id: u.id, username: u.name, email: "" } as any, "hello");
    expect(r.status).toBe(401);
  });
});
