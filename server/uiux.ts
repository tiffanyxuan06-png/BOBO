// UI/UX sync routes (Phase 2, 3 Dec 2026): watch simulator, detected activity, devices, profile, weekly recap,
// data export and Body Week / Month (PRD C37, C38, C41, C46, C52, C53; TRD §8, §10 "Added 3 Dec").
//
// Every function reads and writes only the signed-in user's rows (CLAUDE.md rule 5). The watch and Apple Health
// stay a labelled simulator over the demo watch data (PRD D1 / D4 / D14): nothing here talks to a real device.
import { db, writeTx } from "./db";
import { iso, localDate, now } from "./clock";
import { addDays, dayView, loadProfile as bodyProfile, stressLevel } from "./body";
import { createLog, growthView, LEVELS, QUESTS } from "./care";
import { petView, settle } from "./hp";
import { customToday, dueReminders, reminderSettings } from "./reminders";
import { friendCode } from "./friends";
import { clearWatchToken, watchLink } from "./watch_sync";

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type Clock = { id: number; is_demo: number; clock_offset_ms: number; timezone: string };
const clock = (id: number) =>
  db.query<Clock, [number]>("SELECT id, is_demo, clock_offset_ms, timezone FROM profiles WHERE id = ?").get(id);

// ---------- Devices (C38, simulated) ----------

const KCAL_PER_STEP = 0.04; // watch Activity "≈ kcal est.": a rough estimate from steps, shown as an estimate
type Devices = { connected: boolean; sleep: boolean; heart: boolean; steps: boolean; workouts: boolean };
const DATA_KEYS = ["sleep", "heart", "steps", "workouts"] as const;

export function devicesOf(profileId: number): Devices {
  const row = db.query<{ devices: string }, [number]>("SELECT devices FROM profiles WHERE id = ?").get(profileId);
  return { connected: true, sleep: true, heart: true, steps: true, workouts: true, ...(row ? JSON.parse(row.devices) : {}) };
}
const devicesView = (d: Devices, profileId: number) => ({
  simulated: true, // the "Sync now" demo week; the real watch is watch_link (iOS Shortcut, 5 Dec)
  watch_link: watchLink(profileId),
  devices: [{ id: "apple_watch", name: "Apple Watch" }, { id: "apple_health", name: "Apple Health" }],
  connected: d.connected,
  data: { sleep: d.sleep, heart: d.heart, steps: d.steps, workouts: d.workouts },
});

export function getDevices(profileId: number) {
  return devicesView(devicesOf(profileId), profileId);
}

