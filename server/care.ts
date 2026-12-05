// Care actions (prompt 2-B): logs, mood check-ins, HP recovery, growth + colour unlocks, daily quests.
// PRD F01, F02, F06, F08, F14; TRD §5.2 (recovery), §5.4 (growth), §5.5 (quests), §10.
//
// Every reward goes through reward_events first: INSERT … ON CONFLICT DO NOTHING RETURNING id, and
// growth / HP / items are added only if a row came back, in the same transaction (Backend Schema
// transaction rule 3, NFR07). Everything here runs inside withSettled(): one BEGIN IMMEDIATE
// transaction that settles the pet first.
import { db } from "./db";
import { iso, localDate } from "./clock";
import { livingPet, petView, wakeIn, withSettled, type Profile } from "./hp";

const HOUR = 3600_000;

// "other" = Something else on S6, with a short label (UI · C35).
export const LOG_TYPES = ["meal", "water", "exercise", "sleep", "rest", "study_break", "other"] as const;
export const MOODS = ["happy", "calm", "tired", "stressed", "sad", "angry"] as const;
export const REMINDER_TYPES = ["meal", "water", "rest", "sleep_winddown", "checkin", "walk"] as const;

// PRD F14 recovery table. Study break isn't in it: it saves and counts as care, but gives no HP.
const LOG_HP: Record<string, { hp: number; limit: "3h" | "day" }> = {
  meal: { hp: 20, limit: "3h" },
  sleep: { hp: 20, limit: "3h" },
  exercise: { hp: 20, limit: "day" },
  rest: { hp: 10, limit: "3h" },
  water: { hp: 10, limit: "3h" },
  study_break: { hp: 0, limit: "3h" },
  other: { hp: 0, limit: "3h" }, // Something else: counts as care, no HP
};
const MOOD_HP = 10;
const GROWTH = { quest: 10, checkin: 5, log: 2 }; // PRD F02
export const LEVELS = [30, 80, 150, 250, 400, 600, 850]; // TRD §5.4
// The 7 rainbow hue shifts (PRD F02), unlocked one per level. Names are ids for the front end.
export const COLOURS = ["red", "orange", "yellow", "green", "blue", "indigo", "violet"];

// PRD F06 quests; room items from TRD §5.5. drink_water needs 4 water logs ("Drink 4 glasses").
export const QUESTS = [
  { type: "eat_meal", log: "meal", need: 1, item: "picnic_blanket", hint: "Log a meal and this quest is done." },
  { type: "drink_water", log: "water", need: 4, item: null, hint: "Log 4 glasses of water and this quest is done." },
  { type: "take_rest", log: "rest", need: 1, item: "cozy_bedroom", hint: "Log a rest and this quest is done." },
] as const;

export type Unlocked = { colours: string[]; items: string[] };

// ---------- Rewards ----------

/** True only for the first call with this (kind, ref): the row is the proof the reward is new. */
function rewardOnce(profileId: number, kind: string, ref: string, amount: number, t: number): boolean {
  return !!db.query(
    `INSERT INTO reward_events (profile_id, kind, ref_id, amount, created_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT DO NOTHING RETURNING id`,
  ).get(profileId, kind, ref, amount, iso(t));
}

/** Growth never decreases. Each level reached unlocks its colour once, silently (TRD §5.4). */
function addGrowth(profileId: number, amount: number, t: number, unlocked: Unlocked): void {
  const { growth_points } = db.query<{ growth_points: number }, [number, number]>(
    "UPDATE profiles SET growth_points = growth_points + ? WHERE id = ? RETURNING growth_points",
  ).get(amount, profileId)!;
  LEVELS.forEach((needed, i) => {
    if (growth_points >= needed && rewardOnce(profileId, "colour", `level:${i + 1}`, 0, t)) {
      db.query("UPDATE profiles SET unlocked_colours = json_insert(unlocked_colours, '$[#]', ?) WHERE id = ?").run(COLOURS[i], profileId);
      unlocked.colours.push(COLOURS[i]);
    }
  });
}

/**
 * HP from a care action (PRD F14). A revived fainted BOBO wakes at 60 instead (TRD §5.3).
 * Returns whether the living pet could take it. Exported for chat (+5) and hugs (+10) later.
 */
export function giveHpIn(profileId: number, t: number, amount: number): { received: boolean; woke: boolean } {
  const pet = livingPet(profileId);
  if (!pet) return { received: false, woke: false };
  if (pet.status === "fainted") {
    const woke = wakeIn(profileId, t);
    return { received: woke, woke };
  }
  db.query("UPDATE pets SET hp = MIN(100, hp + ?), last_care_at = ? WHERE id = ?").run(amount, iso(t), pet.id);
  return { received: true, woke: false };
}

// ---------- Logs ----------

