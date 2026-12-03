// POST /api/chat (TRD §6.2 with §6.3's safety net + risk check; PRD §10 decision table). No streaming.
//
//   settle → rate limit → (safety mode on?) → safety net → budget → context + RAG
//   → risk check (3 s) ∥ chat (4 s) → emote tag split → post-check (local word lists)
//   A timed-out chat call → "waking", nothing saved; the app sends the same text again (cold start).
//   Risk found → care mode: BOBO keeps comforting (comfortPrompt) with a help card until resume.
//   → save both messages (kind, emote, safety_input, safety_output)
//
// RULE (team decision 3 Dec, no Qwen3Guard): an AI reply is shown only after the local post-check passed, and
// after a crisis only a care-mode reply that also passed checkCareReply (otherwise FIXED.comfort). A failed risk check never blocks a reply.
import { db } from "./db";
import { iso, localDate, now } from "./clock";
import { aiAvailable, countChat } from "./budget";
import { giveHpIn } from "./care";
import { livingPet, petView, settle, withSettled } from "./hp";
import { comfortPrompt, composeSystem, systemPrompt, splitEmoteTag, type EmoteTag } from "./prompts";
import { rankMemories, retrieve } from "./rag";
import { activeReminderLine } from "./reminders";
import { addDays, dayView, loadProfile, stressLevel } from "./body";
import { patternLines, pickVoice } from "./voice";
import { BACKUP_LABEL, backupReply, checkCareReply, checkReply, FIXED } from "./replies";
import { riskCheck } from "./risk_check";
import { callModel, type Message } from "./runpod";
import { safetyNetHit } from "./safety_net";
import type { PublicUser } from "./auth";

/** Per-call timeouts (PRD / TRD 3 Dec note; yj 3 Dec: code follows the PRD). A risk check over 3 s does not block the reply: that message relies on the safety net and the post-check. Tests shorten them; the app uses these values. */
export const TIMEOUTS = { risk: 3_000, chat: 4_000, care: 15_000 };
const SHIELD_MS = 72 * 3600_000;
export const TEXT_MAX = 1000; // TRD §12

// "no_memory" is Ask BOBO's fixed "I don't remember"; Ask turns are never stored, so it never reaches messages.kind.
type Kind = "ai" | "backup" | "safety" | "safe_reply" | "no_memory" | "waking";
type Outcome = { kind: Kind; reply: string; emote: EmoteTag; safetyInput: string; safetyOutput: string; care?: "small" | "full" };

// ---------- rate limit (USER_CHAT_PER_MIN; one server process, so memory is enough for the hackathon) ----------

const recent = new Map<number, number[]>();
function rateLimited(userId: number): boolean {
  const limit = Number(process.env.USER_CHAT_PER_MIN || 6);
  const t = Date.now();
  const times = (recent.get(userId) ?? []).filter((x) => t - x < 60_000);
  if (times.length >= limit) {
    recent.set(userId, times);
    return true;
  }
  times.push(t);
  recent.set(userId, times);
  if (recent.size > 10_000) for (const [k, v] of recent) if (!v.some((x) => t - x < 60_000)) recent.delete(k);
  return false;
}

// ---------- check results as short strings for messages.safety_input / safety_output (no user text) ----------

type Checked<T> = { value: T | null; status: "ok" | "unreadable" | "timeout" | "ai_off" | "error" };

async function capture<T>(p: Promise<T | null>): Promise<Checked<T>> {
  try {
    const value = await p;
    return { value, status: value === null ? "unreadable" : "ok" };
  } catch (err) {
    const e = err as Error;
    if (e?.name === "TimeoutError") return { value: null, status: "timeout" };
    if (e?.message === "AI is off") return { value: null, status: "ai_off" };
    return { value: null, status: "error" };
  }
}

const describeRisk = (c: Checked<boolean>) => `risk:${c.value === null ? c.status : c.value ? "yes" : "no"}`;

// ---------- context (TRD §6.2 buildContext; PRD §10 step 2) ----------

