// Sound effects (chosen 4 Dec 2026 from the Kenney shortlist): main buttons, light taps and switches sound;
// back / close and pop-ups stay silent; nothing plays when Sound effects is off or in safety mode.
import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { assets } from "../public/js/assets.js";
import { config } from "../public/js/config.js";
import { sfxFor, sfxShouldPlay } from "../public/js/sfx_rules.js";
import { FakeElement } from "./fake_dom";

const node = (tag: string, attrs: Record<string, string> = {}, parent?: FakeElement) => {
  const n: any = new FakeElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent?.append(n);
  return n;
};

describe("which tap makes which sound", () => {
  test("main buttons confirm, including a tap on the words inside them", () => {
    const b = node("button", { class: "btn primary" });
    const span = node("span", {}, b);
    expect(sfxFor(b)).toBe("confirm");
    expect(sfxFor(span)).toBe("confirm");
    expect(sfxFor(node("button", { class: "btn btn-p" }))).toBe("confirm");
  });
  test("tabs, chips and mood tiles tap; the tab bar links tap", () => {
    expect(sfxFor(node("button", { role: "tab" }))).toBe("tap");
    expect(sfxFor(node("button", { class: "btn chip" }))).toBe("tap");
    expect(sfxFor(node("label", {}, node("div", { class: "mood-tile" })))).toBe("tap");
    const bar = node("nav", { class: "tabbar" });
    expect(sfxFor(node("a", { href: "/home" }, bar))).toBe("tap");
  });
  test("Send a flower plays the flower sound (memorial garden and the watch), not the main-button sound", () => {
    expect(sfxFor(node("button", { class: "btn btn-p mg-send" }))).toBe("flower");
    expect(sfxFor(node("button", { class: "w-btn", "data-sfx": "flower" }))).toBe("flower");
    const full: any = node("button", { class: "btn btn-s mg-send" });
    full.disabled = true; // 8 flowers today: no sound
    expect(sfxFor(full)).toBeNull();
  });
  test("settings switches toggle", () => {
    expect(sfxFor(node("input", { type: "checkbox", role: "switch", class: "switch" }))).toBe("toggle");
  });
  test("back, close, plain links and disabled buttons are silent; so is the stork's Skip", () => {
    expect(sfxFor(node("button", { class: "ib recap-btn", "aria-label": "Close" }))).toBeNull();
    expect(sfxFor(node("a", { class: "back", href: "/memories" }))).toBeNull();
    const off: any = node("button", { class: "btn primary" });
    off.disabled = true;
    expect(sfxFor(off)).toBeNull();
    expect(sfxFor(node("button", { class: "btn chip stork-skip" }))).toBeNull();
    expect(sfxFor(null)).toBeNull();
  });
});

test("nothing plays when Sound effects is off or in safety mode", () => {
  expect(sfxShouldPlay({ on: true, safety: false })).toBe(true);
  expect(sfxShouldPlay({ on: false, safety: false })).toBe(false);
  expect(sfxShouldPlay({ on: true, safety: true })).toBe(false);
});

test("every chosen sound file is there, and the stork cues fall inside the 9 s opening", () => {
  const root = join(import.meta.dir, "..", "public");
  for (const src of [...Object.values(assets.sfx), assets.stork.drop, assets.stork.sparkleSound]) {
    expect(existsSync(join(root, src as string))).toBe(true);
  }
  const cues = [...config.sfx.storkCues.drop, ...config.sfx.storkCues.sparkle];
  expect(cues).toEqual([4.0, 4.6, 5.6]);
  for (const at of cues) expect(at * 1000).toBeLessThan(config.storkOpeningMs);
});
