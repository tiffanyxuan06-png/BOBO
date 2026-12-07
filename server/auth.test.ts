import { afterAll, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Throwaway database so tests never touch data/bobo.db; must be set before server/db.ts loads.
// (If another test file loaded server/db.ts first, that one is also a temp database.)
process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-auth-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
const { seedDemo, ensureDemoAccounts } = await import("../seed/demo");
if (!db.filename.startsWith(tmpdir())) throw new Error("auth.test.ts must run on a temp database");

// ---------- helpers ----------

const PASSWORD = "correct-horse-9";
let ipCounter = 0;
const freshIp = () => `10.0.0.${++ipCounter}`; // each test gets its own IP so the IP limit doesn't leak between tests

type Call = { status: number; body: any; text: string; setCookie: string | null };
const responses: string[] = []; // every response body, for the "no password or hash" test

async function call(
  method: string,
  path: string,
  opts: { body?: unknown; cookie?: string; ip?: string; contentType?: string | null } = {},
): Promise<Call> {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  const contentType = opts.contentType === undefined ? "application/json" : opts.contentType;
  if (opts.body !== undefined && contentType) headers["content-type"] = contentType;
  if (opts.cookie) headers.cookie = opts.cookie;
  const req = new Request(url, {
    method,
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const res = await handleApi(req, url, opts.ip ?? "127.0.0.1");
  const text = await res.text();
  responses.push(text);
  let body: any = null;
  try { body = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, body, text, setCookie: res.headers.get("set-cookie") };
}

const cookieFrom = (r: Call) => r.setCookie?.split(";")[0] ?? "";

const signUp = (username: string, extra: Record<string, unknown> = {}, ip = freshIp()) =>
  call("POST", "/api/signup", {
    ip,
    body: {
      username,
      email: `${username.toLowerCase()}@example.invalid`,
      password: PASSWORD,
      isAdult: true,
      pdpaConsent: true,
      ...extra,
    },
  });

const signIn = (username: string, password: string, ip = freshIp()) =>
  call("POST", "/api/signin", { ip, body: { username, password } });

const count = (sql: string, ...args: (string | number)[]) =>
  (db.query(sql).get(...args) as { n: number }).n;

// ---------- capture every log line ----------

const logged: string[] = [];
const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
  spyOn(console, m).mockImplementation((...args: unknown[]) => {
    logged.push(args.map(String).join(" "));
  }),
);
afterAll(() => spies.forEach((s) => s.mockRestore()));

// ---------- tests ----------

describe("sign-up", () => {
  test("creates both a users row and a profiles row (no pet)", async () => {
    const r = await signUp("both_rows");
    expect(r.status).toBe(201);
    const id = r.body.user.id;
    expect(count("SELECT count(*) n FROM users WHERE id = ?", id)).toBe(1);
    expect(count("SELECT count(*) n FROM profiles WHERE id = ?", id)).toBe(1);
    expect(count("SELECT count(*) n FROM pets WHERE profile_id = ?", id)).toBe(0);
  });

  test("if the profile insert fails, no user row is left", async () => {
    db.exec(`CREATE TEMP TRIGGER fail_profile BEFORE INSERT ON profiles BEGIN SELECT RAISE(ABORT, 'forced'); END;`);
    try {
      const r = await signUp("no_orphan");
      expect(r.status).toBe(500);
      expect(count("SELECT count(*) n FROM users WHERE username = 'no_orphan'")).toBe(0);
    } finally {
      db.exec("DROP TRIGGER IF EXISTS temp.fail_profile");
    }
  });

  test("Mei_19 is saved as mei_19; signing up MEI_19 afterwards → 409", async () => {
    const r = await signUp("Mei_19");
    expect(r.status).toBe(201);
    expect(r.body.user.username).toBe("mei_19");
    expect((db.query("SELECT username FROM users WHERE id = ?").get(r.body.user.id) as { username: string }).username)
      .toBe("mei_19");

    const again = await signUp("MEI_19", { email: "other_mei@example.invalid" });
    expect(again.status).toBe(409);
    expect(again.body).toEqual({ error: "That username is taken. Try another.", field: "username" });
  });

  test("usernames outside [a-z0-9_]{3,20} → 400 with the new text", async () => {
    for (const bad of ["ab", "has space", "dash-name", "a".repeat(21), "émile"]) {
      const r = await signUp(bad, { email: `x${ipCounter}@example.invalid` });
      expect(r.status).toBe(400);
      expect(r.body).toEqual({
        error: "Use 3–20 letters, numbers or _ (no spaces or symbols).",
        field: "username",
      });
    }
  });

  test("missing 18+ → 400; missing consent → 400; no account created", async () => {
    const noAge = await signUp("no_age", { isAdult: false });
    expect(noAge.status).toBe(400);
    expect(noAge.body.field).toBe("isAdult");
    const noConsent = await signUp("no_consent", { pdpaConsent: undefined });
    expect(noConsent.status).toBe(400);
    expect(noConsent.body.field).toBe("pdpaConsent");
    expect(count("SELECT count(*) n FROM users WHERE username IN ('no_age','no_consent')")).toBe(0);
  });
});

describe("sign-in", () => {
  beforeAll(async () => {
    await signUp("rate_user");
    await signUp("Case_User");
  });

  test("sign-in lowercases the username it looks up", async () => {
    const r = await signIn("CASE_USER", PASSWORD);
    expect(r.status).toBe(200);
    expect(r.body.user.username).toBe("case_user");
  });

  test("wrong password → 'Incorrect username or password'; 6th wrong try in 10 min → 429", async () => {
    for (let i = 1; i <= 5; i++) {
      const r = await signIn("rate_user", "wrong-password", freshIp()); // new IP each time: this is the per-username limit
      expect(r.status).toBe(401);
      expect(r.body.error).toBe("Incorrect username or password.");
    }
    const sixth = await signIn("rate_user", "wrong-password", freshIp());
    expect(sixth.status).toBe(429);
    expect(sixth.body.error).toBe("Too many tries. Please wait 10 minutes.");
    // Locked even with the right password, until the 10 minutes pass.
    expect((await signIn("rate_user", PASSWORD, freshIp())).status).toBe(429);
  });

  test("lock ends after 10 minutes; a success resets the username counter", async () => {
    db.query("UPDATE profiles SET locked_until = ? WHERE id = (SELECT id FROM users WHERE username = 'rate_user')")
      .run(new Date(Date.now() - 1000).toISOString());
    expect((await signIn("rate_user", PASSWORD, freshIp())).status).toBe(200);
    const row = db.query("SELECT failed_signins, locked_until FROM profiles WHERE id = (SELECT id FROM users WHERE username = 'rate_user')")
      .get() as { failed_signins: number; locked_until: string | null };
    expect(row).toEqual({ failed_signins: 0, locked_until: null });
  });

  test("10 wrong tries sent at the same moment: at most 5 get checked, the rest → 429", async () => {
    await signUp("burst_user");
    const results = await Promise.all(
      Array.from({ length: 10 }, () => signIn("burst_user", "wrong-password", freshIp())),
    );
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 401).length).toBeLessThanOrEqual(5);
    expect(statuses.filter((s) => s === 429).length).toBeGreaterThanOrEqual(5);
  });

  test("per-IP limit: 5 failed tries from one IP (any usernames) → 6th → 429", async () => {
    const ip = freshIp();
    for (let i = 1; i <= 5; i++) {
      expect((await signIn(`nobody_${i}`, "wrong-password", ip)).status).toBe(401);
    }
    expect((await signIn("case_user", PASSWORD, ip)).status).toBe(429);
    // Another IP is not affected.
    expect((await signIn("case_user", PASSWORD, freshIp())).status).toBe(200);
  });
});

