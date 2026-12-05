// Reminders (prompt 4-A; PRD F03; TRD §5.7; App Flow S7, S15, Journey 3). No push notifications: due
// reminders are worked out lazily on GET /api/me (TRD rule 5: nothing depends on cron).
//
// Due = enabled, one of today's times has passed, not answered since that time, snooze passed, and not in
// quiet hours. Times are the user's local "HH:MM"; every comparison uses now(user).
// UI · C32–C34 (3 Dec): Short walk and custom reminders; Later = 30 min by default; Done returns BOBO's reaction;
// smart: nothing is due while a workout is detected right now or while rest mode is on.
import { db, writeTx } from "./db";
import { inQuietHours, iso, localDate, localMinutes, localToUtc, now } from "./clock";
import { createLog, REMINDER_TYPES } from "./care";

type ReminderType = (typeof REMINDER_TYPES)[number];
const MIN = 60_000;

// Team decision, 30 Nov: defaults for every account (users can change them).
export const REMINDER_DEFAULTS: Record<ReminderType, string[]> = {
  meal: ["12:30", "19:00"],
  water: ["10:00", "15:00"],
  rest: ["16:00"],
  sleep_winddown: ["22:30"],
  checkin: ["20:00"],
  walk: ["15:00"], // canvas S14a "Short walk 15:00"
};

// What BOBO asks. Kind, never blaming (PRD D23): "Have you eaten yet?", never "you skipped".
export const REMINDER_TEXT: Record<ReminderType, string> = {
  meal: "🍙 Have you eaten yet?", // App Flow Journey 3
  water: "💧 How about a glass of water?",
  rest: "🧘 Time for a little stretch?",
  sleep_winddown: "🌙 Time to start winding down?",
  checkin: "💛 How are you feeling right now?",
  walk: "🚶 Up for a short walk?",
};

// Done saves the matching log (TRD §5.7). The check-in opens S5 instead of saving a log.
const DONE_LOG: Record<ReminderType, string | null> = {
  meal: "meal", water: "water", rest: "rest", sleep_winddown: "sleep", checkin: null, walk: "exercise",
};

// BOBO's animated reaction on the phone and watch (C32, C52 #6). Kind words only (PRD D23).
export const REACTIONS = {
  done: { emote: "celebrate", text: "Yay! Thank you for looking after yourself." },
  later: { emote: "calm", text: "Okay! I'll ask again in a little while." },
  not_yet: { emote: "calm", text: "That's okay. Small steps count." },
} as const;

type Action = { kind: "later"; minutes: 15 | 30 | 60; label: string } | { kind: "log"; type: string; label: string };
type FollowUp = { question: string; options: { label: string; text: string; action?: Action }[] };
const remind30: Action = { kind: "later", minutes: 30, label: "Remind me in 30 min" };

// "Not yet" asks one follow-up and offers a smaller step (PRD F03). Meal wording from App Flow Journey 3.
export const FOLLOW_UP: Record<ReminderType, FollowUp> = {
  meal: {
    question: "Busy or not hungry?",
    options: [
      { label: "Busy", text: "Even a small snack counts. Remind you in 30 min?", action: remind30 },
      { label: "Not hungry", text: "No worries. Maybe a glass of water?", action: { kind: "log", type: "water", label: "Log a glass of water" } },
    ],
  },
  water: {
    question: "Busy or not thirsty?",
    options: [
      { label: "Busy", text: "Even a few sips count. Remind you in 30 min?", action: remind30 },
      { label: "Not thirsty", text: "That's okay. Maybe a sip with your next meal?" },
    ],
  },
  rest: {
    question: "Busy right now?",
    options: [
      { label: "Busy", text: "Even one slow breath counts. Remind you in 30 min?", action: remind30 },
      { label: "Feeling fine", text: "Good to hear. A quick shoulder roll is always there if you want it." },
    ],
  },
  sleep_winddown: {
    question: "Still busy, or not sleepy yet?",
    options: [
      { label: "Still busy", text: "Even five quiet minutes help. Remind you in 30 min?", action: remind30 },
      { label: "Not sleepy", text: "That's okay. Maybe dim the lights a little?" },
    ],
  },
  walk: {
    question: "Busy right now?",
    options: [
      { label: "Busy", text: "Even a stretch at your desk counts. Remind you in 30 min?", action: remind30 },
      { label: "Not today", text: "That's okay. Rest counts too." },
    ],
  },
  checkin: {
    question: "Not a good time?",
    options: [
      { label: "Busy", text: "No problem. Remind you in 30 min?", action: remind30 },
      { label: "Maybe later", text: "Okay. I'm here whenever you want to check in." },
    ],
  },
};

