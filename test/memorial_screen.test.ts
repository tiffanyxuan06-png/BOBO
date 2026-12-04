// Prompt 4-C front-end rules (no DOM): S21 faint, S21b death, S22 Memorial, S23 tomb + memorial card.
// PRD F14, F11 (card footer); App Flow S21–S23, Journey 6, Journey 8, §4.
import { describe, expect, test } from "bun:test";
import {
  CARE_TILES, CARD_FOOTER, cardData, deathSeen, deathText, faintBannerTo, homeRedirect, markDeathSeen, lifeSpan, MEMORIAL_TEXT, reviveStatus, tombText,
  newFlowerSlots,
} from "../public/js/memorial_rules.js";
import { normalizeMe } from "../public/js/home_rules.js";

const TZ = "Asia/Kuala_Lumpur";

describe("tomb text describes the pet, never blames the user (PRD F14)", () => {
  test("hunger / exhaustion / loneliness wording", () => {
    const died = "2026-12-06T04:00:00.000Z";
    expect(tombText({ name: "BOBO", cause: "hunger", died_at: died }, TZ)).toBe("BOBO passed away from hunger on 6 Dec 2026, after 3 days with no meals logged.");
    expect(tombText({ name: "Kopi", cause: "exhaustion", died_at: died }, TZ)).toBe("Kopi passed away from exhaustion on 6 Dec 2026, after 3 days with no rest logged.");
    expect(tombText({ name: "BOBO", cause: "loneliness", died_at: died }, TZ)).toBe("BOBO passed away from loneliness on 6 Dec 2026, after 3 quiet days.");
  });
  test("a friend's tomb has no cause → no tomb text at all", () => {
    expect(tombText({ name: "BOBO", died_at: "2026-12-06T04:00:00.000Z" }, TZ)).toBeNull();
  });
  test("no blaming words anywhere", () => {
    const all = [
      ...["hunger", "exhaustion", "loneliness"].map((cause) => tombText({ name: "BOBO", cause, died_at: "2026-12-06T04:00:00.000Z" }, TZ)!),
      deathText("BOBO").message, deathText("BOBO").question, ...Object.values(MEMORIAL_TEXT),
    ].join(" ").toLowerCase();
    for (const w of ["you killed", "your fault", "you forgot", "neglected", "you failed", "because you", "should have"]) expect(all).not.toContain(w);
  });
});

describe("S21b death screen (App Flow Journey 6 step 5)", () => {
  test("goodbye message and the gentle check", () => {
    expect(deathText("Kopi")).toEqual({
      message: "Kopi's journey has ended. Thank you for caring for Kopi. Its memory stays in your Memorial.",
      question: "How are you doing?",
      answers: ["I'm okay", "Not great", "Need help"],
    });
  });
});

describe("S21 faint sheet", () => {
  test("care tiles Snack / Water / Rest → logs", () => {
    expect(CARE_TILES).toEqual([
      { label: "Snack", type: "meal", value: "snack" },
      { label: "Water", type: "water", value: null },
      { label: "Rest", type: "rest", value: null },
    ]);
  });
  test("countdown text, or 'paused' in rest mode", () => {
    const now = Date.parse("2026-12-03T06:00:00.000Z");
    expect(reviveStatus({ deadline: "2026-12-04T04:00:00.000Z", paused: false }, now)).toBe("22 h 0 min left to revive");
    expect(reviveStatus({ deadline: "2026-12-03T06:30:00.000Z", paused: false }, now)).toBe("30 min left to revive");
    expect(reviveStatus({ deadline: null, paused: true, remaining_ms: 5 * 3600_000 }, now)).toBe("Revive window paused (rest mode) · 5 h 0 min left");
  });
});

