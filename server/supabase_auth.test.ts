// Supabase sign-in (7 Dec 2026, team decision): Supabase Auth checks emails and passwords; every BOBO table stays in
// SQLite and the app keeps its own bobo_session cookie. Supabase is faked here (no network): fetch is replaced by an
// in-memory Supabase that answers the three Auth endpoints the server uses.
import { afterAll, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL ??= join(mkdtempSync(join(tmpdir(), "bobo-supabase-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
const { ensureDemoAccounts } = await import("../seed/demo");
if (!db.filename.startsWith(tmpdir())) throw new Error("supabase_auth.test.ts must run on a temp database");

const SUPA_URL = "https://fake-project.supabase.test";
const ANON = "test-anon-key-not-real";
const SERVICE = "test-service-key-not-real";
const PASSWORD = "correct-horse-9";

// ---------- fake Supabase Auth ----------

type FakeCall = { method: string; path: string; apikey: string | null; auth: string | null; body: any };
const fake = {
  users: new Map<string, { id: string; password: string }>(), // by email
  calls: [] as FakeCall[],
  down: false,
  confirmEmail: false,
  wrongId: false, // token endpoint answers with another user's id
  googleCodes: new Map<string, { email: string; challenge: string }>(), // what Google + Supabase would hand back
};
let nextId = 1;

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

async function fakeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
  if (url.origin !== SUPA_URL) throw new Error(`unexpected fetch to ${url.origin}`);
  const headers = new Headers(init?.headers);
  const body = init?.body ? JSON.parse(String(init.body)) : null;
  fake.calls.push({ method: init?.method ?? "GET", path: url.pathname + url.search, apikey: headers.get("apikey"), auth: headers.get("authorization"), body });
  if (fake.down) throw new TypeError("fetch failed");

  if (url.pathname === "/auth/v1/signup") {
    if (fake.users.has(body.email)) return reply(422, { code: 422, error_code: "user_already_exists", msg: "User already registered" });
    const id = `00000000-0000-4000-8000-${String(nextId++).padStart(12, "0")}`;
    fake.users.set(body.email, { id, password: body.password });
    const user = { id, email: body.email };
    return reply(200, fake.confirmEmail ? user : { access_token: `supa-access-${id}`, refresh_token: "supa-refresh", user });
  }
  if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "password") {
    const u = fake.users.get(body.email);
    if (!u || u.password !== body.password) return reply(400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" });
    return reply(200, { access_token: `supa-access-${u.id}`, user: { id: fake.wrongId ? "someone-else" : u.id, email: body.email } });
  }
  if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "pkce") {
    // Google sign-in: the code must have been made for the challenge of this verifier (PKCE S256).
    const g = fake.googleCodes.get(body.auth_code);
    const challenge = new Bun.CryptoHasher("sha256").update(String(body.code_verifier)).digest("base64url");
    if (!g || g.challenge !== challenge) return reply(400, { error_code: "bad_code_verifier", msg: "invalid" });
    fake.googleCodes.delete(body.auth_code);
    let u = fake.users.get(g.email);
    if (!u) { u = { id: `google-${nextId++}`, password: "" }; fake.users.set(g.email, u); }
    return reply(200, { access_token: `supa-access-${u.id}`, user: { id: u.id, email: g.email } });
  }
  if (url.pathname === "/auth/v1/recover") return reply(200, {});
  if (url.pathname === "/auth/v1/user") {
    const token = headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
    const entry = [...fake.users].find(([, u]) => token === `supa-access-${u.id}`);
    if (!entry) return reply(401, { error_code: "bad_jwt", msg: "invalid JWT" });
    const [email, u] = entry;
    if (init?.method === "PUT") {
      if (body.password === u.password) return reply(422, { error_code: "same_password", msg: "same" });
      u.password = body.password;
    }
    return reply(200, { id: u.id, email });
  }
  const del = /^\/auth\/v1\/admin\/users\/(.+)$/.exec(url.pathname);
  if (del && init?.method === "DELETE") {
    if (headers.get("authorization") !== `Bearer ${SERVICE}`) return reply(401, { msg: "not admin" });
    for (const [email, u] of fake.users) if (u.id === del[1]) fake.users.delete(email);
    return reply(200, {});
  }
  return reply(404, { msg: "not found" });
}

// ---------- helpers (same shape as auth.test.ts) ----------

let ipCounter = 0;
const freshIp = () => `10.9.0.${++ipCounter}`;
type Call = { status: number; body: any; text: string; setCookie: string | null; cookies: string[]; location: string | null };
const texts: string[] = [];

async function call(method: string, path: string, opts: { body?: unknown; cookie?: string; ip?: string } = {}): Promise<Call> {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  if (opts.cookie) headers.cookie = opts.cookie;
  const res = await handleApi(new Request(url, { method, headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) }), url, opts.ip ?? freshIp());
  const text = await res.text();
  texts.push(text);
  let body: any = null;
  try { body = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, body, text, setCookie: res.headers.get("set-cookie"), cookies: res.headers.getSetCookie(), location: res.headers.get("location") };
}
const cookieFrom = (r: Call) => r.setCookie?.split(";")[0] ?? "";
/** "name=value" of one cookie the response set ("" when it set none, or cleared it). */
const cookieNamed = (r: Call, name: string) => r.cookies.map((c) => c.split(";")[0]!).find((c) => c.startsWith(`${name}=`) && c.length > name.length + 1) ?? "";
const signUp = (username: string, extra: Record<string, unknown> = {}) =>
  call("POST", "/api/signup", { body: { username, email: `${username}@example.invalid`, password: PASSWORD, isAdult: true, pdpaConsent: true, ...extra } });
const signIn = (username: string, password: string, ip = freshIp()) => call("POST", "/api/signin", { ip, body: { username, password } });
const count = (sql: string, ...args: (string | number)[]) => (db.query(sql).get(...args) as { n: number }).n;
const supaCalls = (path: string) => fake.calls.filter((c) => c.path.startsWith(path));

// ---------- setup ----------

const logged: string[] = [];
const saved = { url: process.env.SUPABASE_URL, anon: process.env.SUPABASE_ANON_KEY, service: process.env.SUPABASE_SERVICE_ROLE_KEY };
let fetchSpy: ReturnType<typeof spyOn>;
let logSpies: ReturnType<typeof spyOn>[] = [];

beforeAll(() => {
  process.env.SUPABASE_URL = SUPA_URL;
  process.env.SUPABASE_ANON_KEY = ANON;
  process.env.SUPABASE_SERVICE_ROLE_KEY = SERVICE;
  fetchSpy = spyOn(globalThis, "fetch").mockImplementation(fakeFetch as typeof fetch);
  logSpies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
    spyOn(console, m).mockImplementation((...args: unknown[]) => { logged.push(args.map(String).join(" ")); }));
});

