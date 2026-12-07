// Prompt 5-A: S10 safety mode, music, delete and About rules (no DOM). The screens run in a real browser.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ABOUT_LIMITS,
  crisisOrder,
  DELETE_EVERYTHING,
  FRIEND_MESSAGE,
  musicShouldPlay,
  musicTrack,
  petRests,
  SAFETY_TEXT,
} from "../public/js/safety_rules.js";
import { settingsPatch } from "../public/js/home_rules.js";

const root = join(import.meta.dir, "..");

describe("S10 safety mode (PRD §12, App Flow Journey 11)", () => {
  test("the script: glad you told me, are you safe right now, Yes / No / Not sure", () => {
    expect(SAFETY_TEXT.question).toBe("Are you safe right now?");
    expect(SAFETY_TEXT.answers).toEqual(["Yes", "No", "Not sure"]);
    expect(SAFETY_TEXT.leave).toBe("I'm okay to continue");
    expect(SAFETY_TEXT.friend).toBe("Message a friend I trust");
  });

  test("with No, 999 moves to the top; otherwise it is listed last", () => {
    expect(crisisOrder("No")[0]!.tel).toBe("999");
    expect(crisisOrder("Yes").at(-1)!.tel).toBe("999");
    expect(crisisOrder("Not sure").at(-1)!.tel).toBe("999");
    for (const a of ["Yes", "No", "Not sure"]) expect(crisisOrder(a)).toHaveLength(5);
  });

  test("the friend message is written for the user to send themselves; it shares no details", () => {
    expect(FRIEND_MESSAGE).toBe("Hi, I'm having a hard time right now. Could you check in with me when you can?");
  });

  test("Need help never calls the AI: the S10 screen only talks to /api/safety/*", () => {
    const src = readFileSync(join(root, "public/js/views/crisis.js"), "utf8");
    expect(src).not.toMatch(/\/api\/chat|\/api\/ask|chatWarmup|api\.chat/);
    expect(src).toMatch(/safetyStart/);
  });

  test("the crisis numbers are bundled in the app (no request needed)", () => {
    expect(readFileSync(join(root, "public/js/crisis.js"), "utf8")).toContain("0376272929");
  });
});

describe("music: starts after the first tap, pauses when hidden, stops in safety mode (PRD F15, TRD §11)", () => {
  const base = { tapped: true, on: true, hidden: false, safety: false };
  test.each([
    ["playing", base, true],
    ["before the first tap", { ...base, tapped: false }, false],
    ["music turned off", { ...base, on: false }, false],
    ["tab hidden", { ...base, hidden: true }, false],
    ["safety mode", { ...base, safety: true }, false],
    ["a screen's Sound chip is off (stork opening)", { ...base, muted: true }, false],
    ["BOBO has died: music still plays (the rest track, then the usual loop)", { ...base, rests: true }, true],
  ])("%s", (_, state, expected) => {
    expect(musicShouldPlay(state)).toBe(expected);
  });
  test("the sad track plays in the memorial garden and while BOBO rests (until a new BOBO); elsewhere the usual loop", () => {
    expect(musicTrack({ rests: false, garden: false })).toBe("main");
    expect(musicTrack({ rests: false, garden: true })).toBe("rest");
    expect(musicTrack({ rests: true, garden: false })).toBe("rest");
    expect(musicTrack({ rests: true, garden: true })).toBe("rest");
    expect(musicTrack({ rests: true, garden: false, stork: true })).toBe("main"); // naming a new BOBO (yj, 5 Dec 2026)
  });
  test("BOBO rests only after a death with no new BOBO yet; fainted is not a death", () => {
    expect(petRests({ pet: null, last_pet: { name: "Kopi", status: "dead" } })).toBe(true);
    expect(petRests({ pet: { status: "fainted" }, last_pet: null })).toBe(false);
    expect(petRests({ pet: { status: "alive" }, last_pet: { status: "dead" } })).toBe(false);
    expect(petRests(null)).toBe(false);
  });
});

describe("Delete everything popup (App Flow decision 4)", () => {
  test("exact wording, what goes, No is the default", () => {
    expect(DELETE_EVERYTHING.question).toBe("Are you sure you want to delete everything? This can't be undone.");
    expect(DELETE_EVERYTHING.items).toEqual(["Chats", "Memories", "Memorial", "All data"]);
    expect(DELETE_EVERYTHING.no).toBe("No");
    expect(DELETE_EVERYTHING.yes).toBe("Yes, delete");
    expect(DELETE_EVERYTHING.demoLocked).toBe("Demo accounts reset every night");
  });
});

describe("S24 About BOBO: known limits", () => {
  test("password reset limits, simulated watch, demo data, English only, backup replies", () => {
    const text = ABOUT_LIMITS.join(" ").toLowerCase();
    for (const w of ["password reset", "simulated", "demo data", "english", "backup replies"]) expect({ w, found: text.includes(w) }).toEqual({ w, found: true });
  });
});

describe("Me settings rows go through the allow-list", () => {
  test("sound and reduced motion are allowed; unknown fields are not", () => {
    expect(settingsPatch("sfx_on", false)).toEqual({ sfx_on: false });
    expect(settingsPatch("reduced_motion", true)).toEqual({ reduced_motion: true });
    expect(settingsPatch("safety_mode", false)).toBeNull();
  });
});

describe("Need help answers (4 Dec, PRD change log E3)", () => {
  const src = readFileSync(join(import.meta.dir, "../public/js/views/crisis.js"), "utf8");
  test("Yes gets a warm line and the lines folded; the answer is marked pressed; No makes 999 the main button", () => {
    expect(SAFETY_TEXT.glad).toBe("I'm glad. I'm here if anything changes.");
    expect(src).toContain('answer === "Yes"');
    expect(src).toContain('"details", { class: "safety-lines" }');
    expect(src).toContain('"aria-pressed"');
    expect(src).toContain('if (answer === "No") first?.classList.add("primary")');
  });
});