describe("session, /api/me and sign-out", () => {
  test("/api/me returns the user plus has_pet and is_demo", async () => {
    const r = await signUp("me_user");
    const cookie = cookieFrom(r);
    const me = await call("GET", "/api/me", { cookie });
    expect(me.body).toMatchObject({ // 2-B adds settings, pet, growth, quests and stress to this
      user: { id: r.body.user.id, username: "me_user", email: "me_user@example.invalid" },
      has_pet: false,
      is_demo: false,
    });
    db.query("INSERT INTO pets (profile_id) VALUES (?)").run(r.body.user.id);
    expect((await call("GET", "/api/me", { cookie })).body.has_pet).toBe(true);
  });

  test("sign-out clears the session; /api/me → user: null; a protected route → 401", async () => {
    const r = await signUp("bye_user");
    const cookie = cookieFrom(r);
    expect((await call("GET", "/api/me", { cookie })).body.user.username).toBe("bye_user");

    const out = await call("POST", "/api/signout", { cookie, body: {} });
    expect(out.status).toBe(200);
    expect(count("SELECT count(*) n FROM sessions WHERE user_id = ?", r.body.user.id)).toBe(0);

    expect((await call("GET", "/api/me", { cookie })).body).toEqual({ user: null });
    expect((await call("POST", "/api/demo/fast-forward", { cookie, body: {} })).status).toBe(401);
    expect((await call("GET", "/api/admin/ai-budget", { cookie })).status).toBe(401);
  });
});

