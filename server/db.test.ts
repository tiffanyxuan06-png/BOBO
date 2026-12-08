import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Throwaway database so tests never touch data/bobo.db or a DATABASE_URL from .env; must be set
// before server/db.ts loads. If another test file loaded server/db.ts first, the guard below
// still refuses to run against anything outside the temp folder.
const tempDir = mkdtempSync(join(tmpdir(), "bobo-test-"));
process.env.DATABASE_URL = join(tempDir, "bobo.db");
const { db, writeTx } = await import("./db");
if (!db.filename.startsWith(tmpdir())) throw new Error("db.test.ts must run on a temp database");
afterAll(() => {
  // Windows can't delete an open file (EBUSY); close only if this file opened the shared connection.
  if (db.filename === process.env.DATABASE_URL) db.close();
  rmSync(tempDir, { recursive: true, force: true });
});

// Backend Schema v1.1 §2 tables plus Santai's users / sessions (G2), and the §6 friend view.
const TABLES = [
  "users", "sessions",
  "profiles", "pets", "hp_windows", "logs", "body_signals", "moods", "reminders", "quests",
  "reward_events", "messages", "memories", "memorials", "flowers", "friendships", "nudges",
  "replays", "ai_budget", "ai_calls", "team_admins",
];

const nowIso = () => new Date().toISOString();

// Sign-up shape from Backend Schema §1: users + profiles in one transaction (rule 6).
function makeUser(username: string): number {
  return writeTx(() => {
    const t = nowIso();
    const { id } = db
      .query("INSERT INTO users (username, email, password_hash, age_confirmed_at, pdpa_consent_at, created_at) VALUES (?, ?, 'x', ?, ?, ?) RETURNING id")
      .get(username, `${username}@test.invalid`, t, t, t) as { id: number };
    db.query("INSERT INTO profiles (id) VALUES (?)").run(id);
    return id;
  });
}

const count = (sql: string, ...args: (string | number)[]) =>
  (db.query(sql).get(...args) as { n: number }).n;

describe("server/db.ts with server/schema.sql", () => {
  test.each(TABLES)("table %s exists", (name) => {
    expect(count("SELECT count(*) n FROM sqlite_master WHERE type = 'table' AND name = ?", name)).toBe(1);
  });

  test("view friend_cards_full exists", () => {
    expect(count("SELECT count(*) n FROM sqlite_master WHERE type = 'view' AND name = 'friend_cards_full'")).toBe(1);
  });

  test("PRAGMA foreign_keys is 1", () => {
    expect((db.query("PRAGMA foreign_keys").get() as { foreign_keys: number }).foreign_keys).toBe(1);
  });

  test("schema.sql is safe to run again (IF NOT EXISTS)", async () => {
    const sql = await Bun.file(join(import.meta.dir, "schema.sql")).text();
    expect(() => db.exec(sql)).not.toThrow();
  });

  test("deleting a user removes their profile, pet and every owned row, both sides (cascade, B8)", () => {
    const keep = makeUser(`keep_${Date.now()}`);
    const gone = makeUser(`gone_${Date.now()}`);
    const t = nowIso();
    const petOf: Record<number, number> = {};
    for (const id of [keep, gone]) {
      petOf[id] = (db.query("INSERT INTO pets (profile_id, status, died_at, cause) VALUES (?, 'dead', ?, 'hunger') RETURNING id").get(id, t) as { id: number }).id;
      db.query("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, 0, ?)").run(`h${id}`, id, t);
      db.query("INSERT INTO hp_windows (pet_id, window_start, meal_missing, sleep_missing, nothing_logged, hp_lost) VALUES (?, ?, 0, 0, 0, 0)").run(petOf[id], t);
      db.query("INSERT INTO memorials (profile_id, pet_id, name, colour, born_at, died_at, cause, revives_used) VALUES (?, ?, 'BOBO', 'ginger', ?, ?, 'hunger', 0)").run(id, petOf[id], t, t);
      db.query("INSERT INTO team_admins (profile_id) VALUES (?)").run(id);
    }
    // Rows that link the two users, in both directions.
    db.query("INSERT INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, 'accepted')").run(keep, gone);
    db.query("INSERT INTO nudges (from_profile_id, to_profile_id, type) VALUES (?, ?, 'hug'), (?, ?, 'cheer')").run(keep, gone, gone, keep);
    const keepTomb = (db.query("SELECT id FROM memorials WHERE profile_id = ?").get(keep) as { id: number }).id;
    db.query("INSERT INTO flowers (memorial_id, from_profile_id, sent_on) VALUES (?, ?, '2026-11-30')").run(keepTomb, gone);

    db.query("DELETE FROM users WHERE id = ?").run(gone);

    const left = (id: number) => ({
      profiles: count("SELECT count(*) n FROM profiles WHERE id = ?", id),
      pets: count("SELECT count(*) n FROM pets WHERE profile_id = ?", id),
      sessions: count("SELECT count(*) n FROM sessions WHERE user_id = ?", id),
      hp_windows: count("SELECT count(*) n FROM hp_windows WHERE pet_id = ?", petOf[id]),
      memorials: count("SELECT count(*) n FROM memorials WHERE profile_id = ?", id),
      team_admins: count("SELECT count(*) n FROM team_admins WHERE profile_id = ?", id),
      friendships: count("SELECT count(*) n FROM friendships WHERE ? IN (requester_id, addressee_id)", id),
      nudges: count("SELECT count(*) n FROM nudges WHERE ? IN (from_profile_id, to_profile_id)", id),
      flowers: count("SELECT count(*) n FROM flowers WHERE from_profile_id = ?", id),
    });
    expect(left(gone)).toEqual({ profiles: 0, pets: 0, sessions: 0, hp_windows: 0, memorials: 0, team_admins: 0, friendships: 0, nudges: 0, flowers: 0 });
    // The other user keeps their own rows; only rows shared with the deleted user are gone.
    expect(left(keep)).toEqual({ profiles: 1, pets: 1, sessions: 1, hp_windows: 1, memorials: 1, team_admins: 1, friendships: 0, nudges: 0, flowers: 0 });
  });

  test("writeTx rolls back everything when fn throws", () => {
    const username = `rollback_${Date.now()}`;
    expect(() =>
      writeTx(() => {
        makeUser(username);
        throw new Error("boom");
      }),
    ).toThrow("boom");
    expect(count("SELECT count(*) n FROM users WHERE username = ?", username)).toBe(0);
  });

  test("writeTx refuses an async function, so no await runs outside the lock (G4)", () => {
    // @ts-expect-error writeTx's type forbids async functions too.
    expect(() => writeTx(async () => 1)).toThrow("writeTx");
    expect(db.inTransaction).toBe(false);
  });

  test("writeTx never calls an async function, so nothing after its await can write", async () => {
    const username = `async_${Date.now()}`;
    let called = false;
    // @ts-expect-error writeTx's type forbids async functions too.
    expect(() => writeTx(async () => { called = true; await 0; makeUser(username); })).toThrow("writeTx");
    await Bun.sleep(5);
    expect(called).toBe(false);
    expect(count("SELECT count(*) n FROM users WHERE username = ?", username)).toBe(0);
  });

  test("busy_timeout is set, so another process waits for the write lock", () => {
    expect((db.query("PRAGMA busy_timeout").get() as { timeout: number }).timeout).toBeGreaterThan(0);
  });
});
