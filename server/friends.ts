// Care Circle P0-lite (prompt 4-D; PRD F07; TRD §8, §12; App Flow S18–S20; Backend Schema §4 rules 4 and 7).
//
// Friends see only friend_cards_full (username, pet name, colour, look, vibe weather, last check-in): never HP,
// stress, notes, chats, memories or causes. Friends are added only by exact username or a typed friend code
// (UI · C44, 3 Dec; still no invite links or QR). NO nudge is ever sent by the server on its own: only POST /api/nudges, after the user taps (TRD §8).
// Demo accounts are isolated from real ones (PRD D17): neither can find or befriend the other.
import { db, writeTx } from "./db";
import { inQuietHours, iso, localDate, now } from "./clock";
import { randomInt } from "node:crypto";
import { giveHpIn } from "./care";
import { withSettled } from "./hp";
import { safetyNetHit } from "./safety_net";

const MAX_FRIENDS = 8;
const HUG_HP = 10;
const HUGS_PER_DAY = 3;
const NUDGES_PER_HOUR = 20; // TRD §12
const FULL = "Your Care Circle is full (8)."; // App Flow Journey 8
const NOT_FOUND = "No one with that username."; // App Flow Journey 8

type Fail = { status: 400 | 404 | 409 | 429; error: string; field?: string };
const fail = (status: Fail["status"], error: string, field?: string): Fail => ({ status, error, field });

type Who = { id: number; username: string; is_demo: number };
const who = (id: number) =>
  db.query<Who, [number]>("SELECT u.id, u.username, p.is_demo FROM users u JOIN profiles p ON p.id = u.id WHERE u.id = ?").get(id);

/** Exact, case-insensitive match within the same world (demo with demo, real with real). */
function findByUsername(viewer: Who, username: unknown): Who | null {
  if (typeof username !== "string" || !username.trim()) return null;
  const u = db.query<Who, [string]>(
    "SELECT u.id, u.username, p.is_demo FROM users u JOIN profiles p ON p.id = u.id WHERE u.username = ?",
  ).get(username.trim().toLowerCase());
  return u && u.is_demo === viewer.is_demo ? u : null;
}

const pairRow = (a: number, b: number) =>
  db.query<{ id: number; requester_id: number; addressee_id: number; status: string }, [number, number, number, number]>(
    `SELECT id, requester_id, addressee_id, status FROM friendships
      WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)`,
  ).get(a, b, b, a);

const friendCount = (id: number) =>
  (db.query<{ n: number }, [number, number]>(
    "SELECT count(*) AS n FROM friendships WHERE status = 'accepted' AND (requester_id = ? OR addressee_id = ?)",
  ).get(id, id)!).n;

const isFriend = (a: number, b: number) => pairRow(a, b)?.status === "accepted";

/** GET /api/users/search?username= : username + pet look (name, colour) only, and how they relate to you. */
export function searchUser(viewerId: number, username: unknown) {
  const viewer = who(viewerId)!;
  if (typeof username === "string" && username.trim().toLowerCase() === viewer.username.toLowerCase()) {
    return fail(400, "That's you!", "username");
  }
  const u = findByUsername(viewer, username);
  if (!u) return fail(404, NOT_FOUND, "username");
  const pet = db.query<{ name: string; colour: string }, [number]>(
    "SELECT name, colour FROM pets WHERE profile_id = ? AND status IN ('alive', 'fainted')",
  ).get(u.id);
  const pair = pairRow(viewerId, u.id);
  const relation = !pair ? "none" : pair.status === "accepted" ? "friend" : pair.requester_id === viewerId ? "requested" : "asked_you";
  return { status: 200 as const, user: { username: u.username, pet: pet ? { name: pet.name, colour: pet.colour } : null, relation } };
}