afterAll(() => {
  fetchSpy.mockRestore();
  logSpies.forEach((s) => s.mockRestore());
  for (const [key, value] of [["SUPABASE_URL", saved.url], ["SUPABASE_ANON_KEY", saved.anon], ["SUPABASE_SERVICE_ROLE_KEY", saved.service]] as const) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

// ---------- tests ----------

describe("sign-up through Supabase", () => {
  test("creates the Supabase user, then users + profiles + the link in SQLite, and sets bobo_session", async () => {
    const r = await signUp("supa_new");
    expect(r.status).toBe(201);
    expect(r.body.user.username).toBe("supa_new");
    expect(cookieFrom(r)).toMatch(/^bobo_session=/);

    const calls = supaCalls("/auth/v1/signup");
    expect(calls.length).toBe(1);
    expect(calls[0]!.apikey).toBe(ANON);
    expect(calls[0]!.body).toEqual({ email: "supa_new@example.invalid", password: PASSWORD });

    const id = r.body.user.id;
    expect(count("SELECT count(*) n FROM profiles WHERE id = ?", id)).toBe(1);
    const link = db.query("SELECT supabase_id FROM supabase_users WHERE user_id = ?").get(id) as { supabase_id: string };
    expect(link.supabase_id).toBe(fake.users.get("supa_new@example.invalid")!.id);
    // The password is never kept in SQLite for a Supabase account.
    const row = db.query("SELECT password_hash FROM users WHERE id = ?").get(id) as { password_hash: string };
    expect(row.password_hash.startsWith("$argon2")).toBe(false);
  });

  test("the app's checks run first: no 18+ tick → 400 and Supabase is never called", async () => {
    const before = fake.calls.length;
    const r = await signUp("supa_noage", { isAdult: false });
    expect(r.status).toBe(400);
    expect(r.body.field).toBe("isAdult");
    expect(fake.calls.length).toBe(before);
  });

  test("an email Supabase already has → 409 on the email field, no local account", async () => {
    fake.users.set("taken@example.invalid", { id: "pre-existing", password: "x" });
    const r = await signUp("supa_taken", { email: "taken@example.invalid" });
    expect(r.status).toBe(409);
    expect(r.body.field).toBe("email");
    expect(count("SELECT count(*) n FROM users WHERE username = 'supa_taken'")).toBe(0);
  });

  test("Supabase down → 503, no local account", async () => {
    fake.down = true;
    try {
      const r = await signUp("supa_down");
      expect(r.status).toBe(503);
      expect(count("SELECT count(*) n FROM users WHERE username = 'supa_down'")).toBe(0);
    } finally {
      fake.down = false;
    }
  });

  test("'Confirm email' still on in Supabase → 500, no local account, a clear code in the log", async () => {
    fake.confirmEmail = true;
    try {
      const r = await signUp("supa_confirm");
      expect(r.status).toBe(500);
      expect(count("SELECT count(*) n FROM users WHERE username = 'supa_confirm'")).toBe(0);
      expect(logged.some((l) => l.includes("confirm_email_on"))).toBe(true);
    } finally {
      fake.confirmEmail = false;
    }
  });
});

describe("sign-in through Supabase", () => {
  beforeAll(async () => {
    expect((await signUp("supa_login")).status).toBe(201);
  });

  test("username + password → the server finds the email, Supabase checks it, bobo_session is set", async () => {
    const r = await signIn("SUPA_LOGIN", PASSWORD);
    expect(r.status).toBe(200);
    expect(r.body.user.username).toBe("supa_login");
    expect(cookieFrom(r)).toMatch(/^bobo_session=/);
    const last = supaCalls("/auth/v1/token").at(-1)!;
    expect(last.path).toBe("/auth/v1/token?grant_type=password");
    expect(last.body).toEqual({ email: "supa_login@example.invalid", password: PASSWORD });
    const me = await call("GET", "/api/me", { cookie: cookieFrom(r) });
    expect(me.body.user.username).toBe("supa_login");
  });

  test("wrong password → 401 with the usual words; 5 wrong tries → 429", async () => {
    const ip = freshIp();
    const r = await signIn("supa_login", "wrong-password-1", ip);
    expect(r.status).toBe(401);
    expect(r.body.error).toBe("Incorrect username or password.");
    for (let i = 0; i < 4; i++) await signIn("supa_login", "wrong-password-1", ip);
    expect((await signIn("supa_login", PASSWORD, ip)).status).toBe(429);
    db.query("UPDATE profiles SET failed_signins = 0, locked_until = NULL WHERE id = (SELECT id FROM users WHERE username = 'supa_login')").run();
  });

  test("Supabase down → 503 and the try is not counted against the user", async () => {
    fake.down = true;
    try {
      const r = await signIn("supa_login", PASSWORD);
      expect(r.status).toBe(503);
    } finally {
      fake.down = false;
    }
    const failed = db.query("SELECT failed_signins FROM profiles WHERE id = (SELECT id FROM users WHERE username = 'supa_login')").get() as { failed_signins: number };
    expect(failed.failed_signins).toBe(0);
  });

  test("Supabase answering for a different user id → 401", async () => {
    fake.wrongId = true;
    try {
      expect((await signIn("supa_login", PASSWORD)).status).toBe(401);
    } finally {
      fake.wrongId = false;
      db.query("UPDATE profiles SET failed_signins = 0, locked_until = NULL WHERE id = (SELECT id FROM users WHERE username = 'supa_login')").run();
    }
  });

  test("unknown username → 401 without asking Supabase", async () => {
    const before = supaCalls("/auth/v1/token").length;
    expect((await signIn("nobody_here", PASSWORD)).status).toBe(401);
    expect(supaCalls("/auth/v1/token").length).toBe(before);
  });

  test("sign-out ends the session", async () => {
    const r = await signIn("supa_login", PASSWORD);
    const cookie = cookieFrom(r);
    expect((await call("POST", "/api/signout", { cookie, body: {} })).status).toBe(200);
    expect((await call("GET", "/api/me", { cookie })).body.user).toBeNull();
  });
});

describe("accounts that stay local", () => {
  test("an account made before Supabase (argon2 hash, no link) still signs in by the local check", async () => {
    const hash = await Bun.password.hash(PASSWORD);
    const now = new Date().toISOString();
    const row = db.query("INSERT INTO users (username, email, password_hash, age_confirmed_at, pdpa_consent_at, created_at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id")
      .get("old_local", "old_local@example.invalid", hash, now, now, now) as { id: number };
    db.query("INSERT INTO profiles (id) VALUES (?)").run(row.id);
    const before = fake.calls.length;
    const r = await signIn("old_local", PASSWORD);
    expect(r.status).toBe(200);
    expect(fake.calls.length).toBe(before);
  });

  test("Demo Login still works and never calls Supabase", async () => {
    ensureDemoAccounts();
    const before = fake.calls.length;
    const r = await call("POST", "/api/demo-login", { body: { slot: "aina" } });
    expect(r.status).toBe(200);
    expect(cookieFrom(r)).toMatch(/^bobo_session=/);
    expect(fake.calls.length).toBe(before);
  }, 30_000); // making the demo accounts hashes several passwords
});

describe("delete everything", () => {
  test("removes the SQLite account and the Supabase user (service key, server only)", async () => {
    const r = await signUp("supa_gone");
    const supaId = fake.users.get("supa_gone@example.invalid")!.id;
    const del = await call("DELETE", "/api/data?scope=all", { cookie: cookieFrom(r), body: {} });
    expect(del.status).toBe(200);
    expect(count("SELECT count(*) n FROM users WHERE username = 'supa_gone'")).toBe(0);
    expect(count("SELECT count(*) n FROM supabase_users WHERE supabase_id = ?", supaId)).toBe(0);
    const call_ = supaCalls(`/auth/v1/admin/users/${supaId}`).at(-1)!;
    expect(call_.method).toBe("DELETE");
    expect(call_.auth).toBe(`Bearer ${SERVICE}`);
    expect(fake.users.has("supa_gone@example.invalid")).toBe(false);
  });
});

describe("secrets and privacy", () => {
  test("no key, Supabase token or password appears in any response or log line", () => {
    for (const text of [...texts, ...logged]) {
      for (const secret of [ANON, SERVICE, "supa-access", "supa-refresh", PASSWORD]) expect(text.includes(secret)).toBe(false);
    }
  });
});

// ---------- Forgot password, change password, Google (team decision 7 Dec 2026: CLAUDE.md rule 1 changed) ----------

const userId = (username: string) => (db.query("SELECT id FROM users WHERE username = ?").get(username) as { id: number }).id;
const sessionsOf = (username: string) => count("SELECT count(*) n FROM sessions WHERE user_id = ?", userId(username));

describe("forgot password", () => {
  test("asks Supabase to email a reset link that comes back to /reset-password on this site", async () => {
    const r = await call("POST", "/api/password/forgot", { body: { email: "Supa_Login@Example.invalid" } });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true });
    const last = supaCalls("/auth/v1/recover").at(-1)!;
    expect(last.body).toEqual({ email: "supa_login@example.invalid" });
    expect(new URL(last.path, SUPA_URL).searchParams.get("redirect_to")).toBe("http://localhost/reset-password");
  });

  test("the same answer for an email nobody uses (never reveals who has an account)", async () => {
    const r = await call("POST", "/api/password/forgot", { body: { email: "nobody@example.invalid" } });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true });
  });

  test("a bad email → 400 on the email field; Supabase down → 503", async () => {
    expect((await call("POST", "/api/password/forgot", { body: { email: "not-an-email" } })).body.field).toBe("email");
    fake.down = true;
    try {
      expect((await call("POST", "/api/password/forgot", { body: { email: "supa_login@example.invalid" } })).status).toBe(503);
    } finally {
      fake.down = false;
    }
  });

  test("more than the hourly limit from one place → 429", async () => {
    const ip = freshIp();
    let last = 0;
    for (let i = 0; i < 6; i++) last = (await call("POST", "/api/password/forgot", { ip, body: { email: "supa_login@example.invalid" } })).status;
    expect(last).toBe(429);
  });
});

