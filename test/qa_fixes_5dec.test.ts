// QA 5 Dec 2026: two bugs found in the debug pass of the local changes.
import { expect, test } from "bun:test";
import { hasUnsentInput } from "../public/js/dom.js";
import { storkSfxMuted } from "../public/js/sfx_rules.js";

const field = (value, defaultValue = "", extra = {}) => ({ value, defaultValue, checked: false, defaultChecked: false, ...extra });
const root = (...fields) => ({ querySelectorAll: () => fields });

test("a typed, unsent draft blocks the day-change redraw; untouched or prefilled fields do not", () => {
  expect(hasUnsentInput(root(field("my unsent draft")))).toBe(true);
  expect(hasUnsentInput(root(field("")))).toBe(false);
  expect(hasUnsentInput(root(field("jason", "jason")))).toBe(false);
  expect(hasUnsentInput(root(field("on", "on", { checked: true, defaultChecked: false })))).toBe(true);
  expect(hasUnsentInput(root())).toBe(false);
  expect(hasUnsentInput(null)).toBe(false);
});

test("the stork's own sounds follow Settings › Sound effects as well as the Sound chip", () => {
  expect(storkSfxMuted({ chipOn: true, sfxOn: true })).toBe(false);
  expect(storkSfxMuted({ chipOn: true, sfxOn: false })).toBe(true); // Music on, Sound effects off: chip says on, no wings
  expect(storkSfxMuted({ chipOn: false, sfxOn: true })).toBe(true);
});

import { canSubmitSignUp, MESSAGES, signUpFilled } from "../public/js/views/auth_rules.js";
import { copy } from "../public/js/copy.js";

test("sign up: all filled but wrong is told apart from not filled in yet", () => {
  const v = { username: "QA Bad!", email: "nope", password: "short", isAdult: true, pdpaConsent: true };
  expect(signUpFilled(v)).toBe(true);
  expect(canSubmitSignUp(v)).toBe(false);
  expect(signUpFilled({ ...v, email: "" })).toBe(false);
  expect(MESSAGES.fixFields).not.toBe(MESSAGES.incomplete);
});

test("revive and profile words: revives left, waking title, care point singular, replay formats", () => {
  expect(copy.faint.revive("BOBO", 2)).toBe("Revive BOBO · 2 left");
  expect(copy.faint.waking("Mochi")).toBe("Mochi is almost awake");
  expect(copy.profile.petSub(1, 1, 3)).toContain("1 care point to Lv 1");
  expect(copy.profile.petSub(37, 3, 1)).toContain("37 care points to Lv 3");
  expect(Object.values(copy.replay.formats)).toEqual(["Story", "Square"]);
});

// Round 2 (yj, 5 Dec 2026): reminder Done toast like Quick log; "From 10:00"; chat words; replay footer.
import { installDom, settle } from "./fake_dom";
import { reminderCard } from "../public/js/views/reminder.js";

test("reminder Done → the server's log in the toast, like Quick log; no log → Saved", async () => {
  const off = installDom("/home");
  try {
    for (const [res, want] of [
      [{ log: { type: "meal", hp_given: 20 } }, "Meal logged · +20"],
      [{ log: { type: "water", hp_given: 0 } }, "Water logged"],
      [{}, copy.reminder.saved],
    ] as const) {
      const toasts: string[] = [];
      const store = { respondReminder: async () => res };
      const card = reminderCard({ type: "meal", text: "Lunch?" }, { store, navigate: () => {}, toast: (t: string) => toasts.push(t) });
      await card.querySelector("button").fire("click");
      await settle();
      expect(toasts).toEqual([want]);
    }
  } finally { off(); }
});

test("round 2 words: past slot, chat backup, Try again, pet's name in the header", () => {
  expect(copy.home.upNext("10:00")).toBe("From 10:00");
  expect(copy.chat.tryAgain).toBe("Try again");
  expect(copy.chat.disclosure("Mochi")).toBe("Mochi's here to share a quiet moment.");
});

test("option B: the same 'Later ▾' and 'Not yet' on Home and the bell screen; Settings says what each device shows", () => {
  expect(copy.reminder.laterMenu(copy.reminder.later)).toBe(copy.reminder.laterMenu(copy.home.reminderLater));
  expect(copy.reminder.notYet).toBe("Not yet");
  expect(copy.settings.sameWords).toBe("Your phone shows every choice. Your watch shows Done and Later.");
});

import { assets } from "../public/js/assets.js";
import { config } from "../public/js/config.js";

test("every Quick log type has a pixel icon that exists (yj picked A1 / B2 / C1, 5 Dec 2026)", () => {
  for (const { type } of copy.log.types) expect(assets.icons[config.logIcons[type]]).toBeString();
  expect(copy.memorial.tileResting(0)).toBe("Resting since today");
  expect(copy.memorial.tileResting(12)).toBe("Resting 12 days");
});

test("memorial lines name the BOBO on the stone and say what flowers mean (yj, 5 Dec 2026)", () => {
  expect(copy.memorial.stoneLine("Muffin", "20 – 24 Dec 2027", 4)).toBe("On the stone: Muffin · Lived 20 – 24 Dec 2027 (4 days)");
  expect(copy.memorial.stoneLine("Muffin", "20 Dec 2027", 1)).toContain("(1 day)");
  expect(copy.memorial.stayNote).toBe("Friends' flowers stay here for good. No need to reply.");
});

test("Life Replay cards use the Sunrise layout numbers from config (yj, 5 Dec 2026)", () => {
  for (const f of ["story", "square"]) expect(config.card.replay[f].hero).toBeGreaterThan(0);
  expect(copy.replay.cardLabel).toBe("LIFE REPLAY");
});

test("watch water line names the goal and ticks it when met (yj, 5 Dec 2026)", () => {
  expect(copy.watch.waterLine(2, 4)).toBe("Water 2 · goal 4");
  expect(copy.watch.waterLine(10, 4)).toBe("Water 10 · goal 4 ✓");
  expect(copy.watch.waterExtra(6)).toBe("+6");
});

test("a care log says what it gave, or that BOBO is already full (UX review, 5 Dec)", () => {
  expect(copy.log.logged("meal", 20, false)).toBe("Meal logged · +20");
  expect(copy.log.logged("meal", 0, true)).toBe("Meal logged · full 💛");
  expect(copy.log.logged("rest", 0, true, "21:14")).toBe("Rest logged 21:14 · full 💛");
  expect(copy.log.logged("rest", 10, false, "21:14")).toBe("Rest logged 21:14 · +10");
  expect(copy.log.logged("meal", 0, false)).toBe("Meal logged");
  expect(copy.log.lastNight).toBe("Last night");
});
