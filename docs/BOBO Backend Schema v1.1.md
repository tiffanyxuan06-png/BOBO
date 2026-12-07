# Backend Schema: BOBO (v1.1, SQLite)

Nov 30, 2026 · Source of truth for data. Matches **BOBO PRD v3.1**, **TRD v1** (§4 points here) and **App Flow v1**. Decisions B1–B10 (29 Nov) and the SQLite decisions G1–G10 (30 Nov, see the Change Log).

**What changed from v1 (Postgres):** day-1 check **V2** found that Santai built a **Bun server with `bun:sqlite`** (file `bobo.db`; `DATABASE_URL` in deployment, `data/bobo.db` locally; `server/db.ts`). The tables, field names and rules are the same as v1. What moved:

| v1 (Postgres) | v1.1 (SQLite) | Decision |
| --- | --- | --- |
| `profiles` held username, email, 18+, consent | Santai's **`users`** table holds them (`username`, `email`, `password_hash`, `age_confirmed_at`, `pdpa_consent_at`). `profiles` keeps everything else, with `profiles.id` = `users.id` | G2 |
| `auth_credentials` (bcrypt) + `sessions` | **Dropped**: Santai's `users.password_hash` (argon2id via `Bun.password`) and Santai's `sessions` (hashed token, 30 days) | G2 |
| `uuid` IDs | **Integer** IDs (`INTEGER PRIMARY KEY`), same as Santai's `users`. Only `logs.client_id` stays a UUID made on the phone | G5 |
| `timestamptz` / `date` / `time` | **Text**: times as ISO-8601 UTC (`2026-11-30T08:00:00.000Z`, same as JS `toISOString()`), dates `YYYY-MM-DD`, clock times `HH:MM` | G5 |
| `jsonb` / `boolean` | `TEXT` + `CHECK (json_valid(...))` / `INTEGER` 0–1 | G5 |
| Row-level security, `app_user` role, column grants (E1) | **Not in SQLite.** Enforced in the API (§4) | G3 |
| `SELECT … FOR UPDATE` (E2) | **`BEGIN IMMEDIATE`** transactions (`db.transaction(fn).immediate()`) | G4 |
| `CHECK (logged_at <= created_at + 2 min)` (E4) | SQLite forbids "now" inside `CHECK`, so the **API** rejects future-dated logs | G6 |
| Delete everything = delete the profile | Delete the **user** → `profiles` and every owned row cascade. Needs `PRAGMA foreign_keys = ON` (already in `server/db.ts`) | G2 |

**Persistence (G1, checked 30 Nov):** a test account survived a real redeploy, so `bobo.db` is kept.

**Conventions**

- `id INTEGER PRIMARY KEY` everywhere. IDs can be guessed by counting, so **every route checks ownership** from the session (§4).
- Every time is ISO-8601 UTC text from the server (`new Date().toISOString()`); never trust a client clock except `logs.logged_at`, which the API checks. "Today" uses `profiles.timezone` (default `Asia/Kuala_Lumpur`).
- Every user-owned table has `profile_id … REFERENCES profiles(id) ON DELETE CASCADE`.
- Fixed lists use `TEXT` + `CHECK`.
- `now(user)` from TRD §5.1 is computed in the app; the database stores real times.
- There is **one** database connection (`server/db.ts`). If a second is ever added, it must also run `PRAGMA foreign_keys = ON` (SQLite sets it per connection).

## 1. Authentication flow

| Step | What happens |
| --- | --- |
| **Sign-up method** | Username + email + password, with the **18+** tick and **PDPA consent** (S26). No Google login (B1). Santai's `POST /api/signup` already does this |
| **Sign-in** | Username + password, `POST /api/signin`. **Since 7 Dec, Supabase Auth checks the password** for the email behind the username (see the 7 Dec addendum). Accounts with no Supabase link (made before, and the demo stage copies) keep the local argon2id check; a fake hash check for unknown usernames so timing doesn't reveal accounts. Session = random token in an httpOnly cookie `bobo_session`, only its SHA-256 hash stored, 30 days |
| **After sign-up** | The server creates the **`profiles` row** (`id` = new `users.id`, defaults) **in the same transaction** as the `users` row (Phase 1). **No pet yet**: the pet is created when the user taps **Next** on S2 (stork + name) (B5) |
| **Each day** | The first visit of the user's day creates that day's 3 `quests` |
| **Demo Login** | "Enter as Aina / Jason" signs in to a seeded user with `profiles.is_demo = 1`; no password typed. Stage copies are separate users |
| **Forgot password** | Since 7 Dec: Supabase emails a reset link for accounts linked in `supabase_users` (see the 7 Dec addendum). Older and demo accounts can't reset by email (S24 known limits) |
| **Sign-out** | Session row deleted (`POST /api/signout`) |
| **Delete everything** | `DELETE FROM users WHERE id = me` → `profiles`, `sessions`, `supabase_users` and every owned row cascade away → signed out (B8). The Supabase user is then removed too (needs `SUPABASE_SERVICE_ROLE_KEY`) |

