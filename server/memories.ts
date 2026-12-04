// Memories API (prompt 3-C; PRD F08; TRD §10 `GET/POST/PATCH/DELETE /api/memories`, `/api/memories/search`).
// Own rows only: every query has `AND profile_id = ?` with the session user's id (Backend Schema §4 rule 2),
// so a guessed id returns nothing. Delete is a HARD delete: the row is gone from search, Ask BOBO and chat.
import { db, writeTx } from "./db";
import { iso, localDate, now } from "./clock";
import { MOODS } from "./care";

export const TITLE_MAX = 80;
export const TEXT_MAX = 1000;

type MemoryRow = {
  id: number; title: string; text: string; mood: string | null; mood_source: string | null;
  memory_date: string; source_message_id: number | null; created_at: string; updated_at: string;
};
const COLUMNS = "id, title, text, mood, mood_source, memory_date, source_message_id, created_at, updated_at";

type Fail = { ok: false; status: 400 | 404 | 409; error: string; field?: string };
const bad = (error: string, field?: string): Fail => ({ ok: false, status: 400, error, field });

const profileClock = (id: number) =>
  db.query<{ is_demo: number; clock_offset_ms: number; timezone: string; memory_mode: string }, [number]>(
    "SELECT is_demo, clock_offset_ms, timezone, memory_mode FROM profiles WHERE id = ?",
  ).get(id);

// Checks title / text / mood when present. `requireAll` for create.
function checkFields(body: Record<string, unknown>, requireAll: boolean): Fail | null {
  for (const [key, max] of [["title", TITLE_MAX], ["text", TEXT_MAX]] as const) {
    if (!(key in body)) {
      if (requireAll) return bad(key === "title" ? "Give this memory a title." : "Write a few words about it.", key);
      continue;
    }
    const v = body[key];
    if (typeof v !== "string" || !v.trim()) return bad(key === "title" ? "Give this memory a title." : "Write a few words about it.", key);
    if ([...v.trim()].length > max) return bad(`Keep it under ${max} characters.`, key);
  }
  if ("mood" in body && body.mood !== null && !(MOODS as readonly string[]).includes(body.mood as string)) {
    return bad("Choose a mood from the list.", "mood");
  }
  return null;
}

/** Save (S9 Save / Edit → Save, or a manual save). Memory mode "off" refuses: nothing is stored. */
export function createMemory(profileId: number, body: Record<string, unknown>): { ok: true; memory: MemoryRow } | Fail {
  const extra = Object.keys(body).find((k) => !["title", "text", "mood", "source_message_id"].includes(k));
  if (extra) return bad("That can't be saved with a memory.", extra);
  const problem = checkFields(body, true);
  if (problem) return problem;
  return writeTx(() => {
    const p = profileClock(profileId);
    if (!p) return { ok: false, status: 404, error: "Account not found." } as const;
    if (p.memory_mode === "off") return { ok: false, status: 409, error: "Memory is turned off. You can turn it on in Me." } as const;
    let source: number | null = null;
    if (body.source_message_id != null) {
      // Only the user's own chat message can be the source.
      const own = Number.isInteger(body.source_message_id) && db.query(
        "SELECT 1 FROM messages WHERE id = ? AND profile_id = ? AND sender = 'user'",
      ).get(body.source_message_id as number, profileId);
      if (!own) return bad("Invalid request.", "source_message_id");
      source = body.source_message_id as number;
    }
    const t = now(p).getTime();
    const mood = (body.mood as string | null | undefined) ?? null;
    const memory = db.query<MemoryRow, [number, string, string, string | null, string | null, string, number | null, string, string]>(
      `INSERT INTO memories (profile_id, title, text, mood, mood_source, memory_date, source_message_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING ${COLUMNS}`,
    ).get(profileId, (body.title as string).trim(), (body.text as string).trim(), mood, mood ? "user" : null,
      localDate(t, p.timezone), source, iso(t), iso(t))!;
    return { ok: true, memory } as const;
  });
}

export function getMemory(profileId: number, id: number): MemoryRow | null {
  return db.query<MemoryRow, [number, number]>(`SELECT ${COLUMNS} FROM memories WHERE id = ? AND profile_id = ?`).get(id, profileId);
}

