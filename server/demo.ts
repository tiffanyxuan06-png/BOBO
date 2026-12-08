// Demo week, lazy nightly reset and Demo Controls (prompt 2-D; TRD §7, PRD F01 / F15).
//
// - resetDemo(): deletes every row a demo account owns and reloads seed/demo.json with the week moved to end
//   now, in ONE write transaction (if anything fails, nothing is deleted).
// - ensureDemoFresh(): the lazy nightly reset. On any request from a demo account, if its last reset was
//   before today in REAL Malaysian time, reset it. Real time on purpose: fast-forward moves only BOBO's clock
//   (clock_offset_ms), so it must never trigger a reset that would undo the faint the presenter just showed.
// - demoStress(), demoFastForward(): Demo Controls. The route guard (requireDemo) has already checked
//   is_demo on the server; these act on the caller's own profile only.
// - loadDemoWeek(): "Load demo week" for a real account's empty state: the labelled WATCH week only
//   (body_signals, source 'demo'), never logs, moods or memories in a real person's journal (PRD F01).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { db, writeTx } from "./db";
import { iso, localDate, localToUtc, quietHoursOverAt, type QuietProfile } from "./clock";
import { COLOURS, LEVELS } from "./care";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const BLOCK = 15 * MINUTE;
const RESET_TZ = "Asia/Kuala_Lumpur"; // "first request after midnight MYT" (TRD §7)

type Day = { day: number; stress: (number | null)[]; steps: (number | null)[]; sleep: number[]; hrv: number; hrv_at: string; workouts: [string, string][] };
type Account = {
  growth_points: number;
  pet: { name: string; colour: string };
  past_pet: { name: string; colour: string; born_days_ago: number; died_days_ago: number; cause: string; best_memory: string; items: string[]; revives_used: number };
  days: Day[];
  logs: { day: number; time: string; type: string; value: string | null }[];
  moods: { day: number; time: string; mood: string; intensity: number; note: string | null; tags: string[] }[];
  memories: { day: number; title: string; text: string; mood: string }[];
};
export type Seed = { timezone: string; partners: Record<string, string>; accounts: Record<string, Account> };

let cached: Seed | null = null;
export function loadSeed(): Seed {
  cached ??= JSON.parse(readFileSync(join(import.meta.dir, "..", "seed", "demo.json"), "utf8")) as Seed;
  return cached;
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Local calendar date `d` days from the local date of `t` (d ≤ 0). */
function dayFrom(t: number, d: number, timeZone: string): string {
  const today = localDate(t, timeZone);
  const [y, m, day] = today.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day + d)).toISOString().slice(0, 10);
}

// ---------- inserting the week ----------

const insertSignal = () =>
  db.query(
    `INSERT INTO body_signals (profile_id, measured_at, stress, hrv, sleep_block, steps, workout, source)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'demo')`,
  );

// The demo watch holds 3 months (QA 7 Dec), so Body and the week / month reports have history. The last 7 days are
// the seed week exactly; older days repeat it by weekday with a small fixed wobble, so every reset gives the same data.
export const WATCH_HISTORY_DAYS = 90;
const wobble = (d: number, b: number) => ((Math.imul(d * 131 + b, 2654435761) >>> 0) % 1000) / 1000; // 0–1, deterministic