// ---------- Friend code (UI · C44): "BOBO-7K2Q", typed by hand, never a link or QR ----------

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0 / O / 1 / I
const CODE_RE = /^(?:BOBO)?([A-HJ-NP-Z2-9]{4})$/; // spaces and dashes are removed first
const CODE_FAILS_PER_HOUR = 10; // guessing codes would let someone find accounts
const codeFails = new Map<number, number[]>(); // one server process: memory is enough (like the sign-in limit)

const newCode = () => `BOBO-${Array.from({ length: 4 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("")}`;

function setNewCode(profileId: number): string {
  for (;;) {
    const code = newCode();
    const r = db.query("UPDATE profiles SET friend_code = ? WHERE id = ? AND NOT EXISTS (SELECT 1 FROM profiles WHERE friend_code = ?1)").run(code, profileId);
    if (r.changes) return code;
  }
}

/** The user's code, made the first time it is needed. */
export function friendCode(profileId: number): string {
  const row = db.query<{ friend_code: string | null }, [number]>("SELECT friend_code FROM profiles WHERE id = ?").get(profileId);
  return row?.friend_code ?? writeTx(() => setNewCode(profileId));
}

/** POST /api/me/friend-code: a new code; the old one stops working. */
export function regenerateFriendCode(profileId: number) {
  return { status: 200 as const, friend_code: writeTx(() => setNewCode(profileId)) };
}

function codeLimited(viewerId: number, failed: boolean): boolean {
  const t = Date.now();
  const times = (codeFails.get(viewerId) ?? []).filter((x) => t - x < 3600_000);
  if (failed) times.push(t);
  codeFails.set(viewerId, times);
  return times.length >= CODE_FAILS_PER_HOUR;
}

function findByCode(viewer: Who, code: unknown): Who | null {
  const m = typeof code === "string" ? CODE_RE.exec(code.replace(/[\s-]+/g, "").toUpperCase()) : null;
  if (!m) return null;
  const u = db.query<Who, [string]>(
    "SELECT u.id, u.username, p.is_demo FROM users u JOIN profiles p ON p.id = u.id WHERE p.friend_code = ?",
  ).get(`BOBO-${m[1]}`);
  return u && u.is_demo === viewer.is_demo ? u : null;
}

/** POST /api/friends/request { username } or { code } */
export function requestFriend(viewerId: number, username: unknown, code?: unknown) {
  if (code !== undefined && codeLimited(viewerId, false)) return fail(429, "Too many tries. Try again in an hour.");
  return writeTx(() => {
    const viewer = who(viewerId)!;
    const u = code !== undefined ? findByCode(viewer, code) : findByUsername(viewer, username);
    if (!u || u.id === viewerId) {
      if (code !== undefined) {
        if (codeLimited(viewerId, true)) return fail(429, "Too many tries. Try again in an hour.");
        return fail(404, "No one with that username or code.", "code");
      }
      return fail(404, NOT_FOUND, "username");
    }
    if (pairRow(viewerId, u.id)) return fail(409, "You've already asked, or you're already friends.");
    if (friendCount(viewerId) >= MAX_FRIENDS) return fail(409, FULL);
    db.query("INSERT INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, 'pending')").run(viewerId, u.id);
    return { status: 201 as const, message: "Request sent" };
  });
}

/** POST /api/friends/accept { id }: only the person who was asked; both sides must have room (max 8). */
export function acceptFriend(viewerId: number, id: unknown) {
  return writeTx(() => {
    const row = Number.isInteger(id)
      ? db.query<{ id: number; requester_id: number }, [number, number]>(
          "SELECT id, requester_id FROM friendships WHERE id = ? AND addressee_id = ? AND status = 'pending'",
        ).get(id as number, viewerId)
      : null;
    if (!row) return fail(404, "Request not found.");
    if (friendCount(viewerId) >= MAX_FRIENDS || friendCount(row.requester_id) >= MAX_FRIENDS) return fail(409, FULL);
    db.query("UPDATE friendships SET status = 'accepted', accepted_at = ? WHERE id = ?").run(new Date().toISOString(), row.id);
    return { status: 200 as const };
  });
}