// TRD §10: client_time counts only if it is at most 2 min ahead and at most 72 h old; otherwise server time.
function acceptedTime(clientTime: unknown, t: number): number {
  const c = typeof clientTime === "string" ? Date.parse(clientTime) : NaN;
  if (Number.isNaN(c) || c > t + 2 * 60_000 || c < t - 72 * HOUR) return t;
  return c;
}

// Has a log of this type already earned its reward within the limit (3 h either side, or the same local day)?
function logLimited(p: Profile, type: string, at: number): boolean {
  const rewarded = (from: number, to: number) =>
    db.query<{ logged_at: string }, [number, string, string, string]>(
      `SELECT l.logged_at FROM logs l
         JOIN reward_events r ON r.profile_id = l.profile_id AND r.kind = 'growth' AND r.ref_id = 'log:' || l.id
        WHERE l.profile_id = ? AND l.type = ? AND l.logged_at > ? AND l.logged_at < ?`,
    ).all(p.id, type, iso(from), iso(to));
  if (LOG_HP[type].limit === "3h") return rewarded(at - 3 * HOUR, at + 3 * HOUR).length > 0;
  const day = localDate(at, p.timezone);
  return rewarded(at - 36 * HOUR, at + 36 * HOUR).some((l) => localDate(Date.parse(l.logged_at), p.timezone) === day);
}

type LogRow = { id: number; type: string; value: string | null; logged_at: string; hp_given: number };

export type LogInput = { type: string; value: string | null; client_time: unknown; client_id: string };

export function createLog(profileId: number, input: LogInput) {
  return withSettled(profileId, (p, t) => {
    const unlocked: Unlocked = { colours: [], items: [] };
    const existing = db.query<LogRow, [number, string]>(
      "SELECT id, type, value, logged_at, hp_given FROM logs WHERE profile_id = ? AND client_id = ?",
    ).get(p.id, input.client_id);
    if (existing) return { duplicate: true, log: existing, woke: false, unlocked, ...homeState(p, t) };

    const at = acceptedTime(input.client_time, t);
    const limited = logLimited(p, input.type, at);
    const { id } = db.query<{ id: number }, [number, string, string | null, string, string, string]>(
      "INSERT INTO logs (profile_id, type, value, source, logged_at, client_id, created_at) VALUES (?, ?, ?, 'manual', ?, ?, ?) RETURNING id",
    ).get(p.id, input.type, input.value, iso(at), input.client_id, new Date().toISOString())!;

    let hpGiven = 0;
    let woke = false;
    if (!limited && rewardOnce(p.id, "growth", `log:${id}`, GROWTH.log, t)) {
      addGrowth(p.id, GROWTH.log, t, unlocked);
      const amount = LOG_HP[input.type].hp;
      if (amount > 0 && livingPet(p.id) && rewardOnce(p.id, "hp", `log:${id}`, amount, t)) {
        const before = livingPet(p.id)!.hp;
        const r = giveHpIn(p.id, t, amount);
        woke = r.woke;
        // hp_given is what was really added (95 + 10 → 100 is 5), so Undo takes back exactly that. A wake to 60
        // is the revive, not this log's HP: it records 0 (review, 3 Dec).
        if (r.received && !woke) hpGiven = livingPet(p.id)!.hp - before;
      }
    }
    if (!woke) woke = giveHpIn(p.id, t, 0).woke; // any care action wakes a revived BOBO, even when limited
    if (hpGiven) db.query("UPDATE logs SET hp_given = ? WHERE id = ?").run(hpGiven, id);

    completeMatchingQuest(p, t, input.type, unlocked); // App Flow S6: the matching quest completes
    const log = db.query<LogRow, [number]>("SELECT id, type, value, logged_at, hp_given FROM logs WHERE id = ?").get(id)!;
    return { duplicate: false, log, woke, unlocked, ...homeState(p, t) };
  });
}

const UNDO_MS = 10_000; // the "Logged · Undo" toast (UI · C35)

/**
 * DELETE /api/logs/:id: Undo within 10 s of saving (real time, like the toast). A correction, not a loss: the log,
 * its reward rows, its HP and its growth points are taken back in one transaction, so log → undo can't farm rewards.
 */
