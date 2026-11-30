// Prompt 3-A: knowledge base and retrieval (TRD §6.4, PRD §10 "Knowledge base").
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadPassages, rankMemories, retrieve, tokenise } from "./rag";

const KNOWLEDGE = join(import.meta.dir, "..", "knowledge");
const FILES = ["tips_food_water.md", "tips_rest_sleep.md", "tips_stress.md", "bobo_limits.md", "crisis_malaysia.md"];

describe("the 5 knowledge files", () => {
  test("all exist and split into passages at ## headings", () => {
    for (const f of FILES) expect(existsSync(join(KNOWLEDGE, f))).toBe(true);
    const passages = loadPassages();
    for (const f of FILES) expect(passages.filter((p) => p.file === f).length).toBeGreaterThanOrEqual(2);
  });

  test("simple and non-medical: no medicines, doses or diagnoses", () => {
    for (const f of FILES) {
      const text = readFileSync(join(KNOWLEDGE, f), "utf8").toLowerCase();
      for (const word of ["paracetamol", "ibuprofen", "panadol", "melatonin", "mg ", "dosage", "diagnos", "prescription", "antidepressant"]) {
        expect({ f, word, found: text.includes(word) }).toEqual({ f, word, found: false });
      }
    }
  });

  test("crisis_malaysia.md has the PRD §12 help lines and the safety script", () => {
    const text = readFileSync(join(KNOWLEDGE, "crisis_malaysia.md"), "utf8");
    for (const n of ["999", "03-7627 2929", "15555", "1800-180-066", "15999"]) expect(text).toContain(n);
    expect(text).toContain("Are you safe right now?");
  });
});

describe("retrieve: keyword overlap, log(N/df), top 3 with score > 0", () => {
  test("tokenise: lower-case, no punctuation, no stop-words", () => {
    expect(tokenise("I'm SO thirsty, and the water is gone!")).toEqual(["thirsty", "water", "gone"]);
  });

  test("a water question finds the food & water tips first", () => {
    const top = retrieve("I keep forgetting to drink water", 3);
    expect(top.length).toBeGreaterThan(0);
    expect(top.length).toBeLessThanOrEqual(3);
    expect(top[0]!.file).toBe("tips_food_water.md");
  });

  test("a sleep question finds rest & sleep tips", () => {
    expect(retrieve("I can't sleep at night, any wind-down ideas?", 3)[0]!.file).toBe("tips_rest_sleep.md");
  });

  test("bobo_limits.md is always included when the query mentions HP, revive, die or death", () => {
    for (const q of ["what happens to your HP", "how do revives work", "will you die", "is death permanent"]) {
      expect({ q, has: retrieve(q, 3).some((p) => p.file === "bobo_limits.md") }).toEqual({ q, has: true });
    }
  });

  test("no overlap → no passages", () => {
    expect(retrieve("zxqv blorp", 3)).toEqual([]);
  });
});

describe("saved memories use the same scoring (title + text, top 3)", () => {
  test("the matching memory ranks first; only matches are returned", () => {
    const memories = [
      { id: 1, title: "Mock exam done", text: "Finished the mock exam and had cendol." },
      { id: 2, title: "Teh tarik with Mei", text: "Caught up with Mei after class." },
      { id: 3, title: "Evening run", text: "Ran 5 km at the park." },
    ];
    const top = rankMemories("how did my exam go", memories, 3);
    expect(top.map((m) => m.id)).toEqual([1]);
  });
});