/** POST /api/friends/decline { id }: the person asked declines, or the asker cancels. */
export function declineFriend(viewerId: number, id: unknown) {
  if (!Number.isInteger(id)) return fail(404, "Request not found.");
  const r = db.query("DELETE FROM friendships WHERE id = ? AND status = 'pending' AND (addressee_id = ? OR requester_id = ?)")
    .run(id as number, viewerId, viewerId);
  return r.changes ? { status: 200 as const } : fail(404, "Request not found.");
}

/** DELETE /api/friends/:username (Remove friend, "⋯" sheet; approved Friends canvas, 7 Dec 2026). Either friend may
 * end it; the other is not told. The chat, nudges and per-friend settings between the two go with it; a new
 * request can make them friends again. */
export function removeFriend(viewerId: number, username: string) {
  const viewer = who(viewerId)!;
  const u = findByUsername(viewer, username);
  if (!u || !isFriend(viewerId, u.id)) return fail(404, "That person isn't in your Care Circle.");
  return writeTx(() => {
    const pair = [viewerId, u.id, u.id, viewerId] as const;
    db.query("DELETE FROM friendships WHERE status = 'accepted' AND ((requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?))").run(...pair);
    db.query("DELETE FROM friend_messages WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)").run(...pair);
    db.query("DELETE FROM nudges WHERE (from_profile_id = ? AND to_profile_id = ?) OR (from_profile_id = ? AND to_profile_id = ?)").run(...pair);
    db.query("DELETE FROM friend_settings WHERE (owner_id = ? AND friend_id = ?) OR (owner_id = ? AND friend_id = ?)").run(...pair);
    return { status: 200 as const };
  });
}

/** GET /api/friends: friend_cards_full only (Backend Schema §4 rule 4), plus pending requests (usernames). */
export function friendsView(viewerId: number) {
  const friends = db.query<Record<string, unknown>, [number]>(
    `SELECT username, pet_name, colour, pet_status, vibe, last_check_in
       FROM friend_cards_full WHERE viewer_id = ? ORDER BY username`,
  ).all(viewerId);
  const pending = (dir: "incoming" | "outgoing") =>
    db.query<{ id: number; username: string }, [number]>(
      dir === "incoming"
        ? "SELECT f.id, u.username FROM friendships f JOIN users u ON u.id = f.requester_id WHERE f.addressee_id = ? AND f.status = 'pending' ORDER BY f.id"
        : "SELECT f.id, u.username FROM friendships f JOIN users u ON u.id = f.addressee_id WHERE f.requester_id = ? AND f.status = 'pending' ORDER BY f.id",
    ).all(viewerId);
  // Friend chat (4 Dec): unread messages from each friend, for the dot on their card.
  const unread = new Map(db.query<{ username: string; n: number }, [number]>(
    "SELECT u.username, count(*) AS n FROM friend_messages m JOIN users u ON u.id = m.from_id WHERE m.to_id = ? AND m.read_at IS NULL GROUP BY u.username",
  ).all(viewerId).map((r) => [r.username, r.n]));
  for (const f of friends) f.unread = unread.get(f.username as string) ?? 0;
  return { friends, incoming: pending("incoming"), outgoing: pending("outgoing"), max: MAX_FRIENDS };
}

// ---------- friend chat (4 Dec 2026, Tiffany) ----------
// Text between two friends in the Care Circle. Only they can read it; BOBO's AI never reads it. Every message goes
// through the same local crisis keyword net as BOBO chat: a hit returns safety: true so the sender's app opens Need
// help; the message is still sent (the sender chose to reach a friend).

export const FRIEND_TEXT_MAX = 500;
const FRIEND_MSGS_PER_MIN = 20;
const chatRecently = new Map<number, number[]>(); // one server process: memory is enough (like nudges)

