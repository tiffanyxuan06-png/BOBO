// Prompt 4-A front end: S7 reminder card rules, S15 watch simulator, and the shared store.
// PRD F03, F09 ("an action on the watch updates the phone instantly and vice versa"); App Flow S7, S15.
// No DOM helper in this codebase: the phone and the watch both render from ONE store, so the test drives the
// store and checks what each screen would draw (watchModel / the Home model).
import { describe, expect, test } from "bun:test";
import { createStore } from "../public/js/store.js";
import { doneLabel, LATER_CHOICES, WATCH_LABEL, watchModel } from "../public/js/reminder_rules.js";
import { normalizeMe, ROOM_ITEMS } from "../public/js/home_rules.js";

const memoryStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

// A fake server: one meal reminder due; Done saves a meal (+20 HP) and answers the reminder.
function fakeApi(latencyMs = 30) {
  let hp = 60;
  let due = [{ type: "meal", text: "🍙 Have you eaten yet?", slot: "12:30" }];
  const calls: string[] = [];
  const wait = () => new Promise((r) => setTimeout(r, latencyMs));
  const me = () => ({
    user: { id: 7 }, has_pet: true,
    pet: { name: "BOBO", hp, revives_left: 3, status: "alive", warning: null, items: [] },
    growth: { points: 0 }, quests: [], reminders_due: due,
  });
  return {
    calls,
    api: {
      me: async () => { calls.push("me"); await wait(); return me(); },
      log: async (body: { type: string }) => { calls.push(`log:${body.type}`); await wait(); if (body.type === "meal") hp = Math.min(100, hp + 20); due = due.filter((d) => d.type !== "meal"); return { ok: true }; },
      respondReminder: async (type: string, reply: string, minutes?: number) => {
        calls.push(`respond:${type}:${reply}${minutes ? `:${minutes}` : ""}`);
        await wait();
        if (reply === "done" && type === "meal") hp = Math.min(100, hp + 20);
        due = due.filter((d) => d.type !== type);
        return { reminder: { type, reply }, ...(reply === "not_yet" ? { follow_up: { question: "Busy or not hungry?", options: [] } } : {}) };
      },
    },
  };
}

describe("S15 watch model (P0-lite: pet, HP, one reminder, nudges; labelled simulated)", () => {
  const model = (over: object = {}) => ({
    pet: { name: "BOBO", hp: 80, status: "alive", colour: "ginger", warning: null },
    reminders_due: [{ type: "water", text: "💧 How about a glass of water?" }, { type: "meal", text: "🍙 Have you eaten yet?" }],
    nudges: [], stress_level: "none", safety: false, ...over,
  });

  test("shows HP with its number, ONE reminder (the newest) and the simulated label", () => {
    const w = watchModel(model());
    expect(w).toMatchObject({ label: "simulated", hp: 80, hpText: "80%", reminder: { type: "water", text: "💧 How about a glass of water?" } });
    expect(WATCH_LABEL).toBe("simulated");
  });

  test("no reminder → none; no pet → nothing to show", () => {
    expect(watchModel(model({ reminders_due: [] })).reminder).toBeNull();
    expect(watchModel({ pet: null, reminders_due: [], nudges: [] })).toBeNull();
  });

  test("BOBO's look follows the phone's emote rules (fainted → 04 dizzy; low HP looks tired)", () => {
    expect(watchModel(model({ pet: { name: "BOBO", hp: 0, status: "fainted", colour: "ginger" } }))!.emote).toBe(4);
    expect([23, 6]).toContain(watchModel(model({ pet: { name: "BOBO", hp: 15, status: "alive", colour: "ginger", warning: 20 } }))!.emote);
  });

  test("friend nudges are listed with who sent them", () => {
    const w = watchModel(model({ nudges: [{ id: 3, type: "hard_day", from: "aina" }] }));
    expect(w!.nudges).toEqual([{ id: 3, from: "aina", text: "aina's BOBO could use some company" }]); // PRD F07 wording (4-D)
  });
});

describe("room unlocks on Home (PRD F10)", () => {
  test("the pet's items from /api/me reach the Home model, each with words", () => {
    const m = normalizeMe({ pet: { name: "BOBO", hp: 90, items: ["picnic_blanket", "cozy_bedroom"] } });
    expect(m.pet!.items).toEqual(["picnic_blanket", "cozy_bedroom"]);
    expect(m.pet!.items.map((i: string) => ROOM_ITEMS[i as keyof typeof ROOM_ITEMS])).toEqual(["🧺 Picnic blanket", "🛏️ Cozy bedroom (bed and moon lamp)"]);
    expect(normalizeMe({ pet: { name: "BOBO", hp: 90 } }).pet!.items).toEqual([]);
  });
});