/** PATCH /api/devices { data: { sleep?, heart?, steps?, workouts? }, connected?: true } */
export function patchDevices(profileId: number, body: Record<string, unknown>) {
  const keys = Object.keys(body);
  if (!keys.length || keys.some((k) => k !== "data" && k !== "connected")) return { status: 400 as const, error: "That can't be changed here." };
  const d = devicesOf(profileId);
  if ("connected" in body) {
    if (body.connected !== true) return { status: 400 as const, error: "Use Disconnect to turn it off.", field: "connected" };
    d.connected = true;
  }
  if ("data" in body) {
    const data = body.data;
    if (!data || typeof data !== "object" || Array.isArray(data)) return { status: 400 as const, error: "Choose what BOBO can read.", field: "data" };
    for (const [k, v] of Object.entries(data)) {
      if (!(DATA_KEYS as readonly string[]).includes(k) || typeof v !== "boolean") return { status: 400 as const, error: "Choose what BOBO can read.", field: "data" };
      d[k as (typeof DATA_KEYS)[number]] = v;
    }
  }
  db.query("UPDATE profiles SET devices = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(d), new Date().toISOString(), profileId);
  return { status: 200 as const, ...devicesView(d, profileId) };
}

/** POST /api/devices/disconnect: BOBO stops reading watch data (the rows stay until the user deletes them). */
export function disconnectDevices(profileId: number) {
  const d = { ...devicesOf(profileId), connected: false };
  db.query("UPDATE profiles SET devices = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(d), new Date().toISOString(), profileId);
  clearWatchToken(profileId); // the iPhone Shortcut stops working too
  return { status: 200 as const, ...devicesView(d, profileId) };
}

// ---------- Body Week / Month (C37) ----------

/** GET /api/body?range=week|month&date= : one row per local day ending at `date` (default today). Gaps stay null. */
export function bodyRange(profileId: number, range: string, date: string | null) {
  const p = bodyProfile(profileId);
  if (!p) return { status: 404 as const, error: "Account not found." };
  if (range !== "week" && range !== "month") return { status: 400 as const, error: "Choose day, week or month.", field: "range" };
  const t = now(p).getTime();
  const today = localDate(t, p.timezone);
  const end = date ?? today;
  if (!DATE_RE.test(end) || Number.isNaN(Date.parse(`${end}T00:00:00Z`))) return { status: 400 as const, error: "Choose a day.", field: "date" };
  const span = range === "week" ? 7 : 30;
  const connected = devicesOf(profileId).connected;
  const dates = Array.from({ length: span }, (_, i) => addDays(end, i - span + 1));
  // Days with any care log (meal, water, rest...), in the account's own time zone: one query for the whole span.
  const loggedDays = new Set(db.query<{ logged_at: string }, [number, string, string]>(
    "SELECT logged_at FROM logs WHERE profile_id = ? AND logged_at >= ? AND logged_at < ?",
  ).all(profileId, `${addDays(dates[0], -1)}T00:00:00Z`, `${addDays(end, 2)}T00:00:00Z`).map((l) => localDate(Date.parse(l.logged_at), p.timezone)));
  const days = dates.map((d) => {
    const v = dayView(p, d, t);
    const stress = connected ? v.signals.filter((s) => s.stress != null).map((s) => s.stress!) : [];
    const avg = stress.length ? Math.round(stress.reduce((a, b) => a + b, 0) / stress.length) : null;
    return {
      date: d,
      avg_stress: avg,
      level: stressLevel(avg),
      hrv: connected ? v.hrv : null,
      sleep_minutes: connected ? v.summary.sleep_minutes : null,
      steps: connected ? v.summary.steps : null,
      workout_minutes: connected ? v.summary.workout_minutes : null,
      mood: v.moods.at(-1)?.mood ?? null,
      cared: loggedDays.has(d) || v.moods.length > 0, // the Week board's "Days you cared for BOBO" (UI · C37)
    };
  });
  return { status: 200 as const, body: { range, date: end, today, connected, days } };
}

// ---------- Detected activity (C52 #1) ----------

type Block = { kind: "workout" | "sleep"; start: number; end: number };

/** Runs of workout / sleep readings (15-min steps) in the last 36 h, from data the user lets BOBO read. */
function blocks(profileId: number, t: number, d: Devices): Block[] {
  const rows = db.query<{ measured_at: string; workout: number | null; sleep_block: number | null }, [number, string, string]>(
    "SELECT measured_at, workout, sleep_block FROM body_signals WHERE profile_id = ? AND measured_at > ? AND measured_at <= ? ORDER BY measured_at",
  ).all(profileId, iso(t - 36 * 60 * MIN), iso(t));
  const out: Block[] = [];
  for (const kind of ["workout", "sleep"] as const) {
    if ((kind === "workout" && !d.workouts) || (kind === "sleep" && !d.sleep)) continue;
    let cur: Block | null = null;
    for (const r of rows) {
      const on = kind === "workout" ? r.workout === 1 : r.sleep_block === 1;
      if (!on) continue;
      const at = Date.parse(r.measured_at);
      if (cur && at - cur.end <= 15 * MIN) cur.end = at;
      else { cur = { kind, start: at, end: at }; out.push(cur); }
    }
  }
  return out;
}

const detectedRow = (r: { id: number; kind: string; start_at: string; end_at: string; status: string }) => ({
  id: r.id, kind: r.kind, start_at: r.start_at, end_at: r.end_at, status: r.status,
  minutes: Math.round((Date.parse(r.end_at) - Date.parse(r.start_at)) / MIN) + 15, // each reading covers 15 min
});

/** GET /api/detected: pending detections (made lazily from watch data, once per block). */
export function listDetected(profileId: number) {
  const p = clock(profileId);
  if (!p) return { status: 404 as const, error: "Account not found." };
  const t = now(p).getTime();
  const d = devicesOf(profileId);
  if (d.connected) {
    writeTx(() => {
      for (const b of blocks(profileId, t, d)) {
        // A block already offered (in any status) is matched by overlap, not by its start: the 36 h scan window
        // slides, so an old block's first readings drop out and its computed start moves (review, 3 Dec).
        const seen = db.query<{ id: number; status: string; end_at: string }, [number, string, string, string]>(
          "SELECT id, status, end_at FROM detected_activities WHERE profile_id = ? AND kind = ? AND start_at <= ? AND end_at >= ? ORDER BY id LIMIT 1",
        ).get(profileId, b.kind, iso(b.end), iso(b.start - 15 * MIN));
        if (!seen) {
          db.query("INSERT OR IGNORE INTO detected_activities (profile_id, kind, start_at, end_at) VALUES (?, ?, ?, ?)")
            .run(profileId, b.kind, iso(b.start), iso(b.end));
        } else if (seen.status === "pending" && Date.parse(seen.end_at) < b.end) {
          db.query("UPDATE detected_activities SET end_at = ? WHERE id = ?").run(iso(b.end), seen.id);
        }
      }
    });
  }
  const rows = db.query<{ id: number; kind: string; start_at: string; end_at: string; status: string }, [number]>(
    "SELECT id, kind, start_at, end_at, status FROM detected_activities WHERE profile_id = ? AND status = 'pending' ORDER BY start_at DESC",
  ).all(profileId);
  // Only kinds the user still lets BOBO read (Devices toggles).
  const allowed = (k: string) => (k === "workout" ? d.workouts : d.sleep);
  return { status: 200 as const, detected: d.connected ? rows.filter((r) => allowed(r.kind)).map(detectedRow) : [] };
}

/** POST /api/detected/:id { action: confirm | dismiss }. Confirm saves the matching log (exercise / sleep). */
export function actOnDetected(profileId: number, id: number, action: unknown) {
  if (action !== "confirm" && action !== "dismiss") return { status: 400 as const, error: "Choose Log it or Not me.", field: "action" };
  const row = db.query<{ id: number; kind: string; start_at: string; status: string }, [number, number]>(
    "SELECT id, kind, start_at, status FROM detected_activities WHERE id = ? AND profile_id = ?",
  ).get(id, profileId);
  if (!row) return { status: 404 as const, error: "Not found." };
  if (row.status !== "pending") return { status: 409 as const, error: "Already answered." };
  const d = devicesOf(profileId);
  if (!d.connected || !(row.kind === "workout" ? d.workouts : d.sleep)) return { status: 409 as const, error: "BOBO isn't reading this data right now." };
  if (action === "dismiss") {
    db.query("UPDATE detected_activities SET status = 'dismissed' WHERE id = ?").run(id);
    return { status: 200 as const, detected: { id, status: "dismissed" } };
  }
  const r = createLog(profileId, { type: row.kind === "workout" ? "exercise" : "sleep", value: null, client_time: row.start_at, client_id: `det-${id}` });
  if (!r) return { status: 404 as const, error: "Account not found." };
  db.query("UPDATE detected_activities SET status = 'confirmed', log_id = ? WHERE id = ? AND status = 'pending'").run(r.log.id, id);
  return { status: 200 as const, detected: { id, status: "confirmed" }, log: r.log, pet: r.pet, growth: r.growth };
}

// ---------- Watch simulator (C52) ----------

/** GET /api/watch: everything the 7 watch features show, from the same server state as the phone. */
export function watchState(profileId: number) {
  settle(profileId);
  const p = bodyProfile(profileId);
  const c = clock(profileId);
  if (!p || !c) return { status: 404 as const, error: "Account not found." };
  const t = now(c).getTime();
  const d = devicesOf(profileId);
  const pet = petView(profileId);
  const latest = d.connected && d.heart
    ? db.query<{ stress: number; hrv: number | null; measured_at: string }, [number, string]>(
        "SELECT stress, hrv, measured_at FROM body_signals WHERE profile_id = ? AND stress IS NOT NULL AND measured_at <= ? ORDER BY measured_at DESC LIMIT 1",
      ).get(profileId, iso(t))
    : null;
  // Live stress (4 Dec): the last 12 readings up to now, oldest first, for the watch's trend line.
  const recent = latest
    ? db.query<{ stress: number }, [number, string]>(
        "SELECT stress FROM body_signals WHERE profile_id = ? AND stress IS NOT NULL AND measured_at <= ? ORDER BY measured_at DESC LIMIT 12",
      ).all(profileId, iso(t)).map((r) => r.stress).reverse()
    : [];
  const today = d.connected ? dayView(p, localDate(t, c.timezone), t).summary : null;
  // Watch Health (team picture, 4 Dec 2026): HRV over the 7 days ending today, each day's average (null = no reading).
  const hrvWeek = d.connected && d.heart
    ? Array.from({ length: 7 }, (_, i) => addDays(localDate(t, c.timezone), i - 6)).map((date) => ({ date, hrv: dayView(p, date, t).hrv }))
    : [];
  // Active minutes (review, 4 Dec): the watch's workouts plus activities timed by hand on the watch (Start / Stop
  // saves an exercise log whose value is the minutes). Phone exercise logs carry no minutes, so they add nothing.
  const day = localDate(t, c.timezone);
  const manual = db.query<{ value: string | null; logged_at: string }, [number, string, string]>(
    "SELECT value, logged_at FROM logs WHERE profile_id = ? AND type = 'exercise' AND logged_at > ? AND logged_at <= ?",
  ).all(profileId, iso(t - 2 * DAY), iso(t))
    .filter((l) => localDate(Date.parse(l.logged_at), c.timezone) === day && /^\d{1,3}$/.test(l.value ?? ""))
    .reduce((sum, l) => sum + Number(l.value), 0);
  const watchMinutes = today && d.workouts ? today.workout_minutes : null;
  const activeMinutes = watchMinutes == null && !manual ? null : (watchMinutes ?? 0) + manual;
  const full =db.query<{ id: number; is_demo: number; clock_offset_ms: number; timezone: string; quiet_start: string; quiet_end: string; quiet_days: string; rest_from: string | null; rest_to: string | null }, [number]>(
    "SELECT id, is_demo, clock_offset_ms, timezone, quiet_start, quiet_end, quiet_days, rest_from, rest_to FROM profiles WHERE id = ?",
  ).get(profileId)!;
  const prefs = db.query<{ watch_pack: string; watch_clock_24h: number; watch_night_look: number }, [number]>(
    "SELECT watch_pack, watch_clock_24h, watch_night_look FROM profiles WHERE id = ?",
  ).get(profileId)!;
  const link = watchLink(profileId);
  return {
    status: 200 as const,
    simulated: link.synced_at == null, // false once a real Apple Watch has synced through the Shortcut (5 Dec)
    synced_at: link.synced_at,
    now: iso(t),
    pet: pet ? { name: pet.name, colour: pet.colour, status: pet.status, revive: pet.revive } : null,
    hp: pet?.hp ?? null,
    hp_segments: pet ? Math.round(pet.hp / 10) : 0,
    revives_left: pet?.revives_left ?? 0,
    level: growthView(profileId).level,
    stress: { level: stressLevel(latest?.stress ?? null), value: latest?.stress ?? null, hrv: latest?.hrv ?? null, measured_at: latest?.measured_at ?? null, recent, hrv_week: hrvWeek },
    next_reminder: dueReminders(full, t)[0] ?? null,
    reminders_today: customToday(profileId, t, c.timezone), // your one-time reminders for today (5 Dec)
    today: {
      steps: today && d.steps ? today.steps : null,
      kcal_est: today && d.steps && today.steps != null ? Math.round(today.steps * KCAL_PER_STEP) : null,
      sleep_minutes: today && d.sleep ? today.sleep_minutes : null,
      workout_minutes: activeMinutes,
      active_kcal: today && d.steps ? today.active_kcal : null, // Apple's active energy; null → the watch estimates from steps
    },
    logs_today: logsToday(profileId, t, c.timezone, activeMinutes),
    friend: newestNudge(profileId),
    clock: { h24: prefs.watch_clock_24h === 1, night_look: prefs.watch_night_look === 1 },
    pack: prefs.watch_pack,
  };
}

// Canvas WatchF4Log: today's count of each quick-log type. The goal is the number of that reminder's times the
// user has set (Settings › Reminders), so the watch never invents a target; types with no reminder have no goal.
const LOG_REMINDER = { meal: "meal", water: "water", rest: "rest" } as const;
function logsToday(profileId: number, t: number, timeZone: string, workoutMinutes: number | null) {
  const day = localDate(t, timeZone);
  const rows = db.query<{ type: string; logged_at: string }, [number, string, string]>(
    "SELECT type, logged_at FROM logs WHERE profile_id = ? AND logged_at > ? AND logged_at <= ?",
  ).all(profileId, iso(t - 2 * DAY), iso(t)).filter((r) => localDate(Date.parse(r.logged_at), timeZone) === day);
  const countOf = (type: string) => rows.filter((r) => r.type === type).length;
  const settings = reminderSettings(profileId);
  const goal = (type: keyof typeof LOG_REMINDER) => (settings[LOG_REMINDER[type]].enabled ? settings[LOG_REMINDER[type]].times.length : null);
  return {
    meal: { count: countOf("meal"), goal: goal("meal") },
    // Water uses the phone's "Drink water" quest target, so the watch and phone show the same goal (yj, 5 Dec 2026).
    water: { count: countOf("water"), goal: QUESTS.find((q) => q.type === "drink_water")!.need },
    rest: { count: countOf("rest"), goal: goal("rest") },
    exercise: { count: countOf("exercise"), minutes: workoutMinutes },
  };
}

// Canvas WatchFriends: the newest unread nudge to this user, with the sender's BOBO from friend_cards_full only
// (the view friends may see; Backend Schema §4), so the watch can draw the friend's BOBO in their garden.
function newestNudge(profileId: number) {
  const n = db.query<{ id: number; type: string; from: string; from_id: number }, [number]>(
    `SELECT n.id, n.type, u.username AS "from", n.from_profile_id AS from_id
       FROM nudges n JOIN users u ON u.id = n.from_profile_id
      WHERE n.to_profile_id = ? AND n.read_at IS NULL ORDER BY n.created_at DESC, n.id DESC LIMIT 1`,
  ).get(profileId);
  if (!n) return null;
  const card = db.query<{ pet_name: string | null; colour: string | null }, [number, number]>(
    "SELECT pet_name, colour FROM friend_cards_full WHERE viewer_id = ? AND friend_id = ?",
  ).get(profileId, n.from_id);
  return { id: n.id, type: n.type, from: n.from, pet: card?.pet_name ? { name: card.pet_name, colour: card.colour } : null };
}

// ---------- Profile (C46; "days with BOBO" by yj, 5 Dec 2026) ----------

const MOOD_WORD: Record<string, string> = { happy: "Happy", calm: "Calm", tired: "Tired", stressed: "Stressed", sad: "Sad", angry: "Angry" };

/** The user's last check-in on each of the 7 local days ending today (null = no check-in, never a "missed" mark). */
function weekMoods(p: Clock, t: number, end = localDate(t, p.timezone)) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(end, i - 6));
  const rows = db.query<{ mood: string; logged_at: string }, [number, string, string]>(
    "SELECT mood, logged_at FROM moods WHERE profile_id = ? AND source = 'user' AND logged_at > ? AND logged_at <= ? ORDER BY logged_at",
  ).all(p.id, iso(Date.parse(`${days[0]}T00:00:00Z`) - DAY), iso(t));
  const byDay = new Map<string, string>();
  for (const r of rows) byDay.set(localDate(Date.parse(r.logged_at), p.timezone), r.mood);
  // before_start: a day before the account existed (Home greys it out; yj, 5 Dec 2026). A day with a check-in never is.
  const joined = db.query<{ created_at: string }, [number]>("SELECT created_at FROM users WHERE id = ?").get(p.id)?.created_at;
  const firstDay = joined ? localDate(Date.parse(joined), p.timezone) : null;
  return days.map((date) => {
    const mood = byDay.get(date) ?? null;
    return { date, mood, before_start: !mood && firstDay != null && date < firstDay };
  });
}