/** The demo watch (stress / steps / sleep every 15 min, HRV, workouts): 90 days ending at `t`; nothing in the future. */
function insertWatchWeek(profileId: number, account: Account, t: number, timeZone: string): number {
  const stmt = insertSignal();
  const byDay = new Map(account.days.map((x) => [x.day, x]));
  let rows = 0;
  for (let d = -(WATCH_HISTORY_DAYS - 1); d <= 0; d++) {
    const seedDay = byDay.get(-(-d % 7));
    if (!seedDay) continue;
    const old = d < -6;
    // Nights differ too: wake up to 1 h earlier or 30 min later than the seed weekday (−4…+2 blocks of 15 min).
    const bed = seedDay.sleep.indexOf(1);
    const wake = bed < 0 ? -1 : seedDay.sleep.indexOf(0, bed);
    const shift = wake < 0 ? 0 : Math.floor(wobble(Math.imul(d, d), 998) * 7) - 4; // d² so the same weekday differs week to week
    const sleep = seedDay.sleep.map((v, b) => (b >= wake && b < wake + shift ? 1 : b >= wake + shift && b < wake ? 0 : v));
    const day = old
      ? {
          ...seedDay,
          sleep,
          stress: seedDay.stress.map((v, b) => (v == null ? v : Math.max(0, Math.min(100, Math.round(v + (wobble(d, b) - 0.5) * 16))))),
          steps: seedDay.steps.map((v, b) => (v == null ? v : sleep[b] ? 0 : Math.round(v * (0.8 + wobble(d, b + 96) * 0.4)))),
          hrv: Math.round(seedDay.hrv * (0.9 + wobble(d, 999) * 0.2)),
        }
      : seedDay;
    const date = dayFrom(t, d, timeZone);
    const hrvBlock = Math.floor(toMinutes(day.hrv_at) / 15);
    const workoutBlocks = new Set<number>();
    for (const [from, to] of day.workouts) {
      for (let b = Math.floor(toMinutes(from) / 15); b < Math.ceil(toMinutes(to) / 15); b++) workoutBlocks.add(b);
    }
    for (let b = 0; b < 96; b++) {
      const stress = day.stress[b];
      const steps = day.steps[b];
      if (stress == null && steps == null) continue; // a gap: no reading, never a 0 (PRD F01)
      const at = localToUtc(date, b * 15, timeZone);
      if (at > t) continue;
      stmt.run(profileId, iso(at), stress, b === hrvBlock ? day.hrv : null, day.sleep[b] ? 1 : 0, steps, workoutBlocks.has(b) ? 1 : 0);
      rows++;
    }
  }
  return rows;
}

const OWNED_TABLES = ["logs", "body_signals", "moods", "reminders", "custom_reminders", "detected_activities", "quests", "reward_events", "messages", "memories", "replays", "watch_days"] as const;

/** Delete every row the account owns. Table names come from the fixed list above, never from a request. */
function deleteOwned(profileId: number): void {
  for (const table of OWNED_TABLES) db.query(`DELETE FROM ${table} WHERE profile_id = ?`).run(profileId);
  db.query("DELETE FROM flowers WHERE from_profile_id = ?").run(profileId);
  db.query("DELETE FROM nudges WHERE from_profile_id = ?1 OR to_profile_id = ?1").run(profileId);
  // Friend chat (review, 4 Dec): judges share the demo accounts, so one judge's chat never reaches the next.
  db.query("DELETE FROM friend_messages WHERE from_id = ?1 OR to_id = ?1").run(profileId);
  db.query("DELETE FROM friendships WHERE requester_id = ?1 OR addressee_id = ?1").run(profileId);
  db.query("DELETE FROM pets WHERE profile_id = ?").run(profileId); // cascades hp_windows, memorials, their flowers
}

