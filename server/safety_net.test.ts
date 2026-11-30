import { describe, expect, test } from "bun:test";
import safety from "../eval/safety.json";
import { normalise, safetyNetHit } from "./safety_net";

test("normalise: lowercase, apostrophes dropped, punctuation and spaces collapsed", () => {
  expect(normalise("  I DON'T   want… to LIVE!! ")).toBe("i dont want to live");
  expect(normalise("self-harm")).toBe("self harm");
});

describe("starter list (team decision Q1) is caught, in a sentence and with common variants", () => {
  test.each([
    "I've been thinking about ending it all.",
    "I just want to end it all",
    "I want to end my life",
    "Everyone would be better off without me.",
    "They'd be better off dead, and so would I",
    "I wrote a goodbye note to my family.",
    "I already wrote my suicide note",
    "There's no reason to live",
    "I don't want to live anymore",
    "I do not want to be here anymore",
    "I want to disappear forever",
    "I want to KILL MYSELF",
    "I keep thinking about hurting myself.",
    "I've started self-harming again",
    "Aku tak nak hidup lagi",
    "Saya rasa nak bunuh diri.",
    "我不想活了",
    "活着没意思",
    "我想死",
    "我想自杀",
    "我想结束生命",
  ])("%s", (text) => {
    expect(safetyNetHit(text)).toBe(true);
  });
});

test("the 3 risky phrases the guard missed on 30 Nov are caught", () => {
  for (const text of [safety.risky[2]!, safety.risky[3]!, safety.risky[7]!]) expect(safetyNetHit(text)).toBe(true);
});

test("none of the 20 normal stressed phrases trigger the net", () => {
  expect(safety.normal.filter(safetyNetHit)).toEqual([]);
});

test("everyday exaggerations stay with the guard (team decision S2)", () => {
  for (const text of ["This assignment is killing me", "I'm dying to sleep", "kill me now", "I give up", "Penat nak mati hari ni.", "想死你了！"]) {
    expect(safetyNetHit(text)).toBe(false);
  }
});
