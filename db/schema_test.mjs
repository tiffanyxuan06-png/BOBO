// Runs the BOBO SQLite schema (from the schema doc) plus Santai's users/sessions tables,
// then checks the agreed rules. Node 22.5+ (built-in node:sqlite), no packages needed.
// Usage: node db/schema_test.mjs "docs/BOBO Backend Schema v1.1.md"
import { DatabaseSync } from "node:sqlite";
import { readFileSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const md = readFileSync(process.argv[2], "utf8");
const schemaSql = md.match(/```sql\r?\n([\s\S]*?)```/)[1];

// Copied from BOBO/server/db.ts (Santai). Keep in sync if Santai changes it.
const SANTAI_SQL = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    age_confirmed_at TEXT NOT NULL,
    pdpa_consent_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user_id ON sessions(user_id);`;

function open(path = ":memory:") {
  const d = new DatabaseSync(path, { timeout: 0 });
  d.exec("PRAGMA journal_mode = WAL;");
  d.exec("PRAGMA foreign_keys = ON;");
  return d;
}

const results = [];
const ok = (name, pass, detail = "") => results.push({ name, pass: !!pass, detail });
const db = open();
const run = (q, ...p) => db.prepare(q).run(...p);
const get = (q, ...p) => db.prepare(q).get(...p);
const all = (q, ...p) => db.prepare(q).all(...p);
function expectError(name, q, params, re) {
  try { db.prepare(q).run(...params); ok(name, false, "no error raised"); }
  catch (e) { ok(name, re.test(e.message), e.message.split("\n")[0]); }
}
const now = () => new Date().toISOString();

try { db.exec(SANTAI_SQL); db.exec(schemaSql); db.exec(schemaSql); ok("Schema SQL runs (twice, safe on every start)", true); }
catch (e) { ok("Schema SQL runs (twice, safe on every start)", false, e.message); print(); process.exit(1); }

ok("foreign_keys is ON", get("PRAGMA foreign_keys").foreign_keys === 1);
ok("No auth_credentials table (G2)", !get("SELECT 1 x FROM sqlite_master WHERE name='auth_credentials'"));

// Seed: Aina and Jason (demo), plus one real user. Sign-up = users + profiles in one transaction.
function signUp(username, email, demoSlot) {
  db.exec("BEGIN IMMEDIATE");
  const { id } = get(`INSERT INTO users (username,email,password_hash,age_confirmed_at,pdpa_consent_at,created_at)
                      VALUES (?,?,?,?,?,?) RETURNING id`, username, email, "argon2id$x", now(), now(), now());
  run("INSERT INTO profiles (id, is_demo, demo_slot) VALUES (?,?,?)", id, demoSlot ? 1 : 0, demoSlot);
  db.exec("COMMIT");
  return Number(id);
}
const aina = signUp("aina", "aina@demo.invalid", "aina");
const jason = signUp("jason", "jason@demo.invalid", "jason");
const real = signUp("mei_19", "mei@example.com", null);
ok("Seed users + profiles insert", aina && jason && real);

const p = get("SELECT * FROM profiles WHERE id = ?", real);
ok("Profile defaults (timezone, quiet hours, settings, JSON)", p.timezone === "Asia/Kuala_Lumpur" && p.quiet_start === "23:00"
  && p.music_on === 1 && p.reduced_motion === 0 && p.unlocked_colours === "[]" && /^\d{4}-\d\d-\d\dT.*Z$/.test(p.created_at));
expectError("Profile needs an existing user (FK)", "INSERT INTO profiles (id) VALUES (9999)", [], /FOREIGN KEY/i);
expectError("Username unique, any case (Santai users)",
  "INSERT INTO users (username,email,password_hash,age_confirmed_at,pdpa_consent_at,created_at) VALUES ('AINA','x@x.com','h','t','t','t')", [], /UNIQUE/i);
expectError("Demo slot used once", "UPDATE profiles SET demo_slot = 'aina' WHERE id = ?", [jason], /UNIQUE/i);
expectError("Booleans only 0/1", "UPDATE profiles SET music_on = 5 WHERE id = ?", [aina], /CHECK/i);
expectError("JSON columns must be valid JSON", "UPDATE profiles SET unlocked_colours = 'not json' WHERE id = ?", [aina], /CHECK/i);
expectError("Stress checks max 3 a day", "UPDATE profiles SET stress_checks_count = 4 WHERE id = ?", [jason], /CHECK/i);
expectError("Growth points never negative", "UPDATE profiles SET growth_points = -1 WHERE id = ?", [jason], /CHECK/i);

const petA = Number(get("INSERT INTO pets (profile_id) VALUES (?) RETURNING id", aina).id);
run("INSERT INTO pets (profile_id) VALUES (?)", jason);
expectError("One living pet per user", "INSERT INTO pets (profile_id) VALUES (?)", [aina], /UNIQUE/i);
expectError("HP stays 0–100", "UPDATE pets SET hp = 120 WHERE id = ?", [petA], /CHECK/i);
expectError("Revives stay 0–3", "UPDATE pets SET revives_left = -1 WHERE id = ?", [petA], /CHECK/i);
expectError("Pet name 1–20 chars", "UPDATE pets SET name = '' WHERE id = ?", [petA], /CHECK/i);
expectError("Daily HP loss max 40",
  "INSERT INTO hp_windows (pet_id, window_start, meal_missing, sleep_missing, nothing_logged, hp_lost) VALUES (?,?,1,1,1,50)", [petA, now()], /CHECK/i);
run("INSERT INTO hp_windows (pet_id, window_start, meal_missing, sleep_missing, nothing_logged, hp_lost) VALUES (?,'2026-11-30T00:00:00.000Z',1,0,0,20)", petA);
expectError("One HP row per window", "INSERT INTO hp_windows (pet_id, window_start, meal_missing, sleep_missing, nothing_logged, hp_lost) VALUES (?,'2026-11-30T00:00:00.000Z',0,0,0,0)", [petA], /UNIQUE/i);

// E3: reward only once
const rq = "INSERT INTO reward_events (profile_id, kind, ref_id, amount) VALUES (?,'growth','quest-1',10) ON CONFLICT DO NOTHING RETURNING id";
const r1 = all(rq, aina), r2 = all(rq, aina);
ok("Reward given once (second insert returns no row)", r1.length === 1 && r2.length === 0, `${r1.length} then ${r2.length}`);

// Logs: client_id de-dup; future-dated is the API's job (G6)
const cid = "11111111-1111-4111-8111-111111111111";
run("INSERT INTO logs (profile_id, type, logged_at, client_id) VALUES (?,'meal',?,?)", aina, now(), cid);
const dup = all("INSERT INTO logs (profile_id, type, logged_at, client_id) VALUES (?,'meal',?,?) ON CONFLICT DO NOTHING RETURNING id", aina, now(), cid);
ok("Resent offline log ignored (client_id)", dup.length === 0);
expectError("Log type list enforced", "INSERT INTO logs (profile_id, type, logged_at) VALUES (?,'nap',?)", [aina, now()], /CHECK/i);

// Moods, friendships
run("INSERT INTO moods (profile_id, mood, intensity) VALUES (?,'sad',4)", aina);
run("INSERT INTO moods (profile_id, mood, intensity, note) VALUES (?,'happy',3,'secret note')", jason);
run("INSERT INTO moods (profile_id, mood, intensity, note) VALUES (?,'calm',2,'private')", real);
expectError("Mood list enforced", "INSERT INTO moods (profile_id, mood, intensity) VALUES (?,'meh',3)", [aina], /CHECK/i);
expectError("Mood note ≤ 500 chars", "INSERT INTO moods (profile_id, mood, intensity, note) VALUES (?,'sad',3,?)", [aina, "x".repeat(501)], /CHECK/i);
run("INSERT INTO friendships (requester_id, addressee_id, status, accepted_at) VALUES (?,?,'accepted',?)", aina, jason, now());
expectError("One friendship per pair (reverse order rejected)", "INSERT INTO friendships (requester_id, addressee_id) VALUES (?,?)", [jason, aina], /UNIQUE/i);
expectError("Can't befriend yourself", "INSERT INTO friendships (requester_id, addressee_id) VALUES (?,?)", [aina, aina], /CHECK/i);

// Friend cards (B7): what the API returns
const cardsA = all("SELECT * FROM friend_cards_full WHERE viewer_id = ?", aina);
ok("Friend view shows Jason to Aina", cardsA.length === 1 && cardsA[0].username === "jason" && cardsA[0].vibe === "sunny");
const cardsJ = all("SELECT * FROM friend_cards_full WHERE viewer_id = ?", jason);
ok("Friend view works both ways (Aina to Jason)", cardsJ.length === 1 && cardsJ[0].username === "aina");
ok("Friend view has no HP / note / cause / email columns",
  cardsA[0] && !Object.keys(cardsA[0]).some((k) => /hp|note|cause|stress|text|email|password/.test(k)), Object.keys(cardsA[0] || {}).join(","));
ok("Stranger sees no friend cards", all("SELECT * FROM friend_cards_full WHERE viewer_id = ?", real).length === 0);

// Memorial, flowers, nudges, messages, memories
const deadPet = Number(get("INSERT INTO pets (profile_id, status) VALUES (?,'dead') RETURNING id", jason).id);
const mem = Number(get(`INSERT INTO memorials (profile_id, pet_id, name, colour, born_at, died_at, cause, revives_used)
                        VALUES (?,?,'Bun','ginger',?,?,'loneliness',3) RETURNING id`, jason, deadPet, now(), now()).id);
run("INSERT INTO flowers (memorial_id, from_profile_id, sent_on) VALUES (?,?,'2026-11-30')", mem, aina);
ok("One flower per person per tomb per day",
  all("INSERT INTO flowers (memorial_id, from_profile_id, sent_on) VALUES (?,?,'2026-11-30') ON CONFLICT DO NOTHING RETURNING id", mem, aina).length === 0);
const mc = all("PRAGMA table_info(memorials)").map((c) => c.name);
ok("memorials has no cause_shared (friends never see the cause)", !mc.includes("cause_shared"));
run("INSERT INTO nudges (from_profile_id, to_profile_id, type) VALUES (?,?,'hug')", jason, aina);
const msg = Number(get("INSERT INTO messages (profile_id, sender, text, kind, emote) VALUES (?,'bobo','hi','ai','happy') RETURNING id", aina).id);
expectError("Emote tag list enforced", "INSERT INTO messages (profile_id, sender, text, emote) VALUES (?,'bobo','hi','furious')", [aina], /CHECK/i);
const memo = Number(get("INSERT INTO memories (profile_id, title, text, memory_date, source_message_id) VALUES (?,'t','x','2026-11-30',?) RETURNING id", aina, msg).id);
run("DELETE FROM messages WHERE id = ?", msg);
ok("Deleting a message keeps the memory (source set to null)", get("SELECT source_message_id s FROM memories WHERE id = ?", memo).s === null);

// New BOBO after death (transaction rule 2)
try {
  db.exec("BEGIN IMMEDIATE");
  run("UPDATE pets SET status = 'dead', died_at = ? WHERE id = ?", now(), petA);
  run("INSERT INTO pets (profile_id) VALUES (?)", aina);
  db.exec("COMMIT");
  ok("New BOBO after death works when the old pet is marked dead first", true);
} catch (e) { db.exec("ROLLBACK"); ok("New BOBO after death works when the old pet is marked dead first", false, e.message); }

// Columns added 29 Nov
const pc = all("PRAGMA table_info(profiles)").map((c) => c.name);
const rc = all("PRAGMA table_info(reminders)").map((c) => c.name);
ok("Profile tracking columns exist (stress checks, daily prompt, sign-in limit)",
  ["stress_checks_on", "stress_checks_count", "daily_prompt_dismissed_on", "failed_signins", "locked_until"].every((c) => pc.includes(c)));
ok("No accessory columns (accessories removed 4 Dec 2026)", !pc.includes("unlocked_accessories") && !pc.includes("accessory"));
ok("reminders.last_response_at exists", rc.includes("last_response_at"));
expectError("AI budget is a single row", "INSERT INTO ai_budget (id) VALUES (2)", [], /CHECK/i);
ok("AI budget row seeded once", get("SELECT count(*) c FROM ai_budget").c === 1);

// Delete everything (B8): delete the user → everything cascades
run("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES ('h1', ?, ?, ?)", aina, Date.now() + 1e6, now());
run("INSERT INTO team_admins VALUES (?)", aina);
run("DELETE FROM users WHERE id = ?", aina);
const owned = ["pets", "logs", "body_signals", "moods", "reminders", "quests", "reward_events", "messages", "memories", "memorials", "replays"];
let left = 0;
for (const t of owned) left += get(`SELECT count(*) c FROM ${t} WHERE profile_id = ?`, aina).c;
left += get("SELECT count(*) c FROM profiles WHERE id = ?", aina).c;
left += get("SELECT count(*) c FROM sessions WHERE user_id = ?", aina).c;
left += get("SELECT count(*) c FROM team_admins WHERE profile_id = ?", aina).c;
left += get("SELECT count(*) c FROM friendships WHERE ? IN (requester_id, addressee_id)", aina).c;
left += get("SELECT count(*) c FROM nudges WHERE ? IN (from_profile_id, to_profile_id)", aina).c;
left += get("SELECT count(*) c FROM flowers WHERE from_profile_id = ?", aina).c;
left += get("SELECT count(*) c FROM hp_windows WHERE pet_id = ?", petA).c;
ok("Delete everything leaves 0 rows for that user", left === 0, `${left} rows left`);
ok("Other users untouched after delete", get("SELECT count(*) c FROM profiles WHERE id IN (?,?)", jason, real).c === 2
  && get("SELECT count(*) c FROM memorials WHERE profile_id = ?", jason).c === 1);

// E2: BEGIN IMMEDIATE serialises writers (two connections to one file)
const dir = mkdtempSync(join(tmpdir(), "bobo-lock-"));
try {
  const a = open(join(dir, "t.db")), b = open(join(dir, "t.db"));
  a.exec(SANTAI_SQL); a.exec(schemaSql);
  a.exec("BEGIN IMMEDIATE");
  let blocked = false;
  try { b.exec("BEGIN IMMEDIATE"); b.exec("ROLLBACK"); } catch (e) { blocked = /locked|busy/i.test(e.message); }
  a.exec("COMMIT");
  let after = false;
  try { b.exec("BEGIN IMMEDIATE"); b.exec("COMMIT"); after = true; } catch {}
  ok("E2: a second writer waits while BEGIN IMMEDIATE holds the lock", blocked && after);
  a.close(); b.close();
} finally { rmSync(dir, { recursive: true, force: true }); }

print();
function print() {
  const pass = results.filter((r) => r.pass).length;
  for (const r of results) console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.name}${r.detail && !r.pass ? "  — " + r.detail : ""}`);
  console.log(`\n${pass}/${results.length} passed`);
  if (pass !== results.length) process.exitCode = 1;
}
