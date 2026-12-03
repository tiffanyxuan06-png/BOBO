import { Database } from "bun:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { migrate } from "./migrate";

// DATABASE_URL is set in deployment (persisted under /app/data); locally we fall back to ./data.
const dbPath = process.env.DATABASE_URL || join(import.meta.dir, "..", "data", "bobo.db");
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new Database(dbPath, { create: true });

// Another process on the same file (watch restart, redeploy overlap, seed script) waits up to 5 s
// for the write lock instead of failing at once with SQLITE_BUSY.
db.exec("PRAGMA busy_timeout = 5000;");
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");
// PDPA "Delete everything" / "Delete chat history": overwrite deleted content instead of leaving it in free pages (7-A review).
db.exec("PRAGMA secure_delete = ON;");

// Usernames and emails are unique regardless of case ("Mei" and "mei" are the same account).
// Consent timestamps record when the user ticked the 18+ and PDPA boxes at sign up.
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    username         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    email            TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash    TEXT NOT NULL,
    age_confirmed_at TEXT NOT NULL,
    pdpa_consent_at  TEXT NOT NULL,
    created_at       TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS sessions_user_id ON sessions(user_id);
`);

// BOBO's tables (Backend Schema v1.1 §6), after Santai's. Every statement uses IF NOT EXISTS,
// so this is safe on every start. Never edit schema.sql by hand: it is copied unchanged from the doc.
db.exec(readFileSync(join(import.meta.dir, "schema.sql"), "utf8"));
// UI/UX sync additions (3 Dec 2026), applied once on top of schema.sql.
migrate(db);

// Accounts created before profiles existed (e.g. the V14 redeploy test account) get their
// default profile, so there is never a user without a profile (transaction rule 6).
db.exec("INSERT OR IGNORE INTO profiles (id) SELECT id FROM users;");

// Write transactions for HP, rewards and budget (G4, transaction rule 1): BEGIN IMMEDIATE takes
// the write lock before anything is read. fn must be synchronous: an async fn would commit at its
// first await and run the rest without the lock, so it is refused (and rolled back) here.
const AsyncFunction = (async () => {}).constructor;
export const writeTx = <T>(fn: () => T extends PromiseLike<unknown> ? never : T): T => {
  // An async function is refused before it is called, so none of its code runs at all.
  if (fn instanceof AsyncFunction) {
    throw new TypeError("writeTx needs a synchronous function: no await inside a transaction");
  }
  return db.transaction(() => {
    const result = fn();
    if (typeof (result as { then?: unknown } | null)?.then === "function") {
      throw new TypeError("writeTx needs a synchronous function: no await inside a transaction");
    }
    return result;
  }).immediate() as T;
};
