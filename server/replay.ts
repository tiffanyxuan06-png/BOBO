// Life Replay data (prompt 4-E; PRD F11, TRD §10 GET /api/replay · PATCH /api/replay/hidden).
//
// A week = 7 local days ending today (now(user)), or starting at ?week=YYYY-MM-DD. Dates come from the data,
// never from the design. Only the caller's own rows are read. The reply has no user id, username or email:
// it is the raw material for share cards. Private stats (stress, HRV, HP, chat, notes) are sent so the owner
// can choose to show them, and are hidden by default (replays.hidden_stats); the card never draws hidden ones.
import { db } from "./db";
import { localDate, now } from "./clock";
import { COLOURS } from "./care";

export const PRIVATE_DEFAULT = ["stress", "hrv", "hp", "chat", "notes"];
// Every stat on the cards has an eye toggle (PRD F11).
export const ALL_STATS = ["meals", "rests", "quests", "checkins", "weather", "unlocks", "hugs", "persona", ...PRIVATE_DEFAULT];

// PRD F08: moods as weather icons, never scores.
const WEATHER: Record<string, string> = { happy: "☀️", calm: "⛅", tired: "🌙", stressed: "🌧️", sad: "🌧️", angry: "⛈️" };

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const HOUR = 3600_000;

/** A real calendar date "YYYY-MM-DD", or null. */
function parseDay(s: unknown): string | null {
  if (typeof s !== "string" || !DAY_RE.test(s)) return null;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : null;
}
const shift = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 24 * HOUR).toISOString().slice(0, 10);

type Profile = { id: number; is_demo: number; clock_offset_ms: number; timezone: string };
const loadProfile = (id: number) =>
  db.query<Profile, [number]>("SELECT id, is_demo, clock_offset_ms, timezone FROM profiles WHERE id = ?").get(id);

/** The week's 7 local dates; null when ?week= is not a real date or starts after today. */
export function weekFor(profileId: number, week?: unknown): { start: string; end: string; days: string[]; tz: string } | null {
  const p = loadProfile(profileId);
  if (!p) return null;
  const today = localDate(now(p).getTime(), p.timezone);
  const start = week === undefined ? shift(today, -6) : parseDay(week);
  if (!start || start > today) return null;
  const days = Array.from({ length: 7 }, (_, i) => shift(start, i));
  return { start, end: days[6]!, days, tz: p.timezone };
}

const hiddenFor = (profileId: number, start: string): string[] => {
  const row = db.query<{ hidden_stats: string }, [number, string]>("SELECT hidden_stats FROM replays WHERE profile_id = ? AND week_start = ?").get(profileId, start);
  return row ? (JSON.parse(row.hidden_stats) as string[]) : [...PRIVATE_DEFAULT];
};

const levelOf = (s: number) => (s <= 25 ? "relaxed" : s <= 50 ? "steady" : s <= 75 ? "busy" : "high");

/** PRD F11 persona labels, picked by a simple rule from the week (team to review the thresholds). */
export function persona(w: { meals: number; rests: number; sleeps: number; exercise: number; study_breaks: number; checkins: number },
  calmShare: number, firstHalf: number, secondHalf: number): string {
  if (firstHalf <= 2 && secondHalf >= 6) return "Comeback Star";
  if (w.rests + w.sleeps >= 5) return "Cozy Recharger";
  if (w.meals >= 14) return "Snack Explorer";
  if (w.exercise >= 3 || (w.checkins >= 2 && calmShare >= 0.5)) return "Calm Wanderer";
  if (w.study_breaks >= 4) return "Busy Bee";
  return "Gentle Starter";
}