export function undoLog(profileId: number, logId: number) {
  return withSettled(profileId, (p, t) => {
    const log = db.query<{ id: number; hp_given: number; created_at: string }, [number, number]>(
      "SELECT id, hp_given, created_at FROM logs WHERE id = ? AND profile_id = ? AND source = 'manual'",
    ).get(logId, p.id);
    if (!log) return { status: 404 as const, error: "Log not found." };
    if (Date.now() - Date.parse(log.created_at) > UNDO_MS) return { status: 409 as const, error: "It's too late to undo this one." };
    const growth = db.query<{ amount: number }, [number, string]>(
      "SELECT amount FROM reward_events WHERE profile_id = ? AND kind = 'growth' AND ref_id = ?",
    ).get(p.id, `log:${log.id}`);
    if (growth) db.query("UPDATE profiles SET growth_points = MAX(0, growth_points - ?) WHERE id = ?").run(growth.amount, p.id);
    const pet = livingPet(p.id);
    // Never down to 0 here: Undo is a correction and must not faint BOBO outside the HP engine.
    if (log.hp_given && pet?.status === "alive") db.query("UPDATE pets SET hp = MAX(1, hp - ?) WHERE id = ?").run(log.hp_given, pet.id);
    db.query("DELETE FROM reward_events WHERE profile_id = ? AND kind IN ('growth', 'hp') AND ref_id = ?").run(p.id, `log:${log.id}`);
    db.query("UPDATE detected_activities SET status = 'pending', log_id = NULL WHERE profile_id = ? AND log_id = ?").run(p.id, log.id);
    db.query("DELETE FROM logs WHERE id = ?").run(log.id);
    return { status: 200 as const, undone: log.id, ...homeState(p, t) };
  });
}

// ---------- Moods ----------

export type MoodInput = { mood: string; intensity: number; note: string | null; tags: string[]; share_weather?: boolean };

export function createMood(profileId: number, input: MoodInput) {
  return withSettled(profileId, (p, t) => {
    const unlocked: Unlocked = { colours: [], items: [] };
    const { id } = db.query<{ id: number }, [number, string, number, string | null, string, string, number]>(
      "INSERT INTO moods (profile_id, mood, intensity, note, tags, source, logged_at, share_weather) VALUES (?, ?, ?, ?, ?, 'user', ?, ?) RETURNING id",
    ).get(p.id, input.mood, input.intensity, input.note, JSON.stringify(input.tags), iso(t), input.share_weather === false ? 0 : 1)!;

    // Low check-in (PRD F08): Sad / Stressed / Angry at 4–5 → 72 h hard-time shield (TRD §5.2).
    const low = ["sad", "stressed", "angry"].includes(input.mood) && input.intensity >= 4;
    if (low) {
      const until = iso(t + 72 * HOUR);
      db.query("UPDATE profiles SET shield_until = CASE WHEN shield_until > ? THEN shield_until ELSE ? END WHERE id = ?").run(until, until, p.id);
    }

    // One check-in reward per 3 h (HP limit from PRD F14; growth follows it).
    const limited = !!db.query(
      "SELECT 1 FROM reward_events WHERE profile_id = ? AND kind = 'growth' AND ref_id LIKE 'mood:%' AND created_at > ?",
    ).get(p.id, iso(t - 3 * HOUR));
    let hpGiven = 0;
    let woke = false;
    if (!limited && rewardOnce(p.id, "growth", `mood:${id}`, GROWTH.checkin, t)) {
      addGrowth(p.id, GROWTH.checkin, t, unlocked);
      if (livingPet(p.id) && rewardOnce(p.id, "hp", `mood:${id}`, MOOD_HP, t)) {
        const r = giveHpIn(p.id, t, MOOD_HP);
        woke = r.woke;
        if (r.received) hpGiven = MOOD_HP;
      }
    }
    if (!woke) woke = giveHpIn(p.id, t, 0).woke;

    return {
      mood: { id, mood: input.mood, intensity: input.intensity },
      hp_given: hpGiven,
      woke,
      // Offer the hard-day nudge (F07) on a low check-in or "stressed"; the user still chooses.
      offerHardDayNudge: low || input.mood === "stressed",
      unlocked,
      ...homeState(p, t),
    };
  });
}

// ---------- Quests ----------

type QuestRow = { id: number; profile_id: number; local_date: string; type: string; status: string };

/** 3 quests per local day, created lazily (TRD §5.5); the unique key stops duplicates. */
export function ensureQuests(p: Profile, t: number): void {
  const day = localDate(t, p.timezone);
  for (const q of QUESTS) {
    db.query("INSERT OR IGNORE INTO quests (profile_id, local_date, type) VALUES (?, ?, ?)").run(p.id, day, q.type);
  }
}

export function questsFor(p: Profile, t: number) {
  const day = localDate(t, p.timezone);
  // progress / need: how far today's logs go towards the quest (the canvas tile shows "1/4" glasses; UI · C30).
  return db.query<{ id: number; type: string; status: string }, [number, string]>(
    "SELECT id, type, status FROM quests WHERE profile_id = ? AND local_date = ? ORDER BY id",
  ).all(p.id, day).map((q) => {
    const def = QUESTS.find((d) => d.type === q.type);
    return def ? { ...q, progress: Math.min(def.need, logsOnDay(p, def.log, day)), need: def.need } : q;
  });
}

