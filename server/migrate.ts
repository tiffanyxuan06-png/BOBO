// Schema changes for the UI/UX sync (3 Dec 2026; PRD C23–C53, TRD §0 table and §10 "Added 3 Dec").
//
// schema.sql stays a copy of Backend Schema v1.1. Everything new is applied here, once, guarded by
// PRAGMA user_version, inside one transaction. SQLite can't change a CHECK, so three tables that nothing
// references (logs, reminders, flowers) are rebuilt with the same name, rows and indexes.
import type { Database } from "bun:sqlite";
import { localDate, localMinutes, localToUtc } from "./clock";

const DEVICES_DEFAULT = '{"connected":true,"sleep":true,"heart":true,"steps":true,"workouts":true}';

const V1 = `
  ALTER TABLE profiles ADD COLUMN quiet_days TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]' CHECK (json_valid(quiet_days));
  ALTER TABLE profiles ADD COLUMN quiet_hugs_through INTEGER NOT NULL DEFAULT 1 CHECK (quiet_hugs_through IN (0,1));
  ALTER TABLE profiles ADD COLUMN follow_focus INTEGER NOT NULL DEFAULT 0 CHECK (follow_focus IN (0,1));
  ALTER TABLE profiles ADD COLUMN memory_everything INTEGER NOT NULL DEFAULT 0 CHECK (memory_everything IN (0,1));
  ALTER TABLE profiles ADD COLUMN watch_pack TEXT NOT NULL DEFAULT 'everyday' CHECK (watch_pack IN ('everyday','party','cozy','honest'));
  ALTER TABLE profiles ADD COLUMN friend_code TEXT;
  ALTER TABLE profiles ADD COLUMN display_name TEXT CHECK (length(display_name) BETWEEN 1 AND 20);
  ALTER TABLE profiles ADD COLUMN avatar_letter TEXT CHECK (length(avatar_letter) = 1);
  ALTER TABLE profiles ADD COLUMN devices TEXT NOT NULL DEFAULT '${DEVICES_DEFAULT}' CHECK (json_valid(devices));
  ALTER TABLE profiles ADD COLUMN featured_memorial_id INTEGER;
  CREATE UNIQUE INDEX IF NOT EXISTS profiles_friend_code_uq ON profiles (friend_code) WHERE friend_code IS NOT NULL;

  ALTER TABLE moods ADD COLUMN share_weather INTEGER NOT NULL DEFAULT 1 CHECK (share_weather IN (0,1));

  CREATE TABLE logs_v2 (
    id INTEGER PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('meal','water','exercise','sleep','rest','study_break','other')),
    value TEXT,
    source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','demo','import')),
    logged_at TEXT NOT NULL,
    client_id TEXT,
    hp_given INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  INSERT INTO logs_v2 SELECT id, profile_id, type, value, source, logged_at, client_id, hp_given, created_at FROM logs;
  DROP TABLE logs;
  ALTER TABLE logs_v2 RENAME TO logs;
  CREATE INDEX IF NOT EXISTS logs_time_idx ON logs (profile_id, logged_at);
  CREATE UNIQUE INDEX IF NOT EXISTS logs_client_uq ON logs (profile_id, client_id) WHERE client_id IS NOT NULL;

  CREATE TABLE reminders_v2 (
    id INTEGER PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('meal','water','rest','sleep_winddown','checkin','walk')),
    enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)),
    times TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(times)),
    snooze_until TEXT,
    last_response TEXT CHECK (last_response IN ('done','not_yet','later','chat')),
    last_response_at TEXT, last_fired_at TEXT,
    UNIQUE (profile_id, type)
  );
  INSERT INTO reminders_v2 SELECT id, profile_id, type, enabled, times, snooze_until, last_response, last_response_at, last_fired_at FROM reminders;
  DROP TABLE reminders;
  ALTER TABLE reminders_v2 RENAME TO reminders;

  -- Up to 8 flowers per person per day across all tombs (C45): the per-tomb unique key goes; slot = lawn spot.
  CREATE TABLE flowers_v2 (
    id INTEGER PRIMARY KEY,
    memorial_id INTEGER NOT NULL REFERENCES memorials(id) ON DELETE CASCADE,
    from_profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    sent_on TEXT NOT NULL,
    slot INTEGER NOT NULL DEFAULT 0 CHECK (slot BETWEEN 0 AND 63)
  );
  INSERT INTO flowers_v2 (id, memorial_id, from_profile_id, sent_on, slot) SELECT id, memorial_id, from_profile_id, sent_on, id % 64 FROM flowers;
  DROP TABLE flowers;
  ALTER TABLE flowers_v2 RENAME TO flowers;
  CREATE INDEX IF NOT EXISTS flowers_from_idx ON flowers (from_profile_id, sent_on);
  CREATE INDEX IF NOT EXISTS flowers_memorial_idx ON flowers (memorial_id);

  CREATE TABLE IF NOT EXISTS custom_reminders (
    id INTEGER PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    label TEXT NOT NULL CHECK (length(label) BETWEEN 1 AND 30),
    time TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)),
    snooze_until TEXT,
    last_response TEXT CHECK (last_response IN ('done','not_yet','later')),
    last_response_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  CREATE INDEX IF NOT EXISTS custom_reminders_profile_idx ON custom_reminders (profile_id);

  -- Workouts / sleep found in watch data (C52 #1). Nothing counts until the user confirms.
  CREATE TABLE IF NOT EXISTS detected_activities (
    id INTEGER PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('workout','sleep')),
    start_at TEXT NOT NULL, end_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','dismissed')),
    log_id INTEGER,
    UNIQUE (profile_id, kind, start_at)
  );

  -- Friends see the newest check-in the user chose to share as mood weather (C36).
  DROP VIEW IF EXISTS friend_cards_full;
  CREATE VIEW friend_cards_full AS
  WITH pairs AS (
    SELECT id AS friendship_id, requester_id AS viewer_id, addressee_id AS friend_id FROM friendships WHERE status = 'accepted'
    UNION ALL
    SELECT id, addressee_id, requester_id FROM friendships WHERE status = 'accepted'
  )
  SELECT c.viewer_id, c.friendship_id, c.friend_id, u.username,
         pet.name AS pet_name, pet.colour, pet.status AS pet_status,
         (SELECT CASE m.mood WHEN 'happy' THEN 'sunny' WHEN 'calm' THEN 'partly_cloudy'
                             WHEN 'tired' THEN 'night' WHEN 'angry' THEN 'storm' ELSE 'rain' END
            FROM moods m WHERE m.profile_id = c.friend_id AND m.share_weather = 1 ORDER BY m.logged_at DESC LIMIT 1) AS vibe,
         (SELECT max(m.logged_at) FROM moods m WHERE m.profile_id = c.friend_id AND m.share_weather = 1) AS last_check_in
  FROM pairs c
  JOIN users u ON u.id = c.friend_id
  LEFT JOIN pets pet ON pet.profile_id = c.friend_id AND pet.status IN ('alive','fainted');
`;

