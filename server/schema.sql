-- BOBO schema v1.1 (SQLite). Needs PRAGMA foreign_keys = ON (set in server/db.ts).
-- Times: ISO-8601 UTC text, same format as JS new Date().toISOString().

CREATE TABLE IF NOT EXISTS profiles (
  id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0,1)),
  demo_slot TEXT UNIQUE CHECK (demo_slot IN ('aina','jason','stage_aina','stage_jason')),
  clock_offset_ms INTEGER NOT NULL DEFAULT 0,
  last_demo_reset_on TEXT,
  failed_signins INTEGER NOT NULL DEFAULT 0, locked_until TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kuala_Lumpur',
  quiet_start TEXT NOT NULL DEFAULT '23:00', quiet_end TEXT NOT NULL DEFAULT '08:00',
  rest_from TEXT, rest_to TEXT, rest_used_month TEXT,
  shield_until TEXT,
  safety_mode INTEGER NOT NULL DEFAULT 0 CHECK (safety_mode IN (0,1)),
  growth_points INTEGER NOT NULL DEFAULT 0 CHECK (growth_points >= 0),
  unlocked_colours TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(unlocked_colours)),
  unlocked_accessories TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(unlocked_accessories)),
  stress_checks_on TEXT,
  stress_checks_count INTEGER NOT NULL DEFAULT 0 CHECK (stress_checks_count BETWEEN 0 AND 3),
  daily_prompt_dismissed_on TEXT,
  memory_mode TEXT NOT NULL DEFAULT 'ask' CHECK (memory_mode IN ('ask','manual','off')),
  music_on INTEGER NOT NULL DEFAULT 1 CHECK (music_on IN (0,1)),
  sfx_on INTEGER NOT NULL DEFAULT 1 CHECK (sfx_on IN (0,1)),
  reduced_motion INTEGER NOT NULL DEFAULT 0 CHECK (reduced_motion IN (0,1)),
  mode TEXT CHECK (mode IN ('together','me_time')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS pets (
  id INTEGER PRIMARY KEY,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'BOBO' CHECK (length(name) BETWEEN 1 AND 20),
  colour TEXT NOT NULL DEFAULT 'ginger',
  hp INTEGER NOT NULL DEFAULT 100 CHECK (hp BETWEEN 0 AND 100),
  revives_left INTEGER NOT NULL DEFAULT 3 CHECK (revives_left BETWEEN 0 AND 3),
  status TEXT NOT NULL DEFAULT 'alive' CHECK (status IN ('alive','fainted','dead')),
  window_anchor TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  fainted_at TEXT, revive_deadline TEXT, revive_remaining_ms INTEGER, revive_tapped_at TEXT,
  last_care_at TEXT,
  unlocked_items TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(unlocked_items)),
  born_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), died_at TEXT,
  cause TEXT CHECK (cause IN ('hunger','exhaustion','loneliness'))
);
CREATE INDEX IF NOT EXISTS pets_profile_idx ON pets (profile_id);
CREATE UNIQUE INDEX IF NOT EXISTS pets_one_living_uq ON pets (profile_id) WHERE status IN ('alive','fainted');

CREATE TABLE IF NOT EXISTS hp_windows (
  id INTEGER PRIMARY KEY,
  pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  window_start TEXT NOT NULL,
  meal_missing INTEGER NOT NULL CHECK (meal_missing IN (0,1)),
  sleep_missing INTEGER NOT NULL CHECK (sleep_missing IN (0,1)),
  nothing_logged INTEGER NOT NULL CHECK (nothing_logged IN (0,1)),
  protected TEXT CHECK (protected IN ('rest','shield')),
  hp_lost INTEGER NOT NULL CHECK (hp_lost BETWEEN 0 AND 40),
  applied_at TEXT,
  UNIQUE (pet_id, window_start)
);
CREATE INDEX IF NOT EXISTS hp_windows_held_idx ON hp_windows (pet_id) WHERE applied_at IS NULL;

CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('meal','water','exercise','sleep','rest','study_break')),
  value TEXT,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','demo','import')),
  logged_at TEXT NOT NULL,          -- E4: the API rejects future (> 2 min) and > 72 h old (G6)
  client_id TEXT,
  hp_given INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS logs_time_idx ON logs (profile_id, logged_at);
CREATE UNIQUE INDEX IF NOT EXISTS logs_client_uq ON logs (profile_id, client_id) WHERE client_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS body_signals (
  id INTEGER PRIMARY KEY,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  measured_at TEXT NOT NULL,
  stress INTEGER CHECK (stress BETWEEN 0 AND 100), hrv INTEGER,
  sleep_block INTEGER CHECK (sleep_block IN (0,1)), steps INTEGER,
  workout INTEGER CHECK (workout IN (0,1)),
  source TEXT NOT NULL CHECK (source IN ('demo','import'))
);
CREATE INDEX IF NOT EXISTS body_time_idx ON body_signals (profile_id, measured_at);

CREATE TABLE IF NOT EXISTS moods (
  id INTEGER PRIMARY KEY,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  mood TEXT NOT NULL CHECK (mood IN ('happy','calm','tired','stressed','sad','angry')),
  intensity INTEGER NOT NULL CHECK (intensity BETWEEN 1 AND 5),
  note TEXT CHECK (length(note) <= 500),
  tags TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags)),
  source TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('user','ai')),
  logged_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS moods_time_idx ON moods (profile_id, logged_at);

CREATE TABLE IF NOT EXISTS reminders (
  id INTEGER PRIMARY KEY,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('meal','water','rest','sleep_winddown','checkin')),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)),
  times TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(times)),
  snooze_until TEXT,
  last_response TEXT CHECK (last_response IN ('done','not_yet','later','chat')),
  last_response_at TEXT, last_fired_at TEXT,
  UNIQUE (profile_id, type)
);

CREATE TABLE IF NOT EXISTS quests (
  id INTEGER PRIMARY KEY,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  local_date TEXT NOT NULL, type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','done','skipped')),
  reward_given INTEGER NOT NULL DEFAULT 0 CHECK (reward_given IN (0,1)),
  UNIQUE (profile_id, local_date, type)
);

CREATE TABLE IF NOT EXISTS reward_events (
  id INTEGER PRIMARY KEY,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('growth','hp','room_item','colour','accessory')),
  ref_id TEXT NOT NULL, amount INTEGER,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (profile_id, kind, ref_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('user','bobo')),
  text TEXT NOT NULL CHECK (length(text) <= 1000),
  kind TEXT CHECK (kind IN ('ai','backup','safety','safety_fallback','decline','safe_reply')),
  emote TEXT CHECK (emote IN ('sad','crying','angry','anxious','happy','calm','celebrate','none')),
  safety_input TEXT, safety_output TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS messages_time_idx ON messages (profile_id, created_at);

