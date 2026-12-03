// Voice modules and pattern lines (PRD F04 "tone adapts"; plan "01 Chat 语气模块", prompt C1). Pure functions, no DB.
// Used only by runChat with CHAT_VOICE=on: never in care mode, safety mode or Ask BOBO. No extra AI call.
import { localMinutes } from "./clock";
import { INTENT_WORDS } from "./replies";

export type Voice = "quick" | "support" | "action" | "reflection" | "celebration";

const voiceModule = (name: Voice, rule: string, examples: [string, string][]) =>
  [`Voice for this message: ${name}`, rule, "Examples:", ...examples.flatMap(([u, b]) => [`User: ${u}`, `BOBO: ${b}`])].join("\n");

// Texts from the plan §3, word for word. Each ≤ 700 characters; every example reply passes checkReply (voice.test.ts).
export const VOICES: Record<Voice, string> = {
  quick: voiceModule("quick", "- Reply in 1–2 sentences, under 25 words. Match their energy. At most one question.", [
    ["hi bobo", "Hi! I was just fluffing up my bed. How's your day going so far?"],
    ["so bored", "Bored days happen to hamsters too. Want to tell me one small thing you did today?"],
  ]),
  support: voiceModule("support", "- Name the feeling you hear. Don't rush to fix it. At most one tiny, optional step, and only if it fits.", [
    ["I failed my quiz again", "Oof, that quiz really stung. One bad result can make everything feel heavy, but it doesn't measure all of you. Want to tell me what happened?"],
    ["everything is too much tonight", "That sounds like a lot to carry tonight. I'm right here with you. Which part feels the heaviest?"],
  ]),
  action: voiceModule("action", "- Give exactly one small, concrete step they can do in the next 10 minutes. No lists.", [
    ["I've been writing my essay for 4 hours", "Essays are easier with a bit of fuel. Could you grab a small snack and a glass of water before the next paragraph? I'll be cheering from my wheel."],
    ["my eyes hurt from the screen", "Your eyes have been working hard. How about resting them for five minutes, maybe looking out a window? Rest counts as progress too."],
  ]),
  reflection: voiceModule("reflection", "- Reflect back what you heard in your own words, then ask one open question. No advice unless they ask.", [
    ["I always say yes to everyone and then I'm exhausted", "Saying yes to everyone sounds like it leaves very little room for you. What would change if you said no to just one thing this week?"],
    ["moving here felt exciting but now evenings feel long", "So the move felt exciting at first, and now the quiet evenings feel long. What do you miss most from home?"],
  ]),
  celebration: voiceModule("celebration", "- Celebrate the specific thing and the effort behind it, then ask one question about it.", [
    ["I passed my driving test!!", "You passed! All those practice hours paid off. How did it feel when the examiner told you?"],
    ["went for my first run in months", "Your first run in months! Getting out the door is the hardest part, and you did it. How do your legs feel?"],
  ]),
};

const words = (intent: string) => INTENT_WORDS.find(([i]) => i === intent)![1];
// Sad words on top of INTENT_WORDS.stress (plan §4 rule 2: "stress / sad words").
const SAD = /\b(sad|down|upset|lonely|cry\w*|failed|too much|sedih|sunyi)\b/;
const FEELING = /\b(feel\w*|felt|rasa)\b/;
const ASKING = /\b(what should i|how do i|any tips|should i|macam mana|patut ke)\b/;
const REFLECTING = /\b(i feel|i think|i keep|why do i|aku rasa|saya rasa)\b/;
const HARD_MOODS = new Set(["tired", "stressed", "sad", "angry"]);

export type VoiceContext = {
  /** The latest check-in, if any, with how long ago it was made (minutes, from now(user)). */
  checkin: { mood: string; intensity: number; minutesAgo: number } | null;
  /** The watch's latest stress level (body.ts stressLevel), or "none". */
  stressLevel: string;
};

/** Plan §4: the first rule that matches wins. Safety-net text never gets here (runChat handles it before). */
export function pickVoice(text: string, ctx: VoiceContext): Voice | "none" {
  const t = text.toLowerCase().replace(/[’‘]/g, "'");
  if (words("celebration").test(t)) return "celebration";
  const hardCheckin = !!ctx.checkin && HARD_MOODS.has(ctx.checkin.mood) && ctx.checkin.intensity >= 4 && ctx.checkin.minutesAgo <= 180;
  const busyWatch = (ctx.stressLevel === "busy" || ctx.stressLevel === "high") && FEELING.test(t);
  if (words("stress").test(t) || SAD.test(t) || hardCheckin || busyWatch) return "support";
  if (words("food").test(t) || words("rest").test(t) || ASKING.test(t)) return "action";
  const count = t.split(/\s+/).filter(Boolean).length;
  if (count >= 30 || REFLECTING.test(t)) return "reflection";
  if (count <= 6) return "quick";
  return "none";
}

export type PatternContext = {
  t: number; // now(user), ms
  timezone: string;
  mealToday: boolean;
  /** Today's sleep (the same figure Home shows), or null when there is no reading. */
  sleepMinutes: number | null;
  /** The highest stress level of each of the last 4 local days; null = no reading that day. */
  stressDays: (string | null)[];
  /** The last check-ins' moods, newest first (up to 5). */
  lastCheckins: string[];
};

const MEAL_FROM_MIN = 14 * 60;

/** Plan §5: at most 2 lines, in order. A line is left out when its data is missing (never "0"). */
export function patternLines(ctx: PatternContext): string[] {
  const lines: string[] = [];
  const busy = ctx.stressDays.slice(0, 4).filter((l) => l === "busy" || l === "high").length;
  if (busy >= 3) lines.push(`- The watch's stress score was busy or high on ${busy} of the last 4 days.`);
  if (!ctx.mealToday && localMinutes(ctx.t, ctx.timezone) >= MEAL_FROM_MIN) lines.push("- No meal logged yet today.");
  if (ctx.sleepMinutes != null && ctx.sleepMinutes < 360) {
    lines.push(`- Last night's sleep: about ${Math.floor(ctx.sleepMinutes / 60)} h ${ctx.sleepMinutes % 60} min.`);
  }
  const last5 = ctx.lastCheckins.slice(0, 5);
  const harder = last5.filter((m) => HARD_MOODS.has(m)).length;
  if (last5.length === 5 && harder >= 3) lines.push(`- ${harder} of the last 5 check-ins were harder ones.`);
  return lines.slice(0, 2);
}