const version = (db: Database) => (db.query("PRAGMA user_version").get() as { user_version: number }).user_version;

// V2 (4 Dec 2026): accessories are removed from BOBO (PRD C51 withdrawn). A database made before today still has
// the two accessory columns; drop them. A new database never had them (schema.sql and V1 no longer add them).
// reward_events.kind keeps 'accessory' in its CHECK on old databases: SQLite can't change a CHECK, and nothing
// writes that value any more.
function dropAccessoryColumns(db: Database) {
  const cols = (db.query("PRAGMA table_info(profiles)").all() as { name: string }[]).map((c) => c.name);
  for (const col of ["accessory", "unlocked_accessories"]) {
    if (cols.includes(col)) db.exec(`ALTER TABLE profiles DROP COLUMN ${col}`); // fixed names, never from input
  }
}

// V3 (4 Dec 2026, yj): Settings › Sound & motion "Haptics" and "Falling petals" are saved on the account like the
// other sound and motion switches (canvas SetSound board), so the front end always reads them from the server.
const V3 = `
  ALTER TABLE profiles ADD COLUMN haptics_on INTEGER NOT NULL DEFAULT 1 CHECK (haptics_on IN (0,1));
  ALTER TABLE profiles ADD COLUMN petals_on INTEGER NOT NULL DEFAULT 1 CHECK (petals_on IN (0,1));
`;

// V4 (4 Dec 2026, canvas WatchF7Clock): the watch clock's 12h / 24h and its bedtime look are saved on the account,
// so the watch reads them from the server like every other setting.
const V4 = `
  ALTER TABLE profiles ADD COLUMN watch_clock_24h INTEGER NOT NULL DEFAULT 1 CHECK (watch_clock_24h IN (0,1));
  ALTER TABLE profiles ADD COLUMN watch_night_look INTEGER NOT NULL DEFAULT 1 CHECK (watch_night_look IN (0,1));
`;