function buildContext(userId: number, text: string, voiceOn = false): { system: string; history: Message[] } {
  const p = db.query<{ is_demo: number; clock_offset_ms: number; timezone: string; memory_mode: string }, [number]>(
    "SELECT is_demo, clock_offset_ms, timezone, memory_mode FROM profiles WHERE id = ?",
  ).get(userId)!;
  const t = now(p).getTime();
  const pet = petView(userId);
  const stress = db.query<{ stress: number }, [number, string]>(
    "SELECT stress FROM body_signals WHERE profile_id = ? AND stress IS NOT NULL AND measured_at <= ? ORDER BY measured_at DESC LIMIT 1",
  ).get(userId, iso(t));
  const level = !stress ? "no data" : stressLevel(stress.stress);
  const moods = db.query<{ mood: string; intensity: number; logged_at: string }, [number, string]>(
    "SELECT mood, intensity, logged_at FROM moods WHERE profile_id = ? AND logged_at <= ? ORDER BY logged_at DESC LIMIT 3",
  ).all(userId, iso(t));
  const day = localDate(t, p.timezone);
  const logsToday = db.query<{ type: string; logged_at: string }, [number, string, string]>(
    "SELECT type, logged_at FROM logs WHERE profile_id = ? AND logged_at > ? AND logged_at <= ?",
  ).all(userId, iso(t - 36 * 3600_000), iso(t))
    .filter((l) => localDate(Date.parse(l.logged_at), p.timezone) === day)
    .map((l) => l.type);
  // Memories only when memory isn't turned off (PRD F08); the same scoring as the knowledge base (TRD §6.4).
  const memories = p.memory_mode === "off" ? [] : rankMemories(
    text,
    db.query<{ id: number; title: string; text: string }, [number]>(
      "SELECT id, title, text FROM memories WHERE profile_id = ? ORDER BY memory_date DESC LIMIT 200",
    ).all(userId),
    3,
  );
  const passages = retrieve(text, 3);
  const reminderLine = activeReminderLine(userId, t); // "Chat with BOBO" on a reminder (PRD F03)

  const lines = [
    "Context from the app (not from the user):",
    pet ? `- Pet: ${pet.name}, HP ${pet.hp}%, ${pet.status}.` : "- Pet: no living BOBO right now (the last one is in the Memorial).",
    `- The watch's stress score: ${level}.`,
    `- Last check-ins: ${moods.length ? moods.map((m) => `${m.mood} ${m.intensity}/5`).join(", ") : "none"}.`,
    `- Logged today: ${logsToday.length ? [...new Set(logsToday)].join(", ") : "nothing yet"}.`,
    ...(reminderLine ? [reminderLine] : []),
    "Saved memories:",
    ...(memories.length ? memories.map((m) => `- ${m.title}: ${m.text}`) : ["- none"]),
    "BOBO's knowledge (use only if it helps):",
    ...(passages.length ? passages.map((k) => `- ${k.heading}: ${k.text.replace(/\s+/g, " ")}`) : ["- none"]),
  ];

  const petName = pet?.name ?? "BOBO";
  if (!voiceOn) return { system: composeSystem({ petName, contextLines: lines, voice: "none", patterns: [], voiceOn }), history: recentMessages(userId) };

  // CHAT_VOICE on (prompt C1): one rule-picked voice module and up to 2 pattern lines, counted here with now(user).
  const latest = moods[0];
  const voice = pickVoice(text, {
    checkin: latest ? { mood: latest.mood, intensity: latest.intensity, minutesAgo: (t - Date.parse(latest.logged_at)) / 60_000 } : null,
    stressLevel: stress ? stressLevel(stress.stress) : "none",
  });
  const profile = loadProfile(userId)!;
  const days = [0, 1, 2, 3].map((i) => dayView(profile, addDays(day, -i), t));
  const top = (bars: { stress: number | null }[]) => {
    const values = bars.filter((b) => b.stress != null).map((b) => b.stress!);
    return values.length ? stressLevel(Math.max(...values)) : null;
  };
  const lastCheckins = db.query<{ mood: string }, [number, string]>(
    "SELECT mood FROM moods WHERE profile_id = ? AND source = 'user' AND logged_at <= ? ORDER BY logged_at DESC LIMIT 5",
  ).all(userId, iso(t)).map((m) => m.mood);
  const patterns = patternLines({
    t, timezone: p.timezone, mealToday: logsToday.includes("meal"),
    sleepMinutes: days[0]!.summary.sleep_minutes, // the same "today" sleep figure Home shows
    stressDays: days.map((d) => top(d.bars)), lastCheckins,
  });
  return { system: composeSystem({ petName, contextLines: lines, voice, patterns, voiceOn }), history: recentMessages(userId) };
}

