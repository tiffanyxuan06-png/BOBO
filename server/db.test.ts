import { describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Throwaway database so tests never touch data/bobo.db; must be set before server/db.ts loads.
// (If another test file loaded server/db.ts first, it is also a temp file, so this stays safe.)
process.env.DATABASE_URL ||= join(mkdtempSync(join(tmpdir(), "bobo-test-")), "bobo.db");
const { db, writeTx } = await import("./db");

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

  test("deleting a user removes their profile and pet (cascade, B8)", () => {
    const keep = makeUser(`keep_${Date.now()}`);
    const gone = makeUser(`gone_${Date.now()}`);
    for (const id of [keep, gone]) {
      db.query("INSERT INTO pets (profile_id, name, born_at) VALUES (?, 'BOBO', ?)").run(id, nowIso());
    }

    db.query("DELETE FROM users WHERE id = ?").run(gone);

    expect(count("SELECT count(*) n FROM profiles WHERE id = ?", gone)).toBe(0);
    expect(count("SELECT count(*) n FROM pets WHERE profile_id = ?", gone)).toBe(0);
    // The other user is untouched.
    expect(count("SELECT count(*) n FROM profiles WHERE id = ?", keep)).toBe(1);
    expect(count("SELECT count(*) n FROM pets WHERE profile_id = ?", keep)).toBe(1);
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
});
