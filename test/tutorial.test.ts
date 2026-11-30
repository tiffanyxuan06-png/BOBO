// Prompt 4-F: S25 onboarding tutorial rules (no DOM) and its routing. The flow itself runs in a real browser.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { canSkip, createTutorial, STEPS, TUTORIAL_PET } from "../public/js/tutorial_rules.js";
import { findRoute, redirectFor } from "../public/js/routes.js";

const root = join(import.meta.dir, "..");

describe("S25: Part 1 has no skip; Part 2 can be skipped anywhere (PRD F15, App Flow Journey 1)", () => {
  test("the scenes, in order", () => {
    expect(STEPS.map((s) => s.id)).toEqual(["meet", "reminder", "notice", "neglect", "faint", "revive", "tomb"]);
  });

  test("Part 1 (meet BOBO, reply to a reminder, log a meal, HP refills) has no skip", () => {
    const part1 = STEPS.filter((s) => s.part === 1);
    expect(part1.map((s) => s.id)).toEqual(["meet", "reminder"]);
    for (const s of part1) expect({ id: s.id, skip: canSkip(s) }).toEqual({ id: s.id, skip: false });
  });

  test("Part 2 starts with the notice, and every Part 2 step can be skipped", () => {
    const part2 = STEPS.filter((s) => s.part === 2);
    expect(part2[0]!.id).toBe("notice");
    expect(part2[0]!.text).toContain("This part shows what happens if BOBO isn't cared for. Skip anytime.");
    for (const s of part2) expect({ id: s.id, skip: canSkip(s) }).toEqual({ id: s.id, skip: true });
  });

  test("the story: the meal refills HP; neglect, faint, revive at 60, then a tomb with flowers", () => {
    const t = createTutorial();
    expect(t.hp).toBeLessThan(100);
    const before = t.hp;
    t.logMeal();
    expect(t.hp).toBeGreaterThan(before);
    expect(t.emote).toBe(31); // celebrate
    t.goTo("neglect");
    expect(t.timeline.map((x) => x.hp)).toEqual([100, 60, 20]);
    t.goTo("faint");
    expect(t.hp).toBe(0);
    expect(t.emote).toBe(4);
    t.goTo("revive");
    t.revive();
    expect(t.hp).toBe(60);
    t.goTo("tomb");
    expect(STEPS.find((s) => s.id === "tomb")!.text).toMatch(/flowers/i);
  });

  test("low HP looks tired, never sad (D23): 23 drowsy at 60 → 20, 06 sleepy at 20, 04 dizzy when fainted", () => {
    const t = createTutorial();
    t.goTo("neglect");
    expect(t.timeline.map((x) => x.emote)).toEqual([18, 23, 6]);
    for (const s of STEPS) expect([25, 26]).not.toContain(s.emote);
  });

  test("gentle words only: nothing blames the person", () => {
    const all = STEPS.map((s) => s.text).join(" ").toLowerCase();
    for (const w of ["your fault", "you killed", "you forgot", "you failed", "lazy", "neglected by you", "because of you"]) {
      expect({ w, found: all.includes(w) }).toEqual({ w, found: false });
    }
  });

  test("the tutorial pet is labelled demo and never the user's real BOBO", () => {
    expect(TUTORIAL_PET).toMatchObject({ label: "demo" });
  });
});

describe("browser only: the tutorial never calls a write route (TRD §7)", () => {
  test("tutorial.js and tutorial_rules.js never import the API, the store or fetch", () => {
    for (const f of ["public/js/views/tutorial.js", "public/js/tutorial_rules.js"]) {
      const src = readFileSync(join(root, f), "utf8");
      expect({ f, api: /api\.js|store\.js|fetch\(|XMLHttpRequest|localStorage|sessionStorage/.test(src) }).toEqual({ f, api: false });
    }
  });

  test("state is in memory only, and clearing it starts over (cleared after sign-up)", () => {
    const t = createTutorial();
    t.logMeal();
    t.goTo("tomb");
    t.clear();
    expect(t.step).toBe(0);
    expect(t.hp).toBe(createTutorial().hp);
  });
});

describe("routing: S1 Start → S25 → S26 (App Flow Journey 1)", () => {
  test("the tutorial opens signed out (from Start) and signed in (from Me)", () => {
    const r = findRoute("/tutorial")!.route;
    expect(redirectFor(r, { user: null, has_pet: false })).toBeNull();
    expect(redirectFor(r, { user: { id: 1 }, has_pet: true })).toBeNull();
  });

  test("no back arrow on the tutorial, so Part 1 can't be left half-way", () => {
    expect(findRoute("/tutorial")!.route.back).toBeUndefined();
  });

  test("Welcome's Start opens the tutorial", () => {
    expect(readFileSync(join(root, "public/js/views/welcome.js"), "utf8")).toMatch(/href:\s*"\/tutorial"[^)]*\)?,?\s*"Start"/);
  });
});
