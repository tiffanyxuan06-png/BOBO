// S8 Chat rules with no DOM, so `bun test` can check them (App Flow Journey 4; PRD F04, F12, §10, §12; TRD §6.5).
import { FEEL_MS } from "./pet.js";

// F12: "AI disclosure in onboarding, the chat header and when asked."
// PRD v3.3 C39 header; warmer wording chosen by yj, 4 Dec 2026 (was "BOBO is an AI, not a therapist."); the pet's own name since 5 Dec.
export const CHAT_DISCLOSURE = (name) => `${name}'s here to share a quiet moment.`;

// Empty state (App Flow §4): "BOBO says hi and offers 3 quick replies".
export const GREETING = "Hi! I'm here. How was your day?";
export const QUICK_REPLIES = ["I had a good day", "I'm feeling tired", "Can we just chat?"];

// After 30 minutes of continuous chat (PRD §12 "Suggest a break"; App Flow Journey 4 step 6). The chat stays open.
export const BREAK_TEXT = "We've been chatting for a while. How about a little break to stretch or get some water? I'll be right here.";

// The AI server sleeps when nobody chats. Up to 8 tries of 4 s (server chat timeout), 5 s apart: about 70 s, then a backup reply (C3 measures the real cold start).
export const WAKING_TEXT = "BOBO is waking up… this can take a few minutes the first time.";
export const WAKE_TRIES = 8;
export const WAKE_WAIT_MS = 5000;

export const BACKUP_LABEL = "BOBO is a bit slow right now"; // wording by yj, 5 Dec 2026 (was "backup reply")
export const TEXT_LIMIT = 1000; // TRD §12: chat ≤ 1,000 characters (the server checks it too)

/**
 * BOBO's face for a reply (TRD §6.5): the feeling face for about 1.5 s, then the comfort face.
 * sad / crying → 25 / 26 → 15 loving; angry / anxious → 27 / 28 → 09 relieved; happy 18; calm 09;
 * celebrate 31; none → BOBO's own state face (no frames). Backup replies show 30 confused.
 */
export function replyFrames(emote, kind) {
  if (kind === "backup") return [{ emote: 30, ms: FEEL_MS }];
  if (kind !== "ai") return [];
  const feel = (a, b) => [{ emote: a, ms: FEEL_MS }, { emote: b, ms: FEEL_MS }];
  switch (emote) {
    case "sad": return feel(25, 15);
    case "crying": return feel(26, 15);
    case "angry": return feel(27, 9);
    case "anxious": return feel(28, 9);
    case "happy": return [{ emote: 18, ms: FEEL_MS * 2 }];
    case "calm": return [{ emote: 9, ms: FEEL_MS * 2 }];
    case "celebrate": return [{ emote: 31, ms: FEEL_MS * 2 }];
    default: return [];
  }
}

/** What the screen does with one /api/chat reply (PRD §10 decision table, App Flow Journey 4). */
export function uiFor(r) {
  const kind = r.kind;
  return {
    text: r.reply,
    kind,
    // Care mode: the chat stays open and a help card shows ("small" = folded, "full" = open).
    card: r.safety_mode ? (r.card ?? "small") : null,
    // Safety fallback (and safety mode): "Need help highlighted".
    highlightHelp: r.safety_mode === true || kind === "safety_fallback",
    // AI slow, failed, off or out of credit: labelled "backup reply" + Retry.
    label: kind === "backup" ? (r.label ?? BACKUP_LABEL) : null,
    retry: kind === "backup",
    frames: replyFrames(r.emote, kind),
  };
}

/** Sending failed: the text stays in the box (prompt 3-B rule), with a short reason. */
export function sendFailure(err) {
  if (!err?.status) return { keepText: true, message: "You're offline. BOBO will reply when you're back." };
  return { keepText: true, message: err.message };
}

const GAP_MS = 10 * 60_000; // a pause longer than this starts a new chat session
const BREAK_AFTER_MS = 30 * 60_000;

/** True when the current run of messages (gaps ≤ 10 min) has lasted 30 minutes by `now`. */
export function breakDue(times, now) {
  if (!times.length || now - times.at(-1) > GAP_MS) return false;
  let start = times.at(-1);
  for (let i = times.length - 2; i >= 0; i--) {
    if (start - times[i] > GAP_MS) break;
    start = times[i];
  }
  return now - start >= BREAK_AFTER_MS;
}
