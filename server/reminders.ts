// Reminders (prompt 4-A; PRD F03; TRD §5.7; App Flow S7, S15, Journey 3). No push notifications: due
// reminders are worked out lazily on GET /api/me (TRD rule 5: nothing depends on cron).
//
// Due = enabled, one of today's times has passed, not answered since that time, snooze passed, and not in
// quiet hours. Times are the user's local "HH:MM"; every comparison uses now(user).
// UI · C32–C34 (3 Dec): Short walk and custom reminders; Later = 30 min by default; Done returns BOBO's reaction;
// smart: nothing is due while a workout is detected right now or while rest mode is on.
import { db, writeTx } from "./db";
import { inQuietHours, iso, localDate, localMinutes, now } from "./clock";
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
type CustomRow = { id: number; label: string; time: string; enabled: number; snooze_until: string | null; last_response_at: string | null };

const customRows = (profileId: number) =>
  db.query<CustomRow, [number]>("SELECT id, label, time, enabled, snooze_until, last_response_at FROM custom_reminders WHERE profile_id = ? ORDER BY time, id").all(profileId);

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
  if (inQuietHours(t, full) || resting(full, t) || workingOut(p.id, t)) return [];
  const settings = reminderSettings(p.id);
  const byType = new Map(rows(p.id).map((r) => [r.type, r]));
  const due: Due[] = [];
  for (const type of REMINDER_TYPES) {
    const s = settings[type];
    if (!s.enabled) continue; // disabled types never fire (PRD F03)
    const slot = currentSlot(s.times, t, p.timezone);
    if (!slot) continue;
    const r = byType.get(type);
    const answered = !!r?.last_response_at && Date.parse(r.last_response_at) >= slot.start;
    const snoozed = !!r?.snooze_until && Date.parse(r.snooze_until) > t;
    if (!answered && !snoozed) due.push({ type, text: REMINDER_TEXT[type], slot: slot.slot });
  }
  for (const c of customRows(p.id)) {
    if (!c.enabled) continue;
    const slot = currentSlot([c.time], t, p.timezone);
    if (!slot) continue;
    const answered = !!c.last_response_at && Date.parse(c.last_response_at) >= slot.start;
    const snoozed = !!c.snooze_until && Date.parse(c.snooze_until) > t;
    if (!answered && !snoozed) due.push({ type: "custom", id: c.id, text: c.label, slot: slot.slot });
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
    if (!Array.isArray(list) || list.length < 1 || list.length > 4 || !list.every((x) => typeof x === "string" && HHMM.test(x)) || new Set(list).size !== list.length) {
      return { status: 400 as const, error: "Choose 1 to 4 different times, like 12:30.", field: "times" };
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

// ---------- Custom reminders (UI · C33: "Add a reminder", label + time) ----------

const MAX_CUSTOM = 6;

export function customReminderList(profileId: number) {
  return customRows(profileId).map((c) => ({ id: c.id, label: c.label, time: c.time, enabled: c.enabled === 1 }));
}

function checkLabel(label: unknown): string | null {
  if (typeof label !== "string") return null;
  const v = label.trim();
  return v && [...v].length <= 30 && !/\p{Cc}/u.test(v) ? v : null;
}

/** POST /api/reminders { label, time } */
export function addCustomReminder(profileId: number, body: Record<string, unknown>) {
  const extra = Object.keys(body).find((k) => k !== "label" && k !== "time");
  if (extra) return { status: 400 as const, error: "That can't be changed here.", field: extra };
  const label = checkLabel(body.label);
  if (!label) return { status: 400 as const, error: "Give it a short name (up to 30 letters).", field: "label" };
  if (typeof body.time !== "string" || !HHMM.test(body.time)) return { status: 400 as const, error: "Use a time like 12:30.", field: "time" };
  return writeTx(() => {
    const n = (db.query<{ n: number }, [number]>("SELECT count(*) AS n FROM custom_reminders WHERE profile_id = ?").get(profileId)!).n;
    if (n >= MAX_CUSTOM) return { status: 409 as const, error: `Up to ${MAX_CUSTOM} of your own reminders.` };
    const row = db.query<{ id: number }, [number, string, string]>(
      "INSERT INTO custom_reminders (profile_id, label, time) VALUES (?, ?, ?) RETURNING id",
    ).get(profileId, label, body.time as string)!;
    return { status: 201 as const, reminder: { id: row.id, label, time: body.time as string, enabled: true } };
  });
}

/** PATCH /api/reminders/custom/:id { label?, time?, enabled? } — own rows only. */
export function updateCustomReminder(profileId: number, id: number, body: Record<string, unknown>) {
  const keys = Object.keys(body);
  if (!keys.length) return { status: 400 as const, error: "Nothing to change." };
  const extra = keys.find((k) => !["label", "time", "enabled"].includes(k));
  if (extra) return { status: 400 as const, error: "That can't be changed here.", field: extra };
  const label = "label" in body ? checkLabel(body.label) : undefined;
  if (label === null) return { status: 400 as const, error: "Give it a short name (up to 30 letters).", field: "label" };
  if ("time" in body && (typeof body.time !== "string" || !HHMM.test(body.time))) return { status: 400 as const, error: "Use a time like 12:30.", field: "time" };
  if ("enabled" in body && typeof body.enabled !== "boolean") return { status: 400 as const, error: "Choose on or off.", field: "enabled" };
  return writeTx(() => {
    if (!db.query("SELECT 1 FROM custom_reminders WHERE id = ? AND profile_id = ?").get(id, profileId)) return { status: 404 as const, error: "Reminder not found." };
    if (label) db.query("UPDATE custom_reminders SET label = ? WHERE id = ?").run(label, id);
    if ("time" in body) db.query("UPDATE custom_reminders SET time = ? WHERE id = ?").run(body.time as string, id);
    if ("enabled" in body) db.query("UPDATE custom_reminders SET enabled = ? WHERE id = ?").run(body.enabled ? 1 : 0, id);
    return { status: 200 as const, reminder: customReminderList(profileId).find((c) => c.id === id)! };
  });
}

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
    if (!db.query("SELECT 1 FROM custom_reminders WHERE id = ? AND profile_id = ?").get(id, profileId)) return { status: 404 as const, error: "Reminder not found." };
    if (reply === "later") {
      db.query("UPDATE custom_reminders SET last_response = 'later', last_response_at = NULL, snooze_until = ? WHERE id = ?").run(iso(t + minutes * MIN), id);
    } else {
      db.query("UPDATE custom_reminders SET last_response = ?, last_response_at = ?, snooze_until = NULL WHERE id = ?").run(reply, iso(t), id);
    }
    return { status: 200 as const, reminder: { type: "custom", id, reply }, reaction: REACTIONS[reply] };
  });
}
