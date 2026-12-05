// Revive, "Welcome a new BOBO", Memorial and flowers (prompt 4-C; PRD F14; TRD §5.3; App Flow S21–S23).
//
// Friends can visit a tomb and send flowers, but a friend's view never has the cause of death or the best
// memory (Backend Schema §4 rule 5; PRD F14 "friends never see the cause"; memories are private, PDPA).
// The engine (settle, die, revive, wake, rest mode) is in hp.ts (prompt 2-A).
import { db, writeTx } from "./db";
import { iso, localDate, now } from "./clock";
import { livingPet, petView, revive, settle, withSettled } from "./hp";

// Columns a FRIEND may see. Never `cause`, never `best_memory`.
const FRIEND_COLUMNS = "id, profile_id, name, colour, born_at, died_at, items, revives_used";
const OWNER_COLUMNS = `${FRIEND_COLUMNS}, cause, best_memory`;

type Row = { id: number; profile_id: number; name: string; colour: string; born_at: string; died_at: string; items: string; revives_used: number; cause?: string; best_memory?: string | null };

const isFriend = (a: number, b: number) =>
  !!db.query(
    `SELECT 1 FROM friendships WHERE status = 'accepted'
       AND ((requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?))`,
  ).get(a, b, b, a);

const canVisit = (viewerId: number, ownerId: number) => viewerId === ownerId || isFriend(viewerId, ownerId);

const flowerCount = (memorialId: number) =>
  (db.query<{ n: number }, [number]>("SELECT count(*) AS n FROM flowers WHERE memorial_id = ?").get(memorialId)!).n;

const viewerClock = (viewerId: number) => db.query<{ is_demo: number; clock_offset_ms: number; timezone: string }, [number]>(
  "SELECT is_demo, clock_offset_ms, timezone FROM profiles WHERE id = ?",
).get(viewerId)!;

// "Today" for flowers is the SENDER's local day (Backend Schema: flowers.sent_on).
function senderToday(viewerId: number): string {
  const p = viewerClock(viewerId);
  return localDate(now(p).getTime(), p.timezone);
}

// Whole days since this BOBO passed, by the viewer's clock (yj, 5 Dec 2026: the tile shows "Resting N days").
function daysResting(diedAt: string, viewerId: number): number {
  const p = viewerClock(viewerId);
  const today = Date.parse(`${localDate(now(p).getTime(), p.timezone)}T00:00:00Z`);
  const died = Date.parse(`${localDate(Date.parse(diedAt), p.timezone)}T00:00:00Z`);
  return Math.max(0, Math.round((today - died) / 86_400_000));
}

function shape(row: Row, viewerId: number, owner: boolean) {
  const base = {
    id: row.id, name: row.name, colour: row.colour, born_at: row.born_at, died_at: row.died_at,
    items: JSON.parse(row.items) as string[], revives_used: row.revives_used,
    flowers: flowerCount(row.id),
    sent_today: !!db.query("SELECT 1 FROM flowers WHERE memorial_id = ? AND from_profile_id = ? AND sent_on = ?").get(row.id, viewerId, senderToday(viewerId)),
    days_lived: Math.max(1, Math.round((Date.parse(row.died_at) - Date.parse(row.born_at)) / 86_400_000)),
    days_resting: daysResting(row.died_at, viewerId),
  };
  return owner ? { ...base, cause: row.cause, best_memory: row.best_memory ?? null } : base;
}

/** GET /api/memorials?user= : your own tombs, or an accepted friend's (no cause). Newest first. */
export function listMemorials(viewerId: number, username: string | null) {
  settle(viewerId); // a death that is due is recorded first, so its tomb is in the list (TRD §5.2)
  let ownerId = viewerId;
  if (username) {
    const u = db.query<{ id: number }, [string]>("SELECT id FROM users WHERE username = ?").get(username.toLowerCase());
    if (!u || !canVisit(viewerId, u.id)) return null; // a stranger can't tell whether the user exists
    ownerId = u.id;
  }
  const owner = ownerId === viewerId;
  const rows = db.query<Row, [number]>(
    `SELECT ${owner ? OWNER_COLUMNS : FRIEND_COLUMNS} FROM memorials WHERE profile_id = ? ORDER BY died_at DESC, id DESC`,
  ).all(ownerId);
  return { memorials: rows.map((r) => shape(r, viewerId, owner)), owner };
}