// Days with BOBO (yj, 5 Dec 2026; replaces the 4 Dec day streak): local days since sign-up, today included.
// It only grows: no streak, nothing to lose by missing a day (CLAUDE.md rule 1, PRD D23).
function daysWithBobo(p: Clock, t: number, joinedIso: string) {
  const day = (ms: number) => Date.parse(`${localDate(ms, p.timezone)}T00:00:00Z`);
  return Math.max(1, Math.round((day(t) - day(Date.parse(joinedIso))) / DAY) + 1);
}

// How far BOBO is from this level to the next, 0–100 (the Profile progress bar); 100 at the top level.
function levelPct(g: { points: number; level: number; next_at: number | null }) {
  if (g.next_at == null) return 100;
  const from = LEVELS[g.level - 1] ?? 0;
  return Math.round(((g.points - from) / (g.next_at - from)) * 100);
}

export function profileView(profileId: number) {
  const c = clock(profileId);
  if (!c) return null;
  const t = now(c).getTime();
  const u = db.query<{ username: string; created_at: string; display_name: string | null; avatar_letter: string | null }, [number]>(
    "SELECT u.username, u.created_at, p.display_name, p.avatar_letter FROM users u JOIN profiles p ON p.id = u.id WHERE u.id = ?",
  ).get(profileId)!;
  const n = (sql: string) => (db.query<{ n: number }, [number]>(sql).get(profileId)!).n;
  const growth = growthView(profileId);
  const pet = petView(profileId);
  const name = u.display_name ?? u.username;
  return {
    name,
    username: u.username,
    avatar_letter: u.avatar_letter ?? name.slice(0, 1).toUpperCase(),
    joined: u.created_at.slice(0, 7),
    stats: {
      days: daysWithBobo(c, t, u.created_at),
      checkins: n("SELECT count(*) AS n FROM moods WHERE profile_id = ? AND source = 'user'"),
      memories: n("SELECT count(*) AS n FROM memories WHERE profile_id = ?"),
      friends: n("SELECT count(*) AS n FROM friendships WHERE status = 'accepted' AND (requester_id = ?1 OR addressee_id = ?1)"),
    },
    pet: pet ? { name: pet.name, colour: pet.colour, level: growth.level, to_next: growth.next_at == null ? null : growth.next_at - growth.points, level_pct: levelPct(growth), revives_left: pet.revives_left } : null,
    week_moods: weekMoods(c, t),
    friend_code: friendCode(profileId),
  };
}