describe("demo accounts on a fresh deploy (ensureDemoAccounts, 7 Dec)", () => {
  test("a database with no demo accounts gets them, so Demo Login works without running the seed script", async () => {
    expect((await call("POST", "/api/demo-login", { body: { slot: "jason" } })).status).toBe(404); // "isn't ready yet"
    expect(ensureDemoAccounts()).toBe(true);
    expect((await call("POST", "/api/demo-login", { body: { slot: "jason" } })).status).toBe(200);
    expect(ensureDemoAccounts()).toBe(false); // once all exist it does nothing
  });

  test("a missing slot is made again even when other demo accounts exist (QA 7 Dec)", async () => {
    db.query("DELETE FROM users WHERE username = 'aina'").run();
    expect((await call("POST", "/api/demo-login", { body: { slot: "aina" } })).status).toBe(404);
    expect(ensureDemoAccounts()).toBe(true);
    expect((await call("POST", "/api/demo-login", { body: { slot: "aina" } })).status).toBe(200);
  });

  test("Aina has a full Care Circle: Jason and 7 demo friends (QA 7 Dec)", () => {
    const aina = (db.query("SELECT id FROM profiles WHERE demo_slot = 'aina'").get() as { id: number }).id;
    const friends = (db.query("SELECT count(*) AS n FROM friendships WHERE status = 'accepted' AND (requester_id = ?1 OR addressee_id = ?1)").get(aina) as { n: number }).n;
    expect(friends).toBe(8);
    expect(ensureDemoAccounts()).toBe(false); // nothing left to make
  });
});