export const LATER_MINUTES = [15, 30, 60] as const;
const CHAT_CONTEXT_MS = 30 * MIN;

type Row = { type: string; enabled: number; times: string; snooze_until: string | null; last_response: string | null; last_response_at: string | null };
type Profile = {
  id: number; is_demo: number; clock_offset_ms: number; timezone: string; quiet_start: string; quiet_end: string;
  quiet_days?: string; rest_from?: string | null; rest_to?: string | null;
};
type CustomRow = { id: number; label: string; time: string; remind_at: string | null; snooze_until: string | null; closed_at: string | null; outcome: string | null };

const customRows = (profileId: number) =>
  db.query<CustomRow, [number]>("SELECT id, label, time, remind_at, snooze_until, closed_at, outcome FROM custom_reminders WHERE profile_id = ? ORDER BY remind_at, id").all(profileId);

// Smart reminders (C34): a workout reading in the last 15 min means the user is mid-workout.
const workingOut = (profileId: number, t: number) =>
  !!db.query("SELECT 1 FROM body_signals WHERE profile_id = ? AND workout = 1 AND measured_at > ? AND measured_at <= ?")
    .get(profileId, iso(t - 15 * MIN), iso(t));
const resting = (p: Profile, t: number) => !!p.rest_from && !!p.rest_to && Date.parse(p.rest_from) <= t && t < Date.parse(p.rest_to);

const rows = (profileId: number) =>
  db.query<Row, [number]>("SELECT type, enabled, times, snooze_until, last_response, last_response_at FROM reminders WHERE profile_id = ?").all(profileId);

const parseTimes = (json: string, type: ReminderType): string[] => {
  const list = JSON.parse(json) as string[];
  return list.length ? list : REMINDER_DEFAULTS[type]; // a row saved before 4-A has no times: the defaults apply
};

/** Each type's settings: a missing row means "on, default times". */
export function reminderSettings(profileId: number): Record<ReminderType, { enabled: boolean; times: string[] }> {
  const byType = new Map(rows(profileId).map((r) => [r.type, r]));
  return Object.fromEntries(REMINDER_TYPES.map((type) => {
    const r = byType.get(type);
    return [type, { enabled: r ? r.enabled === 1 : true, times: r ? parseTimes(r.times, type) : REMINDER_DEFAULTS[type] }];
  })) as Record<ReminderType, { enabled: boolean; times: string[] }>;
}

const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** The latest of today's times that has passed, and the moment it started; null before the first one. */
function currentSlot(times: string[], t: number, timeZone: string): { slot: string; start: number } | null {
  const nowMin = localMinutes(t, timeZone);
  const passed = times.filter((x) => toMinutes(x) <= nowMin).sort();
  const slot = passed.at(-1);
  if (!slot) return null;
  return { slot, start: Math.floor(t / MIN) * MIN - (nowMin - toMinutes(slot)) * MIN };
}

/** Reminders waiting right now, newest first (TRD §5.7). Empty in quiet hours. */
export type Due = { type: ReminderType | "custom"; text: string; slot: string; id?: number };

export function dueReminders(p: Profile, t: number): Due[] {
  const full = p.quiet_days === undefined ? loadProfile(p.id) ?? p : p; // callers with a short profile row
  // BOBO's own nudges wait out quiet hours, rest and workouts. Your one-time reminders don't: you chose that time.
  const hold = inQuietHours(t, full) || resting(full, t) || workingOut(p.id, t);
  const settings = reminderSettings(p.id);
  const byType = new Map(rows(p.id).map((r) => [r.type, r]));
  const due: Due[] = [];
  for (const type of hold ? [] : REMINDER_TYPES) {
    const s = settings[type];
    if (!s.enabled) continue; // disabled types never fire (PRD F03)
    const slot = currentSlot(s.times, t, p.timezone);
    if (!slot) continue;
    const r = byType.get(type);
    const answered = !!r?.last_response_at && Date.parse(r.last_response_at) >= slot.start;
    const snoozed = !!r?.snooze_until && Date.parse(r.snooze_until) > t;
    if (!answered && !snoozed) due.push({ type, text: REMINDER_TEXT[type], slot: slot.slot });
  }
  // Your own one-time reminders (team, 5 Dec): due from their time until answered or the end of that local day.
  for (const c of customRows(p.id)) {
    if (customState(c, t, p.timezone) !== "due") continue;
    if (c.snooze_until && Date.parse(c.snooze_until) > t) continue;
    due.push({ type: "custom", id: c.id, text: c.label, slot: c.time });
  }
  return due.sort((a, b) => b.slot.localeCompare(a.slot));
}