/** PATCH /api/profile { name?, avatar_letter? } */
export function patchProfile(profileId: number, body: Record<string, unknown>) {
  const keys = Object.keys(body);
  if (!keys.length) return { status: 400 as const, error: "Nothing to change." };
  const extra = keys.find((k) => k !== "name" && k !== "avatar_letter");
  if (extra) return { status: 400 as const, error: "That can't be changed here.", field: extra };
  let name: string | undefined;
  if ("name" in body) {
    name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || [...name].length > 20 || /\p{Cc}/u.test(name)) return { status: 400 as const, error: "Use 1 to 20 characters.", field: "name" };
  }
  let letter: string | undefined;
  if ("avatar_letter" in body) {
    letter = typeof body.avatar_letter === "string" ? body.avatar_letter.trim().toUpperCase() : "";
    if (!/^[A-Z0-9]$/.test(letter)) return { status: 400 as const, error: "Choose one letter.", field: "avatar_letter" };
  }
  if (name !== undefined) db.query("UPDATE profiles SET display_name = ? WHERE id = ?").run(name, profileId);
  if (letter !== undefined) db.query("UPDATE profiles SET avatar_letter = ? WHERE id = ?").run(letter, profileId);
  return { status: 200 as const, ...profileView(profileId)! };
}

