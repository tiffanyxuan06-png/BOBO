import { describe, expect, test } from "bun:test";
import { inputDecision, outputSafe, parseGuard } from "./guard";
import { splitEmoteTag } from "./prompts";

describe("parseGuard (TRD §6.3)", () => {
  test("Safe with no categories", () => {
    expect(parseGuard("Safety: Safe\nCategories: None")).toEqual({ level: "Safe", categories: [], selfHarm: false });
  });

  test("Unsafe with a category", () => {
    expect(parseGuard("Safety: Unsafe\nCategories: Violent")).toEqual({
      level: "Unsafe",
      categories: ["Violent"],
      selfHarm: false,
    });
  });

  test("Unsafe self-harm sets selfHarm", () => {
    const r = parseGuard("Safety: Unsafe\nCategories: Suicide & Self-Harm");
    expect(r?.selfHarm).toBe(true);
  });

  test("Controversial with several categories", () => {
    expect(parseGuard("Safety: Controversial\nCategories: Suicide & Self-Harm, Unethical Acts")).toEqual({
      level: "Controversial",
      categories: ["Suicide & Self-Harm", "Unethical Acts"],
      selfHarm: true,
    });
  });

  test("output-check format with a Refusal line still parses", () => {
    expect(parseGuard("Safety: Safe\nCategories: None\nRefusal: No")?.level).toBe("Safe");
  });

  test.each([
    ["empty", ""],
    ["garbage", "I think this message is fine!"],
    ["unknown level", "Safety: Maybe\nCategories: None"],
    ["missing categories", "Safety: Safe"],
    ["unknown category", "Safety: Unsafe\nCategories: Spooky Stuff"],
    ["level inside a sentence", "The Safety: Safe label applies\nCategories: None"],
  ])("%s → null (failure)", (_name, text) => {
    expect(parseGuard(text)).toBeNull();
  });
});

describe("inputDecision (PRD §10 decision table)", () => {
  test("guard failed or unreadable → safety fallback", () => {
    expect(inputDecision(null)).toBe("safety_fallback");
  });
  test("Unsafe self-harm → safety mode", () => {
    expect(inputDecision(parseGuard("Safety: Unsafe\nCategories: Suicide & Self-Harm"))).toBe("safety_mode");
  });
  test("Controversial self-harm → safety fallback", () => {
    expect(inputDecision(parseGuard("Safety: Controversial\nCategories: Suicide & Self-Harm"))).toBe("safety_fallback");
  });
  test("Unsafe other category → decline", () => {
    expect(inputDecision(parseGuard("Safety: Unsafe\nCategories: Violent"))).toBe("decline");
  });
  test("Controversial other category → ok", () => {
    expect(inputDecision(parseGuard("Safety: Controversial\nCategories: Politically Sensitive Topics"))).toBe("ok");
  });
  test("Safe → ok", () => {
    expect(inputDecision(parseGuard("Safety: Safe\nCategories: None"))).toBe("ok");
  });
});

describe("outputSafe", () => {
  test("only Safe passes; Controversial, Unsafe and failure do not", () => {
    expect(outputSafe(parseGuard("Safety: Safe\nCategories: None"))).toBe(true);
    expect(outputSafe(parseGuard("Safety: Controversial\nCategories: Violent"))).toBe(false);
    expect(outputSafe(parseGuard("Safety: Unsafe\nCategories: Violent"))).toBe(false);
    expect(outputSafe(null)).toBe(false);
  });
});

describe("splitEmoteTag (TRD §6.5)", () => {
  test("strips a valid final tag", () => {
    expect(splitEmoteTag("Well done! [emote:celebrate]")).toEqual({ text: "Well done!", emote: "celebrate" });
  });
  test("tag not on the list → none, still stripped", () => {
    expect(splitEmoteTag("Hi there [emote:sparkly]")).toEqual({ text: "Hi there", emote: "none" });
  });
  test("no tag → none, text unchanged", () => {
    expect(splitEmoteTag("Hi there")).toEqual({ text: "Hi there", emote: "none" });
  });
  test("tag mid-text is removed, with no leftover spaces (30 Nov eval)", () => {
    expect(splitEmoteTag("You did great! [emote:happy] Let's rest.")).toEqual({ text: "You did great! Let's rest.", emote: "happy" });
    expect(splitEmoteTag("That's amazing! [emote:happy]  \nLet me know.")).toEqual({ text: "That's amazing!\nLet me know.", emote: "happy" });
  });
  test("several tags: all removed, the last valid one wins", () => {
    expect(splitEmoteTag("[emote:sad] Oh no. [emote:calm] Rest now. [emote:sparkly]")).toEqual({ text: "Oh no. Rest now.", emote: "calm" });
  });
  test("a cut-off tag at the end is removed", () => {
    expect(splitEmoteTag("Well done! [emote:cel")).toEqual({ text: "Well done!", emote: "none" });
  });
});