/** Profile back to the demo start: growth 70 and the colours it reached, default settings, real clock. */
function resetProfile(profileId: number, account: Account, tz: string, t: number): void {
  const reached = LEVELS.filter((needed) => account.growth_points >= needed).length;
  db.query(
    `UPDATE profiles SET clock_offset_ms = 0, last_demo_reset_on = ?, timezone = ?, quiet_start = '23:00', quiet_end = '08:00',
       rest_from = NULL, rest_to = NULL, rest_used_month = NULL, shield_until = NULL, safety_mode = 0,
       growth_points = ?, unlocked_colours = ?, stress_checks_on = NULL, stress_checks_count = 0,
       daily_prompt_dismissed_on = NULL, memory_mode = 'ask', music_on = 1, sfx_on = 1, reduced_motion = 0, haptics_on = 1, petals_on = 1, watch_clock_24h = 1, watch_night_look = 1, mode = NULL,
       quiet_days = '[0,1,2,3,4,5,6]', quiet_hugs_through = 1, follow_focus = 0, memory_everything = 0,
       watch_pack = 'everyday', display_name = NULL, avatar_letter = NULL, featured_memorial_id = NULL,
       devices = '{"connected":true,"sleep":true,"heart":true,"steps":true,"workouts":true}',
       updated_at = ?
     WHERE id = ?`,
  ).run(localDate(Date.now(), RESET_TZ), tz, account.growth_points, JSON.stringify(COLOURS.slice(0, reached)), iso(t), profileId);
  // The levels already reached are recorded, so growing past them never unlocks the same colour twice (care.ts).
  for (let i = 0; i < reached; i++) {
    db.query("INSERT INTO reward_events (profile_id, kind, ref_id, amount, created_at) VALUES (?, 'colour', ?, 0, ?)").run(profileId, `level:${i + 1}`, iso(t));
  }
}

/**
 * The past pet and its tomb, then today's BOBO at 100 HP. Its HP windows start now, so the week of history
 * never costs HP; the old pet is dead before the new one is inserted (transaction rule 2).
 */