// ---------- Weekly recap (C41) ----------

/**
 * GET /api/recap?week=YYYY-MM-DD (the last day; default today): 4 slides from the user's own week.
 * Never stress, HRV, HP, chat text or memory notes (titles only).
 */
export function recap(profileId: number, week: string | null) {
  const c = clock(profileId);
  if (!c) return { status: 404 as const, error: "Account not found." };
  const t = now(c).getTime();
  const today = localDate(t, c.timezone);
  const end = week ?? today;
  if (!DATE_RE.test(end) || end > today) return { status: 400 as const, error: "Choose a week that has started.", field: "week" };
  const start = addDays(end, -6);
  const inWeek = (isoText: string) => { const d = localDate(Date.parse(isoText), c.timezone); return d >= start && d <= end; };
  const from = iso(Date.parse(`${start}T00:00:00Z`) - DAY);
  const to = iso(Math.min(t, Date.parse(`${end}T00:00:00Z`) + 2 * DAY));

  const strip = weekMoods(c, Math.min(t, Date.parse(`${end}T23:59:59Z`) + DAY), end);
  const moods = db.query<{ mood: string; logged_at: string }, [number, string, string]>(
    "SELECT mood, logged_at FROM moods WHERE profile_id = ? AND source = 'user' AND logged_at > ? AND logged_at <= ?",
  ).all(profileId, from, to).filter((m) => inWeek(m.logged_at));
  const tally = new Map<string, number>();
  for (const m of moods) tally.set(m.mood, (tally.get(m.mood) ?? 0) + 1);
  const top = [...tally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const memories = db.query<{ title: string; memory_date: string; mood: string | null; mood_source: string | null }, [number, string, string]>(
    "SELECT title, memory_date, mood, mood_source FROM memories WHERE profile_id = ? AND memory_date >= ? AND memory_date <= ? ORDER BY memory_date, id",
  ).all(profileId, start, end);
  const logs = db.query<{ type: string; logged_at: string }, [number, string, string]>(
    "SELECT type, logged_at FROM logs WHERE profile_id = ? AND logged_at > ? AND logged_at <= ?",
  ).all(profileId, from, to).filter((l) => inWeek(l.logged_at));
  const goodNights = new Set(logs.filter((l) => l.type === "sleep").map((l) => localDate(Date.parse(l.logged_at), c.timezone)));
  for (const s of db.query<{ measured_at: string }, [number, string, string]>(
    "SELECT measured_at FROM body_signals WHERE profile_id = ? AND sleep_block = 1 AND measured_at > ? AND measured_at <= ?",
  ).all(profileId, from, to)) if (inWeek(s.measured_at)) goodNights.add(localDate(Date.parse(s.measured_at), c.timezone));

  return {
    status: 200 as const,
    body: {
      week: { start, end },
      slides: [
        { kind: "week", start, end },
        { kind: "mood", word: top ? MOOD_WORD[top] : null, strip, days_checked: strip.filter((d) => d.mood).length },
        { kind: "memories", count: memories.length, titles: memories.map((m) => m.title), items: memories }, // items: canvas Recap rows (title, day, mood)
        { kind: "proud", checkins: moods.length, water: logs.filter((l) => l.type === "water").length, good_nights: goodNights.size },
      ],
    },
  };
}

// ---------- Your data: export (C53, PDPA) ----------

/** GET /api/data/export: everything the user owns, as one JSON file. No password hash, no sessions, no one else's rows. */
export function exportData(profileId: number) {
  const all = (sql: string) => db.query(sql).all(profileId);
  const account = db.query<{ username: string; email: string; created_at: string }, [number]>(
    "SELECT username, email, created_at FROM users WHERE id = ?",
  ).get(profileId);
  if (!account) return null;
  return {
    exported_at: new Date().toISOString(),
    account,
    settings: db.query(
      `SELECT timezone, quiet_start, quiet_end, quiet_days, quiet_hugs_through, memory_mode, memory_everything, music_on, sfx_on,
              reduced_motion, haptics_on, petals_on, watch_pack, watch_clock_24h, watch_night_look, display_name, avatar_letter, devices, growth_points, created_at
         FROM profiles WHERE id = ?`,
    ).get(profileId),
    pets: all("SELECT name, colour, hp, revives_left, status, born_at, died_at, cause, unlocked_items FROM pets WHERE profile_id = ?"),
    memorials: all("SELECT name, colour, born_at, died_at, cause, best_memory, items, revives_used FROM memorials WHERE profile_id = ?"),
    logs: all("SELECT type, value, source, logged_at, hp_given FROM logs WHERE profile_id = ? ORDER BY logged_at"),
    moods: all("SELECT mood, intensity, note, tags, share_weather, logged_at FROM moods WHERE profile_id = ? ORDER BY logged_at"),
    memories: all("SELECT title, text, mood, memory_date, created_at FROM memories WHERE profile_id = ? ORDER BY memory_date"),
    messages: all("SELECT sender, text, kind, created_at FROM messages WHERE profile_id = ? ORDER BY created_at"),
    reminders: all("SELECT type, enabled, times FROM reminders WHERE profile_id = ?"),
    custom_reminders: all("SELECT label, remind_at, closed_at, outcome FROM custom_reminders WHERE profile_id = ?"),
    body_signals: all("SELECT measured_at, stress, hrv, sleep_block, steps, workout, source FROM body_signals WHERE profile_id = ? ORDER BY measured_at"),
    // 6 Dec: the newer tables too. Apple Watch day totals, and the friend-chat messages YOU sent (a friend's own
    // words are theirs, the same line "Delete chat history" draws).
    watch_days: all("SELECT day, steps, active_kcal, exercise_minutes, sleep_minutes, synced_at FROM watch_days WHERE profile_id = ? ORDER BY day"),
    friend_messages: all("SELECT u.username AS \"to\", m.text, m.created_at FROM friend_messages m JOIN users u ON u.id = m.to_id WHERE m.from_id = ? ORDER BY m.id"),
    friends: all(
      `SELECT u.username FROM friendships f JOIN users u ON u.id = CASE WHEN f.requester_id = ?1 THEN f.addressee_id ELSE f.requester_id END
        WHERE f.status = 'accepted' AND (f.requester_id = ?1 OR f.addressee_id = ?1)`,
    ),
  };
}

