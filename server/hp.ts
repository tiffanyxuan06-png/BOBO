// HP engine (PRD F14; TRD §0 quiet hours, §5.2 settle, §5.3 faint / revive / death).
//
// Every function that changes a pet runs in ONE `BEGIN IMMEDIATE` transaction (writeTx), which takes
// the write lock before the pet is read, so phone + watch requests at the same moment can never take
// a day's HP twice (Backend Schema transaction rule 1). Nothing inside awaits.
//
// Quiet hours DELAY, never cancel (kept by the user, 3 Dec 2026: it already meets the canvas line "BOBO never
// loses energy during quiet hours"; quiet days come from profiles.quiet_days, UI · C48): a window's loss is computed normally, but no HP is deducted (and
// no faint, death or warning happens) while now(user) is inside quiet hours. Held rows have
// applied_at = null and are applied in order by the first settle after quiet hours end. A faint or
// death that falls inside quiet hours is dated at the moment those quiet hours end.
import { db, writeTx } from "./db";
import { inQuietHours, iso, localMonth, now, quietHoursOverAt } from "./clock";

const HOUR = 3600_000;
const DAY = 24 * HOUR;
const SHIELD_MS = 72 * HOUR;
const MAX_DAILY_LOSS = 40;
const WAKE_HP = 60;

type Profile = {
  id: number; is_demo: number; clock_offset_ms: number;
  timezone: string; quiet_start: string; quiet_end: string; quiet_days: string;
  rest_from: string | null; rest_to: string | null; rest_used_month: string | null; shield_until: string | null;
};
type Pet = {
  id: number; profile_id: number; name: string; colour: string; hp: number; revives_left: number;
  status: "alive" | "fainted" | "dead"; window_anchor: string; fainted_at: string | null;
  revive_deadline: string | null; revive_remaining_ms: number | null; revive_tapped_at: string | null;
  unlocked_items: string; born_at: string;
};
type Result<R extends string> = { ok: true } | { ok: false; reason: R };

const loadProfile = (id: number) =>
  db.query<Profile, [number]>(
    `SELECT id, is_demo, clock_offset_ms, timezone, quiet_start, quiet_end, quiet_days,
            rest_from, rest_to, rest_used_month, shield_until
       FROM profiles WHERE id = ?`,
  ).get(id);

const livingPet = (profileId: number) =>
  db.query<Pet, [number]>("SELECT * FROM pets WHERE profile_id = ? AND status IN ('alive', 'fainted')").get(profileId);

const ms = (isoText: string) => Date.parse(isoText);

const restActive = (p: Profile, t: number) =>
  !!p.rest_from && !!p.rest_to && ms(p.rest_from) <= t && t < ms(p.rest_to);

// ---------- One 24 h window ----------

// What was missing in [ws, we). Times are the user's (logs.logged_at); watch sleep blocks count as
// sleep, and watch sleep / workout blocks count as care actions (PRD F01: they count as logs).
const windowFacts = db.query<{ meal: number; sleep: number; care: number }, [number, string, string]>(`
  SELECT
    EXISTS (SELECT 1 FROM logs WHERE profile_id = ?1 AND type = 'meal' AND logged_at >= ?2 AND logged_at < ?3) AS meal,
    (EXISTS (SELECT 1 FROM logs WHERE profile_id = ?1 AND type = 'sleep' AND logged_at >= ?2 AND logged_at < ?3)
     OR EXISTS (SELECT 1 FROM body_signals WHERE profile_id = ?1 AND sleep_block = 1 AND measured_at >= ?2 AND measured_at < ?3)) AS sleep,
    (EXISTS (SELECT 1 FROM logs WHERE profile_id = ?1 AND logged_at >= ?2 AND logged_at < ?3)
     OR EXISTS (SELECT 1 FROM moods WHERE profile_id = ?1 AND logged_at >= ?2 AND logged_at < ?3)
     OR EXISTS (SELECT 1 FROM messages WHERE profile_id = ?1 AND sender = 'user' AND created_at >= ?2 AND created_at < ?3)
     OR EXISTS (SELECT 1 FROM nudges WHERE to_profile_id = ?1 AND type = 'hug' AND created_at >= ?2 AND created_at < ?3)
     OR EXISTS (SELECT 1 FROM body_signals WHERE profile_id = ?1 AND (sleep_block = 1 OR workout = 1)
                AND measured_at >= ?2 AND measured_at < ?3)) AS care
`);

// Rest mode or the 72 h shield touching any part of the window → the window costs nothing.
function protection(p: Profile, ws: number, we: number): "rest" | "shield" | null {
  if (p.rest_from && p.rest_to && ms(p.rest_from) < we && ms(p.rest_to) > ws) return "rest";
  if (p.shield_until && ms(p.shield_until) > ws && ms(p.shield_until) - SHIELD_MS < we) return "shield";
  return null;
}