CREATE TABLE IF NOT EXISTS memories (
  id INTEGER PRIMARY KEY,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL, text TEXT NOT NULL,
  mood TEXT CHECK (mood IN ('happy','calm','tired','stressed','sad','angry')),
  mood_source TEXT CHECK (mood_source IN ('user','ai')),
  memory_date TEXT NOT NULL,
  source_message_id INTEGER REFERENCES messages(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS memories_date_idx ON memories (profile_id, memory_date);
CREATE INDEX IF NOT EXISTS memories_source_idx ON memories (source_message_id);

CREATE TABLE IF NOT EXISTS memorials (
  id INTEGER PRIMARY KEY,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  pet_id INTEGER NOT NULL UNIQUE REFERENCES pets(id) ON DELETE CASCADE,
  name TEXT NOT NULL, colour TEXT NOT NULL,
  born_at TEXT NOT NULL, died_at TEXT NOT NULL,
  cause TEXT NOT NULL CHECK (cause IN ('hunger','exhaustion','loneliness')),
  best_memory TEXT,
  items TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(items)),
  revives_used INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS memorials_profile_idx ON memorials (profile_id);

CREATE TABLE IF NOT EXISTS flowers (
  id INTEGER PRIMARY KEY,
  memorial_id INTEGER NOT NULL REFERENCES memorials(id) ON DELETE CASCADE,
  from_profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  sent_on TEXT NOT NULL,
  UNIQUE (memorial_id, from_profile_id, sent_on)
);
CREATE INDEX IF NOT EXISTS flowers_from_idx ON flowers (from_profile_id);

CREATE TABLE IF NOT EXISTS friendships (
  id INTEGER PRIMARY KEY,
  requester_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  addressee_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted')),
  can_see_vibe INTEGER CHECK (can_see_vibe IN (0,1)),
  faint_alert INTEGER CHECK (faint_alert IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), accepted_at TEXT,
  CHECK (requester_id <> addressee_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS friendships_pair_uq
  ON friendships (min(requester_id, addressee_id), max(requester_id, addressee_id));
CREATE INDEX IF NOT EXISTS friendships_req_idx ON friendships (requester_id);
CREATE INDEX IF NOT EXISTS friendships_addr_idx ON friendships (addressee_id);

CREATE TABLE IF NOT EXISTS nudges (
  id INTEGER PRIMARY KEY,
  from_profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  to_profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('hug','talk','hard_day','cheer')),
  hp_given INTEGER NOT NULL DEFAULT 0,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS nudges_inbox_idx ON nudges (to_profile_id, created_at);
CREATE INDEX IF NOT EXISTS nudges_from_idx ON nudges (from_profile_id);

CREATE TABLE IF NOT EXISTS replays (
  id INTEGER PRIMARY KEY,
  profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  week_start TEXT NOT NULL,
  hidden_stats TEXT NOT NULL DEFAULT '["stress","hrv","hp","chat","notes"]' CHECK (json_valid(hidden_stats)),
  UNIQUE (profile_id, week_start)
);

CREATE TABLE IF NOT EXISTS ai_budget (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  est_spend_usd REAL NOT NULL DEFAULT 0,
  awake_until_chat TEXT, awake_until_guard TEXT,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)), auto_killed_at TEXT,
  calls_today INTEGER NOT NULL DEFAULT 0,
  day TEXT NOT NULL DEFAULT (date('now'))
);
INSERT OR IGNORE INTO ai_budget (id) VALUES (1);

CREATE TABLE IF NOT EXISTS ai_calls (
  id INTEGER PRIMARY KEY,
  endpoint TEXT NOT NULL CHECK (endpoint IN ('chat','guard_in','guard_out','warmup')),
  ms INTEGER NOT NULL, ok INTEGER NOT NULL CHECK (ok IN (0,1)), est_cost_usd REAL NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS team_admins (
  profile_id INTEGER PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE
);

-- Friends see only this (B7). One row per (viewer, friend); the API always adds WHERE viewer_id = <session user>.
-- Vibe = latest mood mapped to weather; never numbers, notes, HP or cause.
CREATE VIEW IF NOT EXISTS friend_cards_full AS
WITH pairs AS (
  SELECT id AS friendship_id, requester_id AS viewer_id, addressee_id AS friend_id FROM friendships WHERE status = 'accepted'
  UNION ALL
  SELECT id, addressee_id, requester_id FROM friendships WHERE status = 'accepted'
)
SELECT c.viewer_id, c.friendship_id, c.friend_id, u.username,
       pet.name AS pet_name, pet.colour, pet.status AS pet_status,
       (SELECT CASE m.mood WHEN 'happy' THEN 'sunny' WHEN 'calm' THEN 'partly_cloudy'
                           WHEN 'tired' THEN 'night' WHEN 'angry' THEN 'storm' ELSE 'rain' END
          FROM moods m WHERE m.profile_id = c.friend_id ORDER BY m.logged_at DESC LIMIT 1) AS vibe,
       (SELECT max(m.logged_at) FROM moods m WHERE m.profile_id = c.friend_id) AS last_check_in
FROM pairs c
JOIN users u ON u.id = c.friend_id
LEFT JOIN pets pet ON pet.profile_id = c.friend_id AND pet.status IN ('alive','fainted');
