// Care Circle rules with no DOM (prompt 4-D; PRD F07; App Flow S18–S20, Journeys 5 and 8).
// Friends see only these lines: never HP, stress, notes, chats, memories or causes.

export const FRIEND_TEXT = {
  empty: "No friends yet. Add a friend by username or friend code.", // App Flow §4, S18 row (UI · C44)
  error: "Couldn't load friends.",
  loading: "Loading your Care Circle…",
  searchLabel: "Add a friend: username or friend code (BOBO-XXXX)",
  requested: "Request sent",
  hugSent: "Hug sent 🤗",
  talkSent: "Sent. They'll see that you'd like to talk.",
  noNudges: "No messages from friends right now.",
};

export const HARD_DAY = {
  question: "Want me to let your Care Circle know you could use a hug?", // PRD F07, App Flow Journey 5
  sent: "Sent. They'll only see that BOBO could use some company.",
  noFriends: "Add a friend in your Care Circle first.",
  notNow: "Not now",
};

export const POLL_MS = { visible: 2000, hidden: 30000 }; // TRD §8

/** S20 / Home banner / watch line for a nudge (PRD F07: "Aina's BOBO could use some company"). */
export function nudgeLine(n) {
  const from = n.from ?? "A friend";
  if (n.type === "hug") return hugToast(from); // 6 Dec: a hug used to read "…could use some company"
  if (n.type === "cheer") return `${from} cheered you on 📣`;
  return n.type === "talk" ? `${from} would like to talk` : `${from}'s BOBO could use some company`;
}

export const hugToast = (from) => `${from} sent you a hug 🤗`; // App Flow Journey 5 step 5

export const sendLabel = (n) => (n === 0 ? "Send" : `Send to ${n} ${n === 1 ? "friend" : "friends"}`);

// Vibe weather (Backend Schema friend_cards_full; PRD F07): an icon and a word, never a number.
const VIBES = {
  sunny: { icon: "☀️", word: "Sunny" },
  partly_cloudy: { icon: "⛅", word: "Partly cloudy" },
  night: { icon: "🌙", word: "Sleepy night" },
  rain: { icon: "🌧️", word: "Rainy" },
  storm: { icon: "⛈️", word: "Stormy" },
};
export const vibeOf = (vibe) => VIBES[vibe] ?? { icon: "·", word: "No check-in yet" };

export function lastCheckInText(iso, nowMs) {
  if (!iso) return "No check-in yet";
  const mins = Math.max(0, Math.floor((nowMs - Date.parse(iso)) / 60_000));
  if (mins < 5) return "Checked in just now";
  if (mins < 60) return `Checked in ${mins} min ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `Checked in ${h} h ago`;
  const d = Math.floor(h / 24);
  return `Checked in ${d} ${d === 1 ? "day" : "days"} ago`;
}