/** Edit (S12): title, text and mood. A mood the user picks is theirs (mood_source "user"); null clears it. */
export function updateMemory(profileId: number, id: number, body: Record<string, unknown>): { ok: true; memory: MemoryRow } | Fail {
  const keys = Object.keys(body);
  if (!keys.length) return bad("Nothing to change.");
  const extra = keys.find((k) => !["title", "text", "mood"].includes(k));
  if (extra) return bad("That can't be changed here.", extra);
  const problem = checkFields(body, false);
  if (problem) return problem;
  return writeTx(() => {
    const current = getMemory(profileId, id);
    const p = profileClock(profileId);
    if (!current || !p) return { ok: false, status: 404, error: "Memory not found." } as const;
    const title = "title" in body ? (body.title as string).trim() : current.title;
    const text = "text" in body ? (body.text as string).trim() : current.text;
    const mood = "mood" in body ? (body.mood as string | null) : current.mood;
    const moodSource = "mood" in body ? (mood ? "user" : null) : current.mood_source;
    const memory = db.query<MemoryRow, [string, string, string | null, string | null, string, number, number]>(
      `UPDATE memories SET title = ?, text = ?, mood = ?, mood_source = ?, updated_at = ?
        WHERE id = ? AND profile_id = ? RETURNING ${COLUMNS}`,
    ).get(title, text, mood, moodSource, iso(now(p).getTime()), id, profileId)!;
    return { ok: true, memory } as const;
  });
}

/** Hard delete (PRD F08): the row is removed, so search, Ask BOBO and chat can never use it again. */
export function deleteMemory(profileId: number, id: number): boolean {
  return db.query("DELETE FROM memories WHERE id = ? AND profile_id = ?").run(id, profileId).changes === 1;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Monday–Sunday (YYYY-MM-DD) of the week that contains `day`. */
export function weekRange(day: string): [string, string] {
  const d = new Date(`${day}T00:00:00Z`);
  const monday = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86_400_000);
  const sunday = new Date(monday.getTime() + 6 * 86_400_000);
  return [monday.toISOString().slice(0, 10), sunday.toISOString().slice(0, 10)];
}

// Question words around a search ("what did I do with Mei last week" → mei).
const STOP = new Set("a an and the i me my we you to of in on at for with did do does was were is are be what when where who how why which that this last week day today yesterday about".split(" "));

/** The search words in q: letters / numbers, 2+ characters, no question words. [] → search the whole phrase. */
export function searchWords(q: string): string[] {
  return [...new Set(q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 2 && !STOP.has(w)))].slice(0, 8);
}

/** List or search (S11): any search word in title or text (any case, literal), mood, and the week of a date. Newest first. */
export function searchMemories(profileId: number, f: { q?: string | null; mood?: string | null; week?: string | null }):
  { ok: true; memories: MemoryRow[] } | Fail {
  const where = ["profile_id = ?"];
  const args: (string | number)[] = [profileId];
  const q = f.q?.trim();
  if (q) {
    if (q.length > 100) return bad("Search for something shorter.", "q");
    // LIKE with an escape character, so "%" and "_" in the search are plain letters.
    // A memory matches any search word (4 Dec: "what did I do with Mei" finds "Teh tarik with Mei").
    const words = searchWords(q);
    const terms = words.length ? words : [q.toLowerCase()];
    where.push(`(${terms.map(() => "lower(title) LIKE ? ESCAPE '\\' OR lower(text) LIKE ? ESCAPE '\\'").join(" OR ")})`);
    for (const term of terms) {
      const pattern = `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      args.push(pattern, pattern);
    }
  }
  if (f.mood) {
    if (!(MOODS as readonly string[]).includes(f.mood)) return bad("Choose a mood from the list.", "mood");
    where.push("mood = ?");
    args.push(f.mood);
  }
  if (f.week) {
    // "this" = the week of the user's today by now(user), so a demo account's shifted clock is respected.
    let day = f.week;
    if (day === "this") {
      const p = profileClock(profileId);
      if (!p) return { ok: false, status: 404, error: "Account not found." };
      day = localDate(now(p).getTime(), p.timezone);
    }
    if (!DATE_RE.test(day) || Number.isNaN(Date.parse(`${day}T00:00:00Z`))) return bad("Choose a week.", "week");
    const [from, to] = weekRange(day);
    where.push("memory_date BETWEEN ? AND ?");
    args.push(from, to);
  }
  const memories = db.query<MemoryRow, (string | number)[]>(
    `SELECT ${COLUMNS} FROM memories WHERE ${where.join(" AND ")} ORDER BY memory_date DESC, id DESC LIMIT 500`,
  ).all(...args);
  return { ok: true, memories };
}