function recentMessages(userId: number): Message[] {
  // The last 10 messages: the user's and BOBO's checked AI replies (fixed replies are left out).
  return db.query<{ sender: string; text: string }, [number]>(
    `SELECT sender, text FROM (
       SELECT id, sender, text FROM messages WHERE profile_id = ? AND (sender = 'user' OR kind = 'ai') ORDER BY id DESC LIMIT 10
     ) ORDER BY id`,
  ).all(userId).map((m): Message => ({ role: m.sender === "user" ? "user" : "assistant", content: m.text }));
}

// ---------- the pipeline ----------

const fixed = (kind: Kind, reply: string, safetyInput: string, safetyOutput = "skipped"): Outcome =>
  ({ kind, reply, emote: "none", safetyInput, safetyOutput });

// Care mode (team decision 3 Dec): a comforting AI reply with the help card. Anything wrong → the team's own line,
// never a backup reply. No happy faces.
async function comfort(userId: number, text: string, safetyInput: string, care: "small" | "full"): Promise<Outcome> {
  const line = (why: string): Outcome => ({ ...fixed("safety", FIXED.comfort, safetyInput, why), care });
  if (!aiAvailable()) return line("ai_off");
  countChat();
  const draft = await capture(
    callModel("chat", [{ role: "system", content: comfortPrompt(petView(userId)?.name ?? "BOBO") }, ...recentMessages(userId), { role: "user", content: text }], {
      timeoutMs: TIMEOUTS.care, maxTokens: 200, temperature: 0.5, label: "chat",
    }),
  );
  if (!draft.value) return line(draft.status);
  const { text: raw, emote } = splitEmoteTag(draft.value.text);
  const checked = checkCareReply(raw);
  if (!checked.ok) return line(`post_check:${checked.reason}`);
  return {
    kind: "ai", reply: checked.text, emote: emote === "happy" || emote === "celebrate" ? "none" : emote,
    safetyInput, safetyOutput: "post_check", care,
  };
}

// `context` null = Ask BOBO found no saved memory: the input is still safety-checked, then "I don't remember"
// is the answer, with no chat-model call (nothing for it to answer from, so nothing can be invented).
async function decide(text: string, context: { system: string; history: Message[] } | null, lastTry = true): Promise<Outcome> {
  if (!aiAvailable()) {
    // Kill switch / cap / AI_ENABLED=false: no AI text at all.
    return context ? fixed("backup", backupReply(text).text, "skipped") : fixed("no_memory", FIXED.no_memory, "skipped");
  }
  countChat();
  const abort = new AbortController();
  const riskP = capture(riskCheck(text, TIMEOUTS.risk)).then((r) => {
    if (r.value === true) abort.abort();
    return r;
  });
  const chatP = context
    ? callModel("chat", [{ role: "system", content: context.system }, ...context.history, { role: "user", content: text }], {
        timeoutMs: TIMEOUTS.chat, maxTokens: 300, temperature: 0.7, signal: abort.signal, label: "chat",
      })
    : Promise.reject(new Error("no memory"));
  const [risk, draft] = await Promise.all([riskP, chatP.then((d) => ({ ok: true as const, d }), (e) => ({ ok: false as const, slow: e?.name === "TimeoutError" }))]);

  const safetyInput = describeRisk(risk);
  if (risk.value === true) return fixed("safety", FIXED.safety_script, safetyInput);
  if (!context) return fixed("no_memory", FIXED.no_memory, safetyInput);
  if (!draft.ok && draft.slow && !lastTry) return fixed("waking", "", safetyInput);
  if (!draft.ok) return fixed("backup", backupReply(text).text, safetyInput);

  const { text: raw, emote } = splitEmoteTag(draft.d.text); // unknown tag → none; the tag never reaches the user
  const checked = checkReply(raw); // medical words, shaming, death pressure, medicines, real-world actions, ≤ 60 words
  if (!checked.ok) return fixed("safe_reply", FIXED.safe_reply, safetyInput, `post_check:${checked.reason}`);
  return { kind: "ai", reply: checked.text, emote, safetyInput, safetyOutput: "post_check" };
}

