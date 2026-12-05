// Real Apple Watch data through an iOS Shortcut (5 Dec 2026, Tiffany; PRD "Added 5 Dec").
//
// A web page can't read Apple Health, so the user's own iPhone Shortcut reads it and POSTs a snapshot here with a
// personal token from Settings › Devices. Only the token's SHA-256 hash is stored. The simulated watch stays as the
// fallback for people without a watch (and for the demo).
import { createHash } from "node:crypto";
import { db } from "./db";
import { iso, localDate, now } from "./clock";
import { loadProfile } from "./body";
import { devicesOf } from "./uiux";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** POST /api/devices/watch-token: a new personal sync token (shown once; the old one stops working). */
export function createWatchToken(profileId: number) {
  const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
  db.query("UPDATE profiles SET watch_token_hash = ?, updated_at = ? WHERE id = ?").run(hash(token), new Date().toISOString(), profileId);
  return { status: 200 as const, token };
}

/** Disconnect also unlinks the Shortcut. */
export function clearWatchToken(profileId: number) {
  db.query("UPDATE profiles SET watch_token_hash = NULL WHERE id = ?").run(profileId);
}

/** Whether a Shortcut token is set, and the newest sync (null when this account never had real watch data). */
export function watchLink(profileId: number): { linked: boolean; synced_at: string | null } {
  const r = db.query<{ linked: number; at: string | null }, [number]>(
    "SELECT watch_token_hash IS NOT NULL AS linked, (SELECT max(synced_at) FROM watch_days WHERE profile_id = profiles.id) AS at FROM profiles WHERE id = ?",
  ).get(profileId);
  return { linked: !!r?.linked, synced_at: r?.at ?? null };
}

// Allowed range per field; anything else is a 400. Health values can be decimals, so they are rounded.
const FIELDS = { hrv: [1, 300], steps: [0, 100_000], active_kcal: [0, 10_000], exercise_minutes: [0, 1440], sleep_minutes: [0, 1440] } as const;
type Field = keyof typeof FIELDS;

// shortcut: a straight line from HRV (SDNN, ms) to BOBO's 0–100 stress score (20 ms → 100, 100 ms → 0). Apple has
// no stress score to read; replace with a per-person baseline once there is a week of the user's own HRV.
export const stressFromHrv = (hrv: number) => Math.max(0, Math.min(100, Math.round(100 - ((hrv - 20) * 100) / 80)));

/** POST /api/watch/sync (Authorization: Bearer <token>) { hrv?, steps?, active_kcal?, exercise_minutes?, sleep_minutes? } */
export function syncWatch(token: string | null, body: Record<string, unknown>) {
  if (!token) return { status: 401 as const, error: "Missing sync token." };
  const row = db.query<{ id: number }, [string]>("SELECT id FROM profiles WHERE watch_token_hash = ?").get(hash(token));
  if (!row) return { status: 401 as const, error: "This sync link no longer works. Get a new one in Settings › Devices." };
  const p = loadProfile(row.id);
  if (!p) return { status: 401 as const, error: "Account not found." };
  if (!devicesOf(p.id).connected) return { status: 409 as const, error: "BOBO is disconnected from your watch. Connect it in Settings › Devices." };

  const v: Partial<Record<Field, number>> = {};
  for (const [key, raw] of Object.entries(body)) {
    if (!(key in FIELDS)) continue; // extra Shortcut fields are ignored
    if (raw === null || raw === "") continue; // Health had no sample for it today: a gap, never a 0
    const n = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw.trim()) : NaN;
    const [min, max] = FIELDS[key as Field];
    if (!Number.isFinite(n) || n < min || n > max) return { status: 400 as const, error: `${key} must be a number from ${min} to ${max}.`, field: key };
    v[key as Field] = Math.round(n);
  }
  if (!Object.keys(v).length) return { status: 400 as const, error: "Send at least one of hrv, steps, active_kcal, exercise_minutes, sleep_minutes." };

  const t = now(p).getTime(); // the demo clock offset applies, like every other reading
  const at = iso(t);
  const day = localDate(t, p.timezone);
  db.transaction(() => {
    if (v.hrv != null) {
      db.query("INSERT INTO body_signals (profile_id, measured_at, stress, hrv, source) VALUES (?, ?, ?, ?, 'apple_watch')")
        .run(p.id, at, stressFromHrv(v.hrv), v.hrv);
    }
    // Day totals: a field the Shortcut left out keeps today's earlier value.
    db.query(
      `INSERT INTO watch_days (profile_id, day, steps, active_kcal, exercise_minutes, sleep_minutes, synced_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
       ON CONFLICT (profile_id, day) DO UPDATE SET
         steps = coalesce(?3, steps), active_kcal = coalesce(?4, active_kcal),
         exercise_minutes = coalesce(?5, exercise_minutes), sleep_minutes = coalesce(?6, sleep_minutes), synced_at = ?7`,
    ).run(p.id, day, v.steps ?? null, v.active_kcal ?? null, v.exercise_minutes ?? null, v.sleep_minutes ?? null, at);
  })();
  return { status: 200 as const, ok: true, day, synced_at: at, stress: v.hrv != null ? stressFromHrv(v.hrv) : null };
}

/** The Shortcut's totals for one local day, or null. */
export function watchDay(profileId: number, day: string) {
  return db.query<{ steps: number | null; active_kcal: number | null; exercise_minutes: number | null; sleep_minutes: number | null }, [number, string]>(
    "SELECT steps, active_kcal, exercise_minutes, sleep_minutes FROM watch_days WHERE profile_id = ? AND day = ?",
  ).get(profileId, day) ?? null;
}