describe("S7 card labels (App Flow S7)", () => {
  test("Done reads naturally per type; Later offers 15 / 30 / 60", () => {
    expect(doneLabel("meal")).toBe("I've eaten");
    expect(doneLabel("checkin")).toBe("Check in now");
    expect(LATER_CHOICES).toEqual([15, 30, 60]);
  });
});

describe("Done on the watch updates the phone instantly, and back (PRD F09)", () => {
  test("watch Done → the reminder leaves BOTH views before the server answers; then HP comes from the server", async () => {
    const { api, calls } = fakeApi();
    const store = createStore({ api, storage: memoryStorage(), online: () => true });
    await store.load({ userId: 7 });
    let phone = store.state.model;
    let watch = watchModel(store.state.model);
    store.subscribe((s) => { phone = s.model; watch = watchModel(s.model); }); // two screens, one store
    expect(watch!.reminder!.type).toBe("meal");

    const p = store.respondReminder("meal", "done"); // the watch's Done
    // Instantly (before the server replies): gone from the phone's banner list and the watch.
    expect(phone!.reminders_due).toEqual([]);
    expect(watch!.reminder).toBeNull();
    await p;
    expect(calls).toContain("respond:meal:done");
    expect(phone!.pet!.hp).toBe(80); // the server's HP, on the phone
    expect(watch!.hp).toBe(80); // …and on the watch
  });

  test("…and back: a log on the phone shows on the watch", async () => {
    const { api } = fakeApi();
    const store = createStore({ api, storage: memoryStorage(), online: () => true, newId: () => "id-1" });
    await store.load({ userId: 7 });
    let watch = watchModel(store.state.model);
    store.subscribe((s) => { watch = watchModel(s.model); });
    await store.log("meal");
    expect(watch!.hp).toBe(80);
    expect(watch!.reminder).toBeNull();
  });

  test("watch Later = one tap, 15 min (team decision); a failed request puts the reminder back", async () => {
    const { api, calls } = fakeApi();
    const store = createStore({ api, storage: memoryStorage(), online: () => true });
    await store.load({ userId: 7 });
    await store.respondReminder("meal", "later", 15);
    expect(calls).toContain("respond:meal:later:15");

    const failing = { ...fakeApi().api, respondReminder: async () => { throw Object.assign(new Error("offline"), {}); } };
    const s2 = createStore({ api: failing, storage: memoryStorage(), online: () => true });
    await s2.load({ userId: 7 });
    const r = await s2.respondReminder("meal", "done");
    expect(r.error).toBeTruthy();
    expect(s2.state.model!.reminders_due.map((x: any) => x.type)).toEqual(["meal"]);
  });

  test("Not yet returns the follow-up for S7", async () => {
    const { api } = fakeApi();
    const store = createStore({ api, storage: memoryStorage(), online: () => true });
    await store.load({ userId: 7 });
    const r = await store.respondReminder("meal", "not_yet");
    expect(r.follow_up.question).toBe("Busy or not hungry?");
  });
});

import { readFileSync as readSrc } from "node:fs";
import { join as joinPath } from "node:path";
import { createNudgePoller } from "../public/js/nudges.js";
import { routes } from "../public/js/routes.js";

test("calories and distance are estimates from steps", async () => {
  const { estimates } = await import("../public/js/views/watch.js");
  expect(estimates(5000)).toEqual({ kcal: 200, km: 3.8 });
});

describe("dual device + 4 watch screens (4 Dec, PRD change log E1–E2, E6)", () => {
  const root = joinPath(import.meta.dir, "..");
  test("/watch is a signed-in route without the tab bar; Home has no ⌚ toggle", () => {
    const r = routes.find((x) => x.path === "/watch")!;
    expect(r).toMatchObject({ view: "watchOnly", tabbar: false });
    expect(r.access ?? "private").toBe("private");
    expect(readSrc(joinPath(root, "public/js/views/home.js"), "utf8")).not.toContain("watch-toggle");
  });
  test("the watch has exactly Home, Health, Check-in, Reminders (watch design brief)", () => {
    expect(readSrc(joinPath(root, "public/js/views/watch.js"), "utf8")).toContain('const PAGES = ["face", "health", "checkin", "remind"];');
  });
  test("the poller calls onChange when rev changes, not on the first poll or an unchanged rev", async () => {
    const revs = ["a", "a", "b"];
    let i = 0;
    let changes = 0;
    const poller = createNudgePoller({
      api: { nudges: async () => ({ nudges: [], now: "T", rev: revs[i++] }) },
      onNudges: () => {}, onChange: () => { changes++; }, visible: () => true, setTimer: () => 0, clearTimer: () => {},
    });
    await poller.tick(); await poller.tick(); expect(changes).toBe(0);
    await poller.tick(); expect(changes).toBe(1);
  });
});