/** GET /api/friends/:username/messages: the last 100 messages with this friend, oldest first; marks theirs read. */
export function friendMessages(viewerId: number, username: string) {
  const viewer = who(viewerId)!;
  const u = findByUsername(viewer, username);
  if (!u || !isFriend(viewerId, u.id)) return fail(404, "That person isn't in your Care Circle.");
  const rows = db.query<{ id: number; from_id: number; text: string; created_at: string }, [number, number, number, number]>(
    `SELECT id, from_id, text, created_at FROM (
       SELECT id, from_id, text, created_at FROM friend_messages
        WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?) ORDER BY id DESC LIMIT 100
     ) ORDER BY id`,
  ).all(viewerId, u.id, u.id, viewerId);
  db.query("UPDATE friend_messages SET read_at = ? WHERE from_id = ? AND to_id = ? AND read_at IS NULL").run(new Date().toISOString(), u.id, viewerId);
  return { status: 200 as const, friend: u.username, messages: rows.map((r) => ({ id: r.id, mine: r.from_id === viewerId, text: r.text, created_at: r.created_at })) };
}

/** POST /api/friends/:username/messages { text }: 1–500 characters, friends only, 20 a minute. */
export function sendFriendMessage(viewerId: number, username: string, text: unknown) {
  const viewer = who(viewerId)!;
  const u = findByUsername(viewer, username);
  if (!u || !isFriend(viewerId, u.id)) return fail(404, "That person isn't in your Care Circle.");
  // Control characters are dropped (new lines and tabs stay): SQLite's length() stops at NUL, so "\u0000hi" was
  // 0 long to the CHECK while JS counted 3, and the insert crashed with a 500 (6 Dec bug hunt).
  const body = typeof text === "string" ? text.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").trim() : "";
  if (!body) return fail(400, "Write a message first.", "text");
  if (body.length > FRIEND_TEXT_MAX) return fail(400, `Keep it under ${FRIEND_TEXT_MAX} characters.`, "text");
  const t = Date.now();
  const times = (chatRecently.get(viewerId) ?? []).filter((x) => t - x < 60_000);
  if (times.length >= FRIEND_MSGS_PER_MIN) return fail(429, "Slow down a little. Try again in a minute.");
  times.push(t);
  chatRecently.set(viewerId, times);
  const row = db.query<{ id: number; created_at: string }, [number, number, string, string]>(
    "INSERT INTO friend_messages (from_id, to_id, text, created_at) VALUES (?, ?, ?, ?) RETURNING id, created_at",
  ).get(viewerId, u.id, body, new Date(t).toISOString())!;
  return { status: 201 as const, message: { id: row.id, mine: true, text: body, created_at: row.created_at }, safety: safetyNetHit(body) };
}

// ---------- nudges ----------

const sentRecently = new Map<number, number[]>(); // one server process: memory is enough (TRD §9.1 / §12)
function rateLimited(senderId: number): boolean {
  const t = Date.now();
  const times = (sentRecently.get(senderId) ?? []).filter((x) => t - x < 3600_000);
  sentRecently.set(senderId, times);
  if (times.length >= NUDGES_PER_HOUR) return true;
  times.push(t);
  return false;
}

/**
 * POST /api/nudges { to, type }. hug / talk: `to` is one friend's username. hard_day: `to` is the list of friends
 * the user TICKED on S19 (all must be friends, or nothing is sent). A hug gives the friend +10 HP, up to 3 hug
 * rewards on their day, through reward_events insert-then-reward (transaction rule 3).
 */