const loadProfile = (id: number) =>
  db.query<Profile, [number]>("SELECT id, is_demo, clock_offset_ms, timezone, quiet_start, quiet_end, quiet_days, rest_from, rest_to FROM profiles WHERE id = ?").get(id);

// A row is made the first time a type is answered or changed, starting from the defaults.
const ensureRow = (profileId: number, type: ReminderType) =>
  db.query("INSERT OR IGNORE INTO reminders (profile_id, type, enabled, times) VALUES (?, ?, 1, ?)")
    .run(profileId, type, JSON.stringify(REMINDER_DEFAULTS[type]));

export type Reply = "done" | "not_yet" | "later" | "chat";

/** S7 / S15 replies (PRD F03; TRD §5.7). */
export function respondToReminder(profileId: number, type: ReminderType, reply: Reply, minutes = 30) {
  const p = loadProfile(profileId);
  if (!p) return { status: 404 as const, error: "Account not found." };
  if (!reminderSettings(profileId)[type].enabled) return { status: 409 as const, error: "This reminder is turned off." };
  const t = now(p).getTime();

  let log: unknown;
  let unlocked: unknown;
  if (reply === "done" && DONE_LOG[type]) {
    // One log per reminder time: Done on the phone and then on the watch is a no-op the second time.
    const slot = currentSlot(reminderSettings(profileId)[type].times, t, p.timezone)?.slot ?? "any";
    const r = createLog(profileId, {
      type: DONE_LOG[type]!,
      value: null,
      client_time: iso(t),
      client_id: `rem-${type}-${localDate(t, p.timezone)}-${slot.replace(":", "")}`,
    });
    log = r?.log;
    unlocked = r?.unlocked;
  }

  writeTx(() => {
    ensureRow(profileId, type);
    if (reply === "later") {
      // Snoozed: not "answered", so it comes back when the snooze ends (App Flow Journey 3).
      db.query("UPDATE reminders SET last_response = 'later', last_response_at = NULL, snooze_until = ? WHERE profile_id = ? AND type = ?")
        .run(iso(t + minutes * MIN), profileId, type);
    } else {
      db.query("UPDATE reminders SET last_response = ?, last_response_at = ?, snooze_until = NULL WHERE profile_id = ? AND type = ?")
        .run(reply, iso(t), profileId, type);
    }
  });

  return {
    status: 200 as const,
    reminder: { type, reply },
    ...(reply !== "chat" ? { reaction: REACTIONS[reply] } : {}),
    ...(log ? { log, unlocked } : {}),
    ...(reply === "not_yet" ? { follow_up: FOLLOW_UP[type] } : {}),
    ...(reply === "done" && type === "checkin" ? { open: "/home/mood" } : {}),
    ...(reply === "chat" ? { open: "/chat" } : {}),
  };
}

