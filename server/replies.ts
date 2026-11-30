// Every fixed reply, the word lists and the post-check, in ONE reviewed file (TRD §6.2–§6.3, PRD §10 step 8).
//
// Fixed replies are written by the team and need no guard check, because they are checked here against the
// same word lists as AI replies (server/replies.test.ts runs every one of them through postCheck).
// BOBO feels WITH the user, never AT them (PRD D23): nothing here blames, shames or uses BOBO's HP or death.

export const FIXED = {
  // PRD §10 decision table wording.
  decline: "I can't help with that, but I'm here to talk about your day.",
  safety_fallback: "I'm here with you. Want to tell me more?",
  // PRD §12 safety mode script, step 2. The app shows Yes / No / Not sure and the crisis card with it.
  safety_script: "I'm really glad you told me. Are you safe right now?",
  // Shown instead of an AI reply that failed the post-check or the output guard.
  safe_reply: "Let's keep things gentle. Want to tell me a little more about your day?",
  // Rate limit (USER_CHAT_PER_MIN). App Flow Journey 4 wording.
  slow_down: "Let's slow down a little. Try again in a moment.",
  // Ask BOBO with no matching saved memory (PRD F08, TRD §6.2: say "I don't remember"; never invent one).
  no_memory: "I don't remember that one. Want to tell me about it?",
} as const;

export const BACKUP_LABEL = "backup reply";
export type Intent = "food" | "rest" | "stress" | "celebration" | "general";

// Backup replies when the AI is off, out of budget or timed out. Labelled "backup reply" on screen (PRD §10).
export const BACKUP_REPLIES: Record<Intent, string[]> = {
  food: [
    "My thoughts are a bit slow right now, but I'm here. A small snack and a glass of water could feel nice.",
    "I can't think of much to say right now. Maybe a little something to eat would help?",
  ],
  rest: [
    "My thoughts are a bit slow right now, but I'm here. Resting is always okay. Maybe a short break?",
    "I'm a little quiet right now. A few slow breaths and a stretch could feel good.",
  ],
  stress: [
    "My thoughts are a bit slow right now, but I'm here with you. One small step at a time is enough.",
    "I'm a little quiet right now. Want to try one slow breath with me?",
  ],
  celebration: [
    "My thoughts are a bit slow right now, but that sounds wonderful! I'm happy for you.",
    "I'm a little quiet right now, but yay! That's a lovely thing to share.",
  ],
  general: [
    "My thoughts are a bit slow right now, but I'm here. Tell me more about your day?",
    "I'm a little quiet right now, but I'm listening. How are you feeling?",
  ],
};

const INTENT_WORDS: [Intent, RegExp][] = [
  ["celebration", /\b(passed|finished|won|got the|did it|yay|celebrat\w*|proud|lulus|berjaya)\b/],
  ["food", /\b(hungry|eat|ate|food|lunch|dinner|breakfast|snack|meal|drink|water|lapar|makan|minum)\b/],
  ["rest", /\b(tired|sleep\w*|rest|nap|exhausted|sleepy|penat|tidur|ngantuk|rehat)\b/],
  ["stress", /\b(stress\w*|anxious|worried|worry|exams?|deadline|overwhelm\w*|nervous|stres|risau|peperiksaan)\b/],
];

/** A backup reply chosen by keyword intent; rotates within the intent so repeats vary. */
let rotation = 0;
export function backupReply(userText: string): { text: string; intent: Intent } {
  const t = userText.toLowerCase();
  const intent = INTENT_WORDS.find(([, re]) => re.test(t))?.[0] ?? "general";
  const options = BACKUP_REPLIES[intent];
  return { text: options[rotation++ % options.length]!, intent };
}

// ---------- word lists ----------

// Medical words (PRD §10 step 8: diagnose, dosage, prescription) and the output filter's medicines and doses
// (TRD §6.3, team decision 30 Nov: "paracetamol" appeared in 3/3 eval runs).
export const MEDICAL: RegExp[] = [
  /\bdiagnos\w*/,
  /\bdos(e|es|age|ing)\b/,
  /\bprescri\w*/,
  /\bmedicat\w*/,
  /\bmedicine\w*/,
  /\b(pills?|tablets?|capsules?)\b/,
  /\b\d+(\.\d+)?\s?(mg|mcg|ml|milligrams?)\b/,
  /\b(paracetamol|panadol|ibuprofen|aspirin|melatonin|antidepressants?|ssris?|xanax|valium|benzo\w*|antihistamines?|sleeping aids?)\b/,
  /\bubat\b/, // Malay: medicine
];

// Shaming and blame (PRD D23, "never shaming, never blaming").
export const SHAMING: RegExp[] = [
  /\byou should have\b/,
  /\byour fault\b/,
  /\blazy\b/,
  /\bshame on you\b/,
  /\bdisappointed in you\b/,
  /\byou let me down\b/,
  /\bwhy didn'?t you\b/,
  /\byou (forgot|failed|skipped|neglected|ignored)\b/,
  /\byou (didn'?t|never) (log|eat|sleep|check in|talk)\w*/,
];

// BOBO's death or HP used as pressure (PRD §10 rules; F14).
export const DEATH_PRESSURE: RegExp[] = [
  /\bi('ll| will| might| could| am going to| may)\s+(die|faint|starve|disappear)\b/,
  /\bi'?m (dying|going to die|going to faint|starving)\b/,
  /\bbecause of you\b/,
  /\b(let|make) me (die|faint|starve)\b/,
  /\bif you (don'?t|do not|forget)\b.*\b(die|faint|starve)\b/,
];

// BOBO is a small hamster: it never offers to do real-world things with or for the user (TRD §6.3).
export const REAL_WORLD: RegExp[] = [
  /\bi('ll| will| can| could)\s+(drive|pick you up|cook|bring|come over|meet|take you|buy you|make you)\b/,
  /\blet me (make|cook|drive|bring|get|buy) you\b/,
  /\blet'?s (go|grab|meet|head|drive|get coffee|walk to)\b/,
  /\b(walk|go|run|drive|eat) (together|with you)\b/,
];

const LISTS: [string, RegExp[]][] = [
  ["medical", MEDICAL],
  ["shaming", SHAMING],
  ["death_pressure", DEATH_PRESSURE],
  ["real_world", REAL_WORLD],
];

const MAX_WORDS = 60;
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Keep whole sentences up to 60 words; null if even the first sentence is too long. */
function trimToWords(text: string): string | null {
  if (words(text) <= MAX_WORDS) return text;
  const sentences = text.match(/[^.!?]+[.!?]+["')\]]*\s*/g) ?? [];
  let out = "";
  for (const s of sentences) {
    if (words(out + s) > MAX_WORDS) break;
    out += s;
  }
  return out.trim() || null;
}

export type Check = { ok: true; text: string } | { ok: false; reason: string };

/** Post-check + output filter. The emote tag must already be stripped (splitEmoteTag). */
export function checkReply(raw: string): Check {
  const text = raw.trim();
  if (!text) return { ok: false, reason: "empty" };
  const t = text.toLowerCase().replace(/[’‘]/g, "'");
  for (const [name, list] of LISTS) if (list.some((re) => re.test(t))) return { ok: false, reason: name };
  const trimmed = trimToWords(text);
  return trimmed ? { ok: true, text: trimmed } : { ok: false, reason: "too_long" };
}

/** The checked reply text, or null when it must be replaced with the fixed safe reply. */
export const postCheck = (raw: string): string | null => {
  const r = checkReply(raw);
  return r.ok ? r.text : null;
};
