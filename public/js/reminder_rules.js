// S7 Reminder card and S15 watch simulator rules, with no DOM so `bun test` can check them (prompt 4-A).
// PRD F03, F09; App Flow S7, S15, Journey 3. The server decides what is due (TRD §5.7); this only draws it.
import { emoteFor } from "./pet.js";

export const WATCH_LABEL = "simulated"; // App Flow §6: "the watch shows simulated"

// App Flow S7 "I've eaten". Kind, short and never blaming (PRD D23).
const DONE_LABELS = {
  meal: "I've eaten",
  water: "I had some water",
  rest: "I stretched",
  sleep_winddown: "I'm winding down",
  checkin: "Check in now",
};
export const doneLabel = (type) => DONE_LABELS[type] ?? "Done";

export const LATER_CHOICES = [15, 30, 60]; // "Remind me later ▾" (PRD F03)
export const WATCH_LATER_MINUTES = 15; // the watch's Later is one tap (team decision, 30 Nov)

export const REMINDER_COPY = {
  none: "No reminders waiting. BOBO will let you know.",
  later: "Remind me later",
  notYet: "Not yet",
  chat: "Chat with BOBO",
  snoozed: (m) => `Okay, I'll remind you in ${m} min.`,
};

/** A friend nudge as one line (same words as the Home banner, App Flow §7). */
const nudgeText = (n) => `${n.from ?? "A friend"} ${n.type === "talk" ? "would like to talk" : "could use some company"}`;

/**
 * What the watch shows (PRD F09 P0-lite): BOBO's current look, HP with its number, ONE reminder (the
 * newest due) with Done / Later, and friend nudges with Send hug. Built from the same model as the phone.
 */
export function watchModel(model) {
  const pet = model?.pet;
  if (!pet) return null;
  const reminder = model.reminders_due?.[0] ?? null;
  return {
    label: WATCH_LABEL,
    name: pet.name,
    colour: pet.colour,
    emote: emoteFor({ status: pet.status, hp: pet.hp, stressLevel: model.stress_level, safety: model.safety }) ?? 18,
    hp: pet.hp,
    hpText: `${pet.hp}%`,
    status: pet.status,
    reminder: reminder && { type: reminder.type, text: reminder.text },
    nudges: (model.nudges ?? []).map((n) => ({ id: n.id, from: n.from ?? null, text: nudgeText(n) })),
  };
}