/** For the chat context (PRD §10 step 2 "active reminder"): a reminder answered with Chat in the last 30 min. */
export function activeReminderLine(profileId: number, t: number): string | null {
  const r = db.query<{ type: ReminderType; last_response_at: string }, [number, string, string]>(
    `SELECT type, last_response_at FROM reminders
      WHERE profile_id = ? AND last_response = 'chat' AND last_response_at > ? AND last_response_at <= ?
      ORDER BY last_response_at DESC LIMIT 1`,
  ).get(profileId, iso(t - CHAT_CONTEXT_MS), iso(t));
  return r ? `- Reminder the user wants to talk about: ${REMINDER_TEXT[r.type]}` : null;
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Times a day per reminder type; GET /api/reminders sends it so Settings › Reminders uses the same number. */
export const TIMES_MAX = 4;

/** PATCH /api/reminders/:type { enabled?, times? } (TRD §10; PRD F03 "each type on/off, frequency"). */
export function updateReminder(profileId: number, type: ReminderType, body: Record<string, unknown>) {
  const keys = Object.keys(body);
  if (!keys.length) return { status: 400 as const, error: "Nothing to change." };
  const extra = keys.find((k) => k !== "enabled" && k !== "times");
  if (extra) return { status: 400 as const, error: "That can't be changed here.", field: extra };
  if ("enabled" in body && typeof body.enabled !== "boolean") return { status: 400 as const, error: "Choose on or off.", field: "enabled" };
  let times: string[] | undefined;
  if ("times" in body) {
    const list = body.times;
    if (!Array.isArray(list) || list.length < 1 || list.length > TIMES_MAX || !list.every((x) => typeof x === "string" && HHMM.test(x)) || new Set(list).size !== list.length) {
      return { status: 400 as const, error: `Choose 1 to ${TIMES_MAX} different times, like 12:30.`, field: "times" };
    }
    times = [...(list as string[])].sort();
  }
  writeTx(() => {
    ensureRow(profileId, type);
    if (times) db.query("UPDATE reminders SET times = ? WHERE profile_id = ? AND type = ?").run(JSON.stringify(times), profileId, type);
    if ("enabled" in body) db.query("UPDATE reminders SET enabled = ? WHERE profile_id = ? AND type = ?").run(body.enabled ? 1 : 0, profileId, type);
  });
  return { status: 200 as const, reminder: { type, ...reminderSettings(profileId)[type] } };
}

export const isReminderType = (x: string): x is ReminderType => (REMINDER_TYPES as readonly string[]).includes(x);

// ---------- Your own reminders: one-time, added on Home (team decision, 5 Dec 2026; was UI · C33 daily) ----------
// Upcoming → due at its time (Done / Not yet / Later, phone and watch) → history once answered, or "passed" when its
// local day ends unanswered. Worked out on every read from now(user): nothing depends on cron (TRD rule 5).

const MAX_CUSTOM = 6; // upcoming or due at once
const MAX_DAYS_AHEAD = 30;
const LABEL_MAX = 30; // letters
/** Sent with the list so the phone's form uses the same limits (no copy of these numbers in the browser). */
const LIMITS = { label_max: LABEL_MAX, days_ahead: MAX_DAYS_AHEAD, max_active: MAX_CUSTOM };
const HISTORY = 20; // newest past reminders shown under the 🔔
const DAY = 24 * 60 * MIN;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** End of the local day of `ms` (UTC ms of the next local midnight). */
function dayEnd(ms: number, timeZone: string): number {
  const next = new Date(Date.parse(`${localDate(ms, timeZone)}T00:00:00Z`) + DAY).toISOString().slice(0, 10);
  return localToUtc(next, 0, timeZone);
}

type CustomState = "upcoming" | "due" | "past";
function customState(c: CustomRow, t: number, timeZone: string): CustomState {
  if (c.closed_at || !c.remind_at) return "past";
  const at = Date.parse(c.remind_at);
  if (at > t) return "upcoming";
  const last = Math.max(at, c.snooze_until ? Date.parse(c.snooze_until) : 0); // a snooze past midnight keeps it for that day
  return t < dayEnd(last, timeZone) ? "due" : "past";
}

/**
 * GET /api/watch → reminders_today: your one-time reminders for today (upcoming and due), soonest first.
 * One set for a later day appears on the watch on its own date (team decision, 5 Dec 2026).
 */
export function customToday(profileId: number, t: number, timeZone: string) {
  const today = localDate(t, timeZone);
  return customRows(profileId)
    .map((c) => ({ c, state: customState(c, t, timeZone) }))
    .filter(({ c, state }) => state === "due" || (state === "upcoming" && localDate(Date.parse(c.remind_at!), timeZone) === today))
    .map(({ c, state }) => ({ id: c.id, label: c.label, time: c.time, remind_at: c.remind_at, due: state === "due" }));
}

/** GET /api/reminders → custom: upcoming (soonest first, due ones included) and history (newest first). */
export function customReminderList(profileId: number) {
  const p = loadProfile(profileId);
  if (!p) return { upcoming: [], history: [], limits: LIMITS };
  const t = now(p).getTime();
  const rows = customRows(profileId).map((c) => ({ c, state: customState(c, t, p.timezone) }));
  const upcoming = rows.filter((x) => x.state !== "past")
    .map(({ c, state }) => ({ id: c.id, label: c.label, remind_at: c.remind_at, due: state === "due" }));
  const history = rows.filter((x) => x.state === "past")
    .map(({ c }) => ({ id: c.id, label: c.label, remind_at: c.remind_at, outcome: c.outcome ?? "passed", closed_at: c.closed_at }))
    .sort((a, b) => (b.closed_at ?? b.remind_at ?? "").localeCompare(a.closed_at ?? a.remind_at ?? ""))
    .slice(0, HISTORY);
  return { upcoming, history, limits: LIMITS };
}

function checkLabel(label: unknown): string | null {
  if (typeof label !== "string") return null;
  const v = label.trim();
  return v && [...v].length <= LABEL_MAX && !/\p{Cc}/u.test(v) ? v : null;
}

/** POST /api/reminders { label, date: "YYYY-MM-DD", time: "HH:MM" } — the user's local date and time. */
export function addCustomReminder(profileId: number, body: Record<string, unknown>) {
  const extra = Object.keys(body).find((k) => !["label", "date", "time"].includes(k));
  if (extra) return { status: 400 as const, error: "That can't be changed here.", field: extra };
  const label = checkLabel(body.label);
  if (!label) return { status: 400 as const, error: `Give it a short name (up to ${LABEL_MAX} letters).`, field: "label" };
  if (typeof body.date !== "string" || !DATE_RE.test(body.date) || Number.isNaN(Date.parse(`${body.date}T00:00:00Z`))) {
    return { status: 400 as const, error: "Pick a date.", field: "date" };
  }
  if (typeof body.time !== "string" || !HHMM.test(body.time)) return { status: 400 as const, error: "Use a time like 12:30.", field: "time" };
  const p = loadProfile(profileId);
  if (!p) return { status: 404 as const, error: "Account not found." };
  const t = now(p).getTime();
  const at = localToUtc(body.date, toMinutes(body.time), p.timezone);
  if (at <= t) return { status: 400 as const, error: "Pick a time that hasn't passed yet.", field: "time" };
  if (at > t + MAX_DAYS_AHEAD * DAY) return { status: 400 as const, error: `Pick a day within ${MAX_DAYS_AHEAD} days.`, field: "date" };
  return writeTx(() => {
    const active = customRows(profileId).filter((c) => customState(c, t, p.timezone) !== "past").length;
    if (active >= MAX_CUSTOM) return { status: 409 as const, error: `Up to ${MAX_CUSTOM} reminders at a time.` };
    const row = db.query<{ id: number }, [number, string, string, string]>(
      "INSERT INTO custom_reminders (profile_id, label, time, remind_at) VALUES (?, ?, ?, ?) RETURNING id",
    ).get(profileId, label, body.time as string, iso(at))!;
    return { status: 201 as const, reminder: { id: row.id, label, remind_at: iso(at), due: false } };
  });
}

/** DELETE /api/reminders/custom/:id — cancel an upcoming one, or clear one from history. Own rows only. */
export function deleteCustomReminder(profileId: number, id: number) {
  const r = db.query("DELETE FROM custom_reminders WHERE id = ? AND profile_id = ?").run(id, profileId);
  return r.changes ? { status: 200 as const } : { status: 404 as const, error: "Reminder not found." };
}

/** POST /api/reminders/custom/:id/respond { reply: done | not_yet | later, minutes? }. No log: it's the user's own thing. */
export function respondToCustom(profileId: number, id: number, reply: "done" | "not_yet" | "later", minutes = 30) {
  const p = loadProfile(profileId);
  if (!p) return { status: 404 as const, error: "Account not found." };
  const t = now(p).getTime();
  return writeTx(() => {
    const c = db.query<CustomRow, [number, number]>("SELECT id, label, time, remind_at, snooze_until, closed_at, outcome FROM custom_reminders WHERE id = ? AND profile_id = ?").get(id, profileId);
    if (!c) return { status: 404 as const, error: "Reminder not found." };
    if (customState(c, t, p.timezone) !== "due") return { status: 409 as const, error: "This reminder isn't waiting right now." };
    if (reply === "later") {
      db.query("UPDATE custom_reminders SET last_response = 'later', snooze_until = ? WHERE id = ?").run(iso(t + minutes * MIN), id);
    } else {
      // Done or Not yet: it's answered, so it moves to history (one-time, 5 Dec).
      db.query("UPDATE custom_reminders SET last_response = ?, last_response_at = ?, snooze_until = NULL, closed_at = ?, outcome = ? WHERE id = ?").run(reply, iso(t), iso(t), reply, id);
    }
    return { status: 200 as const, reminder: { type: "custom", id, reply }, reaction: REACTIONS[reply] };
  });
}
