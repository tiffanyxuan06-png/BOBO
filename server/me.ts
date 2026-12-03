// GET /api/me, PATCH /api/settings, POST /api/daily-prompt/dismiss (prompt 2-B; TRD §5.6, §10).
import { db } from "./db";
import { inQuietHours, iso, isTimeZone, localDate, localMonth } from "./clock";
import { lastPet } from "./memorial";
import { unreadNudges } from "./friends";
import { livingPet, petView, withSettled, type Profile } from "./hp";
import { ensureQuests, growthView, LEVELS, questsFor, REMINDER_TYPES } from "./care";
import { dueReminders, REMINDER_DEFAULTS, reminderSettings } from "./reminders";
import { stressCheckDue, stressLevel } from "./body";
import type { PublicUser } from "./auth";

type SettingsRow = {
  timezone: string; quiet_start: string; quiet_end: string; memory_mode: string;
  music_on: number; sfx_on: number; reduced_motion: number;
  unlocked_colours: string; unlocked_accessories: string; daily_prompt_dismissed_on: string | null; is_demo: number;
  quiet_days: string; quiet_hugs_through: number; follow_focus: number; memory_everything: number;
  accessory: string | null; watch_pack: string; growth_points: number;
};

// Accessories unlock by level (UI · C51; settles U14). Crown is shown on the canvas without a level: it is the top
// reward at the highest level (7). Bow replaces the canvas's "30-day streak" (no streaks, CLAUDE.md rule 1).
export const ACCESSORIES = [
  { id: "party_hat", level: 0 }, { id: "glasses", level: 4 }, { id: "scarf", level: 6 },
  { id: "bow", level: 7 }, { id: "crown", level: 7 },
] as const;
export const WATCH_PACKS = ["everyday", "party", "cozy", "honest"] as const;
export const levelOf = (points: number) => LEVELS.filter((l) => points >= l).length;
const settingsRow = (id: number) =>
  db.query<SettingsRow, [number]>(
    `SELECT timezone, quiet_start, quiet_end, memory_mode, music_on, sfx_on, reduced_motion,
            unlocked_colours, unlocked_accessories, daily_prompt_dismissed_on, is_demo,
            quiet_days, quiet_hugs_through, follow_focus, memory_everything, accessory, watch_pack, growth_points
       FROM profiles WHERE id = ?`,
  ).get(id)!;

// Booleans come back from SQLite as 0/1: the API always answers true / false.
function settingsView(profileId: number) {
  const s = settingsRow(profileId);
  const reminders = Object.fromEntries(REMINDER_TYPES.map((type) => [type, true])) as Record<string, boolean>;
  for (const r of db.query<{ type: string; enabled: number }, [number]>("SELECT type, enabled FROM reminders WHERE profile_id = ?").all(profileId)) {
    reminders[r.type] = r.enabled === 1;
  }
  return {
    timezone: s.timezone, quiet_start: s.quiet_start, quiet_end: s.quiet_end,
    quiet_days: JSON.parse(s.quiet_days) as number[], quiet_hugs_through: s.quiet_hugs_through === 1,
    follow_focus: s.follow_focus === 1, // simulated: there is no real phone Focus in a web app (C48)
    // "Everything you share" is stored as ask + memory_everything (the v1.1 CHECK can't take a new value).
    memory_mode: s.memory_everything === 1 && s.memory_mode === "ask" ? "auto" : s.memory_mode,
    music_on: s.music_on === 1, sfx_on: s.sfx_on === 1, reduced_motion: s.reduced_motion === 1,
    accessory: s.accessory, accessories: ACCESSORIES.map((a) => ({ ...a, unlocked: levelOf(s.growth_points) >= a.level })),
    watch_pack: s.watch_pack,
    reminders,
  };
}

// Stress level from the latest watch reading up to now (TRD §5.6): 0–25 relaxed … 76–100 high.
function stressView(p: Profile, t: number) {
  const row = db.query<{ stress: number; measured_at: string }, [number, string]>(
    "SELECT stress, measured_at FROM body_signals WHERE profile_id = ? AND stress IS NOT NULL AND measured_at <= ? ORDER BY measured_at DESC LIMIT 1",
  ).get(p.id, iso(t));
  if (!row) return { level: "none", value: null, measured_at: null };
  return { level: stressLevel(row.stress), value: row.stress, measured_at: row.measured_at };
}