describe("reset password (from the email link)", () => {
  beforeAll(async () => {
    expect((await signUp("supa_reset")).status).toBe(201);
  });

  test("a valid link token + new password → Supabase updates it, every old session ends, a new one starts", async () => {
    const old = cookieFrom(await signIn("supa_reset", PASSWORD));
    const token = `supa-access-${fake.users.get("supa_reset@example.invalid")!.id}`;
    const r = await call("POST", "/api/password/reset", { body: { access_token: token, password: "brand-new-pass-1" } });
    expect(r.status).toBe(200);
    expect(r.body.user.username).toBe("supa_reset");
    expect(cookieFrom(r)).toMatch(/^bobo_session=/);
    expect((await call("GET", "/api/me", { cookie: old })).body.user).toBeNull();
    expect(sessionsOf("supa_reset")).toBe(1);
    expect((await signIn("supa_reset", "brand-new-pass-1")).status).toBe(200);
    expect((await signIn("supa_reset", PASSWORD)).status).toBe(401);
    db.query("UPDATE profiles SET failed_signins = 0, locked_until = NULL WHERE id = ?").run(userId("supa_reset"));
  });

  test("an expired or made-up link → 400, nothing changes", async () => {
    const r = await call("POST", "/api/password/reset", { body: { access_token: "made-up", password: "brand-new-pass-2" } });
    expect(r.status).toBe(400);
    expect(r.setCookie).toBeNull();
  });

  test("a too-short new password → 400 on the password field, Supabase not asked", async () => {
    const before = supaCalls("/auth/v1/user").length;
    const r = await call("POST", "/api/password/reset", { body: { access_token: "x", password: "short" } });
    expect(r.body.field).toBe("password");
    expect(supaCalls("/auth/v1/user").length).toBe(before);
  });
});