/** GET /api/memorials/:id: the owner sees everything; an accepted friend sees no cause; anyone else 404. */
export function getMemorial(viewerId: number, id: number) {
  settle(viewerId);
  const ownerRow = db.query<{ profile_id: number }, [number]>("SELECT profile_id FROM memorials WHERE id = ?").get(id);
  if (!ownerRow || !canVisit(viewerId, ownerRow.profile_id)) return null;
  const owner = ownerRow.profile_id === viewerId;
  const row = db.query<Row, [number]>(`SELECT ${owner ? OWNER_COLUMNS : FRIEND_COLUMNS} FROM memorials WHERE id = ?`).get(id)!;
  const ownerName = (db.query<{ username: string }, [number]>("SELECT username FROM users WHERE id = ?").get(row.profile_id)!).username;
  return { memorial: shape(row, viewerId, owner), owner, owner_username: ownerName };
}

export const FLOWERS_PER_DAY = 8; // per person per day, across all tombs (UI · C45)
export const FLOWER_LIMIT_TEXT = "8 flowers today. Come back tomorrow";

/**
 * POST /api/memorials/:id/flowers: each tap grows one lasting flower on the lawn. Up to 8 per person per local day
 * across every tomb, counted inside the write transaction so parallel taps can't pass the limit.
 */
export function sendFlowers(viewerId: number, id: number) {
  return writeTx(() => {
    const ownerRow = db.query<{ profile_id: number }, [number]>("SELECT profile_id FROM memorials WHERE id = ?").get(id);
    if (!ownerRow || !canVisit(viewerId, ownerRow.profile_id)) return null;
    const today = senderToday(viewerId);
    const sent = (db.query<{ n: number }, [number, string]>("SELECT count(*) AS n FROM flowers WHERE from_profile_id = ? AND sent_on = ?").get(viewerId, today)!).n;
    if (sent >= FLOWERS_PER_DAY) return { status: 429 as const, error: FLOWER_LIMIT_TEXT, flowers: flowerCount(id), left_today: 0 };
    // A lawn spot (0–63) that is still free on this tomb, so flowers spread out and stay where they grew.
    const used = new Set(db.query<{ slot: number }, [number]>("SELECT slot FROM flowers WHERE memorial_id = ?").all(id).map((r) => r.slot));
    let slot = 0;
    while (used.has(slot) && slot < 63) slot++;
    db.query("INSERT INTO flowers (memorial_id, from_profile_id, sent_on, slot) VALUES (?, ?, ?, ?)").run(id, viewerId, today, slot);
    return { status: 201 as const, flowers: flowerCount(id), slot, sent_today: true, left_today: FLOWERS_PER_DAY - sent - 1 };
  });
}

// ---------- Memorial garden (UI · C45, S22) ----------

/**
 * GET /api/memorials/garden?user= : your garden, or an accepted friend's (no cause, no best memory).
 * featured = who rests on the stone (the owner's choice, else the newest tomb).
 */