// One gentle "How are you today?" a day (PRD F08): not after a dismissal or a check-in today.
function dailyPromptDue(p: Profile, t: number, dismissedOn: string | null): boolean {
  const today = localDate(t, p.timezone);
  if (dismissedOn === today) return false;
  const moods = db.query<{ logged_at: string }, [number, string, string]>(
    "SELECT logged_at FROM moods WHERE profile_id = ? AND logged_at > ? AND logged_at <= ?",
  ).all(p.id, iso(t - 36 * 3600_000), iso(t));
  return !moods.some((m) => localDate(Date.parse(m.logged_at), p.timezone) === today);
}

// The 72 h shield ("BOBO is staying close to you") and safety mode, as true / false and a time.
function safetyFlags(profileId: number) {
  const r = db.query<{ safety_mode: number; shield_until: string | null }, [number]>("SELECT safety_mode, shield_until FROM profiles WHERE id = ?").get(profileId)!;
  return { safety_mode: r.safety_mode === 1, shield_until: r.shield_until };
}

/** GET /api/me for a signed-in user: settles the pet first (TRD §5.2), makes today's quests. */
export function buildMe(user: PublicUser) {
  return withSettled(user.id, (p, t) => {
    ensureQuests(p, t);
    const s = settingsRow(p.id);
    return {
      user,
      has_pet: !!db.query("SELECT 1 FROM pets WHERE profile_id = ?").get(p.id),
      is_demo: s.is_demo === 1,
      settings: settingsView(p.id),
      pet: petView(p.id), // HP, stars, status, colour, warning (never in quiet hours)
      growth: growthView(p.id),
      quests: questsFor(p, t),
      stress: stressView(p, t),
      daily_prompt_due: dailyPromptDue(p, t, s.daily_prompt_dismissed_on),
      reminders_due: dueReminders(p, t), // 4-A: newest first; empty in quiet hours (TRD §5.7)
      stress_check_due: stressCheckDue(p.id), // 4-B: S17 opens when true (TRD §5.6)
      // 4-C: no faint, death or warning is shown in quiet hours (PRD F14); the app reads these.
      quiet_now: inQuietHours(t, p),
      ...safetyFlags(p.id),
      // Me > Rest mode (5-A): on until when, and whether this month's one use is spent (TRD §5.2).
      rest: {
        active_until: p.rest_from && p.rest_to && Date.parse(p.rest_from) <= t && t < Date.parse(p.rest_to) ? p.rest_to : null,
        used_this_month: p.rest_used_month === localMonth(t, p.timezone),
      },
      // After a death (no living BOBO): the last one and its tomb, for S21b and then S22.
      last_pet: petView(p.id) ? null : lastPet(p.id) ?? null,
      nudges: unreadNudges(p.id), // 4-D: unread "would like to talk" / "could use some company" (banner 4, 👥 dot, watch)
      // now(user): demo accounts run ahead after a fast-forward, so countdowns on screen use this, not the browser clock.
      now: iso(t),
    };
  });
}

// ---------- PATCH /api/settings ----------
// Allow-list only (Backend Schema §4 rule 3, TRD §10). Any other key → 400 and nothing is saved
// (team decision, 30 Nov: reject rather than ignore). Server-only columns can never be set here.

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const BOOLEAN_KEYS = ["music_on", "sfx_on", "reduced_motion"] as const;
const BOOLEAN_KEYS_V2 = ["quiet_hugs_through", "follow_focus"] as const;
const ALLOWED = new Set(["timezone", "quiet_start", "quiet_end", "memory_mode", ...BOOLEAN_KEYS, ...BOOLEAN_KEYS_V2,
  "reminders", "colour", "quiet_days", "accessory", "watch_pack"]);

type Bad = { status: 400 | 403 | 409; error: string; field?: string };

