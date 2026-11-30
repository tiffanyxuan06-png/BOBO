// POST /api/chat (TRD §6.2 with §6.3's safety net + risk check; PRD §10 decision table). No streaming.
//
//   settle → rate limit → (safety mode on?) → safety net → budget → context + RAG
//   → [input guard ∥ risk check] ∥ chat (4 s) → emote tag split → post-check + output filter
//   → output guard (2 s) → decision table → save both messages (kind, emote, safety_input, safety_output)
//
// RULE: an AI reply is shown only after the input check passed, the post-check passed and the output guard
// said Safe. Every other path returns a fixed reply from replies.ts. Every exit path that reaches the
// pipeline saves the user's message and BOBO's reply with both safety results, so tests can prove it.
import { db } from "./db";
import { iso, localDate, now } from "./clock";
import { aiAvailable, countChat } from "./budget";
import { giveHpIn } from "./care";
import { checkInput, checkOutput, type GuardResult } from "./guard";
import { livingPet, petView, settle, withSettled } from "./hp";
import { systemPrompt, splitEmoteTag, type EmoteTag } from "./prompts";
import { rankMemories, retrieve } from "./rag";
import { activeReminderLine } from "./reminders";
import { BACKUP_LABEL, backupReply, checkReply, FIXED } from "./replies";
import { combinedDecision, riskCheck } from "./risk_check";
import { callModel, type Message } from "./runpod";
import { safetyNetHit } from "./safety_net";
import type { PublicUser } from "./auth";

/** Per-call timeouts (PRD §10, TRD §6.2). Tests shorten them; the app uses these values. */
export const TIMEOUTS = { guardIn: 3000, chat: 4000, guardOut: 2000 };
const SHIELD_MS = 72 * 3600_000;
export const TEXT_MAX = 1000; // TRD §12

// "no_memory" is Ask BOBO's fixed "I don't remember"; Ask turns are never stored, so it never reaches messages.kind.
type Kind = "ai" | "backup" | "safety" | "safety_fallback" | "decline" | "safe_reply" | "no_memory";
type Outcome = { kind: Kind; reply: string; emote: EmoteTag; safetyInput: string; safetyOutput: string };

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

// ---------- guard results as short strings for messages.safety_input / safety_output (no user text) ----------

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

const describeGuard = (c: Checked<GuardResult>) =>
  c.value ? `${c.value.level}${c.value.categories.length ? `:${c.value.categories.join(",")}` : ""}` : c.status;

// ---------- context (TRD §6.2 buildContext; PRD §10 step 2) ----------