export function sendNudge(senderId: number, body: Record<string, unknown>) {
  const type = body.type;
  // Cheer up (UI · C43) works like a hug: same friendship check, same 3-a-day energy limit.
  if (type !== "hug" && type !== "cheer" && type !== "talk" && type !== "hard_day") return fail(400, "Choose a hug, Cheer up, Want to talk? or a hard-day note.", "type");
  const names = type === "hard_day" ? body.to : [body.to];
  if (!Array.isArray(names) || names.length < 1 || names.length > MAX_FRIENDS || (type !== "hard_day" && typeof body.to !== "string")) {
    return fail(400, type === "hard_day" ? "Pick at least one friend." : "Choose a friend.", "to");
  }
  const sender = who(senderId)!;
  const targets: Who[] = [];
  for (const name of names) {
    const u = findByUsername(sender, name);
    if (!u || !isFriend(senderId, u.id)) return fail(404, "That person isn't in your Care Circle.", "to");
    if (!targets.some((t) => t.id === u.id)) targets.push(u);
  }
  if (rateLimited(senderId)) return fail(429, "That's a lot of nudges. Try again a bit later.");

  let hpGiven = 0;
  for (const target of targets) {
    // Settle the friend first, in one transaction with their nudge and its HP (their clock, their day).
    withSettled(target.id, (p, t) => {
      let given = 0;
      if (type === "hug" || type === "cheer") {
        const day = localDate(t, p.timezone);
        for (let slot = 1; slot <= HUGS_PER_DAY && !given; slot++) {
          const fresh = db.query("INSERT INTO reward_events (profile_id, kind, ref_id, amount, created_at) VALUES (?, 'hp', ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id")
            .get(target.id, `hug:${day}:${slot}`, HUG_HP, iso(t));
          if (!fresh) continue;
          if (giveHpIn(target.id, t, HUG_HP).received) given = HUG_HP;
          else {
            // A fainted, un-revived BOBO can't take HP: give the slot back so later hugs still count (7-A review).
            db.query("DELETE FROM reward_events WHERE id = ?").run((fresh as { id: number }).id);
            break;
          }
        }
      }
      db.query("INSERT INTO nudges (from_profile_id, to_profile_id, type, hp_given, created_at) VALUES (?, ?, ?, ?, ?)")
        .run(senderId, target.id, type, given, iso(t));
      hpGiven = given;
    });
  }
  return { status: 201 as const, sent: targets.length, ...(type === "hug" || type === "cheer" ? { hp_given: hpGiven } : {}) };
}

const viewerNow = (id: number) => {
  const p = db.query<{ is_demo: number; clock_offset_ms: number }, [number]>("SELECT is_demo, clock_offset_ms FROM profiles WHERE id = ?").get(id)!;
  return now(p).getTime();
};

/**
 * Dual device (4 Dec): a fingerprint of everything the phone and the watch show, returned with each nudge poll.
 * When it changes, the other device reloads /api/me and /api/watch. Reads only (no settle); no user text.
 * shortcut: time-only HP decay doesn't change it; each device's own refresh still shows that.
 */
export function syncRev(id: number): string {
  // Time alone moves one thing: a one-time reminder reaching its time (5 Dec), so the phone and watch both show it.
  const t = iso(viewerNow(id));
  const r = db.query<Record<string, unknown>, [number, string]>(
    `SELECT
       (SELECT id || ':' || hp || ':' || status || ':' || revives_left FROM pets WHERE profile_id = ?1 ORDER BY id DESC LIMIT 1) AS pet,
       (SELECT count(*) || ':' || ifnull(max(id), 0) FROM logs WHERE profile_id = ?1) AS logs,
       (SELECT count(*) || ':' || ifnull(max(id), 0) FROM moods WHERE profile_id = ?1) AS moods,
       (SELECT ifnull(max(id), 0) FROM messages WHERE profile_id = ?1) AS msgs,
       (SELECT count(*) || ':' || ifnull(max(updated_at), '') FROM memories WHERE profile_id = ?1) AS mems,
       (SELECT ifnull(max(last_response_at), '') || ':' || ifnull(max(snooze_until), '') || ':' || sum(enabled) FROM reminders WHERE profile_id = ?1) AS rem,
       (SELECT count(*) || ':' || ifnull(max(id), 0) || ':' || ifnull(max(closed_at), '') || ':' || ifnull(max(snooze_until), '') || ':' || ifnull(sum(remind_at <= ?2 AND closed_at IS NULL), 0) FROM custom_reminders WHERE profile_id = ?1) AS crem,
       (SELECT group_concat(status) FROM quests WHERE profile_id = ?1) AS quests,
       (SELECT group_concat(status) FROM detected_activities WHERE profile_id = ?1) AS det,
       (SELECT ifnull(max(id), 0) FROM body_signals WHERE profile_id = ?1) AS sig,
       (SELECT ifnull(max(id), 0) FROM friend_messages WHERE to_id = ?1 OR from_id = ?1) AS fchat,
       (SELECT safety_mode || ':' || clock_offset_ms || ':' || ifnull(updated_at, '') FROM profiles WHERE id = ?1) AS prof`,
  ).get(id, t)!;
  return Bun.hash(Object.values(r).join("|")).toString(36);
}