export function buildReplay(profileId: number, week?: unknown) {
  const wk = weekFor(profileId, week);
  if (!wk) return null;
  const { start, end, days, tz } = wk;
  const inWeek = new Set(days);
  // Wide UTC bounds, then the exact local-day filter (works for any time zone).
  const from = new Date(Date.parse(`${start}T00:00:00Z`) - 14 * HOUR).toISOString();
  const to = new Date(Date.parse(`${end}T00:00:00Z`) + 38 * HOUR).toISOString();
  const within = <T extends { at: string }>(rows: T[]) => rows.filter((r) => inWeek.has(localDate(Date.parse(r.at), tz)));

  const logs = within(db.query<{ type: string; at: string }, [number, string, string]>(
    "SELECT type, logged_at AS at FROM logs WHERE profile_id = ? AND logged_at >= ? AND logged_at < ?",
  ).all(profileId, from, to));
  const moods = within(db.query<{ mood: string; at: string }, [number, string, string]>(
    "SELECT mood, logged_at AS at FROM moods WHERE profile_id = ? AND logged_at >= ? AND logged_at < ? ORDER BY logged_at",
  ).all(profileId, from, to));
  const rewards = within(db.query<{ kind: string; ref_id: string; at: string }, [number, string, string]>(
    "SELECT kind, ref_id, created_at AS at FROM reward_events WHERE profile_id = ? AND kind IN ('room_item', 'colour') AND created_at >= ? AND created_at < ? ORDER BY created_at",
  ).all(profileId, from, to));
  const hugs = within(db.query<{ at: string }, [number, string, string]>(
    "SELECT created_at AS at FROM nudges WHERE to_profile_id = ? AND type = 'hug' AND created_at >= ? AND created_at < ?",
  ).all(profileId, from, to)).length;

  const countType = (t: string) => logs.filter((l) => l.type === t).length;
  const wins = {
    meals: countType("meal"), waters: countType("water"), exercise: countType("exercise"), sleeps: countType("sleep"),
    rests: countType("rest"), study_breaks: countType("study_break"),
    quests: (db.query<{ n: number }, [number, string, string]>(
      "SELECT count(*) AS n FROM quests WHERE profile_id = ? AND status = 'done' AND local_date >= ? AND local_date <= ?",
    ).get(profileId, start, end)?.n ?? 0),
    checkins: moods.length,
  };

  const unlocks = {
    items: [...new Set(rewards.filter((r) => r.kind === "room_item").map((r) => r.ref_id.split(":")[0]!))],
    colours: rewards.filter((r) => r.kind === "colour").map((r) => COLOURS[Number(r.ref_id.split(":")[1]) - 1]).filter(Boolean) as string[],
  };
  const pet = db.query<{ name: string; colour: string; status: string; hp: number }, [number]>(
    "SELECT name, colour, status, hp FROM pets WHERE profile_id = ? ORDER BY CASE WHEN status IN ('alive', 'fainted') THEN 0 ELSE 1 END, id DESC LIMIT 1",
  ).get(profileId);
  const firstHalf = [...logs, ...moods].filter((r) => days.indexOf(localDate(Date.parse(r.at), tz)) < 3).length;
  const calmShare = moods.length ? moods.filter((m) => m.mood === "calm" || m.mood === "happy").length / moods.length : 0;

  return {
    week: { start, end },
    enough: logs.length + moods.length >= 3,
    pet: pet ? { name: pet.name, colour: pet.colour, status: pet.status } : null,
    wins,
    weather: weatherFor(days, moods, tz),
    unlocks,
    hugs,
    persona: persona(wins, calmShare, firstHalf, logs.length + moods.length - firstHalf),
    private: privateStats(profileId, { from, to, start, end }, within, pet ?? null),
    hidden: hiddenFor(profileId, start),
    app_url: process.env.APP_PUBLIC_URL || null,
  };
}

/** One weather icon per day: the most common mood that day (the latest wins a tie); a gap when none. */
function weatherFor(days: string[], moods: { mood: string; at: string }[], tz: string) {
  return days.map((date) => {
    const today = moods.filter((m) => localDate(Date.parse(m.at), tz) === date);
    if (!today.length) return { date, mood: null as string | null, icon: null as string | null };
    const tally = new Map<string, number>();
    for (const m of today) tally.set(m.mood, (tally.get(m.mood) ?? 0) + 1);
    const top = Math.max(...tally.values());
    const mood = [...today].reverse().find((m) => tally.get(m.mood) === top)!.mood;
    return { date, mood, icon: WEATHER[mood] ?? null };
  });
}

/** Private stats: hidden on cards by default, sent only to their owner (PRD F11). */
function privateStats(
  profileId: number,
  r: { from: string; to: string; start: string; end: string },
  within: <T extends { at: string }>(rows: T[]) => T[],
  pet: { status: string; hp: number } | null,
) {
  const stress = within(db.query<{ stress: number; at: string }, [number, string, string]>(
    "SELECT stress, measured_at AS at FROM body_signals WHERE profile_id = ? AND stress IS NOT NULL AND measured_at >= ? AND measured_at < ?",
  ).all(profileId, r.from, r.to));
  const hrv = within(db.query<{ hrv: number; at: string }, [number, string, string]>(
    "SELECT hrv, measured_at AS at FROM body_signals WHERE profile_id = ? AND hrv IS NOT NULL AND measured_at >= ? AND measured_at < ?",
  ).all(profileId, r.from, r.to));
  const chats = within(db.query<{ at: string }, [number, string, string]>(
    "SELECT created_at AS at FROM messages WHERE profile_id = ? AND sender = 'user' AND created_at >= ? AND created_at < ?",
  ).all(profileId, r.from, r.to)).length;
  const note = db.query<{ title: string }, [number, string, string]>(
    "SELECT title FROM memories WHERE profile_id = ? AND memory_date >= ? AND memory_date <= ? ORDER BY memory_date DESC, id DESC LIMIT 1",
  ).get(profileId, r.start, r.end);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const stressAvg = avg(stress.map((s) => s.stress));
  const hrvAvg = avg(hrv.map((h) => h.hrv));
  return {
    stress: stressAvg == null ? null : levelOf(stressAvg),
    hrv: hrvAvg == null ? null : Math.round(hrvAvg),
    hp: pet && pet.status !== "dead" ? pet.hp : null,
    chat: chats,
    notes: note?.title ?? null,
  };
}

/** PATCH /api/replay/hidden: the eye toggles for one week. Only known stat names are accepted. */
export function saveHidden(profileId: number, week: unknown, hidden: unknown): { ok: true; hidden: string[] } | { ok: false; error: string; field: string } {
  const wk = weekFor(profileId, week);
  if (!wk || week === undefined) return { ok: false, error: "Choose a week (a date like 2026-11-25).", field: "week" };
  if (!Array.isArray(hidden) || !hidden.every((h) => typeof h === "string" && ALL_STATS.includes(h))) {
    return { ok: false, error: "Choose stats from the card.", field: "hidden" };
  }
  const list = [...new Set(hidden as string[])];
  db.query(
    `INSERT INTO replays (profile_id, week_start, hidden_stats) VALUES (?, ?, ?)
     ON CONFLICT (profile_id, week_start) DO UPDATE SET hidden_stats = excluded.hidden_stats`,
  ).run(profileId, wk.start, JSON.stringify(list));
  return { ok: true, hidden: list };
}
