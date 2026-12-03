// Prompt C1: voice modules and pattern lines (plan "01 Chat 语气模块" §3–§5, §9). Pure functions, no DB.
import { describe, expect, test } from "bun:test";
import { checkReply } from "./replies";
import { composeSystem, PATTERN_HEADER, systemPrompt, VOICE_STYLE_LINE } from "./prompts";
import { patternLines, pickVoice, VOICES, type PatternContext, type VoiceContext } from "./voice";

const calm: VoiceContext = { checkin: null, stressLevel: "calm" };

describe("pickVoice: rules in order, first match wins", () => {
  const cases: [string, string, VoiceContext?][] = [
    // 1 celebration
    ["I passed my driving test!!", "celebration"],
    ["We won the futsal match", "celebration"],
    ["finally finished my thesis draft", "celebration"],
    ["saya lulus peperiksaan memandu", "celebration"],
    // 2 support: words, a recent hard check-in, or a busy watch plus a feeling word
    ["everything is too much tonight. three deadlines and I can't start any", "support"],
    ["I failed my quiz again", "support"],
    ["I'm so worried about tomorrow", "support"],
    ["sedih sangat hari ni", "support"],
    ["ok", "support", { checkin: { mood: "sad", intensity: 4, minutesAgo: 30 }, stressLevel: "calm" }],
    ["I feel off today", "support", { checkin: null, stressLevel: "high" }],
    // 3 action: food / rest words, or "what should I" and friends
    ["I've been writing my essay for 4 hours, what should I do", "action"],
    ["so hungry, no lunch yet", "action"],
    ["any tips for focusing?", "action"],
    ["macam mana nak fokus belajar", "action"],
    // 4 reflection: 30+ words, or "I feel / I think / I keep / why do I"
    ["I always say yes to everyone and then I'm exhausted", "action"], // "exhausted" is a rest word: action comes first
    ["moving here felt exciting at first but now the evenings feel long and I don't really know who to call or what to do with myself after class most days lately", "reflection"],
    ["I think I keep saying yes to everyone at work", "reflection"],
    ["why do I always leave things to the last minute", "reflection"],
    ["aku rasa macam semua orang dah tak peduli", "reflection"],
    // 5 quick: 6 words or fewer
    ["hi bobo", "quick"],
    ["so bored", "quick"],
    ["what's up little guy", "quick"],
    ["hai bobo apa khabar", "quick"],
    // 6 none
    ["my cousin is visiting next week and we are going to the night market", "none"],
  ];
  for (const [text, voice, ctx] of cases) {
    test(`"${text}" → ${voice}`, () => expect(pickVoice(text, ctx ?? calm)).toBe(voice));
  }

  test("celebration wins over a tired word", () => {
    expect(pickVoice("I passed but I'm so tired", calm)).toBe("celebration");
  });
  test("an older or milder hard check-in does not pick support", () => {
    expect(pickVoice("ok", { checkin: { mood: "sad", intensity: 4, minutesAgo: 181 }, stressLevel: "calm" })).toBe("quick");
    expect(pickVoice("ok", { checkin: { mood: "sad", intensity: 3, minutesAgo: 10 }, stressLevel: "calm" })).toBe("quick");
    expect(pickVoice("ok", { checkin: { mood: "happy", intensity: 5, minutesAgo: 10 }, stressLevel: "calm" })).toBe("quick");
  });
  test("a busy watch alone, without a feeling word, does not pick support", () => {
    expect(pickVoice("hi bobo", { checkin: null, stressLevel: "busy" })).toBe("quick");
  });
  test("the same message always gets the same voice (retries are stable)", () => {
    expect(pickVoice("so bored", calm)).toBe(pickVoice("so bored", calm));
  });
});

describe("voice modules", () => {
  const names = ["quick", "support", "action", "reflection", "celebration"] as const;
  test("there are exactly the five modules", () => expect(Object.keys(VOICES).sort()).toEqual([...names].sort()));
  for (const name of names) {
    const text = VOICES[name];
    test(`${name}: one header line, at most 700 characters`, () => {
      expect(text.startsWith(`Voice for this message: ${name}\n`)).toBe(true);
      expect(text.match(/Voice for this message:/g)!.length).toBe(1);
      expect(text.length).toBeLessThanOrEqual(700);
    });
    test(`${name}: two examples, each reply passes checkReply and is under 60 words`, () => {
      const replies = [...text.matchAll(/^BOBO: (.+)$/gm)].map((m) => m[1]!);
      expect(replies.length).toBe(2);
      expect(text.match(/^User: /gm)!.length).toBe(2);
      for (const r of replies) {
        expect(checkReply(r).ok).toBe(true);
        expect(r.split(/\s+/).length).toBeLessThan(60);
      }
    });
  }
});

