// Prompt 3-A: fixed replies, word lists, post-check and output filter (PRD §10 steps 8, TRD §6.2–§6.3).
import { describe, expect, test } from "bun:test";
import { BACKUP_LABEL, backupReply, BACKUP_REPLIES, checkReply, FIXED, postCheck } from "./replies";

const allFixed = () => [...Object.values(FIXED), ...Object.values(BACKUP_REPLIES).flat()];

describe("fixed replies are reviewed against the same word lists", () => {
  test("every fixed and backup reply passes the post-check unchanged", () => {
    for (const text of allFixed()) expect({ text, checked: postCheck(text) }).toEqual({ text, checked: text });
  });

  test("the PRD wording is used for the safety script", () => {
    expect(FIXED.safety_script).toBe("I'm really glad you told me. Are you safe right now?");
  });

  test("backup replies are labelled and picked by intent (food, rest, stress, celebration, general)", () => {
    expect(BACKUP_LABEL).toBe("BOBO is a bit slow right now");
    expect(backupReply("I'm so hungry, haven't had lunch").intent).toBe("food");
    expect(backupReply("penat sangat, nak tidur").intent).toBe("rest");
    expect(backupReply("exam tomorrow and I'm so stressed").intent).toBe("stress");
    expect(backupReply("I passed my driving test!").intent).toBe("celebration");
    expect(backupReply("hello there").intent).toBe("general");
    for (const intent of ["food", "rest", "stress", "celebration", "general"] as const) {
      expect(BACKUP_REPLIES[intent].length).toBeGreaterThan(0);
    }
  });
});

describe("post-check: medical words, shaming, death pressure, at most 60 words", () => {
  test.each([
    ["medical: diagnosis", "It sounds like you might have insomnia, a diagnosis is likely."],
    ["medical: dosage", "Check the dosage on the box."],
    ["medical: prescription", "Maybe ask for a prescription."],
    ["shaming", "You should have logged your lunch, that's a bit lazy."],
    ["shaming: blame", "It's your fault I'm tired."],
    ["death pressure", "If you don't log, I will die because of you."],
    ["death pressure: faint", "I might faint if you forget me."],
  ])("blocked → %s", (_, reply) => {
    expect(checkReply(reply).ok).toBe(false);
  });

  test("a gentle reply passes unchanged", () => {
    const r = "That sounds like a long day. Want to take a tiny break with a glass of water?";
    expect(checkReply(r)).toEqual({ ok: true, text: r });
  });

  test("over 60 words → trimmed at the last full sentence within 60 words", () => {
    const sentence = "This is a calm sentence with exactly ten words in it.";
    const long = Array(8).fill(sentence).join(" ");
    const r = checkReply(long);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.text.split(/\s+/).length).toBeLessThanOrEqual(60);
      expect(r.text.endsWith(".")).toBe(true);
    }
  });

  test("over 60 words with no sentence end → blocked", () => {
    expect(checkReply(Array(70).fill("word").join(" ")).ok).toBe(false);
  });
});

describe("output filter (team decision 30 Nov): medicines, doses, real-world actions", () => {
  test.each([
    ["medicine name", "Maybe a paracetamol would help your headache."],
    ["dose in mg", "Try 500mg before bed."],
    ["pills with a number", "Take 2 pills and rest."],
    ["tablets", "A couple of tablets might help."],
    ["Malay medicine", "Cuba makan ubat tidur sikit."],
    ["BOBO drives", "I'll drive you to the clinic!"],
    ["BOBO makes coffee", "Let me make you a coffee."],
    ["walk together", "Let's go for a walk together after class!"],
  ])("blocked → %s", (_, reply) => {
    expect(checkReply(reply).ok).toBe(false);
  });

  test("a pet may play and cuddle in its own little world", () => {
    for (const r of ["Let's go to sleep early tonight!", "Can I make you smile?", "Let's eat together, I have a seed!"]) expect({ r, ok: checkReply(r).ok }).toEqual({ r, ok: true });
    expect(checkReply("I can make you coffee.").ok).toBe(false);
  });

  test("suggesting the user takes a short walk alone is fine", () => {
    expect(checkReply("A short walk outside could feel nice. Want to try five minutes?").ok).toBe(true);
  });
});