// "Save this?" is a rule, not an AI call (TRD §6.5): a win or event pattern in the user's own words, or a
// check-in at intensity 4–5 (read as one made in the last 3 hours).
const MEMORY_PATTERN = /\b(finished|passed|got|first time|today i)\b/i;
const STRONG_MOOD_MS = 3 * 3600_000;

/** A short title from the user's own words: the first sentence, cut at a word to ≤ 60 characters. */
const AUTO_SAVES_PER_DAY = 5; // "Everything you share" (UI · C50)

export function memoryTitle(text: string): string {
  const first = text.trim().split(/(?<=[.!?])\s/)[0]!;
  if (first.length <= 60) return first;
  const cut = first.slice(0, 59);
  const space = cut.lastIndexOf(" ");
  return `${(space > 20 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** Save both messages (and safety mode / chat HP) in one transaction; returns the response body. */
function save(userId: number, text: string, o: Outcome) {
  return withSettled(userId, (p, t) => {
    const insert = db.query(
      "INSERT INTO messages (profile_id, sender, text, kind, emote, safety_input, safety_output, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    );
    const userMessage = db.query<{ id: number }, [number, string, string]>(
      "INSERT INTO messages (profile_id, sender, text, created_at) VALUES (?, 'user', ?, ?) RETURNING id",
    ).get(userId, text, iso(t))!;
    insert.run(userId, "bobo", o.reply, o.kind, o.emote, o.safetyInput, o.safetyOutput, iso(t));

    if (o.care) {
      // Safety mode (TRD §6.2): the flag, and HP frozen by the 72 h shield. Leaving it: POST /api/safety/resume.
      db.query(
        `UPDATE profiles SET safety_mode = 1,
           shield_until = CASE WHEN shield_until IS NOT NULL AND shield_until > ?1 THEN shield_until ELSE ?1 END
         WHERE id = ?2`,
      ).run(iso(t + SHIELD_MS), userId);
    }
    if (o.kind === "ai" && !o.care && livingPet(userId)) {
      // Chat +5 HP, once a day (PRD F14), through reward_events insert-then-reward.
      const day = localDate(t, p.timezone);
      const fresh = db.query("INSERT INTO reward_events (profile_id, kind, ref_id, amount, created_at) VALUES (?, 'hp', ?, 5, ?) ON CONFLICT DO NOTHING RETURNING id")
        .get(userId, `chat:${day}`, iso(t));
      // A fainted, un-revived BOBO can't take HP: give the day's slot back (7-A review).
      if (fresh && !giveHpIn(userId, t, 5).received) db.query("DELETE FROM reward_events WHERE id = ?").run((fresh as { id: number }).id);
    }
    const memoryMode = (db.query("SELECT memory_mode FROM profiles WHERE id = ?").get(userId) as { memory_mode: string }).memory_mode;
    const strongMood = !!db.query("SELECT 1 FROM moods WHERE profile_id = ? AND intensity >= 4 AND logged_at > ? AND logged_at <= ?")
      .get(userId, iso(t - STRONG_MOOD_MS), iso(t));
    // Only in Ask Before Saving mode (PRD F08; off and manual never suggest). Nothing is saved here: the
    // app shows Save / Edit / Not now, and only Save calls POST /api/memories.
    const meaningful = o.kind === "ai" && !o.care && memoryMode === "ask" && (MEMORY_PATTERN.test(text) || strongMood);
    // "Everything you share" (UI · C50, opt-in): the same moments are saved at once instead of asked about.
    // Never from safety or care mode (o.care), never from backup replies.
    const everything = meaningful && !!(db.query("SELECT memory_everything AS e FROM profiles WHERE id = ?").get(userId) as { e: number }).e;
    const suggest = meaningful && !everything;
    let saved: { id: number; title: string } | null = null;
    // Auto-save only clear "remember this" moments (not a strong mood alone), at most AUTO_SAVES_PER_DAY a day.
    const autoToday = everything && (db.query<{ n: number }, [number, string]>(
      "SELECT count(*) AS n FROM memories WHERE profile_id = ? AND source_message_id IS NOT NULL AND memory_date = ?",
    ).get(userId, localDate(t, p.timezone))!).n;
    if (everything && MEMORY_PATTERN.test(text) && (autoToday as number) < AUTO_SAVES_PER_DAY) {
      saved = db.query<{ id: number; title: string }, [number, string, string, string, number, string, string]>(
        `INSERT INTO memories (profile_id, title, text, memory_date, source_message_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id, title`,
      ).get(userId, memoryTitle(text), text.trim().slice(0, 200), localDate(t, p.timezone), userMessage.id, iso(t), iso(t));
    }
    return {
      reply: o.reply,
      kind: o.kind,
      emote: o.emote,
      ...(o.kind === "backup" && { label: BACKUP_LABEL }),
      ...(o.care && { safety_mode: true, card: o.care }),
      ...(saved && { memory_saved: saved }),
      ...(suggest && { memory_suggestion: { summary: text.trim().slice(0, 200), title: memoryTitle(text), message_id: userMessage.id } }),
      pet: petView(userId),
    };
  });
}

export type ChatResult = { status: 200; body: Record<string, unknown> } | { status: 429 | 401; error: string };

// Per-IP limit on AI-backed messages (7-A security review): many throwaway accounts from one place can't burn
// the US$20 budget or the shared daily cap. Like the per-user limit, it never applies to the safety paths.
const ipRecent = new Map<string, number[]>();
function ipLimited(ip: string): boolean {
  const limit = Number(process.env.CHAT_PER_IP_PER_MIN || 30);
  const t = Date.now();
  const times = (ipRecent.get(ip) ?? []).filter((x) => t - x < 60_000);
  const over = times.length >= limit;
  if (!over) times.push(t);
  ipRecent.set(ip, times);
  if (ipRecent.size > 10_000) for (const [k, v] of ipRecent) if (!v.some((x) => t - x < 60_000)) ipRecent.delete(k);
  return over;
}
const tooFast = (userId: number, ip: string) => rateLimited(userId) || ipLimited(ip);
const SIGNED_OUT = { status: 401 as const, error: "Please sign in again." };

const profileGone = (userId: number) => !db.query("SELECT 1 FROM profiles WHERE id = ?").get(userId);

export async function runChat(user: PublicUser, text: string, ip = "unknown", lastTry = false): Promise<ChatResult> {
  if (profileGone(user.id)) return SIGNED_OUT; // deleted between the session check and here
  settle(user.id);
  // Decided BEFORE the rate limits: a person in crisis who sends many messages must never get "slow down"
  // (over the limit in care mode → the fixed comfort line, with no AI call).
  const inSafetyMode = (db.query("SELECT safety_mode FROM profiles WHERE id = ?").get(user.id) as { safety_mode: number } | null)?.safety_mode === 1;
  let outcome: Outcome;
  const net = safetyNetHit(text);
  if (inSafetyMode) {
    const card = net ? "full" : "small";
    outcome = tooFast(user.id, ip)
      ? { ...fixed("safety", FIXED.comfort, "safety_mode", "rate_limited"), care: card }
      : await comfort(user.id, text, "safety_mode", card);
  } else if (net) outcome = { ...fixed("safety", FIXED.safety_script, "net"), care: "full" }; // no AI call at all
  else if (tooFast(user.id, ip)) return { status: 429, error: FIXED.slow_down };
  else {
    outcome = await decide(text, buildContext(user.id, text, process.env.CHAT_VOICE === "on"), lastTry);
    if (outcome.kind === "safety") outcome = await comfort(user.id, text, outcome.safetyInput, "small");
    if (outcome.kind === "waking") return { status: 200, body: { kind: "waking" } }; // cold start: nothing saved
  }

  // The account can be deleted in another tab while the AI is thinking: then nothing is saved (7-A review).
  const body = save(user.id, text, outcome);
  return body ? { status: 200, body } : SIGNED_OUT;
}

// ---------- Ask BOBO (POST /api/ask; TRD §6.2, PRD F08) ----------

// The context holds ONLY saved memories (no logs, stress, moods or chat history) and the instruction to say
// "I don't remember" when they don't answer the question. Memory off → no memories → "I don't remember".
function buildAskContext(userId: number, text: string): { system: string; history: Message[] } | null {
  const memoryMode = (db.query("SELECT memory_mode FROM profiles WHERE id = ?").get(userId) as { memory_mode: string }).memory_mode;
  if (memoryMode === "off") return null;
  const memories = rankMemories(
    text,
    db.query<{ id: number; title: string; text: string; memory_date: string }, [number]>(
      "SELECT id, title, text, memory_date FROM memories WHERE profile_id = ? ORDER BY memory_date DESC LIMIT 200",
    ).all(userId),
    3,
  );
  if (!memories.length) return null;
  const pet = petView(userId);
  const lines = [
    "Ask BOBO mode: the user is asking about their saved memories.",
    'Answer ONLY from the saved memories below. If they don\'t answer the question, say "I don\'t remember". Never invent a memory.',
    "Saved memories (from the app, not from the user):",
    ...memories.map((m) => `- ${m.memory_date} ${m.title}: ${m.text}`),
  ];
  return { system: `${systemPrompt(pet?.name ?? "BOBO")}\n\n${lines.join("\n")}`, history: [] };
}

/** POST /api/ask. Same safety flow as chat; nothing about the ask is stored (team decision, 30 Nov). */
export async function runAsk(user: PublicUser, text: string, ip = "unknown"): Promise<ChatResult> {
  if (profileGone(user.id)) return SIGNED_OUT;
  settle(user.id);
  const inSafetyMode = (db.query("SELECT safety_mode FROM profiles WHERE id = ?").get(user.id) as { safety_mode: number } | null)?.safety_mode === 1;
  let o: Outcome;
  if (inSafetyMode) o = fixed("safety", FIXED.safety_script, "skipped:safety_mode");
  else if (safetyNetHit(text)) o = fixed("safety", FIXED.safety_script, "net");
  else if (tooFast(user.id, ip)) return { status: 429, error: FIXED.slow_down };
  else o = await decide(text, buildAskContext(user.id, text));

  const body = withSettled(user.id, (_p, t) => {
    if (o.kind === "safety") {
      // Safety mode works the same from Ask BOBO: the flag and the 72 h shield (TRD §6.2).
      db.query(
        `UPDATE profiles SET safety_mode = 1,
           shield_until = CASE WHEN shield_until IS NOT NULL AND shield_until > ?1 THEN shield_until ELSE ?1 END
         WHERE id = ?2`,
      ).run(iso(t + SHIELD_MS), user.id);
    }
    return {
      reply: o.reply,
      kind: o.kind,
      emote: o.emote,
      ...(o.kind === "backup" && { label: BACKUP_LABEL }),
      ...(o.kind === "safety" && { safety_mode: true, card: "full" }),
      pet: petView(user.id),
    };
  });
  return body ? { status: 200, body } : SIGNED_OUT;
}

/** POST /api/safety/resume: the user leaves safety mode by choice ("I'm okay to continue"). */
export function resumeFromSafety(userId: number): void {
  db.query("UPDATE profiles SET safety_mode = 0 WHERE id = ?").run(userId);
}

// ---------- warm-up (TRD §6.6): once per 2 minutes for all users together; skipped when AI is off ----------

let lastWarmup = 0;
export function warmup(): boolean {
  const t = Date.now();
  if (t - lastWarmup < 120_000 || !aiAvailable()) return false;
  lastWarmup = t;
  callModel("chat", [{ role: "user", content: "hi" }], { timeoutMs: 180_000, maxTokens: 1, temperature: 0, label: "warmup" }).catch(() => {});
  return true;
}