describe("change password (signed in)", () => {
  beforeAll(async () => {
    expect((await signUp("supa_change")).status).toBe(201);
  });

  test("needs a session", async () => {
    expect((await call("POST", "/api/password/change", { body: { currentPassword: PASSWORD, newPassword: "another-pass-1" } })).status).toBe(401);
  });

  test("wrong current password → 401 on currentPassword; nothing changes", async () => {
    const cookie = cookieFrom(await signIn("supa_change", PASSWORD));
    const r = await call("POST", "/api/password/change", { cookie, body: { currentPassword: "not-it-123", newPassword: "another-pass-1" } });
    expect(r.status).toBe(401);
    expect(r.body.field).toBe("currentPassword");
    expect(fake.users.get("supa_change@example.invalid")!.password).toBe(PASSWORD);
  });

  test("right current password → Supabase updated, this session kept, other sessions end", async () => {
    const other = cookieFrom(await signIn("supa_change", PASSWORD));
    const cookie = cookieFrom(await signIn("supa_change", PASSWORD));
    const r = await call("POST", "/api/password/change", { cookie, body: { currentPassword: PASSWORD, newPassword: "another-pass-1" } });
    expect(r.status).toBe(200);
    expect(fake.users.get("supa_change@example.invalid")!.password).toBe("another-pass-1");
    expect((await call("GET", "/api/me", { cookie })).body.user.username).toBe("supa_change");
    expect((await call("GET", "/api/me", { cookie: other })).body.user).toBeNull();
  });

  test("an old local account changes its argon2 password locally", async () => {
    const cookie = cookieFrom(await signIn("old_local", PASSWORD));
    const r = await call("POST", "/api/password/change", { cookie, body: { currentPassword: PASSWORD, newPassword: "local-new-pass-1" } });
    expect(r.status).toBe(200);
    expect((await signIn("old_local", "local-new-pass-1")).status).toBe(200);
  });

  test("demo accounts can't change the password (403)", async () => {
    const cookie = cookieFrom(await call("POST", "/api/demo-login", { body: { slot: "jason" } }));
    expect((await call("POST", "/api/password/change", { cookie, body: { currentPassword: "x", newPassword: "another-pass-1" } })).status).toBe(403);
  });
});