export function memorialGarden(viewerId: number, username: string | null) {
  const list = listMemorials(viewerId, username);
  if (!list) return null;
  const ownerId = list.owner ? viewerId
    : (db.query<{ id: number }, [string]>("SELECT id FROM users WHERE username = ?").get(username!.toLowerCase())!).id;
  const pick = (db.query<{ featured_memorial_id: number | null }, [number]>("SELECT featured_memorial_id FROM profiles WHERE id = ?").get(ownerId)!).featured_memorial_id;
  const featured = list.memorials.find((m) => m.id === pick) ?? list.memorials[0] ?? null;
  const flowers = featured
    ? db.query<{ id: number; slot: number; sent_on: string; mine: number }, [number, number]>(
        "SELECT id, slot, sent_on, from_profile_id = ? AS mine FROM flowers WHERE memorial_id = ? ORDER BY id",
      ).all(viewerId, featured.id).map((f) => ({ id: f.id, slot: f.slot, sent_on: f.sent_on, mine: f.mine === 1 }))
    : [];
  const leftByFriends = (db.query<{ n: number }, [number, number]>(
    "SELECT count(*) AS n FROM flowers f JOIN memorials m ON m.id = f.memorial_id WHERE m.profile_id = ? AND f.from_profile_id <> ?",
  ).get(ownerId, ownerId)!).n;
  const sentToday = (db.query<{ n: number }, [number, string]>("SELECT count(*) AS n FROM flowers WHERE from_profile_id = ? AND sent_on = ?")
    .get(viewerId, senderToday(viewerId))!).n;
  return {
    owner: list.owner,
    featured,
    memorials: list.memorials,
    flowers,
    left_by_friends: leftByFriends,
    sent_today: sentToday,
    left_today: Math.max(0, FLOWERS_PER_DAY - sentToday),
    limit: FLOWERS_PER_DAY,
  };
}

/** PATCH /api/memorials/garden { featured_id }: the owner chooses who rests on the stone. */
export function setFeatured(profileId: number, featuredId: unknown) {
  if (!Number.isInteger(featuredId)) return { status: 400 as const, error: "Choose a BOBO.", field: "featured_id" };
  const r = db.query("UPDATE profiles SET featured_memorial_id = ? WHERE id = ? AND EXISTS (SELECT 1 FROM memorials WHERE id = ?1 AND profile_id = ?2)")
    .run(featuredId as number, profileId);
  return r.changes ? { status: 200 as const, featured_id: featuredId as number } : { status: 404 as const, error: "Memorial not found." };
}

const REVIVE_ERRORS: Record<string, string> = {
  no_pet: "There's no BOBO to revive.",
  not_fainted: "BOBO is awake.",
  already_revived: "BOBO is waiting for one care action.",
  no_stars: "No revives are left.",
  too_late: "The revive window has closed.",
};

/** POST /api/pet/revive: uses one star; BOBO then waits for one care action (TRD §5.3). */
export function revivePet(profileId: number) {
  const r = revive(profileId);
  if (!r.ok) return { status: 409 as const, error: REVIVE_ERRORS[r.reason] ?? "BOBO can't be revived right now." };
  return { status: 200 as const, pet: petView(profileId) };
}

/**
 * POST /api/pet/new ("Welcome a new BOBO", S22 → S2). One transaction (transaction rule 2): settle first, so a
 * BOBO whose revive window has run out is set dead (with its tomb) BEFORE the new one is inserted; the one-living-
 * pet rule then can't fail. Refused while a BOBO is alive or still fainted. Unlocked colours carry over.
 */
export function welcomeNewPet(profileId: number, name: string, colour: string | null) {
  return withSettled(profileId, (p, t) => {
    if (livingPet(p.id)) return { status: 409 as const, error: "Your BOBO is still here." };
    const unlocked = db.query<{ unlocked_colours: string }, [number]>(
      "SELECT unlocked_colours FROM profiles WHERE id = ?",
    ).get(p.id)!;
    const allowed = ["ginger", ...JSON.parse(unlocked.unlocked_colours)];
    const pick = colour ?? "ginger";
    if (!allowed.includes(pick)) return { status: 400 as const, error: "That colour isn't unlocked yet.", field: "colour" };
    db.query("INSERT INTO pets (profile_id, name, colour, window_anchor, born_at) VALUES (?, ?, ?, ?, ?)")
      .run(p.id, name, pick, iso(t), iso(t));
    return { status: 201 as const, pet: petView(p.id) };
  });
}

/** For /api/me after a death: the last BOBO and its tomb (S21b, then S22). */
export function lastPet(profileId: number) {
  return db.query<{ name: string; colour: string; status: string; died_at: string | null; memorial_id: number | null }, [number]>(
    `SELECT p.name, p.colour, p.status, p.died_at, m.id AS memorial_id
       FROM pets p LEFT JOIN memorials m ON m.pet_id = p.id
      WHERE p.profile_id = ? AND p.status = 'dead' ORDER BY p.id DESC LIMIT 1`,
  ).get(profileId);
}
