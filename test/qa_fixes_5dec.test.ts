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
      [{ log: { type: "meal", hp_given: 20 } }, "Meal logged · +20 energy"],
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
