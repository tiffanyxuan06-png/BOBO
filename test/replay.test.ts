// Prompt 4-E: Life Replay card rules (no DOM). The canvas drawing itself is checked in a real browser.
import { describe, expect, test } from "bun:test";
import {
  ALL_STATS,
  cardLines,
  footerUrl,
  PRIVATE_DEFAULT,
  SLIDES,
  toggleHidden,
  weatherSummary,
  weekLabel,
} from "../public/js/replay_rules.js";

const DATA = {
  week: { start: "2026-11-25", end: "2026-12-01" },
  enough: true,
  pet: { name: "BOBO", colour: "red", status: "alive" },
  wins: { meals: 12, rests: 4, quests: 3, checkins: 2, waters: 9, exercise: 1, sleeps: 0, study_breaks: 5 },
  weather: [
    { date: "2026-11-25", mood: "happy", icon: "☀️" },
    { date: "2026-11-26", mood: "happy", icon: "☀️" },
    { date: "2026-11-27", mood: null, icon: null },
    { date: "2026-11-28", mood: "sad", icon: "🌧️" },
    { date: "2026-11-29", mood: "happy", icon: "☀️" },
    { date: "2026-11-30", mood: "calm", icon: "⛅" },
    { date: "2026-12-01", mood: "happy", icon: "☀️" },
  ],
  unlocks: { items: ["picnic_blanket"], colours: ["red"] },
  hugs: 5,
  persona: "Cozy Recharger",
  private: { stress: "steady", hrv: 54, hp: 82, chat: 17, notes: "Mock exam done" },
  hidden: [...PRIVATE_DEFAULT],
};
const all = (hidden: string[]) => SLIDES.flatMap((s) => cardLines(s.id, DATA, hidden).map((l) => l.text)).join("\n");

describe("5 slides + summary (PRD F11)", () => {
  test("Hello, Top wins, Mood weather, Room and friends, Persona, Summary", () => {
    expect(SLIDES.map((s) => s.id)).toEqual(["hello", "wins", "weather", "room", "persona", "summary"]);
  });

  test("the week label comes from the data", () => {
    expect(weekLabel(DATA.week)).toBe("25 Nov – 1 Dec 2026");
    expect(weekLabel({ start: "2026-12-01", end: "2026-12-07" })).toBe("1 – 7 Dec 2026");
    expect(cardLines("hello", DATA, [])[0]!.text).toBe("Your week with BOBO");
    expect(cardLines("hello", DATA, []).map((l) => l.text)).toContain("25 Nov – 1 Dec 2026");
  });

  test("Top wins: up to 3 stats, zeros skipped", () => {
    const wins = cardLines("wins", DATA, []).map((l) => l.text);
    expect(wins).toContain("12 meals logged");
    expect(wins).toContain("4 rests");
    expect(wins).toContain("3 quests done");
    expect(wins.filter((t) => /\d/.test(t))).toHaveLength(3);
  });

  test("Mood weather: icons and words, never scores", () => {
    expect(weatherSummary(DATA.weather)).toBe("Mostly sunny with a rainy Saturday");
    expect(weatherSummary(DATA.weather.map((d) => ({ ...d, mood: null, icon: null })))).toBe("A quiet week, no check-ins yet");
    const lines = cardLines("weather", DATA, []).map((l) => l.text).join(" ");
    expect(lines).toContain("☀️");
    expect(lines).not.toMatch(/intensity|\/5|score/i);
  });

  test("Room and friends, and Persona", () => {
    expect(cardLines("room", DATA, []).map((l) => l.text)).toEqual(expect.arrayContaining(["BOBO got a picnic blanket", "5 hugs from friends", "New colour: Red"]));
    expect(cardLines("persona", DATA, []).map((l) => l.text)).toContain("The Cozy Recharger");
  });

  test("Summary: #MyBOBOWeek and the pet name", () => {
    const s = cardLines("summary", DATA, PRIVATE_DEFAULT).map((l) => l.text);
    expect(s).toContain("#MyBOBOWeek");
    expect(s.join(" ")).toContain("BOBO");
  });
});

describe("every stat has an eye toggle; hidden stats are never drawn", () => {
  const MARKERS: Record<string, string> = {
    meals: "meals logged", rests: "rests", quests: "quests done", checkins: "check-ins",
    weather: "Mostly sunny", unlocks: "picnic blanket", hugs: "hugs from friends", persona: "Cozy Recharger",
    stress: "Watch stress", hrv: "HRV", hp: "HP 82%", chat: "chats with BOBO", notes: "Mock exam done",
  };

  test("the 5 private stats are hidden by default: stress, HRV, HP, chat, notes", () => {
    expect(PRIVATE_DEFAULT).toEqual(["stress", "hrv", "hp", "chat", "notes"]);
    const text = all(PRIVATE_DEFAULT);
    for (const k of PRIVATE_DEFAULT) expect({ k, drawn: text.includes(MARKERS[k]!) }).toEqual({ k, drawn: false });
  });

  test.each(Object.keys(MARKERS))("hiding %s removes it from every slide; showing it puts it back", (key) => {
    expect(ALL_STATS).toContain(key);
    const everythingShown = all([]);
    expect({ key, shown: everythingShown.includes(MARKERS[key]!) }).toEqual({ key, shown: true });
    const hiddenOne = all([key]);
    expect({ key, drawn: hiddenOne.includes(MARKERS[key]!) }).toEqual({ key, drawn: false });
  });

  test("toggleHidden flips one stat and keeps the rest", () => {
    expect(toggleHidden(["stress", "hp"], "hp")).toEqual(["stress"]);
    expect(toggleHidden(["stress"], "meals")).toEqual(["stress", "meals"]);
  });
});

describe("card footer link (PRD F11: placeholder until the Santai link exists)", () => {
  test("short URL without the protocol; placeholder when unknown", () => {
    expect(footerUrl("https://bobo.santai.app/")).toBe("bobo.santai.app");
    expect(footerUrl("https://santai.app/p/bobo")).toBe("santai.app/p/bobo");
    expect(footerUrl(null)).toBe("Link coming soon (placeholder)");
  });
});
