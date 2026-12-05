// Prompt 3-B: S8 Chat rules (no DOM). The screen itself is checked in a real browser at 360 px.
import { describe, expect, test } from "bun:test";
import {
  BREAK_TEXT,
  breakDue,
  CHAT_DISCLOSURE,
  QUICK_REPLIES,
  replyFrames,
  sendFailure,
  uiFor,
} from "../public/js/chat_rules.js";
import { frameAt } from "../public/js/pet.js";

describe("BOBO's face follows the reply's emote tag (TRD §6.5, App Flow Journey 4)", () => {
  const faces = (tag: string, kind = "ai") => replyFrames(tag, kind).map((f) => f.emote);

  test("feeling face for about 1.5 s, then the comfort face", () => {
    expect(faces("sad")).toEqual([25, 15]);
    expect(faces("crying")).toEqual([26, 15]);
    expect(faces("angry")).toEqual([27, 9]);
    expect(faces("anxious")).toEqual([28, 9]);
    const f = replyFrames("sad", "ai");
    expect(frameAt(f, 1499)).toBe(25);
    expect(frameAt(f, 1500)).toBe(15);
  });

  test("happy 18, calm 09, celebrate 31; none keeps BOBO's own state face", () => {
    expect(faces("happy")).toEqual([18]);
    expect(faces("calm")).toEqual([9]);
    expect(faces("celebrate")).toEqual([31]);
    expect(faces("none")).toEqual([]);
    expect(faces("something-else")).toEqual([]);
  });

  test("a backup reply shows 30 confused; fixed replies keep the state face", () => {
    expect(faces("none", "backup")).toEqual([30]);
    for (const kind of ["decline", "safe_reply", "safety_fallback", "safety"]) expect(faces("none", kind)).toEqual([]);
  });
});

describe("what the screen does for each reply kind (PRD §10, App Flow Journey 4)", () => {
  test("safety mode → the chat stays open with a help card", () => {
    expect(uiFor({ kind: "safety", reply: "I'm really glad you told me. Are you safe right now?", emote: "none", safety_mode: true, card: "full" }))
      .toMatchObject({ card: "full", highlightHelp: true, label: null, retry: false });
  });

  test("backup reply → the 'BOBO is a bit slow right now' label and Try again (yj, 5 Dec 2026)", () => {
    expect(uiFor({ kind: "backup", reply: "…", emote: "none", label: "BOBO is a bit slow right now" }))
      .toMatchObject({ card: null, label: "BOBO is a bit slow right now", retry: true });
    expect(uiFor({ kind: "backup", reply: "…", emote: "none" }).label).toBe("BOBO is a bit slow right now");
  });

  test("safety fallback → gentle reply and Need help highlighted, no crisis card", () => {
    expect(uiFor({ kind: "safety_fallback", reply: "I'm here with you. Want to tell me more?", emote: "none" }))
      .toMatchObject({ card: null, highlightHelp: true, retry: false });
  });

  test("AI reply, decline and safe reply: plain bubbles", () => {
    for (const kind of ["ai", "decline", "safe_reply"]) {
      expect(uiFor({ kind, reply: "x", emote: "calm" })).toMatchObject({ card: null, highlightHelp: false, label: null, retry: false });
    }
  });
});

describe("message text is kept when sending fails", () => {
  test("network error → keep the text, say so", () => {
    expect(sendFailure({ message: "Can't reach BOBO right now." })).toEqual({ keepText: true, message: "You're offline. BOBO will reply when you're back." });
  });

  test("429 → keep the text, show the slow-down line (App Flow wording)", () => {
    expect(sendFailure({ status: 429, message: "Let's slow down a little. Try again in a moment." }))
      .toEqual({ keepText: true, message: "Let's slow down a little. Try again in a moment." });
  });

  test("other server errors → keep the text, show the server's message", () => {
    expect(sendFailure({ status: 400, message: "Keep messages under 1000 characters." }))
      .toEqual({ keepText: true, message: "Keep messages under 1000 characters." });
  });
});

describe("a break after 30 minutes of continuous chat (PRD §12, App Flow Journey 4 step 6)", () => {
  const MIN = 60_000;
  test("30 minutes of messages with short gaps → due", () => {
    const times = [0, 8, 16, 24, 30].map((m) => m * MIN);
    expect(breakDue(times, 30 * MIN)).toBe(true);
  });

  test("under 30 minutes → not yet", () => {
    expect(breakDue([0, 10, 20, 29].map((m) => m * MIN), 29 * MIN)).toBe(false);
  });

  test("a gap of more than 10 minutes starts a new session", () => {
    expect(breakDue([0, 5, 25, 40].map((m) => m * MIN), 40 * MIN)).toBe(false);
  });

  test("the suggestion is gentle and never blames", () => {
    for (const w of ["too long", "addicted", "should", "stop"]) expect(BREAK_TEXT.toLowerCase()).not.toContain(w);
  });
});

describe("header and empty state", () => {
  test("the header line uses the pet's name (C39; yj's wording 4 Dec, pet's name 5 Dec 2026)", () => {
    expect(CHAT_DISCLOSURE("Mochi")).toBe("Mochi's here to share a quiet moment.");
  });

  test("3 quick replies in the empty state", () => {
    expect(QUICK_REPLIES).toHaveLength(3);
  });
});