describe("Demo Login and guards", () => {
  beforeAll(() => {
    seedDemo({ aina: "aina-pass-123", jason: "jason-pass-123", stage_aina: "stage-a-pass-1", stage_jason: "stage-j-pass-1" });
  });

  test("demo login sets a session for an is_demo profile", async () => {
    const r = await call("POST", "/api/demo-login", { body: { slot: "aina" } });
    expect(r.status).toBe(200);
    expect(r.body.user.username).toBe("aina");
    const me = await call("GET", "/api/me", { cookie: cookieFrom(r) });
    expect(me.body.user.username).toBe("aina");
    expect(me.body.is_demo).toBe(true);
  });

  test("demo login refuses stage accounts and unknown slots (they use passwords)", async () => {
    for (const slot of ["stage_aina", "stage_jason", "mei", "", 1]) {
      const r = await call("POST", "/api/demo-login", { body: { slot } });
      expect(r.status).toBe(400);
      expect(r.setCookie).toBeNull();
    }
    expect((await signIn("stage_aina", "stage-a-pass-1")).status).toBe(200);
    ensureDemoAccounts(); // a restart after the seed script: the stage password must still work
    expect((await signIn("stage_aina", "stage-a-pass-1")).status).toBe(200);
  });

  test("demo login refuses a slot whose profile isn't flagged is_demo", async () => {
    db.query("UPDATE profiles SET is_demo = 0 WHERE demo_slot = 'jason'").run();
    try {
      expect((await call("POST", "/api/demo-login", { body: { slot: "jason" } })).status).toBe(404);
    } finally {
      db.query("UPDATE profiles SET is_demo = 1 WHERE demo_slot = 'jason'").run();
    }
  });

  test("a real account on /api/demo/fast-forward → 403; a demo account passes the guard", async () => {
    const real = await signUp("real_user");
    expect((await call("POST", "/api/demo/fast-forward", { cookie: cookieFrom(real), body: {} })).status).toBe(403);
    const demo = await call("POST", "/api/demo-login", { body: { slot: "jason" } });
    // The guard lets a demo account through to the route (2-D), which then checks the body: no `days` → 400.
    expect((await call("POST", "/api/demo/fast-forward", { cookie: cookieFrom(demo), body: {} })).status).toBe(400);
  });

  test("/api/admin/* needs a team admin", async () => {
    const r = await signUp("admin_user");
    const cookie = cookieFrom(r);
    expect((await call("GET", "/api/admin/ai-budget", { cookie })).status).toBe(403);
    db.query("INSERT INTO team_admins (profile_id) VALUES (?)").run(r.body.user.id);
    expect((await call("GET", "/api/admin/ai-budget", { cookie })).status).toBe(200); // the budget route (3-A) answers admins
  });

  test("the seed is safe to run twice and marks all four accounts as demo", () => {
    seedDemo({ aina: "aina-pass-123", jason: "jason-pass-123", stage_aina: "stage-a-pass-1", stage_jason: "stage-j-pass-1" });
    const rows = db.query(
      `SELECT u.username, u.email, p.is_demo, p.demo_slot, u.age_confirmed_at IS NOT NULL AS age, u.pdpa_consent_at IS NOT NULL AS pdpa
         FROM users u JOIN profiles p ON p.id = u.id WHERE p.demo_slot IS NOT NULL ORDER BY u.username`,
    ).all();
    expect(rows).toEqual([
      { username: "aina", email: "aina@demo.invalid", is_demo: 1, demo_slot: "aina", age: 1, pdpa: 1 },
      { username: "jason", email: "jason@demo.invalid", is_demo: 1, demo_slot: "jason", age: 1, pdpa: 1 },
      { username: "stage_aina", email: "stage_aina@demo.invalid", is_demo: 1, demo_slot: "stage_aina", age: 1, pdpa: 1 },
      { username: "stage_jason", email: "stage_jason@demo.invalid", is_demo: 1, demo_slot: "stage_jason", age: 1, pdpa: 1 },
    ]);
  });

  test("sign-up can't take a demo username or a @demo.invalid email", async () => {
    db.query("DELETE FROM users WHERE username = 'stage_jason'").run(); // as if the seed hasn't run yet
    const name = await signUp("Stage_Jason", { email: "someone@example.invalid" });
    expect(name.status).toBe(409);
    expect(name.body.field).toBe("username");
    const mail = await signUp("sneaky_one", { email: "stage_jason@demo.invalid" });
    expect(mail.status).toBe(400);
    expect(mail.body.field).toBe("email");
    expect(count("SELECT count(*) n FROM users WHERE username IN ('stage_jason','sneaky_one')")).toBe(0);
  });

  test("re-seeding signs out every old session of a demo account", async () => {
    seedDemo({ aina: "aina-pass-123", jason: "jason-pass-123", stage_aina: "stage-a-pass-1", stage_jason: "stage-j-pass-1" });
    const old = await signIn("stage_aina", "stage-a-pass-1");
    expect(old.status).toBe(200);
    seedDemo({ aina: "aina-pass-123", jason: "jason-pass-123", stage_aina: "stage-a-pass-2", stage_jason: "stage-j-pass-1" });
    expect((await call("GET", "/api/me", { cookie: cookieFrom(old) })).body).toEqual({ user: null });
  });

  test("the seed refuses an existing demo-username account that isn't flagged demo", () => {
    db.query("UPDATE profiles SET is_demo = 0 WHERE demo_slot = 'aina'").run();
    try {
      expect(() => seedDemo({ aina: "aina-pass-123", jason: "jason-pass-123", stage_aina: "stage-a-pass-1", stage_jason: "stage-j-pass-1" }))
        .toThrow();
    } finally {
      db.query("UPDATE profiles SET is_demo = 1 WHERE demo_slot = 'aina'").run();
    }
  });

  test("the seed refuses to take over a real account with a demo username", async () => {
    const t = new Date().toISOString();
    db.query("DELETE FROM users WHERE username = 'jason'").run();
    db.query("INSERT INTO users (username, email, password_hash, age_confirmed_at, pdpa_consent_at, created_at) VALUES ('jason', 'jason@real.example', 'x', ?, ?, ?)")
      .run(t, t, t);
    expect(() => seedDemo({ aina: "aina-pass-123", jason: "jason-pass-123", stage_aina: "stage-a-pass-1", stage_jason: "stage-j-pass-1" }))
      .toThrow();
    db.query("DELETE FROM users WHERE username = 'jason'").run();
  });
});

describe("request format", () => {
  test("a POST without Content-Type: application/json → 400", async () => {
    for (const path of ["/api/signup", "/api/signin", "/api/signout", "/api/demo-login"]) {
      const r = await call("POST", path, { body: { username: "x", password: "y", slot: "aina" }, contentType: "text/plain" });
      expect(r.status).toBe(400);
      expect(r.setCookie).toBeNull();
    }
  });
});

describe("secrets", () => {
  test("no response body or log line contains a password or hash", () => {
    const secrets = [PASSWORD, "wrong-password", "aina-pass-123", "jason-pass-123", "stage-a-pass-1", "stage-j-pass-1", "$argon2", "password_hash"];
    const hashes = (db.query("SELECT password_hash FROM users").all() as { password_hash: string }[]).map((r) => r.password_hash);
    expect(responses.length).toBeGreaterThan(20);
    for (const text of [...responses, ...logged]) {
      for (const s of [...secrets, ...hashes.filter((h) => h.length > 4)]) expect(text).not.toContain(s);
    }
  });
});