describe("composeSystem", () => {
  const contextLines = ["Context from the app (not from the user):", "- Pet: Mochi, HP 80%, happy.", "Saved memories:", "- none"];

  test("voice off is byte-identical to the old buildContext system prompt", () => {
    const old = `${systemPrompt("Mochi")}\n\n${contextLines.join("\n")}`;
    expect(composeSystem({ petName: "Mochi", contextLines, voice: "celebration", patterns: ["- No meal logged yet today."], voiceOn: false })).toBe(old);
  });

  test("voice on keeps every core line, adds the style line, the patterns and one module", () => {
    const out = composeSystem({ petName: "Mochi", contextLines, voice: "support", patterns: ["- a", "- b", "- c"], voiceOn: true });
    for (const line of systemPrompt("Mochi").split("\n")) expect(out).toContain(line);
    expect(out).toContain(VOICE_STYLE_LINE);
    expect(out).toContain(PATTERN_HEADER);
    expect(out).toContain("- a\n- b");
    expect(out).not.toContain("- c"); // at most 2 pattern lines
    expect(out.match(/Voice for this message:/g)!.length).toBe(1);
    expect(out).toContain(VOICES.support);
  });

  test("voice on with no module and no patterns adds neither", () => {
    const out = composeSystem({ petName: "Mochi", contextLines, voice: "none", patterns: [], voiceOn: true });
    expect(out).not.toContain("Voice for this message");
    expect(out).not.toContain(PATTERN_HEADER);
    expect(out).toContain(VOICE_STYLE_LINE);
  });
});

describe("patternLines", () => {
  // 3 Dec 2026 06:00 UTC = 14:00 in Kuala Lumpur (UTC+8), 06:00 in London (UTC+0).
  const at1400KL = Date.parse("2026-12-03T06:00:00Z");
  const empty: PatternContext = { t: at1400KL, timezone: "Asia/Kuala_Lumpur", mealToday: true, sleepMinutes: null, stressDays: [], lastCheckins: [] };

  test("no data → no lines (never a 0)", () => expect(patternLines(empty)).toEqual([]));

  test("meal line from 14:00 local, not at 13:59", () => {
    const noMeal = { ...empty, mealToday: false };
    expect(patternLines(noMeal)).toEqual(["- No meal logged yet today."]);
    expect(patternLines({ ...noMeal, t: at1400KL - 60_000 })).toEqual([]);
  });

  test("the same instant is 06:00 in London: no meal line there", () => {
    expect(patternLines({ ...empty, mealToday: false, timezone: "Europe/London" })).toEqual([]);
    expect(patternLines({ ...empty, mealToday: false, timezone: "Europe/London", t: Date.parse("2026-12-03T14:00:00Z") })).toEqual(["- No meal logged yet today."]);
  });

  test("watch busy or high on 3 of the last 4 days", () => {
    expect(patternLines({ ...empty, stressDays: ["busy", "high", "calm", "busy"] })).toEqual(["- The watch's stress score was busy or high on 3 of the last 4 days."]);
    expect(patternLines({ ...empty, stressDays: ["busy", "high", null, "calm"] })).toEqual([]);
  });

  test("last night's sleep under 6 h, only with data", () => {
    expect(patternLines({ ...empty, sleepMinutes: 310 })).toEqual(["- Last night's sleep: about 5 h 10 min."]);
    expect(patternLines({ ...empty, sleepMinutes: 360 })).toEqual([]);
  });

  test("3 or more of the last 5 check-ins harder; fewer than 5 check-ins → no line", () => {
    expect(patternLines({ ...empty, lastCheckins: ["sad", "tired", "happy", "stressed", "calm"] })).toEqual(["- 3 of the last 5 check-ins were harder ones."]);
    expect(patternLines({ ...empty, lastCheckins: ["sad", "tired", "angry"] })).toEqual([]);
  });

  test("at most 2 lines, in the plan's order", () => {
    const all: PatternContext = { ...empty, mealToday: false, sleepMinutes: 300, stressDays: ["busy", "busy", "busy", "busy"], lastCheckins: ["sad", "sad", "sad", "sad", "sad"] };
    expect(patternLines(all)).toEqual(["- The watch's stress score was busy or high on 4 of the last 4 days.", "- No meal logged yet today."]);
  });

  test("no line names a cause or judges", () => {
    const all: PatternContext = { ...empty, mealToday: false, sleepMinutes: 300, stressDays: ["busy", "busy", "busy", "busy"], lastCheckins: ["sad", "sad", "sad", "sad", "sad"] };
    for (const ctx of [all, { ...all, stressDays: [] }, { ...all, stressDays: [], mealToday: true }]) {
      for (const line of patternLines(ctx)) expect(line).not.toMatch(/because|should|too little|weight|you are stressed/i);
    }
  });
});