/**
 * Per-friend "Mute nudges" (V8, 7 Dec 2026): a muted friend's nudges are still stored (the hug's energy is given and
 * the sender is never told), but the receiver never sees them: not in the poll, /api/me or the watch.
 * Use in a query over nudges aliased n.
 */
export const NOT_MUTED = `NOT EXISTS (SELECT 1 FROM friend_settings fs WHERE fs.owner_id = n.to_profile_id AND fs.friend_id = n.from_profile_id AND fs.mute_nudges = 1)`;

/** GET /api/nudges?since=: nudges TO me after `since` (my clock), oldest first, and `now` for the next poll. */
export function pollNudges(viewerId: number, since: string | null) {
  const t = viewerNow(viewerId);
  if (since === null) return { status: 200 as const, nudges: [], now: iso(t) }; // the first call just gets a cursor
  if (Number.isNaN(Date.parse(since))) return fail(400, "Invalid request.", "since");
  // Quiet hours with "Let friends' hugs through" off (UI · C48): hold everything; the cursor stays put, so the
  // nudges arrive when quiet hours end. The energy itself was already given when the hug was sent.
  const q = db.query<{ timezone: string; quiet_start: string; quiet_end: string; quiet_days: string; quiet_hugs_through: number }, [number]>(
    "SELECT timezone, quiet_start, quiet_end, quiet_days, quiet_hugs_through FROM profiles WHERE id = ?",
  ).get(viewerId)!;
  if (!q.quiet_hugs_through && inQuietHours(t, q)) return { status: 200 as const, nudges: [], now: iso(Date.parse(since)), held: true };
  const nudges = db.query<{ id: number; type: string; from: string; created_at: string; hp_given: number; read_at: string | null }, [number, string, string]>(
    `SELECT n.id, n.type, u.username AS "from", n.created_at, n.hp_given, n.read_at
       FROM nudges n JOIN users u ON u.id = n.from_profile_id
      WHERE n.to_profile_id = ? AND n.created_at > ? AND n.created_at <= ? AND ${NOT_MUTED} ORDER BY n.created_at, n.id`,
  ).all(viewerId, iso(Date.parse(since)), iso(t))
    .map(({ read_at, ...n }) => ({ ...n, read: !!read_at }));
  return { status: 200 as const, nudges, now: iso(t) };
}

/**
 * Unread nudges for /api/me (Home banner 4 and the hugs pill, the Friends letter, the watch). Hugs and Cheer up are
 * included (6 Dec bug fix): before, a hug only showed as a toast at the moment it arrived, so someone whose app was
 * closed never learned they'd been hugged. They stay until opened (S20 → Send a hug back / OK marks them read).
 */
export function unreadNudges(viewerId: number) {
  return db.query<{ id: number; type: string; from: string; created_at: string }, [number]>(
    `SELECT n.id, n.type, u.username AS "from", n.created_at
       FROM nudges n JOIN users u ON u.id = n.from_profile_id
      WHERE n.to_profile_id = ? AND n.read_at IS NULL AND n.type IN ('talk', 'hard_day', 'hug', 'cheer') AND ${NOT_MUTED} ORDER BY n.created_at DESC, n.id DESC`,
  ).all(viewerId);
}

