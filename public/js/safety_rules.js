// S10 safety mode, music, delete controls and S24 About: rules and wording with no DOM (prompt 5-A;
// PRD F12, §12; App Flow S10, S14, S24, Journey 10–11, decisions 2 and 4). `bun test` checks them.
import { CRISIS_LINES } from "./crisis.js";

// PRD §12 safety mode script.
export const SAFETY_TEXT = {
  fromChat: "I'm really glad you told me.",
  fromHelp: "You're not alone. I'm here with you.",
  question: "Are you safe right now?",
  answers: ["Yes", "No", "Not sure"],
  danger: "If you might be in danger right now, call 999.",
  trusted: "Reaching someone you trust can help. A friend, family member or counsellor.",
  glad: "I'm glad. I'm here if anything changes.", // "Yes" (4 Dec): lines folded, not pushed at someone who is safe
  friend: "Message a friend I trust",
  friendHint: "Edit it if you like, then send it yourself from your own messaging app.",
  leave: "I'm okay to continue",
};

/** "with No, 999 moves to the top" (App Flow Journey 11 step 2); otherwise it is listed last. */
export function crisisOrder(answer) {
  const emergency = CRISIS_LINES.filter((l) => l.tel === "999");
  const others = CRISIS_LINES.filter((l) => l.tel !== "999");
  return answer === "No" ? [...emergency, ...others] : [...others, ...emergency];
}

// "BOBO helps write a short message the user sends themselves" (Journey 11 step 4). It shares no details.
export const FRIEND_MESSAGE = "Hi, I'm having a hard time right now. Could you check in with me when you can?";

/** BOBO has died and no new BOBO has come yet (fainted is not a death). */
export const petRests = (model) => !model?.pet && model?.last_pet?.status === "dead";

/** Music (PRD F15, TRD §11): only after the first tap, while visible, music on, never in safety mode. */
// muted: a screen's own Sound chip (the stork opening) silences the music while it shows.
export const musicShouldPlay = ({ tapped, on, hidden, safety, muted }) => !!(tapped && on && !hidden && !safety && !muted);

/**
 * Which track (PRD D21, team 4 Dec 2026): the sad track loops while the memorial garden is open and while BOBO
 * rests after a death (until a new BOBO starts); everywhere else the usual loop. Flowers change nothing.
 */
// stork: the new BOBO's arrival and name screen already plays the usual loop (yj, 5 Dec 2026).
export const musicTrack = ({ rests, garden, stork = false }) => (garden || (rests && !stork) ? "rest" : "main");

// App Flow decision 4.
export const DELETE_EVERYTHING = {
  question: "Are you sure you want to delete everything? This can't be undone.",
  goes: "This deletes:",
  items: ["Chats", "Memories", "Memorial", "All data"],
  no: "No",
  yes: "Yes, delete",
  demoLocked: "Demo accounts reset every night",
};

export const DELETE_PART = {
  chats: { label: "Delete chat history", question: "Delete your whole chat history? Your memories stay. This can't be undone.", done: "Chat history deleted" },
  memories: { label: "Delete all memories", question: "Delete all your memories? Your chats stay. This can't be undone.", done: "All memories deleted" },
};

// S24 About BOBO (PRD §9 S24 row; TRD §12 licences; prompt 5-A known limits).
export const ABOUT = {
  problem: "Self-care apps can feel like homework. BOBO makes caring for yourself feel like caring for a small life.",
  is: "BOBO is a virtual pet and an AI companion for everyday care, emotional check-ins and little moments of connection.",
  isNot: "BOBO is an AI, not a doctor, therapist, medical device or emergency service, and not a substitute for professional support. In an emergency, call 999.",
  uses: "Built on Santai (Codebase, Knowledge Base, Workflow). Chat replies come from Qwen3-8B, with crisis checks on messages and word checks on replies. Watch data in the demo is labelled demo data.",
  credits: "Made by the BOBO team for Santai Hackathon #1. Qwen3 is used under the Apache-2.0 licence. Music: \"Cozy Puzzle In-Game 1\" mix by glitchart, with music by MintoDog, FrancisLeeMusic, Trevor Lentz and migfus20 (CC BY-SA 4.0). Stork wing sound: \"Large wings flap\" by AntumDeluge (CC0). Both from OpenGameArt.org.",
};
export const ABOUT_LIMITS = [
  "Password reset by email and Google sign-in work for accounts made from 7 Dec; older and demo accounts can't use them.",
  "The watch is simulated: there is no live watch sync.",
  "Watch data comes from a labelled demo data week (file import comes later).",
  "BOBO speaks English only for now (a little Malay is understood).",
  "When the AI is slow, off or out of credit, BOBO shows labelled backup replies.",
];
