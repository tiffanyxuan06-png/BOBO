// Routes for 2-A (POST /api/pet/name, POST /api/rest-mode) and the two-process settle race.
import { afterEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-pet-test-")), "bobo.db");
const { db } = await import("./db");
const { handleApi } = await import("./api");
if (!db.filename.startsWith(tmpdir())) throw new Error("pet.test.ts must run on a temp database");

afterEach(() => setSystemTime());

let n = 0;
async function call(method: string, path: string, body?: unknown, cookie?: string) {
  const url = new URL(path, "http://localhost");
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const res = await handleApi(new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), url, `10.1.0.${++n}`);
  return { status: res.status, body: await res.json(), cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
async function newUser() {
  const name = `pet_user_${++n}`;
  const r = await call("POST", "/api/signup", { username: name, email: `${name}@example.invalid`, password: "correct-horse-9", isAdult: true, pdpaConsent: true });
  return { id: r.body.user.id as number, cookie: r.cookie };
}

describe("POST /api/pet/name (S2 Next)", () => {
  test("creates the first BOBO; /api/me then says has_pet", async () => {
    const u = await newUser();
    const r = await call("POST", "/api/pet/name", { name: "Mochi" }, u.cookie);
    expect(r.status).toBe(201);
    expect(r.body.pet).toMatchObject({ name: "Mochi", hp: 100, revives_left: 3, status: "alive", colour: "ginger" });
    expect((await call("GET", "/api/me", undefined, u.cookie)).body.has_pet).toBe(true);
  });

  test("an empty name stays 'BOBO'; a second call renames (one living pet)", async () => {
    const u = await newUser();
    expect((await call("POST", "/api/pet/name", { name: "   " }, u.cookie)).body.pet.name).toBe("BOBO");
    const r = await call("POST", "/api/pet/name", { name: "Bun" }, u.cookie);
    expect(r.status).toBe(200);
    expect(r.body.pet.name).toBe("Bun");
    expect(db.query("SELECT count(*) n FROM pets WHERE profile_id = ?").get(u.id)).toEqual({ n: 1 });
  });

  test("over 20 characters → 400 'Keep it under 20 characters.'", async () => {
    const u = await newUser();
    const r = await call("POST", "/api/pet/name", { name: "a".repeat(21) }, u.cookie);
    expect(r).toMatchObject({ status: 400, body: { error: "Keep it under 20 characters.", field: "name" } });
    expect((await call("POST", "/api/pet/name", { name: "🐹".repeat(20) }, u.cookie)).status).toBe(201); // 20 characters, not 40 code units
  });

  test("signed out → 401; no JSON → 400", async () => {
    expect((await call("POST", "/api/pet/name", { name: "x" })).status).toBe(401);
    const u = await newUser();
    const url = new URL("/api/pet/name", "http://localhost");
    const res = await handleApi(new Request(url, { method: "POST", headers: { cookie: u.cookie, "content-type": "text/plain" }, body: "x" }), url, "10.9.9.9");
    expect(res.status).toBe(400);
  });
});

describe("POST /api/rest-mode", () => {
  test("twice in one month → the second is refused", async () => {
    setSystemTime(new Date("2026-11-30T04:00:00.000Z"));
    const u = await newUser();
    const first = await call("POST", "/api/rest-mode", { action: "start", days: 2 }, u.cookie);
    expect(first.status).toBe(200);
    expect(first.body.rest).toEqual({ from: "2026-11-30T04:00:00.000Z", to: "2026-12-02T04:00:00.000Z" });
    expect((await call("POST", "/api/rest-mode", { action: "end" }, u.cookie)).status).toBe(200);
    const second = await call("POST", "/api/rest-mode", { action: "start", days: 1 }, u.cookie);
    expect(second.status).toBe(409);
    expect(second.body.error).toBe("Rest mode can be used once a month. It will be ready again next month.");
  });

  test("bad input → 400; ending when it isn't on → 409; signed out → 401", async () => {
    const u = await newUser();
    expect((await call("POST", "/api/rest-mode", { action: "start", days: 5 }, u.cookie)).status).toBe(400);
    expect((await call("POST", "/api/rest-mode", { action: "nap" }, u.cookie)).status).toBe(400);
    expect((await call("POST", "/api/rest-mode", { action: "end" }, u.cookie)).status).toBe(409);
    expect((await call("POST", "/api/rest-mode", { action: "start", days: 1 })).status).toBe(401);
  });
});

describe("two settle calls at once deduct once (BEGIN IMMEDIATE)", () => {
  test("two processes settle the same pet at the same moment → windows applied once in total", async () => {
    const t = new Date().toISOString();
    const { id } = db
      .query("INSERT INTO users (username, email, password_hash, age_confirmed_at, pdpa_consent_at, created_at) VALUES ('race_user', 'race@test.invalid', 'x', ?, ?, ?) RETURNING id")
      .get(t, t, t) as { id: number };
    // No quiet hours, so the real clock can't put the test inside them.
    db.query("INSERT INTO profiles (id, quiet_start, quiet_end) VALUES (?, '00:00', '00:00')").run(id);
    const anchor = new Date(Date.now() - 2.5 * 24 * 3600_000).toISOString(); // two windows due
    db.query("INSERT INTO pets (profile_id, window_anchor, born_at) VALUES (?, ?, ?)").run(id, anchor, anchor);

    const startAt = Date.now() + 1500; // both processes wait for the same moment, then settle
    const script = `
      const { settle } = await import(${JSON.stringify(join(import.meta.dir, "hp.ts"))});
      while (Date.now() < ${startAt}) {}
      console.log(JSON.stringify(settle(${id})));`;
    const run = () => Bun.spawn([process.execPath, "-e", script], {
      // The file this test wrote to (in a full `bun test` run another test file may have opened db.ts first).
      env: { ...process.env, DATABASE_URL: db.filename }, stdout: "pipe", stderr: "pipe",
    });
    const procs = [run(), run()];
    const outs = await Promise.all(procs.map(async (p) => {
      const [out, err] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]);
      await p.exited;
      if (p.exitCode !== 0) throw new Error(err);
      return JSON.parse(out.trim()) as { applied: number; created: number };
    }));
    expect(outs.reduce((s, o) => s + o.applied, 0)).toBe(2);
    expect(outs.reduce((s, o) => s + o.created, 0)).toBe(2);
    expect(db.query("SELECT hp, status FROM pets WHERE profile_id = ?").get(id)).toEqual({ hp: 20, status: "alive" });
    expect(db.query("SELECT count(*) n FROM hp_windows w JOIN pets p ON p.id = w.pet_id WHERE p.profile_id = ?").get(id)).toEqual({ n: 2 });
  }, 20_000);
});
