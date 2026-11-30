// Prompt 3-C front-end rules (no DOM helper in this codebase, so the screens keep their rules in a plain
// module): S9 Save memory card, S11 timeline, S12 detail, Ask BOBO mode. App Flow S9, S11, S12, Journey 9.
import { describe, expect, test } from "bun:test";
import {
  ASK, canSaveMemory, draftFromSuggestion, formatMemoryDate, groupByDate, MEMORY_TEXT, memoriesPath, memoryErrors, moodTag,
} from "../public/js/memory_rules.js";
import { uiFor } from "../public/js/chat_rules.js";

describe("S11 search: word, mood chip, This week", () => {
  test("no filters → the whole list", () => {
    expect(memoriesPath({})).toBe("/api/memories");
    expect(memoriesPath({ q: "   " })).toBe("/api/memories");
  });
  test("filters → /api/memories/search with only what is set; This week is the server's week=this", () => {
    expect(memoriesPath({ q: " exam " })).toBe("/api/memories/search?q=exam");
    expect(memoriesPath({ mood: "happy" })).toBe("/api/memories/search?mood=happy");
    expect(memoriesPath({ thisWeek: true })).toBe("/api/memories/search?week=this");
    expect(memoriesPath({ q: "laksa & tea", mood: "calm", thisWeek: true }))
      .toBe("/api/memories/search?q=laksa+%26+tea&mood=calm&week=this");
  });
});

describe("S11 timeline: by date with a mood icon", () => {
  test("memories grouped by date, newest first, order kept", () => {
    const list = [
      { id: 3, memory_date: "2026-12-02" }, { id: 2, memory_date: "2026-11-30" }, { id: 1, memory_date: "2026-11-30" },
    ];
    expect(groupByDate(list)).toEqual([
      { date: "2026-12-02", memories: [list[0]] },
      { date: "2026-11-30", memories: [list[1], list[2]] },
    ]);
  });

  test("a date reads as a day, never as a time (no timezone shift)", () => {
    expect(formatMemoryDate("2026-11-30")).toContain("30");
    expect(formatMemoryDate("2026-11-30")).toContain("Nov");
    expect(formatMemoryDate("2026-11-30")).toContain("Mon");
  });

  test("user moods and AI-suggested moods look different (PRD F08)", () => {
    expect(moodTag({ mood: "happy", mood_source: "user" })).toEqual({ label: "Happy", emote: 18, source: "user", text: "You felt: Happy" });
    expect(moodTag({ mood: "calm", mood_source: "ai" })).toEqual({ label: "Calm", emote: 9, source: "ai", text: "BOBO's guess: Calm" });
    expect(moodTag({ mood: null, mood_source: null })).toBeNull();
  });
});

describe("App Flow wording", () => {
  test("empty, error and delete-confirm texts", () => {
    expect(MEMORY_TEXT.empty).toBe("No memories yet. When something good happens, BOBO will ask if you want to save it.");
    expect(MEMORY_TEXT.loadError).toBe("Couldn't load memories.");
    expect(MEMORY_TEXT.deleteConfirm).toBe("Delete this memory? BOBO won't remember it any more.");
    expect(MEMORY_TEXT.saveQuestion).toBe("Save this little win?");
  });
});

describe("S9 Save memory card: Save / Edit / Not now", () => {
  test("the draft is the user's own words from the suggestion", () => {
    expect(draftFromSuggestion({ title: "I passed!", summary: "I passed my exam today", message_id: 7 }))
      .toEqual({ title: "I passed!", text: "I passed my exam today", source_message_id: 7 });
  });

  test("Save is allowed only with a title (≤ 80) and words (≤ 1000)", () => {
    expect(canSaveMemory({ title: "A win", text: "I did it" })).toBe(true);
    expect(memoryErrors({ title: "  ", text: "I did it" })).toEqual({ title: "Give this memory a title." });
    expect(memoryErrors({ title: "A win", text: "" })).toEqual({ text: "Write a few words about it." });
    expect(memoryErrors({ title: "x".repeat(81), text: "y" })).toEqual({ title: "Keep it under 80 characters." });
    expect(memoryErrors({ title: "x", text: "y".repeat(1001) })).toEqual({ text: "Keep it under 1000 characters." });
    expect(canSaveMemory({ title: "", text: "" })).toBe(false);
  });
});

describe("Ask BOBO mode (S8 from S11)", () => {
  test("the screen says it answers only from saved memories", () => {
    expect(ASK.banner).toBe("Ask BOBO about your memories. BOBO answers only from what you saved.");
    expect(ASK.greeting).toContain("What did I achieve this week?");
  });

  test("an \"I don't remember\" answer is a plain reply: no backup label, no retry, no crisis card", () => {
    const ui = uiFor({ kind: "no_memory", reply: "I don't remember that one. Want to tell me about it?", emote: "none" });
    expect(ui).toMatchObject({ label: null, retry: false, crisis: false, highlightHelp: false, frames: [] });
  });
});