// How many logs of this type fall on that local day (logs use the user's time).
function logsOnDay(p: Profile, type: string, day: string): number {
  const mid = Date.parse(`${day}T12:00:00Z`);
  return db.query<{ logged_at: string }, [number, string, string, string]>(
    "SELECT logged_at FROM logs WHERE profile_id = ? AND type = ? AND logged_at > ? AND logged_at < ?",
  ).all(p.id, type, iso(mid - 36 * HOUR), iso(mid + 36 * HOUR))
    .filter((l) => localDate(Date.parse(l.logged_at), p.timezone) === day).length;
}

function completeQuestIn(p: Profile, t: number, quest: QuestRow, unlocked: Unlocked):
  { ok: true; already: boolean } | { ok: false; hint: string } {
  const def = QUESTS.find((q) => q.type === quest.type);
  if (!def) return { ok: false, hint: "This quest can't be completed." };
  if (quest.status === "done") return { ok: true, already: true };
  if (logsOnDay(p, def.log, quest.local_date) < def.need) return { ok: false, hint: def.hint };

  db.query("UPDATE quests SET status = 'done', reward_given = 1 WHERE id = ?").run(quest.id);
  if (!rewardOnce(p.id, "growth", `quest:${quest.id}`, GROWTH.quest, t)) return { ok: true, already: true };
  addGrowth(p.id, GROWTH.quest, t, unlocked);
  // Room items belong to this BOBO and go to its tomb (TRD §5.5, F10); once per pet.
  const pet = livingPet(p.id);
  if (def.item && pet && rewardOnce(p.id, "room_item", `${def.item}:pet${pet.id}`, 0, t)) {
    db.query("UPDATE pets SET unlocked_items = json_insert(unlocked_items, '$[#]', ?) WHERE id = ?").run(def.item, pet.id);
    unlocked.items.push(def.item);
  }
  return { ok: true, already: false };
}

// After a log: today's open quest of the matching type completes when its condition is met.
function completeMatchingQuest(p: Profile, t: number, logType: string, unlocked: Unlocked): void {
  const def = QUESTS.find((q) => q.log === logType);
  if (!def) return;
  const quest = db.query<QuestRow, [number, string, string]>(
    "SELECT * FROM quests WHERE profile_id = ? AND local_date = ? AND type = ? AND status = 'open'",
  ).get(p.id, localDate(t, p.timezone), def.type);
  if (quest) completeQuestIn(p, t, quest, unlocked);
}

const ownQuest = (profileId: number, questId: number) =>
  db.query<QuestRow, [number, number]>("SELECT * FROM quests WHERE id = ? AND profile_id = ?").get(questId, profileId);

export function completeQuest(profileId: number, questId: number) {
  return withSettled(profileId, (p, t) => {
    const quest = ownQuest(p.id, questId);
    if (!quest) return { status: 404 as const };
    const unlocked: Unlocked = { colours: [], items: [] };
    const r = completeQuestIn(p, t, quest, unlocked);
    if (!r.ok) return { status: 409 as const, hint: r.hint };
    return { status: 200 as const, already: r.already, unlocked, ...homeState(p, t) };
  });
}

export function skipQuest(profileId: number, questId: number) {
  return withSettled(profileId, (p, t) => {
    const quest = ownQuest(p.id, questId);
    if (!quest) return { status: 404 as const };
    if (quest.status === "done") return { status: 409 as const };
    db.query("UPDATE quests SET status = 'skipped' WHERE id = ?").run(quest.id); // no penalty (App Flow S4)
    return { status: 200 as const, ...homeState(p, t) };
  });
}

// Undo a Skip (UX review, 5 Dec 2026): only a skipped quest of today goes back to open.
export function unskipQuest(profileId: number, questId: number) {
  return withSettled(profileId, (p, t) => {
    const quest = ownQuest(p.id, questId);
    if (!quest) return { status: 404 as const };
    if (quest.status !== "skipped" || quest.local_date !== localDate(t, p.timezone)) return { status: 409 as const, hint: "This quest can't be brought back now." };
    db.query("UPDATE quests SET status = 'open' WHERE id = ?").run(quest.id);
    return { status: 200 as const, ...homeState(p, t) };
  });
}

// ---------- Shared views ----------

export function growthView(profileId: number) {
  const row = db.query<{ growth_points: number; unlocked_colours: string }, [number]>(
    "SELECT growth_points, unlocked_colours FROM profiles WHERE id = ?",
  ).get(profileId)!;
  return {
    points: row.growth_points,
    level: LEVELS.filter((l) => row.growth_points >= l).length,
    next_at: LEVELS.find((l) => row.growth_points < l) ?? null,
    colours: JSON.parse(row.unlocked_colours) as string[],
  };
}

// What Home needs after a care action, so it updates within 1 s (PRD F01).
function homeState(p: Profile, t: number) {
  return { pet: petView(p.id), growth: growthView(p.id), quests: questsFor(p, t) };
}