/** POST /api/nudges/:id/read: only the receiver. */
export function markNudgeRead(viewerId: number, id: number) {
  const r = db.query("UPDATE nudges SET read_at = COALESCE(read_at, ?) WHERE id = ? AND to_profile_id = ?")
    .run(iso(viewerNow(viewerId)), id, viewerId);
  return r.changes ? { status: 200 as const } : fail(404, "Not found.");
}

// ---------- Friend's garden (UI · C43, S29) ----------

/** GET /api/friends/:username/garden: an accepted friend only. Pet look, shared mood weather, tombs without cause. */
export function friendGarden(viewerId: number, username: string) {
  const viewer = who(viewerId)!;
  const u = findByUsername(viewer, username);
  if (!u || !isFriend(viewerId, u.id)) return fail(404, "That person isn't in your Care Circle.");
  const card = db.query<{ pet_name: string | null; colour: string | null; pet_status: string | null; vibe: string | null; last_check_in: string | null }, [number, number]>(
    "SELECT pet_name, colour, pet_status, vibe, last_check_in FROM friend_cards_full WHERE viewer_id = ? AND friend_id = ?",
  ).get(viewerId, u.id)!;
  const memorials = db.query<{ id: number; name: string; colour: string; born_at: string; died_at: string; flowers: number }, [number]>(
    `SELECT m.id, m.name, m.colour, m.born_at, m.died_at, (SELECT count(*) FROM flowers f WHERE f.memorial_id = m.id) AS flowers
       FROM memorials m WHERE m.profile_id = ? ORDER BY m.died_at DESC, m.id DESC`,
  ).all(u.id);
  return {
    status: 200 as const,
    username: u.username,
    settings: settingsFor(viewerId, u.id),
    pet: card.pet_name ? { name: card.pet_name, colour: card.colour, status: card.pet_status } : null,
    vibe: card.vibe,
    last_check_in: card.last_check_in,
    memorials,
  };
}

// ---------- Per-friend settings (V8; yj, 7 Dec 2026; PRD F07 P1) ----------

function settingsFor(ownerId: number, friendId: number) {
  const r = db.query<{ mute_nudges: number; hide_vibe: number }, [number, number]>(
    "SELECT mute_nudges, hide_vibe FROM friend_settings WHERE owner_id = ? AND friend_id = ?",
  ).get(ownerId, friendId);
  return { mute_nudges: !!r?.mute_nudges, hide_vibe: !!r?.hide_vibe };
}

/** PATCH /api/friends/:username/settings { mute_nudges?, hide_vibe? }: my own settings for one accepted friend. */
export function updateFriendSettings(viewerId: number, username: string, body: Record<string, unknown>) {
  const viewer = who(viewerId)!;
  const u = findByUsername(viewer, username);
  if (!u || !isFriend(viewerId, u.id)) return fail(404, "That person isn't in your Care Circle.");
  const keys = (["mute_nudges", "hide_vibe"] as const).filter((k) => body[k] !== undefined);
  if (!keys.length) return fail(400, "Choose a setting.");
  for (const k of keys) if (typeof body[k] !== "boolean") return fail(400, "Choose on or off.", k);
  const next = { ...settingsFor(viewerId, u.id), ...Object.fromEntries(keys.map((k) => [k, body[k] as boolean])) };
  db.query(
    `INSERT INTO friend_settings (owner_id, friend_id, mute_nudges, hide_vibe) VALUES (?, ?, ?, ?)
     ON CONFLICT (owner_id, friend_id) DO UPDATE SET mute_nudges = excluded.mute_nudges, hide_vibe = excluded.hide_vibe`,
  ).run(viewerId, u.id, next.mute_nudges ? 1 : 0, next.hide_vibe ? 1 : 0);
  return { status: 200 as const, settings: next };
}
