// S9 / S11 / S12 / Ask BOBO rules with no DOM, so `bun test` can check them (prompt 3-C).
// PRD F08; App Flow S9, S11, S12, Journey 9, §4 states. The server checks everything again.
import { MOODS } from "./pet.js";

export const TITLE_MAX = 80;
export const TEXT_MAX = 1000;

export const MEMORY_TEXT = {
  // App Flow §4 "Loading, empty and error states", S11 row.
  empty: "No memories yet. When something good happens, BOBO will ask if you want to save it.",
  noMatch: "No memories match. Try another word or mood.",
  loadError: "Couldn't load memories.",
  loading: "Loading memories…",
  // App Flow Journey 9 step 2.
  deleteConfirm: "Delete this memory? BOBO won't remember it any more.",
  // PRD §4 demo scene 7: "Save this little win?"
  saveQuestion: "Save this little win?",
  saved: "Saved to your Memories.",
  notFound: "This memory isn't here any more.",
};

// S8 in Ask BOBO mode (App Flow S11 "Ask BOBO…" → S8; TRD §6.2: answers only from saved memories).
export const ASK = {
  banner: "Ask BOBO about your memories. BOBO answers only from what you saved.",
  greeting: "Ask me about something you saved, like \"What did I achieve this week?\"",
};

/**
 * The list request for the S11 filters: word, one mood chip, "This week". The server works out "this"
 * week from now(user), so a demo account's shifted clock is respected.
 */
export function memoriesPath({ q = "", mood = null, thisWeek = false } = {}) {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  if (mood) params.set("mood", mood);
  if (thisWeek) params.set("week", "this");
  const query = params.toString();
  return query ? `/api/memories/search?${query}` : "/api/memories";
}

/** The timeline groups memories by date (newest first, as the server sends them). */
export function groupByDate(memories) {
  const groups = [];
  for (const m of memories) {
    const last = groups.at(-1);
    if (last && last.date === m.memory_date) last.memories.push(m);
    else groups.push({ date: m.memory_date, memories: [m] });
  }
  return groups;
}

/** "Mon 30 Nov 2026": a calendar day, read in UTC so it never shifts by the phone's time zone. */
export function formatMemoryDate(day) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${day}T00:00:00Z`))
    .replace(",", "");
}

/** A memory's day on its row, e.g. "Wed 2 Dec" (canvas Memories board). */
export function shortMemoryDate(day) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(`${day}T00:00:00Z`))
    .replace(",", "");
}

/** The mood icon and label. User-reported moods and AI-suggested labels look different (PRD F08). */
export function moodTag(memory) {
  const mood = MOODS.find((x) => x.id === memory.mood);
  if (!mood) return null;
  const source = memory.mood_source === "ai" ? "ai" : "user";
  return { label: mood.label, emote: mood.emote, source, text: source === "ai" ? `BOBO's guess: ${mood.label}` : `You felt: ${mood.label}` };
}

/** S9: the card starts from the user's own words (TRD §6.5); nothing is saved until Save is tapped. */
export function draftFromSuggestion(s) {
  return { title: s.title ?? s.summary, text: s.summary, source_message_id: s.message_id ?? null };
}

export function memoryErrors({ title = "", text = "" }) {
  const errors = {};
  if (!title.trim()) errors.title = "Give this memory a title.";
  else if ([...title.trim()].length > TITLE_MAX) errors.title = `Keep it under ${TITLE_MAX} characters.`;
  if (!text.trim()) errors.text = "Write a few words about it.";
  else if ([...text.trim()].length > TEXT_MAX) errors.text = `Keep it under ${TEXT_MAX} characters.`;
  return errors;
}

export const canSaveMemory = (draft) => Object.keys(memoryErrors(draft)).length === 0;