describe("where the app goes (App Flow §4; no faint or death shown in quiet hours)", () => {
  const model = (over: object) => normalizeMe({ user: { id: 1 }, has_pet: true, ...over });
  test("dead BOBO → S21b on Home; in quiet hours → stay (Home shows a quiet note)", () => {
    const dead = { pet: null, last_pet: { name: "BOBO", status: "dead", died_at: "2026-12-06T04:00:00.000Z", memorial_id: 3 } };
    expect(homeRedirect(model(dead))).toBe("/death");
    expect(homeRedirect(model({ ...dead, quiet_now: true }))).toBeNull();
    expect(model(dead).last_pet).toEqual(dead.last_pet);
  });
  test("S21b opens once per death; then Home stays (yj, 4 Dec 2026)", () => {
    const dead = { pet: null, last_pet: { name: "BOBO", status: "dead", died_at: "2026-12-06T04:00:00.000Z", memorial_id: 3 } };
    const box = new Map<string, string>();
    const storage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) };
    expect(deathSeen(7, storage)).toBeNull();
    markDeathSeen(7, dead.last_pet, storage);
    expect(homeRedirect(model(dead), deathSeen(7, storage))).toBeNull();
    expect(homeRedirect(model(dead), deathSeen(8, storage))).toBe("/death"); // another account on this browser
    const next = { pet: null, last_pet: { ...dead.last_pet, memorial_id: 4 } }; // a later BOBO dies
    expect(homeRedirect(model(next), deathSeen(7, storage))).toBe("/death");
    expect(deathSeen(7, { getItem() { throw new Error("blocked"); } } as any)).toBeNull();
  });
  test("fainted BOBO → S21 once per app open; never in quiet hours", () => {
    const fainted = { pet: { name: "BOBO", hp: 0, status: "fainted", revives_left: 3 } };
    expect(faintBannerTo(model(fainted), { shownThisVisit: false })).toBe("/body/faint");
    expect(faintBannerTo(model(fainted), { shownThisVisit: true })).toBeNull();
    expect(faintBannerTo(model({ ...fainted, quiet_now: true }), { shownThisVisit: false })).toBeNull();
    expect(faintBannerTo(model({ pet: { name: "BOBO", hp: 50, status: "alive" } }), { shownThisVisit: false })).toBeNull();
  });
});

describe("S22 / S23 and the memorial card", () => {
  test("life span in the user's time zone", () => {
    expect(lifeSpan({ born_at: "2026-11-30T04:00:00.000Z", died_at: "2026-12-06T04:00:00.000Z" }, TZ)).toBe("30 Nov 2026 – 6 Dec 2026");
  });
  test("App Flow wording", () => {
    expect(MEMORIAL_TEXT.empty).toBe("No tombs. Long may BOBO live 💛");
    expect(MEMORIAL_TEXT.error).toBe("Couldn't load the Memorial.");
    expect(MEMORIAL_TEXT.welcome).toBe("Welcome a new BOBO");
  });
  test("the share card NEVER shows the cause, even when the owner's data has it", () => {
    const owner = { name: "Kopi", born_at: "2026-11-20T04:00:00.000Z", died_at: "2026-11-27T04:00:00.000Z", cause: "loneliness",
      best_memory: "Private win", items: ["picnic_blanket"], flowers: 4, revives_used: 2 };
    const data = cardData({ ...owner, colour: "blue", days_lived: 7 }, TZ);
    const text = JSON.stringify(data).toLowerCase();
    for (const w of ["loneliness", "hunger", "exhaustion", "passed away from", "private win", "revive"]) expect(text).not.toContain(w);
    // Made for this BOBO: its name and colour (drawn resting on the stone), its dates and days, its flowers.
    expect(data).toEqual({ name: "Kopi", colour: "blue", span: "20 Nov 2026 – 27 Nov 2026", days: 7, flowers: 4 });
  });
  test("the footer of every card (PRD F11): Meet your own BOBO + intro + a link; no user ids", () => {
    expect(CARD_FOOTER.meet).toBe("Meet your own BOBO");
    expect(CARD_FOOTER.intro).toBe("Meet BOBO, your virtual companion for everyday care, emotional check-ins and little moments of connection.");
  });
});

describe("phone and watch stay in step on flowers (no refresh needed)", () => {
  test("the flowers that are new since the last look are the ones that grow in", () => {
    const before = [{ slot: 0 }, { slot: 3 }];
    expect(newFlowerSlots(before, [{ slot: 0 }, { slot: 3 }, { slot: 5 }])).toEqual([5]);
    expect(newFlowerSlots(before, before)).toEqual([]);
    expect(newFlowerSlots([], [{ slot: 1 }])).toEqual([1]);
    // After 64 flowers the lawn spots repeat: a second flower on spot 0 is still new.
    expect(newFlowerSlots([{ slot: 0 }], [{ slot: 0 }, { slot: 0 }])).toEqual([0]);
  });
});