// V5 (4 Dec 2026, Tiffany): friend chat. Text between two friends in the Care Circle; only those two can read it.
// Deleting either account removes its messages (ON DELETE CASCADE); "Delete chat history" removes the ones you sent.
const V5 = `
  CREATE TABLE friend_messages (
    id INTEGER PRIMARY KEY,
    from_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    to_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    text TEXT NOT NULL CHECK (length(text) BETWEEN 1 AND 500),
    created_at TEXT NOT NULL,
    read_at TEXT
  );
  CREATE INDEX friend_messages_to ON friend_messages(to_id, read_at);
  CREATE INDEX friend_messages_pair ON friend_messages(from_id, to_id, id);
`;

// V6 (5 Dec 2026, team decision): your own reminders are one-time. Each has a date and time (remind_at, UTC); it is
// due from then until answered or the end of that local day, then kept as history (closed_at + outcome, or "passed").
// Existing daily ones become one-time at their next time (local, by the account's own clock and time zone).
function oneTimeReminders(db: Database): void {
  if (!db.query("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'custom_reminders'").get()) return; // a partial test database
  db.exec(`
    ALTER TABLE custom_reminders ADD COLUMN remind_at TEXT;
    ALTER TABLE custom_reminders ADD COLUMN closed_at TEXT;
    ALTER TABLE custom_reminders ADD COLUMN outcome TEXT CHECK (outcome IN ('done','not_yet'));
  `);
  const rows = db.query("SELECT c.id, c.time, p.timezone, p.clock_offset_ms FROM custom_reminders c JOIN profiles p ON p.id = c.profile_id")
    .all() as { id: number; time: string; timezone: string; clock_offset_ms: number }[];
  for (const r of rows) {
    const t = Date.now() + (r.clock_offset_ms ?? 0);
    const [h, m] = r.time.split(":").map(Number);
    const mins = h * 60 + m;
    const today = localDate(t, r.timezone);
    const tomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    const at = mins > localMinutes(t, r.timezone) ? localToUtc(today, mins, r.timezone) : localToUtc(tomorrow, mins, r.timezone);
    db.query("UPDATE custom_reminders SET remind_at = ?, last_response = NULL, last_response_at = NULL, snooze_until = NULL WHERE id = ?").run(new Date(at).toISOString(), r.id);
  }
  db.exec("CREATE INDEX custom_reminders_at ON custom_reminders (profile_id, closed_at, remind_at)");
}

// V7 (5 Dec 2026, Tiffany; was V6 before yj's one-time reminders took that number): real Apple Watch data through an iOS Shortcut. body_signals accepts the source
// 'apple_watch' (SQLite can't change a CHECK, so the table is rebuilt with the same rows and index); watch_days
// keeps the day totals the Shortcut sends; the profile keeps only a SHA-256 hash of the personal sync token.
const V7_BODY = `
  CREATE TABLE body_signals_v2 (
    id INTEGER PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    measured_at TEXT NOT NULL,
    stress INTEGER CHECK (stress BETWEEN 0 AND 100), hrv INTEGER,
    sleep_block INTEGER CHECK (sleep_block IN (0,1)), steps INTEGER,
    workout INTEGER CHECK (workout IN (0,1)),
    source TEXT NOT NULL CHECK (source IN ('demo','import','apple_watch'))
  );
  INSERT INTO body_signals_v2 SELECT id, profile_id, measured_at, stress, hrv, sleep_block, steps, workout, source FROM body_signals;
  DROP TABLE body_signals;
  ALTER TABLE body_signals_v2 RENAME TO body_signals;
  CREATE INDEX IF NOT EXISTS body_time_idx ON body_signals (profile_id, measured_at);
`;
const V7 = `
  CREATE TABLE watch_days (
    profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    steps INTEGER, active_kcal INTEGER, exercise_minutes INTEGER, sleep_minutes INTEGER,
    synced_at TEXT NOT NULL,
    PRIMARY KEY (profile_id, day)
  );

  ALTER TABLE profiles ADD COLUMN watch_token_hash TEXT;
  CREATE UNIQUE INDEX profiles_watch_token_uq ON profiles (watch_token_hash) WHERE watch_token_hash IS NOT NULL;
`;

