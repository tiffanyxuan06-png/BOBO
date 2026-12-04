// S13 Weekly recap (UI · C40): one description of each slide, used twice: recap.js shows it on screen and
// card.js draws the same thing into the saved picture, so "Save recap" always matches the slide you see.
// Input is one slide from GET /api/recap (own data only). Nothing here adds stress, HRV, HP, chat text or notes.
import { config } from "./config.js";
import { copy } from "./copy.js";
import { shortMemoryDate } from "./memory_rules.js";
import { MOODS, moodTileEmote } from "./pet.js";

const t = copy.recap;
const moodOf = (id) => MOODS.find((m) => m.id === id) ?? null;

/**
 * The blocks of one slide, top to bottom. Each block is plain data:
 *   { type: "pet", emote, size: "large" | "medium" }   BOBO's face
 *   { type: "label" | "title" | "muted", text }          words
 *   { type: "strip", days: [{ mood, emote, letter, label }] }   7-day mood strip (mood null = no check-in)
 *   { type: "memories", items: [{ mood, emote, title, line }] }
 *   { type: "stats", items: [{ value, label }] }
 */
export function recapSlideBlocks(s) {
  switch (s?.kind) {
    case "week":
      return [
        { type: "pet", emote: config.recapEmotes.week, size: "large" },
        { type: "title", text: t.weekTitle },
        { type: "muted", text: t.range(s.start, s.end) },
      ];
    case "mood": {
      const top = MOODS.find((m) => m.label === s.word);
      return [
        { type: "label", text: t.moodLabel },
        { type: "title", text: s.word ? t.mostly(s.word) : t.noMood },
        {
          type: "strip",
          days: (s.strip ?? []).map((d) => ({
            mood: d.mood ?? null,
            emote: d.mood ? moodTileEmote(d.mood) : null,
            letter: t.dayLetter(d.date),
            label: d.mood ? t.dayMood(d.date, moodOf(d.mood)?.label ?? d.mood) : t.dayNone(d.date),
          })),
        },
        { type: "muted", text: t.checked(s.days_checked) },
        top ? { type: "pet", emote: top.emote, size: "medium" } : null,
      ].filter(Boolean);
    }
    case "memories": {
      const items = (s.items ?? []).map((m) => {
        const mood = moodOf(m.mood);
        return {
          mood: mood ? mood.id : null,
          emote: mood ? mood.emote : null,
          title: m.title,
          line: copy.memories.rowLine(shortMemoryDate(m.memory_date), mood ? { label: mood.label, source: m.mood_source === "ai" ? "ai" : "user" } : null),
        };
      });
      return [
        { type: "label", text: t.saved },
        { type: "title", text: t.memories(s.count) },
        items.length ? { type: "memories", items } : { type: "muted", text: t.noMemories },
      ];
    }
    case "proud":
      return [
        { type: "pet", emote: config.recapEmotes.proud, size: "large" },
        { type: "title", text: t.proud },
        {
          type: "stats",
          items: [
            { value: String(s.checkins), label: t.checkins(s.checkins) },
            { value: String(s.water), label: t.glasses(s.water) },
            { value: String(s.good_nights), label: t.nights(s.good_nights) },
          ],
        },
      ];
    default:
      return [];
  }
}

/** Every BOBO face a slide needs, so the picture can load them all before drawing. */
export function recapSlideEmotes(blocks) {
  const out = new Set();
  for (const b of blocks) {
    if (b.type === "pet") out.add(b.emote);
    for (const x of b.days ?? b.items ?? []) if (x.emote != null) out.add(x.emote);
  }
  return [...out];
}
