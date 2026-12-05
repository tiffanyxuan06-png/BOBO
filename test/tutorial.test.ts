// Prompt 4-F: S25 onboarding tutorial rules (no DOM) and its routing. The flow itself runs in a real browser.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { canSkip, CARE_GAINS, createTutorial, STEPS, TUTORIAL_PET } from "../public/js/tutorial_rules.js";
import { findRoute, redirectFor } from "../public/js/routes.js";

const root = join(import.meta.dir, "..");

describe("S25: 4 steps with Skip on each (PRD v3.3 C26, App Flow Journey 1)", () => {
  test("the steps, in order; Part 2 (neglect, faint, tomb) is gone", () => {
    expect(STEPS.map((s) => s.id)).toEqual(["meet", "care", "checkin", "account"]);
  });

  test("every step can be skipped", () => {
    for (const s of STEPS) expect({ id: s.id, skip: canSkip(s) }).toEqual({ id: s.id, skip: true });
  });

  test("How care works: Eat +20, Drink +10, Rest +10; I've eaten refills energy from 70%", () => {
    expect(CARE_GAINS).toEqual([{ type: "meal", gain: 20 }, { type: "water", gain: 10 }, { type: "rest", gain: 10 }]);
    const t = createTutorial();
    expect(t.hp).toBe(70);
    t.goTo("care");
    t.logMeal();
    t.logMeal(); // once only
    expect(t.hp).toBe(90);
    expect(t.emote).toBe(31); // celebrate
  });

  test("First check-in is pretend: the mood stays in memory", () => {
    const t = createTutorial();
    t.goTo("checkin");
    t.pickMood("calm", 9);
    expect(t.mood).toBe("calm");
    t.clear();
    expect(t.mood).toBeNull();
  });

  test("no sad faces in the tutorial (D23)", () => {
    for (const s of STEPS) expect([25, 26]).not.toContain(s.emote);
  });

  test("gentle words only: nothing blames the person", () => {
    const all = STEPS.map((s) => `${s.title} ${s.text}`).join(" ").toLowerCase();
    for (const w of ["your fault", "you killed", "you forgot", "you failed", "lazy", "neglected by you", "because of you"]) {
      expect({ w, found: all.includes(w) }).toEqual({ w, found: false });
    }
  });

  test("the tutorial pet is labelled Preview and never the user's real BOBO", () => {
    expect(TUTORIAL_PET).toMatchObject({ label: "Preview" });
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
    t.goTo("account");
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

  test("no back arrow on the tutorial (Skip is the way out)", () => {
    expect(findRoute("/tutorial")!.route.back).toBeUndefined();
  });

  test("Welcome's Meet your BOBO opens the tutorial", () => {
    expect(readFileSync(join(root, "public/js/views/welcome.js"), "utf8")).toMatch(/href:\s*"\/tutorial"[^)]*\)?,?\s*copy\.welcome\.start/);
  });
});