## 2. Tables

Types below are SQLite types. "time" = ISO-8601 UTC text; "date" = `YYYY-MM-DD` text; "bool" = INTEGER 0/1; "json" = TEXT checked with `json_valid`.

### users (Santai's, in `server/db.ts`; do not change its columns)

| Column | Type | Notes |
| --- | --- | --- |
| id | INTEGER | PK, autoincrement |
| username | TEXT | Unique, case-insensitive (`COLLATE NOCASE`); 3–20 letters, numbers, `_` (checked in the API) |
| email | TEXT | Unique, case-insensitive; stored lowercase; never shown to friends |
| password_hash | TEXT | argon2id (`Bun.password.hash`); never returned by any route |
| age_confirmed_at / pdpa_consent_at | time | When the 18+ and PDPA boxes were ticked (both required) |
| created_at | time | |

### sessions (Santai's)

| Column | Type | Notes |
| --- | --- | --- |
| token_hash | TEXT | PK; SHA-256 of the cookie token |
| user_id | INTEGER | → users.id, `ON DELETE CASCADE` |
| expires_at | INTEGER | Milliseconds since epoch (Santai's choice) |
| created_at | time | |

### profiles (one per user)

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | PK **and** → users.id, `ON DELETE CASCADE` |
| is_demo | bool | ✓ | Default 0; 1 only for seeded demo accounts |
| demo_slot | TEXT | | `aina`, `jason`, `stage_aina`, `stage_jason`; unique |
| clock_offset_ms | INTEGER | ✓ | Default 0; only demo routes may change it (fast-forward) |
| last_demo_reset_on | date | | Lazy nightly reset of demo accounts |
| failed_signins / locked_until | INTEGER / time | | Sign-in rate limit (replaces `auth_credentials`) |
| timezone | TEXT | ✓ | Default `Asia/Kuala_Lumpur` |
| quiet_start / quiet_end | TEXT `HH:MM` | ✓ | Default `23:00` / `08:00` |
| rest_from / rest_to | time | | Current rest-mode block |
| rest_used_month | date | | First day of the month rest mode was last used (once a month) |
| shield_until | time | | Hard-time shield end (72 h) |
| safety_mode | bool | ✓ | Default 0 |
| growth_points | INTEGER | ✓ | Default 0; never decreases |
| unlocked_colours | json | ✓ | Default `[]`; colour unlocks belong to the user, not the pet |
| stress_checks_on / stress_checks_count | date / INTEGER | ✓ (count) | Day and number of stress checks shown (max 3 a day, incl. Not now) |
| daily_prompt_dismissed_on | date | | Day the "How are you today?" prompt was dismissed |
| memory_mode | TEXT | ✓ | `ask` (default), `manual`, `off` |
| music_on / sfx_on / reduced_motion | bool | ✓ | Defaults 1 / 1 / 0 |
| mode | TEXT | | P1: `together` / `me_time` |
| created_at / updated_at | time | ✓ | |

### pets (BOBO; one alive or fainted per user)

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| profile_id | INTEGER | ✓ | → profiles.id |
| name | TEXT | ✓ | Default "BOBO"; 1–20 chars |
| colour | TEXT | ✓ | Default `ginger`; or an unlocked hue |
| hp | INTEGER | ✓ | 0–100, starts 100 |
| revives_left | INTEGER | ✓ | 0–3, starts 3; never refills |
| status | TEXT | ✓ | `alive`, `fainted`, `dead` |
| window_anchor | time | ✓ | Start of the current 24 h HP window |
| fainted_at | time | | |
| revive_deadline | time | | `fainted_at + 24h`; cleared while rest mode pauses it |
| revive_remaining_ms | INTEGER | | Time left, saved when rest mode pauses the countdown |
| revive_tapped_at | time | | Star used; waiting for one care action |
| last_care_at | time | | |
| unlocked_items | json | ✓ | Default `[]` (picnic blanket, cozy bedroom) |
| born_at | time | ✓ | |
| died_at | time | | |
| cause | TEXT | | `hunger`, `exhaustion`, `loneliness` |

### hp_windows (one row per 24 h window)

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| pet_id | INTEGER | ✓ | → pets.id |
| window_start | time | ✓ | Unique per pet |
| meal_missing / sleep_missing / nothing_logged | bool | ✓ | What was missing |
| protected | TEXT | | `rest` or `shield` → this window costs 0 |
| hp_lost | INTEGER | ✓ | 0–40 (daily cap) |
| applied_at | time | | **Null = held during quiet hours**; set when the deduction is applied |

### logs (quick logs and care actions)

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| profile_id | INTEGER | ✓ | → profiles.id |
| type | TEXT | ✓ | `meal`, `water`, `exercise`, `sleep`, `rest`, `study_break` |
| value | TEXT | | Optional detail ("banana") |
| source | TEXT | ✓ | `manual`, `demo`, `import` |
| logged_at | time | ✓ | **The user's time** (HP rules use this). **The API** accepts it only if not in the future (2 min) and not older than 72 h (E4, G6) |
| client_id | TEXT | | UUID from the app's offline queue; makes a resent log a no-op |
| hp_given | INTEGER | ✓ | 0 when a limit stopped the HP reward |
| created_at | time | ✓ | Server time |

### body_signals (watch data)

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| profile_id | INTEGER | ✓ | → profiles.id |
| measured_at | time | ✓ | Every 15 min in demo data |
| stress | INTEGER | | 0–100 |
| hrv | INTEGER | | ms |
| sleep_block | bool | | Inside a sleep block (counts as a sleep log) |
| steps | INTEGER | | |
| workout | bool | | Counts as exercise |
| source | TEXT | ✓ | `demo`, `import` |

### moods (check-ins)

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| profile_id | INTEGER | ✓ | → profiles.id |
| mood | TEXT | ✓ | `happy`, `calm`, `tired`, `stressed`, `sad`, `angry` |
| intensity | INTEGER | ✓ | 1–5 (stress-check chips save 3) |
| note | TEXT | | ≤ 500 chars |
| tags | json | ✓ | Default `[]` |
| source | TEXT | ✓ | `user`, `ai` |
| logged_at | time | ✓ | |

### reminders

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| profile_id | INTEGER | ✓ | → profiles.id |
| type | TEXT | ✓ | `meal`, `water`, `rest`, `sleep_winddown`, `checkin`; unique per user |
| enabled | bool | ✓ | |
| times | json | ✓ | Local times, e.g. `["12:30","19:00"]` |
| snooze_until | time | | "Remind me later" |
| last_response | TEXT | | `done`, `not_yet`, `later`, `chat` |
| last_response_at | time | | When it was last answered ("not answered today") |
| last_fired_at | time | | |

### quests

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| profile_id | INTEGER | ✓ | → profiles.id |
| local_date | date | ✓ | The user's day |
| type | TEXT | ✓ | `eat_meal`, `drink_water`, `take_rest`, … |
| status | TEXT | ✓ | `open`, `done`, `skipped` |
| reward_given | bool | ✓ | Unique (profile_id, local_date, type) |

### reward_events (stops double rewards)

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| profile_id | INTEGER | ✓ | → profiles.id |
| kind | TEXT | ✓ | `growth`, `hp`, `room_item`, `colour` (`accessory` removed 4 Dec 2026; older databases keep it in the CHECK, unused) |
| ref_id | TEXT | ✓ | What earned it (quest id, log id, level number) |
| amount | INTEGER | | |
| created_at | time | ✓ | Unique (profile_id, kind, ref_id) |

### messages (chat)

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| profile_id | INTEGER | ✓ | → profiles.id |
| sender | TEXT | ✓ | `user`, `bobo` |
| text | TEXT | ✓ | ≤ 1,000 chars |
| kind | TEXT | | For BOBO: `ai`, `backup`, `safety`, `safety_fallback`, `decline`, `safe_reply` |
| emote | TEXT | | `sad`, `crying`, `angry`, `anxious`, `happy`, `calm`, `celebrate`, `none` |
| safety_input / safety_output | TEXT | | Guard results, e.g. `Safe`, `Unsafe:Suicide & Self-Harm`, `timeout` |
| created_at | time | ✓ | |

### memories

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| profile_id | INTEGER | ✓ | → profiles.id |
| title | TEXT | ✓ | |
| text | TEXT | ✓ | |
| mood | TEXT | | Same list as moods |
| mood_source | TEXT | | `user`, `ai` (shown differently) |
| memory_date | date | ✓ | |
| source_message_id | INTEGER | | → messages.id, `ON DELETE SET NULL` |
| created_at / updated_at | time | ✓ | Deleting a memory **hard-deletes** the row |

### memorials (tombs)

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| profile_id | INTEGER | ✓ | → profiles.id |
| pet_id | INTEGER | ✓ | → pets.id; unique |
| name / colour | TEXT | ✓ | Copied from the pet |
| born_at / died_at | time | ✓ | |
| cause | TEXT | ✓ | `hunger`, `exhaustion`, `loneliness`; owner only, **never shown to friends or on cards** |
| best_memory | TEXT | | |
| items | json | ✓ | Unlocked items |
| revives_used | INTEGER | ✓ | |

### flowers

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| memorial_id | INTEGER | ✓ | → memorials.id |
| from_profile_id | INTEGER | ✓ | → profiles.id (the sender) |
| sent_on | date | ✓ | Sender's local date; unique (memorial_id, from_profile_id, sent_on) |

### friendships (one row per pair)

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| requester_id | INTEGER | ✓ | → profiles.id |
| addressee_id | INTEGER | ✓ | → profiles.id |
| status | TEXT | ✓ | `pending`, `accepted` |
| can_see_vibe / faint_alert | bool | | P1 per-friend settings |
| created_at / accepted_at | time | | Unique pair in either order; max 8 accepted (checked in the API) |

### nudges

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| from_profile_id | INTEGER | ✓ | → profiles.id |
| to_profile_id | INTEGER | ✓ | → profiles.id |
| type | TEXT | ✓ | `hug`, `talk`, `hard_day` (P1: `cheer`) |
| hp_given | INTEGER | ✓ | 10 or 0 (max 3 hug rewards a day) |
| read_at | time | | |
| created_at | time | ✓ | |

### replays

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| profile_id | INTEGER | ✓ | → profiles.id |
| week_start | date | ✓ | Unique per user |
| hidden_stats | json | ✓ | Default: stress, HRV, HP, chat, notes hidden |

### ai_budget (one row)

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | Always 1 |
| est_spend_usd | REAL | ✓ | Running estimate |
| awake_until_chat / awake_until_guard | time | | For the idle-tail estimate |
| enabled | bool | ✓ | Kill switch |
| auto_killed_at | time | | Set at US$18 |
| calls_today / day | INTEGER / date | ✓ | Daily cap |

### ai_calls (timings only, never text)

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| id | INTEGER | ✓ | |
| endpoint | TEXT | ✓ | `chat`, `guard_in`, `guard_out`, `warmup` |
| ms | INTEGER | ✓ | |
| ok | bool | ✓ | |
| est_cost_usd | REAL | ✓ | |
| created_at | time | ✓ | No profile_id, no text (PDPA) |

### team_admins

| Column | Type | Req. | Notes |
| --- | --- | --- | --- |
| profile_id | INTEGER | ✓ | → profiles.id; may only see and reset `ai_budget` (B6) |

**Not stored:** the onboarding tutorial (browser only), passwords in plain text, AI message text in logs.

## 3. Relationships

```
users 1 ── 1 profiles (same id)                    users 1 ── * sessions
profiles 1 ── * pets ── * hp_windows               pets 1 ── 0..1 memorials ── * flowers
profiles 1 ── * logs · body_signals · moods · reminders · quests · reward_events
profiles 1 ── * messages ── 0..1 memories (source_message_id)
profiles 1 ── * memories · replays
profiles * ── * profiles   through friendships (requester_id, addressee_id)
profiles 1 ── * nudges sent (from_profile_id) · 1 ── * nudges received (to_profile_id)
profiles 1 ── * flowers sent (from_profile_id)
ai_budget, ai_calls: global (no owner) · team_admins → profiles
```

- One profile has many pets over time, but **at most one** with status `alive` or `fainted`.
- A pet that dies gets **one** memorial; flowers belong to the memorial.
- Delete everything = `DELETE FROM users WHERE id = me` → sessions, profile and all of the above cascade (including friendships on both sides, nudges and flowers sent or received).

## 4. Who can see / change what (enforced in the API, G3)

SQLite has no row-level security, roles or column grants. The rules below are enforced by the server, and they hold because **the browser never talks to the database**: every read and write goes through `/api/*`.

| Table | Who can see | Who can change |
| --- | --- | --- |
| users | Own username and email (`/api/me`). Others: username only, through friend cards and exact-match search | Santai's sign-up; delete through Delete everything |
| profiles | Own row | Own **settings only** through the `PATCH /api/settings` allow-list (timezone, quiet hours, memory mode, music, sound, reduced motion, mode). Never `is_demo`, `clock_offset_ms`, `growth_points`, `shield_until`, `safety_mode`, `stress_checks_*`, `daily_prompt_dismissed_on`, `unlocked_*`, `failed_signins`: server only |
| sessions | Server only | Server only |
| pets | Own | Server only (HP engine, revive, name/colour via API) |
| hp_windows | Own (read) | Server only |
| logs, moods, body_signals | Own | Own (insert through the API); demo data by seed |
| reminders, quests, replays | Own | Own (through the API) |
| reward_events | Own (read) | Server only |
| messages | Own | Own (send); BOBO's rows by server; delete own |
| memories | Own | Own (create only after Save, edit, hard delete) |
| memorials | Own. Friends: tomb **without the cause, always** | Server creates |
| flowers | Owner of the memorial + sender | Accepted friends and the owner (insert, once a day) |
| friendships | The two people in it | Requester creates; addressee accepts; either removes |
| nudges | Sender and receiver | Sender (only to accepted friends); receiver marks read |
| ai_budget | Team admins (read) | Server; team admins can reset |
| ai_calls | Team admins (read) | Server only |
| team_admins | Server only | Seed only |

**How the API enforces it (replaces RLS and grants):**

1. **One data module.** All SQL lives in `server/` (one file per area). No route builds SQL from request text; always `?` parameters.
2. **The profile id always comes from the session** (`getSessionUser(req).id`), never from the request body or URL. Routes that take another row's id (a memory, a message, a friendship) add `AND profile_id = ?` (or the friendship check) to the same query, so a guessed id returns nothing.
3. **Settings allow-list.** `PATCH /api/settings` copies only the allowed keys; any other key is ignored.
4. **Friends see only `friend_cards_full`** (§6): username, pet name, colour, status, vibe, last check-in. Never HP, notes, stress, chats or cause of death.
5. **Memorials for friends** use a query that lists every column **except `cause`**, always.
6. **Team admin check:** `SELECT 1 FROM team_admins WHERE profile_id = ?` before any budget route. Admins still can't read anyone's chats, moods, memories, logs or body data (B6, PDPA).
7. **Demo-only routes** check `profiles.is_demo = 1` on the server.
8. API tests in Phase 1 cover these rules (they replace the 18 database permission checks of v1; see TRD §14).

## 5. Indexes and unique rules

| Rule | Index |
| --- | --- |
| Usernames and emails unique (any case) | Santai's `users`: `UNIQUE COLLATE NOCASE` |
| One alive / fainted pet per user | partial unique `pets (profile_id) WHERE status IN ('alive','fainted')` |
| One HP row per window | `UNIQUE (pet_id, window_start)` |
| Held quiet-hours deductions found fast | partial index `hp_windows (pet_id) WHERE applied_at IS NULL` |
| Resent offline log ignored | partial unique `logs (profile_id, client_id) WHERE client_id IS NOT NULL` |
| HP rules scan logs by time | `logs (profile_id, logged_at)`, `moods (profile_id, logged_at)`, `body_signals (profile_id, measured_at)` |
| No double rewards | `UNIQUE (profile_id, kind, ref_id)` on reward_events |
| 3 quests a day, no duplicates | `UNIQUE (profile_id, local_date, type)` on quests |
| One flower per person per tomb per day | `UNIQUE (memorial_id, from_profile_id, sent_on)` |
| One friendship per pair | unique `friendships (min(requester_id, addressee_id), max(requester_id, addressee_id))` |
| Friend polling every 2 s | `nudges (to_profile_id, created_at)` |
| Fast cascades on Delete everything | indexes on every `profile_id`, `friendships (requester_id)`, `friendships (addressee_id)`, `memories (source_message_id)`, `flowers (from_profile_id)`, `nudges (from_profile_id)` |
| No future-dated logs (E4) | **API check** (G6): SQLite does not allow "now" in `CHECK` |
| Chat history | `messages (profile_id, created_at)` |
| One reminder per type | `UNIQUE (profile_id, type)` on reminders |
| One replay per week | `UNIQUE (profile_id, week_start)` |

## 6. Schema SQL (Phase 1: save as `server/schema.sql`, run from `server/db.ts` after Santai's tables)

Santai's `users` and `sessions` tables already exist in `server/db.ts`; this SQL adds everything else. Every statement uses `IF NOT EXISTS`, so it is safe to run on every start.

```sql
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
  kind TEXT NOT NULL CHECK (kind IN ('growth','hp','room_item','colour')),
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
```

**API query for the friends list:** `SELECT friend_id, username, pet_name, colour, pet_status, vibe, last_check_in FROM friend_cards_full WHERE viewer_id = ?` with the session user's id. Never `SELECT *` from users, pets or moods for a friend.

**Transaction rules (E2, E3), required in the server code**

1. **HP changes run in one `BEGIN IMMEDIATE` transaction** (`db.transaction(fn).immediate(...)` in bun:sqlite). `settle()`, revive, the care action that wakes BOBO, death and "Welcome a new BOBO" each take the write lock **before** reading the pet, so two requests at the same moment (phone + watch view) run one after the other and a day's HP is never taken twice. Never read the pet, `await` something (AI, network), then write: finish the transaction first.
2. **New BOBO after a death:** in the same transaction, set the old pet to `dead` (and insert its memorial) **before** inserting the new pet; otherwise the "one living pet" rule rejects the insert.
3. **Rewards are given only once:** `INSERT INTO reward_events … ON CONFLICT DO NOTHING RETURNING id`, and add growth / HP / items **only if a row came back**, in the same transaction. Same pattern for flowers and the 3-a-day hug reward.
4. **AI budget updates are atomic:** one `BEGIN IMMEDIATE` transaction that reads `ai_budget`, checks the kill switch and runs one `UPDATE … SET est_spend_usd = est_spend_usd + ?`. The AI call itself happens **outside** the transaction.
5. **Demo reset runs in one transaction** (delete the demo users' owned rows, reload the seed), so a judge never sees half-deleted data.
6. **Sign-up creates `users` + `profiles` in one transaction** (Phase 1), so there is never a user without a profile.

**Local test results**

> The test runs this SQL (plus Santai's `users` / `sessions` exactly as in `server/db.ts`) on SQLite through Node's built-in `node:sqlite`, in memory and in a temp file for the lock test. Bun embeds the same SQLite engine, but its bundled version may differ slightly: this is a **local validation step, not proof**. Re-run it with Bun on the real code in Phase 1.

Re-run with `node db/schema_test.mjs "docs/BOBO Backend Schema v1.1.md"` (Node 22.5+; no packages needed). The Postgres test is kept as `db/schema_test_pg.mjs` for reference.

**Result (Node 24.16, SQLite 3.53, 30 Nov 2026): 41 / 41 pass** on the first run.

| Area | What was tested | Result |
| --- | --- | --- |
| Set-up | Santai's tables + this SQL run, and run again (safe on every start); `foreign_keys` is on; no `auth_credentials` table | Pass (3) |
| Sign-up | `users` + `profiles` in one transaction; profile defaults (timezone, quiet hours, settings, JSON, ISO time); a profile needs a real user; username unique in any case; demo slot used once | Pass (6) |
| Rules | 0/1 booleans; valid JSON; stress checks ≤ 3; growth points ≥ 0; one living pet; HP 0–100; revives 0–3; pet name 1–20; daily HP loss ≤ 40; one HP row per window; log type list; mood list; note ≤ 500; one friendship per pair (either order); no self-friendship; emote list; AI budget single row, seeded once | Pass (18) |
| E3 | Reward inserted twice gives a row once; resent offline log ignored; one flower per person per tomb per day | Pass (3) |
| B7 | Friend view shows the friend both ways, has no HP / note / cause / email columns; a stranger sees nothing; no `cause_shared` column | Pass (4) |
| Rules 2 & memories | New BOBO after death works when the old pet is marked dead first; deleting a message keeps the memory | Pass (2) |
| Fixes 29 Nov | Tracking columns exist (incl. sign-in limit); `reminders.last_response_at` exists | Pass (2) |
| B8 | Delete the user → 0 rows left in every table (incl. sessions, admins, friendships, nudges, flowers, HP windows); other users untouched | Pass (2) |
| E2 | With two connections to one file, a second `BEGIN IMMEDIATE` is blocked until the first commits | Pass (1) |

The v1 checks for the `app_user` role (18) no longer apply: those rules are now API rules (§4) and get API tests in Phase 1. The E4 future-log check moved to the API (G6).

**Not covered by the local test:** API-level permission rules (G3; Phase 1 API tests), HP and reward logic in the server code, and performance.

**Phase 1 checks for this schema**

- Load `server/schema.sql` from `server/db.ts` after Santai's tables; run the app once and confirm every table exists.
- Demo seed must pass every rule: emails like `aina@demo.invalid`, both consent timestamps set, `profiles.is_demo = 1`.
- Before demo day, run ECC's **database-reviewer** and **security-reviewer** agents on the final SQL and the API.

**Notes for the backend dev**

- Server-only columns (`is_demo`, `clock_offset_ms`, `growth_points`, `hp`, `revives_left`, `stress_checks_*`, `unlocked_*`, `failed_signins`) are never written from user input.
- Username search is an API route returning only username + pet look for an exact (case-insensitive) match.
- The 8-friend limit, the 3-hour HP limits, "max 3 hug rewards a day" and the future / 72 h log window are checked in the API (TRD §5), backed by the unique rules above.
- Booleans come back from SQLite as 0/1; convert to `true`/`false` in the API response.

## Addendum, 3 Dec 2026: UI/UX sync (migration v1)

`server/schema.sql` stays a copy of this document. The UI/UX changes (PRD C23–C53) are applied once on top by `server/migrate.ts`, guarded by `PRAGMA user_version = 1`, in one transaction:

| Change | Why |
| --- | --- |
| `profiles` + `quiet_days`, `quiet_hugs_through`, `follow_focus`, `memory_everything`, `watch_pack`, `friend_code` (unique), `display_name`, `avatar_letter`, `devices` (JSON), `featured_memorial_id` | Settings S14a–g, Profile S30, Devices S28, memorial garden |
| `moods` + `share_weather` | "Share as mood weather" toggle (C36); `friend_cards_full` recreated to read only shared check-ins |
| `logs` rebuilt: type adds `other` | Quick log "Something else" (C35) |
| `reminders` rebuilt: type adds `walk` | Short walk (C33) |
| `flowers` rebuilt: per-day unique key removed, `slot` added | Up to 8 lasting flowers per person per day across tombs (C45) |
| New `custom_reminders` | "Add a reminder" (C33) |
| New `detected_activities` | Watch activity detection, confirm / dismiss (C52 #1) |

"Everything you share" is stored as `memory_mode = 'ask'` + `memory_everything = 1`, because the v1.1 `CHECK` on `memory_mode` can't take a new value without rebuilding `profiles`. Every new table has `profile_id … ON DELETE CASCADE`, so Delete account removes it; demo reset clears it too.

## Addendum, 4 Dec 2026: accessories removed (migration v2)

Accessories (PRD C51) are removed. The SQL above no longer has `profiles.unlocked_accessories` or `accessory` in `reward_events.kind`, and migration v1 no longer adds `profiles.accessory`. `server/migrate.ts` v2 (`PRAGMA user_version = 2`, same transaction) drops `profiles.accessory` and `profiles.unlocked_accessories` from a database made before 4 Dec, only if they exist (fixed column names, never from input). Rows are kept. `reward_events.kind` keeps `accessory` in its CHECK on those older databases, because SQLite can't change a CHECK; nothing writes that value.

## Addendum, 4 Dec 2026: watch clock settings (migration v4)

The canvas Watch 7 board (flip clock) has a settings card: 12h / 24h and the bedtime ("night") look. They are saved on the account, so the choice stays across devices. `server/migrate.ts` v4 (`PRAGMA user_version = 4`, same transaction as v1–v3) adds:

| Change | Why |
| --- | --- |
| `profiles` + `watch_clock_24h INTEGER NOT NULL DEFAULT 1 CHECK (watch_clock_24h IN (0,1))` | Watch 7: 24h clock (on) or 12h |
| `profiles` + `watch_night_look INTEGER NOT NULL DEFAULT 1 CHECK (watch_night_look IN (0,1))` | Watch 7: the dark bedtime look during the user's own quiet hours |

Both are owner-only settings: read in `GET /api/me` and `GET /api/watch` (`clock: { h24, night_look }`), written only through `PATCH /api/settings` (booleans, allow-list). Demo reset sets both back to 1. Nothing else reads them; friends never see them.

## Addendum, 5 Dec 2026: one-time reminders (migration v6)

Your own reminders become one-time (PRD E11): added on Home with a date and time, due once, then kept as history. `server/migrate.ts` v6 (`PRAGMA user_version = 6`, same transaction as v1–v5) changes `custom_reminders`:

| Change | Why |
| --- | --- |
| + `remind_at TEXT` (UTC ISO) | When it's due: the user's local date + time, converted with the profile's time zone |
| + `closed_at TEXT` | When it was answered with Done / Not yet (null while waiting) |
| + `outcome TEXT CHECK (outcome IN ('done','not_yet'))` | Shown in Past reminders; an unanswered one past its day reads as "passed" (worked out, not stored) |
| + index `custom_reminders_at (profile_id, closed_at, remind_at)` | Listing upcoming and history per user |

Existing rows (daily `time` only) get `remind_at` = their next occurrence in the user's own clock, and their old response and snooze are cleared. `time` stays (the local time shown on the card). Owner-only: every read and write goes through `/api/reminders` with `profile_id` from the session; delete is `WHERE id = ? AND profile_id = ?`. Friends never see these rows. The watch-sync fingerprint (`rev`) includes the count, newest id, newest `closed_at` and newest `snooze_until`, so an answer on one device shows on the other.

## Addendum, 7 Dec 2026: Supabase sign-in (migration v9)

Team decision (7 Dec): **Supabase Auth checks emails and passwords; every BOBO table stays in SQLite.** The app keeps its own `bobo_session` cookie and `sessions` table, so every access rule in §4 is unchanged. Only the server talks to Supabase (keys in `.env`, never in the browser). Supabase's own tokens are read for the user id and then dropped: they are never stored, logged or sent to the browser.

`server/migrate.ts` v9 (`PRAGMA user_version = 9`, same transaction as v1–v8; v8 is the per-friend settings table) adds one table. It is a separate table, so Santai's `users` columns stay as they are:

| supabase_users column | Type | Notes |
| --- | --- | --- |
| user_id | INTEGER | PK, → users.id, `ON DELETE CASCADE` |
| supabase_id | TEXT | Unique; the Supabase Auth user id (UUID) |
| created_at | time | |

| Rule | What happens |
| --- | --- |
| Sign-up | The app's checks run first (username, email, password length, 18+, PDPA, demo names, rate limit). Then Supabase creates the auth user, then `users` + `profiles` + `supabase_users` are written in **one transaction**. If that write fails, the new Supabase user is removed |
| `users.password_hash` | For a Supabase account it holds the marker `!supabase` (the column is NOT NULL). It is never a usable hash, and the password is never stored in SQLite |
| Sign-in | Username → email (server only) → Supabase password check → the returned id must equal `supabase_users.supabase_id` → normal `bobo_session`. Same limit of 5 tries / 10 min. Supabase unreachable → 503, not counted as a wrong try |
| Old accounts, demo | No `supabase_users` row → the local argon2id check, as before. Demo Login never calls Supabase |
| Who can read it | Server only. No route returns `supabase_id` |
| Delete everything | The link row cascades with the user; the Supabase user is removed with the service key (best effort; if it fails, only a code is logged) |
| Supabase off | Without `SUPABASE_URL` + `SUPABASE_ANON_KEY` (tests, offline dev), new accounts use the local argon2id sign-in |
| Password reset / change | No new table. Reset ends every row in `sessions` for that user; change ends all but the current one. Old local accounts change their argon2id `password_hash` |
| Google sign-in | No new table: a Google user is a normal `users` + `profiles` + `supabase_users` row (username, 18+, PDPA asked on `/google-finish`). The 15-minute pending sign-up is kept in server memory, never in the database. An email already owned by an account with no link is never linked by email |