function validate(body: Record<string, unknown>, s: SettingsRow): Bad | null {
  const keys = Object.keys(body);
  if (!keys.length) return { status: 400, error: "Nothing to change." };
  for (const key of keys) {
    if (!ALLOWED.has(key)) return { status: 400, error: "That setting can't be changed here.", field: key };
  }
  if ("timezone" in body && (typeof body.timezone !== "string" || !isTimeZone(body.timezone))) {
    return { status: 400, error: "Choose a time zone from the list.", field: "timezone" };
  }
  for (const key of ["quiet_start", "quiet_end"]) {
    if (key in body && (typeof body[key] !== "string" || !HHMM.test(body[key] as string))) {
      return { status: 400, error: "Use a time like 23:00.", field: key };
    }
  }
  // UI · C50: ask = "Only what I save", auto = "Everything you share", off = "Nothing" (manual kept for old clients).
  if ("memory_mode" in body && !["ask", "auto", "manual", "off"].includes(body.memory_mode as string)) {
    return { status: 400, error: "Choose Only what I save, Everything you share or Nothing.", field: "memory_mode" };
  }
  if ("quiet_days" in body) {
    const d = body.quiet_days;
    if (!Array.isArray(d) || d.length > 7 || !d.every((x) => Number.isInteger(x) && x >= 0 && x <= 6) || new Set(d).size !== d.length) {
      return { status: 400, error: "Choose the days for quiet hours.", field: "quiet_days" };
    }
  }
  if ("watch_pack" in body && !(WATCH_PACKS as readonly unknown[]).includes(body.watch_pack)) {
    return { status: 400, error: "Choose a sticker pack.", field: "watch_pack" };
  }
  if ("accessory" in body && body.accessory !== null) {
    const a = ACCESSORIES.find((x) => x.id === body.accessory);
    if (!a) return { status: 400, error: "Choose an accessory.", field: "accessory" };
    if (levelOf(s.growth_points) < a.level) return { status: 403, error: `This one unlocks at Lv ${a.level}.`, field: "accessory" };
  }
  for (const key of [...BOOLEAN_KEYS, ...BOOLEAN_KEYS_V2]) {
    if (key in body && typeof body[key] !== "boolean") return { status: 400, error: "Choose on or off.", field: key };
  }
  if ("reminders" in body) {
    const r = body.reminders;
    const ok = !!r && typeof r === "object" && !Array.isArray(r) && Object.keys(r).length > 0 &&
      Object.entries(r).every(([k, v]) => (REMINDER_TYPES as readonly string[]).includes(k) && typeof v === "boolean");
    if (!ok) return { status: 400, error: "Turn each reminder on or off.", field: "reminders" };
  }
  if ("colour" in body) {
    const unlocked = ["ginger", ...JSON.parse(s.unlocked_colours), ...JSON.parse(s.unlocked_accessories)];
    if (typeof body.colour !== "string" || !unlocked.includes(body.colour)) {
      return { status: 400, error: "That colour isn't unlocked yet.", field: "colour" };
    }
  }
  return null;
}

export function updateSettings(profileId: number, body: Record<string, unknown>) {
  return withSettled(profileId, (p) => {
    const bad = validate(body, settingsRow(p.id));
    if (bad) return bad;
    if ("colour" in body && !livingPet(p.id)) return { status: 409 as const, error: "BOBO needs to arrive first.", field: "colour" };

    const sets: string[] = [];
    const values: (string | number | null)[] = [];
    for (const key of ["timezone", "quiet_start", "quiet_end", "watch_pack"]) {
      if (key in body) { sets.push(`${key} = ?`); values.push(body[key] as string); }
    }
    if ("memory_mode" in body) {
      sets.push("memory_mode = ?", "memory_everything = ?");
      values.push(body.memory_mode === "auto" ? "ask" : (body.memory_mode as string), body.memory_mode === "auto" ? 1 : 0);
    }
    if ("quiet_days" in body) { sets.push("quiet_days = ?"); values.push(JSON.stringify([...(body.quiet_days as number[])].sort())); }
    if ("accessory" in body) { sets.push("accessory = ?"); values.push(body.accessory as string); }
    for (const key of [...BOOLEAN_KEYS, ...BOOLEAN_KEYS_V2]) {
      if (key in body) { sets.push(`${key} = ?`); values.push(body[key] ? 1 : 0); }
    }
    // Column names come only from the fixed lists above, never from the request.
    if (sets.length) db.query(`UPDATE profiles SET ${sets.join(", ")}, updated_at = ? WHERE id = ?`).run(...values, new Date().toISOString(), p.id);
    if (body.reminders) {
      for (const [type, on] of Object.entries(body.reminders as Record<string, boolean>)) {
        db.query(
          "INSERT INTO reminders (profile_id, type, enabled, times) VALUES (?, ?, ?, ?) ON CONFLICT (profile_id, type) DO UPDATE SET enabled = excluded.enabled",
        ).run(p.id, type, on ? 1 : 0, JSON.stringify(REMINDER_DEFAULTS[type as keyof typeof REMINDER_DEFAULTS]));
      }
    }
    if ("colour" in body) db.query("UPDATE pets SET colour = ? WHERE id = ?").run(body.colour as string, livingPet(p.id)!.id);
    return { status: 200 as const, settings: settingsView(p.id), pet: petView(p.id) };
  });
}

export function dismissDailyPrompt(profileId: number) {
  return withSettled(profileId, (p, t) => {
    db.query("UPDATE profiles SET daily_prompt_dismissed_on = ? WHERE id = ?").run(localDate(t, p.timezone), p.id);
    return { ok: true };
  });
}