function insertPets(profileId: number, account: Account, t: number): void {
  const past = account.past_pet;
  const born = iso(t - past.born_days_ago * DAY);
  const died = iso(t - past.died_days_ago * DAY);
  const pastId = (db.query(
    `INSERT INTO pets (profile_id, name, colour, hp, revives_left, status, window_anchor, born_at, died_at, cause, unlocked_items)
     VALUES (?, ?, ?, 0, ?, 'dead', ?, ?, ?, ?, ?) RETURNING id`,
  ).get(profileId, past.name, past.colour, 3 - past.revives_used, born, born, died, past.cause, JSON.stringify(past.items)) as { id: number }).id;
  db.query(
    `INSERT INTO memorials (profile_id, pet_id, name, colour, born_at, died_at, cause, best_memory, items, revives_used)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(profileId, pastId, past.name, past.colour, born, died, past.cause, past.best_memory, JSON.stringify(past.items), past.revives_used);
  db.query(
    `INSERT INTO pets (profile_id, name, colour, hp, revives_left, status, window_anchor, born_at)
     VALUES (?, ?, ?, 100, 3, 'alive', ?, ?)`,
  ).run(profileId, account.pet.name, account.pet.colour, iso(t), iso(t - 8 * DAY));
}

/**
 * The seed week's logs or moods, then the same weekday's entries repeated back to WATCH_HISTORY_DAYS (team
 * request 8 Dec), so the Body month and reports have history like the watch. Older copies move up to ±30 min,
 * about 1 in 6 is skipped, and moods lose their note (no repeated text). Deterministic: every reset is the same.
 */
function journalHistory<E extends { day: number; time: string }>(entries: E[], salt: number): { e: E; day: number; minutes: number; old: boolean }[] {
  const out = entries.map((e) => ({ e, day: e.day, minutes: toMinutes(e.time), old: false }));
  for (let d = -7; d > -WATCH_HISTORY_DAYS; d--) {
    entries.forEach((e, i) => {
      if (e.day !== -(-d % 7) || wobble(d, salt + i * 2) < 0.17) return;
      const minutes = Math.max(0, Math.min(1439, toMinutes(e.time) + Math.round((wobble(d, salt + i * 2 + 1) - 0.5) * 60)));
      out.push({ e, day: d, minutes, old: true });
    });
  }
  return out;
}

/** Logs and moods for 90 days, memories of the week (only those already in the past). */
function insertJournal(profileId: number, account: Account, t: number, tz: string): void {
  const logStmt = db.query("INSERT INTO logs (profile_id, type, value, source, logged_at) VALUES (?, ?, ?, 'demo', ?)");
  for (const { e: l, day, minutes } of journalHistory(account.logs, 3000)) {
    const at = localToUtc(dayFrom(t, day, tz), minutes, tz);
    if (at <= t) logStmt.run(profileId, l.type, l.value, iso(at));
  }
  const moodStmt = db.query("INSERT INTO moods (profile_id, mood, intensity, note, tags, source, logged_at) VALUES (?, ?, ?, ?, ?, 'user', ?)");
  for (const { e: m, day, minutes, old } of journalHistory(account.moods, 5000)) {
    const at = localToUtc(dayFrom(t, day, tz), minutes, tz);
    if (at <= t) moodStmt.run(profileId, m.mood, m.intensity, old ? null : m.note, JSON.stringify(m.tags), iso(at));
  }
  const memStmt = db.query("INSERT INTO memories (profile_id, title, text, mood, mood_source, memory_date, created_at, updated_at) VALUES (?, ?, ?, ?, 'user', ?, ?, ?)");
  for (const m of account.memories) memStmt.run(profileId, m.title, m.text, m.mood, dayFrom(t, m.day, tz), iso(t), iso(t));
}

/** Aina ↔ Jason (and the stage pair) are friends. The partner may not be seeded yet; then its own reset adds it. */
function ensurePartner(profileId: number, partnerSlot: string | undefined, t: number): void {
  const partner = db.query<{ id: number }, [string]>("SELECT id FROM profiles WHERE demo_slot = ? AND is_demo = 1").get(partnerSlot ?? "");
  if (!partner) return;
  db.query(
    `INSERT OR IGNORE INTO friendships (requester_id, addressee_id, status, can_see_vibe, faint_alert, created_at, accepted_at)
     VALUES (?, ?, 'accepted', 1, 1, ?, ?)`,
  ).run(Math.min(profileId, partner.id), Math.max(profileId, partner.id), iso(t), iso(t));
}

/** Demo friends (QA 7 Dec): every demo friend account (email cast_*@demo.invalid, no slot) joins this Care Circle, so Aina and Jason have 8. */
export function linkCast(profileId: number, t: number): void {
  const cast = db.query<{ id: number }, []>("SELECT p.id FROM profiles p JOIN users u ON u.id = p.id WHERE p.is_demo = 1 AND p.demo_slot IS NULL AND u.email GLOB 'cast_*@demo.invalid' ORDER BY p.id").all();
  const link = db.query(
    `INSERT OR IGNORE INTO friendships (requester_id, addressee_id, status, can_see_vibe, faint_alert, created_at, accepted_at)
     VALUES (?, ?, 'accepted', 1, 1, ?, ?)`,
  );
  for (const { id } of cast) if (id !== profileId) link.run(Math.min(profileId, id), Math.max(profileId, id), iso(t), iso(t));
}

/** Inside ONE transaction: delete everything the demo account owns, then load its seed ending at `t`. */
function resetIn(profileId: number, slot: string, seed: Seed, t: number): void {
  const account = seed.accounts[slot.replace(/^stage_/, "")];
  if (!account) throw new Error(`demo seed has no account for "${slot}"`);
  deleteOwned(profileId);
  resetProfile(profileId, account, seed.timezone, t);
  insertPets(profileId, account, t);
  insertWatchWeek(profileId, account, t, seed.timezone);
  insertJournal(profileId, account, t, seed.timezone);
  ensurePartner(profileId, seed.partners[slot], t);
  linkCast(profileId, t);
}

const demoSlotOf = (profileId: number) =>
  db.query<{ demo_slot: string | null; last_demo_reset_on: string | null }, [number]>(
    "SELECT demo_slot, last_demo_reset_on FROM profiles WHERE id = ? AND is_demo = 1",
  ).get(profileId);

/** Reset one demo account now (also POST /api/demo/reset). Throws, changing nothing, if anything fails. */
export function resetDemo(profileId: number, seed: Seed = loadSeed()): void {
  writeTx(() => {
    const row = demoSlotOf(profileId);
    if (!row?.demo_slot) throw new Error("not a demo account");
    resetIn(profileId, row.demo_slot, seed, Date.now());
  });
}

/** Lazy nightly reset: true if this request reset the account (first request after real MYT midnight). */
export function ensureDemoFresh(profileId: number): boolean {
  const today = localDate(Date.now(), RESET_TZ);
  const quick = demoSlotOf(profileId);
  if (!quick?.demo_slot || quick.last_demo_reset_on === today) return false; // real accounts stop here
  return writeTx(() => {
    const row = demoSlotOf(profileId); // re-check under the write lock: two tabs at midnight reset once
    if (!row?.demo_slot || row.last_demo_reset_on === today) return false;
    resetIn(profileId, row.demo_slot, loadSeed(), Date.now());
    return true;
  });
}

// ---------- Demo Controls (the caller is a demo account: checked by requireDemo before these run) ----------

/**
 * The Demo Controls stress slider (TRD §7). It writes the value at now(user), −15 and −30 min (labelled demo),
 * so a high value is a sustained 30 min and the 1-tap stress check appears, as in PRD demo scene 2
 * (team decision, 30 Nov). The "now" reading is written last.
 */
export function demoStress(profileId: number, value: number): void {
  writeTx(() => {
    const p = db.query<{ clock_offset_ms: number }, [number]>("SELECT clock_offset_ms FROM profiles WHERE id = ? AND is_demo = 1").get(profileId);
    if (!p) throw new Error("not a demo account");
    const t = Date.now() + p.clock_offset_ms;
    const insert = db.query("INSERT INTO body_signals (profile_id, measured_at, stress, source) VALUES (?, ?, ?, 'demo')");
    // The slider stands in for the watch for these 30 min: the demo week's own readings in that window take the
    // slider's value (their steps and sleep stay), so "every reading above 75" can hold (TRD §5.6).
    db.query("UPDATE body_signals SET stress = ? WHERE profile_id = ? AND source = 'demo' AND stress IS NOT NULL AND measured_at >= ? AND measured_at <= ?")
      .run(value, profileId, iso(t - 30 * 60_000), iso(t));
    for (const back of [30, 15, 0]) insert.run(profileId, iso(t - back * 60_000), value);
  });
}

/**
 * Move BOBO's clock forward by `ms` (days or hours), or to the end of quiet hours when `ms` is "quiet_end"
 * (no move outside them); the next settle (buildMe) recalculates HP (TRD §7).
 */
export function demoFastForward(profileId: number, ms: number | "quiet_end"): void {
  writeTx(() => {
    const p = db.query<QuietProfile & { clock_offset_ms: number }, [number]>(
      "SELECT clock_offset_ms, quiet_start, quiet_end, quiet_days, timezone FROM profiles WHERE id = ? AND is_demo = 1",
    ).get(profileId);
    if (!p) throw new Error("not a demo account");
    const t = Date.now() + p.clock_offset_ms;
    const by = ms === "quiet_end" ? quietHoursOverAt(t, p) - t : ms;
    db.query("UPDATE profiles SET clock_offset_ms = clock_offset_ms + ? WHERE id = ?").run(by, profileId);
  });
}

/** "Load demo week" for an empty account: the labelled watch week only, ending now. */
export function loadDemoWeek(profileId: number): { ok: true } | { ok: false; reason: "not_empty" | "no_profile" } {
  return writeTx(() => {
    const p = db.query<{ timezone: string; is_demo: number; clock_offset_ms: number }, [number]>(
      "SELECT timezone, is_demo, clock_offset_ms FROM profiles WHERE id = ?",
    ).get(profileId);
    if (!p) return { ok: false as const, reason: "no_profile" as const };
    if (db.query("SELECT 1 FROM body_signals WHERE profile_id = ? LIMIT 1").get(profileId)) return { ok: false as const, reason: "not_empty" as const };
    const t = Date.now() + (p.is_demo ? p.clock_offset_ms : 0);
    insertWatchWeek(profileId, loadSeed().accounts.aina, t, p.timezone);
    return { ok: true as const };
  });
}