// ---------- settle ----------

function settleIn(p: Profile, t: number): { applied: number; created: number } {
  let pet = livingPet(p.id);
  if (!pet) return { applied: 0, created: 0 };
  const quietNow = inQuietHours(t, p);
  let applied = 0;
  let created = 0;

  // A rest block that has ended resumes a paused revive countdown from the time that was left.
  if (pet.status === "fainted" && !pet.revive_deadline && pet.revive_remaining_ms != null && !restActive(p, t)) {
    const resumedAt = p.rest_to ? Math.min(ms(p.rest_to), t) : t;
    db.query("UPDATE pets SET revive_deadline = ?, revive_remaining_ms = NULL WHERE id = ?")
      .run(iso(resumedAt + pet.revive_remaining_ms), pet.id);
    pet = livingPet(p.id)!;
  }

  if (pet.status === "alive") {
    // 1. Close every finished window. HP isn't touched here; rows start as held (applied_at = null).
    //    Stop once the held losses would empty HP: nothing is counted after a faint.
    const held = db.query<{ s: number }, [number]>(
      "SELECT COALESCE(SUM(hp_lost), 0) AS s FROM hp_windows WHERE pet_id = ? AND applied_at IS NULL",
    ).get(pet.id)!.s;
    let projected = pet.hp - held;
    let anchor = ms(pet.window_anchor);
    while (anchor + DAY <= t && projected > 0) {
      const ws = anchor;
      const we = anchor + DAY;
      const f = windowFacts.get(p.id, iso(ws), iso(we))!;
      const missing = { meal: f.meal ? 0 : 1, sleep: f.sleep ? 0 : 1, nothing: f.care ? 0 : 1 };
      const prot = protection(p, ws, we);
      const lost = prot ? 0 : Math.min(MAX_DAILY_LOSS, 20 * missing.meal + 20 * missing.sleep + 10 * missing.nothing);
      db.query(
        `INSERT OR IGNORE INTO hp_windows (pet_id, window_start, meal_missing, sleep_missing, nothing_logged, protected, hp_lost)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(pet.id, iso(ws), missing.meal, missing.sleep, missing.nothing, prot, lost);
      projected -= lost;
      anchor = we;
      created++;
    }
    if (created) db.query("UPDATE pets SET window_anchor = ? WHERE id = ?").run(iso(anchor), pet.id);

    // 2. Apply held rows in order, but never while now is inside quiet hours.
    if (!quietNow) {
      const rows = db.query<{ id: number; window_start: string; hp_lost: number }, [number]>(
        "SELECT id, window_start, hp_lost FROM hp_windows WHERE pet_id = ? AND applied_at IS NULL ORDER BY window_start",
      ).all(pet.id);
      let hp = pet.hp;
      for (const row of rows) {
        hp = Math.max(0, hp - row.hp_lost);
        db.query("UPDATE hp_windows SET applied_at = ? WHERE id = ?").run(iso(t), row.id);
        applied++;
        if (hp === 0) {
          const faintAt = quietHoursOverAt(ms(row.window_start) + DAY, p);
          db.query("UPDATE pets SET hp = 0, status = 'fainted', fainted_at = ?, revive_deadline = ? WHERE id = ?")
            .run(iso(faintAt), iso(faintAt + DAY), pet.id);
          // Anything counted after the faint no longer applies.
          db.query("DELETE FROM hp_windows WHERE pet_id = ? AND applied_at IS NULL").run(pet.id);
          db.query("UPDATE pets SET window_anchor = ? WHERE id = ?").run(iso(ms(row.window_start) + DAY), pet.id);
          if (pet.revives_left === 0) die(pet.id, faintAt); // no stars left: the revive can't happen
          break;
        }
      }
      if (hp > 0) db.query("UPDATE pets SET hp = ? WHERE id = ?").run(hp, pet.id);
    }
  }

  // 3. A revive window that ran out (never while now is in quiet hours) → death.
  pet = livingPet(p.id);
  if (pet?.status === "fainted" && pet.revive_deadline && !quietNow) {
    const deathAt = quietHoursOverAt(ms(pet.revive_deadline), p);
    if (deathAt <= t) die(pet.id, deathAt);
  }
  return { applied, created };
}

/**
 * Run `fn` in one write transaction after settling the pet, with the fresh profile and now(user).
 * Every route that reads or changes pet state uses this (TRD §5.2: settle at the start of the request).
 * `fn` must be synchronous. Returns null when the profile doesn't exist.
 */
export function withSettled<T>(profileId: number, fn: (p: Profile, t: number) => T): T | null {
  return writeTx(() => {
    const p = loadProfile(profileId);
    if (!p) return null;
    const t = now(p).getTime();
    settleIn(p, t);
    return fn(loadProfile(profileId)!, t);
  });
}

export type { Profile };
export { livingPet };

/** Bring the user's pet up to date with now(user). Idempotent: running it twice changes nothing. */
export function settle(profileId: number): { applied: number; created: number } {
  return writeTx(() => {
    const p = loadProfile(profileId);
    return p ? settleIn(p, now(p).getTime()) : { applied: 0, created: 0 };
  });
}

// ---------- Death ----------

/** Cause: missing days per need over the newest 3 windows (protected ones too); ties = loneliness. */
function causeOfDeath(petId: number): "hunger" | "exhaustion" | "loneliness" {
  const last3 = db.query<{ meal_missing: number; sleep_missing: number }, [number]>(
    "SELECT meal_missing, sleep_missing FROM hp_windows WHERE pet_id = ? ORDER BY window_start DESC LIMIT 3",
  ).all(petId);
  const meal = last3.filter((w) => w.meal_missing).length;
  const sleep = last3.filter((w) => w.sleep_missing).length;
  if (meal > sleep) return "hunger";
  if (sleep > meal) return "exhaustion";
  return "loneliness";
}

// Called only inside a write transaction.
function die(petId: number, at: number): void {
  const pet = db.query<Pet, [number]>("SELECT * FROM pets WHERE id = ?").get(petId)!;
  const cause = causeOfDeath(petId);
  db.query(
    `UPDATE pets SET status = 'dead', died_at = ?, cause = ?, revive_deadline = NULL, revive_remaining_ms = NULL
      WHERE id = ?`,
  ).run(iso(at), cause, petId);
  const best = db.query<{ title: string }, [number]>(
    "SELECT title FROM memories WHERE profile_id = ? ORDER BY created_at DESC, id DESC LIMIT 1",
  ).get(pet.profile_id);
  const added = db.query(
    `INSERT OR IGNORE INTO memorials (profile_id, pet_id, name, colour, born_at, died_at, cause, best_memory, items, revives_used)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(pet.profile_id, petId, pet.name, pet.colour, pet.born_at, iso(at), cause, best?.title ?? null, pet.unlocked_items, 3 - pet.revives_left);
  // The BOBO that just passed rests on the stone: an older choice gives way to the newest tomb (yj, 5 Dec 2026).
  if (added.changes) db.query("UPDATE profiles SET featured_memorial_id = NULL WHERE id = ?").run(pet.profile_id);
}

// ---------- Revive and wake (routes in 4-C; wake is called by care actions in 2-B) ----------

const countdownPaused = (pet: Pet) => !pet.revive_deadline && pet.revive_remaining_ms != null;

/** Tap Revive: uses one star, then BOBO waits for one care action before the deadline. */
export function revive(profileId: number): Result<"no_pet" | "not_fainted" | "already_revived" | "no_stars" | "too_late"> {
  return writeTx(() => {
    const p = loadProfile(profileId);
    if (!p) return { ok: false, reason: "no_pet" } as const;
    const t = now(p).getTime();
    settleIn(p, t);
    const pet = livingPet(profileId);
    if (!pet) return { ok: false, reason: "no_pet" } as const;
    if (pet.status !== "fainted") return { ok: false, reason: "not_fainted" } as const;
    if (pet.revive_tapped_at) return { ok: false, reason: "already_revived" } as const;
    if (pet.revives_left <= 0) return { ok: false, reason: "no_stars" } as const;
    if (!countdownPaused(pet) && (!pet.revive_deadline || t >= ms(pet.revive_deadline))) {
      return { ok: false, reason: "too_late" } as const;
    }
    db.query("UPDATE pets SET revives_left = revives_left - 1, revive_tapped_at = ? WHERE id = ?").run(iso(t), pet.id);
    return { ok: true } as const;
  });
}

/** Inside a care action's transaction: a revived (star used) fainted BOBO wakes at 60 HP. */
export function wakeIn(profileId: number, t: number): boolean {
  const pet = livingPet(profileId);
  if (!pet || pet.status !== "fainted" || !pet.revive_tapped_at) return false;
  if (!countdownPaused(pet) && (!pet.revive_deadline || t >= ms(pet.revive_deadline))) return false;
  db.query(
    `UPDATE pets SET status = 'alive', hp = ?, window_anchor = ?, last_care_at = ?, fainted_at = NULL,
            revive_deadline = NULL, revive_remaining_ms = NULL, revive_tapped_at = NULL
      WHERE id = ?`,
  ).run(WAKE_HP, iso(t), iso(t), pet.id);
  return true;
}

export function wake(profileId: number): boolean {
  return writeTx(() => {
    const p = loadProfile(profileId);
    if (!p) return false;
    const t = now(p).getTime();
    settleIn(p, t);
    return wakeIn(profileId, t);
  });
}

// ---------- Rest mode (UI · C49: 1, 3 or 7 days; one start per calendar month until U2 is settled) ----------

export const REST_DAYS = [1, 3, 7] as const;

export function startRest(profileId: number, days: number): Result<"bad_days" | "no_profile" | "already_on" | "used_this_month"> {
  if (!(REST_DAYS as readonly number[]).includes(days)) return { ok: false, reason: "bad_days" };
  return writeTx(() => {
    const p = loadProfile(profileId);
    if (!p) return { ok: false, reason: "no_profile" } as const;
    const t = now(p).getTime();
    settleIn(p, t); // windows before the block are charged under the old rules first
    if (restActive(p, t)) return { ok: false, reason: "already_on" } as const;
    const month = localMonth(t, p.timezone);
    if (p.rest_used_month === month) return { ok: false, reason: "used_this_month" } as const;
    db.query(
      "UPDATE profiles SET rest_from = ?, rest_to = ?, rest_used_month = ?, updated_at = ? WHERE id = ?",
    ).run(iso(t), iso(t + days * DAY), month, new Date().toISOString(), profileId);
    // Pause a fainted BOBO's revive countdown, keeping the time left.
    const pet = livingPet(profileId);
    if (pet?.status === "fainted" && pet.revive_deadline) {
      db.query("UPDATE pets SET revive_remaining_ms = ?, revive_deadline = NULL WHERE id = ?")
        .run(Math.max(0, ms(pet.revive_deadline) - t), pet.id);
    }
    return { ok: true } as const;
  });
}

export function endRest(profileId: number): Result<"no_profile" | "not_on"> {
  return writeTx(() => {
    const p = loadProfile(profileId);
    if (!p) return { ok: false, reason: "no_profile" } as const;
    const t = now(p).getTime();
    settleIn(p, t);
    if (!restActive(p, t)) return { ok: false, reason: "not_on" } as const;
    db.query("UPDATE profiles SET rest_to = ?, updated_at = ? WHERE id = ?").run(iso(t), new Date().toISOString(), profileId);
    // The countdown continues from the time that was left (it does not restart).
    const pet = livingPet(profileId);
    if (pet && pet.status === "fainted" && countdownPaused(pet)) {
      db.query("UPDATE pets SET revive_deadline = ?, revive_remaining_ms = NULL WHERE id = ?")
        .run(iso(t + pet.revive_remaining_ms!), pet.id);
    }
    return { ok: true } as const;
  });
}

// ---------- Pets ----------

/** S2 Next: creates the first BOBO (100 HP, 3 stars, window from now(user)), or renames the living one. */
export function nameOrCreatePet(profileId: number, name: string):
  | { ok: true; created: boolean }
  | { ok: false; reason: "no_profile" | "pet_dead" } {
  return writeTx(() => {
    const p = loadProfile(profileId);
    if (!p) return { ok: false, reason: "no_profile" } as const;
    const pet = livingPet(profileId);
    if (pet) {
      db.query("UPDATE pets SET name = ? WHERE id = ?").run(name, pet.id);
      return { ok: true, created: false } as const;
    }
    // After a death the next BOBO comes from "Welcome a new BOBO" (4-C), which ends the old pet first.
    if (db.query("SELECT 1 FROM pets WHERE profile_id = ?").get(profileId)) return { ok: false, reason: "pet_dead" } as const;
    const t = iso(now(p).getTime());
    db.query("INSERT INTO pets (profile_id, name, window_anchor, born_at) VALUES (?, ?, ?, ?)").run(profileId, name, t, t);
    return { ok: true, created: true } as const;
  });
}

/** The pet as the app sees it. Warnings are derived (TRD §5.2) and never shown in quiet hours. */
export function petView(profileId: number) {
  const p = loadProfile(profileId);
  const pet = livingPet(profileId);
  if (!p || !pet) return null;
  const t = now(p).getTime();
  const quiet = inQuietHours(t, p);
  const warning = pet.status !== "alive" || quiet ? null : pet.hp <= 20 ? 20 : pet.hp <= 40 ? 40 : null;
  return {
    name: pet.name,
    colour: pet.colour,
    hp: pet.hp,
    revives_left: pet.revives_left,
    status: pet.status,
    warning,
    revive: pet.status === "fainted"
      ? { deadline: pet.revive_deadline, paused: countdownPaused(pet), remaining_ms: pet.revive_remaining_ms, revived: !!pet.revive_tapped_at }
      : null,
    resting_until: restActive(p, t) ? p.rest_to : null,
    items: JSON.parse(pet.unlocked_items) as string[], // room unlocks (F10): picnic_blanket, cozy_bedroom
  };
}