describe("sign in with Google", () => {
  /** Start → (Google + Supabase, faked) → callback. Returns the callback response. */
  async function googleRound(email: string, opts: { dropVerifier?: boolean } = {}) {
    const start = await call("GET", "/api/auth/google");
    expect(start.status).toBe(302);
    const to = new URL(start.location!);
    expect(to.origin + to.pathname).toBe(`${SUPA_URL}/auth/v1/authorize`);
    expect(to.searchParams.get("provider")).toBe("google");
    expect(to.searchParams.get("redirect_to")).toBe("http://localhost/api/auth/callback");
    expect(to.searchParams.get("code_challenge_method")).toBe("s256");
    const code = `code-${Math.random()}`;
    fake.googleCodes.set(code, { email, challenge: to.searchParams.get("code_challenge")! });
    const verifier = cookieNamed(start, "bobo_oauth");
    expect(verifier).not.toBe("");
    return call("GET", `/api/auth/callback?code=${encodeURIComponent(code)}`, { cookie: opts.dropVerifier ? undefined : verifier });
  }

  test("a new Google user is sent to finish sign-up (username, 18+, PDPA), then signed in", async () => {
    const cb = await googleRound("new.google@example.invalid");
    expect(cb.status).toBe(302);
    expect(cb.location).toBe("/google-finish");
    const pending = cookieNamed(cb, "bobo_google_pending");
    expect(pending).not.toBe("");
    expect(cookieNamed(cb, "bobo_session")).toBe("");

    const noTick = await call("POST", "/api/auth/google/finish", { cookie: pending, body: { username: "g_user", isAdult: false, pdpaConsent: true } });
    expect(noTick.body.field).toBe("isAdult");

    const r = await call("POST", "/api/auth/google/finish", { cookie: pending, body: { username: "G_User", isAdult: true, pdpaConsent: true } });
    expect(r.status).toBe(201);
    expect(r.body.user).toEqual({ id: expect.any(Number), username: "g_user", email: "new.google@example.invalid" });
    const me = await call("GET", "/api/me", { cookie: cookieNamed(r, "bobo_session") });
    expect(me.body.user.username).toBe("g_user");
    expect(count("SELECT count(*) n FROM supabase_users WHERE user_id = ?", r.body.user.id)).toBe(1);

    // The pending sign-up is used once.
    expect((await call("POST", "/api/auth/google/finish", { cookie: pending, body: { username: "g_user2", isAdult: true, pdpaConsent: true } })).status).toBe(400);
  });

  test("a returning Google user goes straight in", async () => {
    const cb = await googleRound("new.google@example.invalid");
    expect(cb.location).toBe("/");
    expect((await call("GET", "/api/me", { cookie: cookieNamed(cb, "bobo_session") })).body.user.username).toBe("g_user");
  });

  test("an email/password BOBO account with the same email gets the same Supabase user, so Google signs it in", async () => {
    const cb = await googleRound("supa_login@example.invalid");
    expect(cb.location).toBe("/");
    expect((await call("GET", "/api/me", { cookie: cookieNamed(cb, "bobo_session") })).body.user.username).toBe("supa_login");
  });

  test("an old local account's email is not taken over: back to sign in with a reason", async () => {
    const cb = await googleRound("old_local@example.invalid");
    expect(cb.location).toBe("/auth?mode=signin&google=email_taken");
    expect(cookieNamed(cb, "bobo_session")).toBe("");
  });

  test("no verifier cookie (another browser, or a forged link) → sign-in fails, no session", async () => {
    const cb = await googleRound("forged@example.invalid", { dropVerifier: true });
    expect(cb.location).toBe("/auth?mode=signin&google=failed");
    expect(cookieNamed(cb, "bobo_session")).toBe("");
  });

  test("Google said no (?error=…) → back to sign in", async () => {
    const r = await call("GET", "/api/auth/callback?error=access_denied");
    expect(r.location).toBe("/auth?mode=signin&google=failed");
  });

  test("finish without a pending Google sign-up → 400", async () => {
    expect((await call("POST", "/api/auth/google/finish", { body: { username: "g_nobody", isAdult: true, pdpaConsent: true } })).status).toBe(400);
  });
});

describe("secrets and privacy, after every flow above", () => {
  test("no key, Supabase token, verifier or password appears in any response body or log line", () => {
    for (const text of [...texts, ...logged]) {
      for (const secret of [ANON, SERVICE, "supa-access", "supa-refresh", PASSWORD, "brand-new-pass", "another-pass", "local-new-pass"]) {
        expect(text.includes(secret)).toBe(false);
      }
    }
  });
});