// V8 (yj, 7 Dec 2026; PRD F07 P1 per-friend settings): each person's own settings for one friend. friendships has one
// row per pair, so its can_see_vibe can't say whose choice it is; this table is one row per (owner, friend).
// mute_nudges: the owner never sees that friend's nudges (they still arrive, so the sender is never told).
// hide_vibe: that friend sees no mood weather or check-in time from the owner (friend_cards_full).
const V8 = `
  CREATE TABLE friend_settings (
    owner_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    friend_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    mute_nudges INTEGER NOT NULL DEFAULT 0 CHECK (mute_nudges IN (0,1)),
    hide_vibe INTEGER NOT NULL DEFAULT 0 CHECK (hide_vibe IN (0,1)),
    PRIMARY KEY (owner_id, friend_id)
  );

  DROP VIEW IF EXISTS friend_cards_full;
  CREATE VIEW friend_cards_full AS
  WITH pairs AS (
    SELECT id AS friendship_id, requester_id AS viewer_id, addressee_id AS friend_id FROM friendships WHERE status = 'accepted'
    UNION ALL
    SELECT id, addressee_id, requester_id FROM friendships WHERE status = 'accepted'
  )
  SELECT c.viewer_id, c.friendship_id, c.friend_id, u.username,
         pet.name AS pet_name, pet.colour, pet.status AS pet_status,
         CASE WHEN hid.hide_vibe = 1 THEN NULL ELSE
           (SELECT CASE m.mood WHEN 'happy' THEN 'sunny' WHEN 'calm' THEN 'partly_cloudy'
                               WHEN 'tired' THEN 'night' WHEN 'angry' THEN 'storm' ELSE 'rain' END
              FROM moods m WHERE m.profile_id = c.friend_id AND m.share_weather = 1 ORDER BY m.logged_at DESC LIMIT 1) END AS vibe,
         CASE WHEN hid.hide_vibe = 1 THEN NULL ELSE
           (SELECT max(m.logged_at) FROM moods m WHERE m.profile_id = c.friend_id AND m.share_weather = 1) END AS last_check_in
  FROM pairs c
  JOIN users u ON u.id = c.friend_id
  LEFT JOIN friend_settings hid ON hid.owner_id = c.friend_id AND hid.friend_id = c.viewer_id
  LEFT JOIN pets pet ON pet.profile_id = c.friend_id AND pet.status IN ('alive','fainted');
`;

// V9 (7 Dec 2026, team decision): Supabase Auth checks passwords. This links a BOBO account to its Supabase user id.
// A separate table, so Santai's users columns stay as they are; deleting the account removes the link (CASCADE).
const V9 = `
  CREATE TABLE IF NOT EXISTS supabase_users (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    supabase_id TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL
  );
`;

export function migrate(db: Database): void {
  if (version(db) >= 9) return; // fast path on every normal boot
  db.transaction(() => {
    // Read again under the write lock: a second process that waited for the lock finds the work done (review, 3 Dec).
    if (version(db) < 1) {
      db.exec(V1);
      db.exec("PRAGMA user_version = 1");
    }
    if (version(db) < 2) {
      dropAccessoryColumns(db);
      db.exec("PRAGMA user_version = 2");
    }
    if (version(db) < 3) {
      db.exec(V3);
      db.exec("PRAGMA user_version = 3");
    }
    if (version(db) < 4) {
      db.exec(V4);
      db.exec("PRAGMA user_version = 4");
    }
    if (version(db) < 5) {
      db.exec(V5);
      db.exec("PRAGMA user_version = 5");
    }
    if (version(db) < 6) {
      oneTimeReminders(db);
      db.exec("PRAGMA user_version = 6");
    }
    if (version(db) < 7) {
      // A partial test database may have no body_signals (like oneTimeReminders' own guard).
      if (db.query("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'body_signals'").get()) db.exec(V7_BODY);
      db.exec(V7);
      db.exec("PRAGMA user_version = 7");
    }
    if (version(db) < 8) {
      db.exec(V8);
      db.exec("PRAGMA user_version = 8");
    }
    if (version(db) < 9) {
      // A database that ran the Supabase table as V8 before the merge (7 Dec) is at 8 without friend_settings.
      if (!db.query("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'friend_settings'").get()) db.exec(V8);
      db.exec(V9);
      db.exec("PRAGMA user_version = 9");
    }
  }).immediate();
}