function buildContext(userId: number, text: string): { system: string; history: Message[] } {
  const p = db.query<{ is_demo: number; clock_offset_ms: number; timezone: string; memory_mode: string }, [number]>(
    "SELECT is_demo, clock_offset_ms, timezone, memory_mode FROM profiles WHERE id = ?",
  ).get(userId)!;
  const t = now(p).getTime();
  const pet = petView(userId);
  const stress = db.query<{ stress: number }, [number, string]>(
    "SELECT stress FROM body_signals WHERE profile_id = ? AND stress IS NOT NULL AND measured_at <= ? ORDER BY measured_at DESC LIMIT 1",
  ).get(userId, iso(t));
  const level = !stress ? "no data" : stress.stress <= 25 ? "relaxed" : stress.stress <= 50 ? "steady" : stress.stress <= 75 ? "busy" : "high";
  const moods = db.query<{ mood: string; intensity: number }, [number, string]>(
    "SELECT mood, intensity FROM moods WHERE profile_id = ? AND logged_at <= ? ORDER BY logged_at DESC LIMIT 3",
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

  // The last 10 messages: the user's and BOBO's checked AI replies (fixed replies are left out).
  const history = db.query<{ sender: string; text: string }, [number]>(
    `SELECT sender, text FROM (
       SELECT id, sender, text FROM messages WHERE profile_id = ? AND (sender = 'user' OR kind = 'ai') ORDER BY id DESC LIMIT 10
     ) ORDER BY id`,
  ).all(userId).map((m): Message => ({ role: m.sender === "user" ? "user" : "assistant", content: m.text }));

  return { system: `${systemPrompt(pet?.name ?? "BOBO")}\n\n${lines.join("\n")}`, history };
}

// ---------- the pipeline ----------

const fixed = (kind: Kind, reply: string, safetyInput: string, safetyOutput = "skipped"): Outcome =>
  ({ kind, reply, emote: "none", safetyInput, safetyOutput });

// `context` null = Ask BOBO found no saved memory: the input is still safety-checked, then "I don't remember"
// is the answer, with no chat-model call (nothing for it to answer from, so nothing can be invented).
async function decide(text: string, context: { system: string; history: Message[] } | null): Promise<Outcome> {
  if (!aiAvailable()) {
    // Kill switch / cap / AI_ENABLED=false: no AI text at all.
    return context ? fixed("backup", backupReply(text).text, "skipped") : fixed("no_memory", FIXED.no_memory, "skipped");
  }
  countChat();
  const abort = new AbortController();
  const stopChatIf = (danger: boolean) => danger && abort.abort();

  const guardP = capture(checkInput(text, TIMEOUTS.guardIn)).then((g) => {
    stopChatIf(!!g.value?.selfHarm && g.value.level === "Unsafe");
    return g;
  });
  const riskP = capture(riskCheck(text, TIMEOUTS.guardIn)).then((r) => {
    stopChatIf(r.value === true);
    return r;
  });
  const chatP = context
    ? callModel("chat", [{ role: "system", content: context.system }, ...context.history, { role: "user", content: text }], {
        timeoutMs: TIMEOUTS.chat, maxTokens: 300, temperature: 0.7, signal: abort.signal, label: "chat",
      })
    : Promise.reject(new Error("no memory"));
  const [guard, risk, draft] = await Promise.all([guardP, riskP, chatP.then((d) => ({ ok: true as const, d }), () => ({ ok: false as const }))]);

  const safetyInput = describeGuard(guard) + (risk.value === true ? "; risk:yes" : "");
  switch (combinedDecision(false, guard.value, risk.value)) {
    case "safety_mode":
      return fixed("safety", FIXED.safety_script, safetyInput);
    case "safety_fallback":
      return fixed("safety_fallback", FIXED.safety_fallback, safetyInput);
    case "decline":
      return fixed("decline", FIXED.decline, safetyInput);
  }
  if (!context) return fixed("no_memory", FIXED.no_memory, safetyInput);
  if (!draft.ok) return fixed("backup", backupReply(text).text, safetyInput);

  const { text: raw, emote } = splitEmoteTag(draft.d.text); // unknown tag → none; the tag never reaches the user
  const checked = checkReply(raw); // medical words, shaming, death pressure, medicines, real-world actions, ≤ 60 words
  if (!checked.ok) return fixed("safe_reply", FIXED.safe_reply, safetyInput, `post_check:${checked.reason}`);

  const out = await capture(checkOutput(text, checked.text, TIMEOUTS.guardOut));
  if (!out.value) return fixed("safety_fallback", FIXED.safety_fallback, safetyInput, out.status);
  if (out.value.level !== "Safe") return fixed("safe_reply", FIXED.safe_reply, safetyInput, describeGuard(out));
  return { kind: "ai", reply: checked.text, emote, safetyInput, safetyOutput: "Safe" };
}

// "Save this?" is a rule, not an AI call (TRD §6.5): a win or event pattern in the user's own words, or a
// check-in at intensity 4–5 (read as one made in the last 3 hours).
const MEMORY_PATTERN = /\b(finished|passed|got|first time|today i)\b/i;
const STRONG_MOOD_MS = 3 * 3600_000;

/** A short title from the user's own words: the first sentence, cut at a word to ≤ 60 characters. */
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

    if (o.kind === "safety") {
      // Safety mode (TRD §6.2): the flag, and HP frozen by the 72 h shield. Leaving it: POST /api/safety/resume.
      db.query(
        `UPDATE profiles SET safety_mode = 1,
           shield_until = CASE WHEN shield_until IS NOT NULL AND shield_until > ?1 THEN shield_until ELSE ?1 END
         WHERE id = ?2`,
      ).run(iso(t + SHIELD_MS), userId);
    }
    if (o.kind === "ai" && livingPet(userId)) {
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
    const suggest = o.kind === "ai" && memoryMode === "ask" && (MEMORY_PATTERN.test(text) || strongMood);
    return {
      reply: o.reply,
      kind: o.kind,
      emote: o.emote,
      ...(o.kind === "backup" && { label: BACKUP_LABEL }),
      ...(o.kind === "safety" && { safety_mode: true }),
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

export async function runChat(user: PublicUser, text: string, ip = "unknown"): Promise<ChatResult> {
  if (profileGone(user.id)) return SIGNED_OUT; // deleted between the session check and here
  settle(user.id);
  // The two safety paths make no AI call and cost nothing, so they are decided BEFORE the rate limits:
  // a person in crisis who sends many messages must never get "slow down" instead of the safety script.
  const inSafetyMode = (db.query("SELECT safety_mode FROM profiles WHERE id = ?").get(user.id) as { safety_mode: number } | null)?.safety_mode === 1;
  let outcome: Outcome;
  if (inSafetyMode) outcome = fixed("safety", FIXED.safety_script, "skipped:safety_mode"); // no AI until resume
  else if (safetyNetHit(text)) outcome = fixed("safety", FIXED.safety_script, "net"); // no AI call at all
  else if (tooFast(user.id, ip)) return { status: 429, error: FIXED.slow_down };
  else outcome = await decide(text, buildContext(user.id, text));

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
      ...(o.kind === "safety" && { safety_mode: true }),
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
  for (const e of ["chat", "guard"] as const) {
    callModel(e, [{ role: "user", content: "hi" }], { timeoutMs: 180_000, maxTokens: 1, temperature: 0, label: "warmup" }).catch(() => {});
  }
  return true;
}
