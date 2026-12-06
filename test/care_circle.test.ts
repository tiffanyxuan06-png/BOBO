// Prompt 4-D front-end rules (no DOM): S18 Care Circle, S19 hard-day share, S20 nudges, and the 2 s / 30 s
// nudge poller (TRD §8). PRD F07; App Flow S18–S20, Journeys 5 and 8.
import { describe, expect, test } from "bun:test";
import {
  FRIEND_TEXT, HARD_DAY, hugToast, lastCheckInText, nudgeLine, POLL_MS, sendLabel, vibeOf,
} from "../public/js/friends_rules.js";
import { createNudgePoller } from "../public/js/nudges.js";
import { createStore } from "../public/js/store.js";
import { pickBanner, normalizeMe } from "../public/js/home_rules.js";
import { watchModel } from "../public/js/reminder_rules.js";

describe("wording (PRD F07, App Flow S18–S20)", () => {
  test("friends see only 'could use some company' or 'would like to talk'", () => {
    expect(nudgeLine({ type: "hard_day", from: "aina" })).toBe("aina's BOBO could use some company");
    expect(nudgeLine({ type: "talk", from: "aina" })).toBe("aina would like to talk");
    expect(nudgeLine({ type: "hug", from: "aina" })).toBe("aina sent you a hug 🤗"); // 6 Dec: not "…could use some company"
    expect(nudgeLine({ type: "cheer", from: "aina" })).toBe("aina cheered you on 📣");
    expect(hugToast("jason")).toBe("jason sent you a hug 🤗");
  });
  test("the Home banner and the watch use the same lines", () => {
    const m = normalizeMe({ pet: { name: "BOBO", hp: 80 }, nudges: [{ id: 1, type: "hard_day", from: "aina" }] });
    expect(pickBanner(m, 0)!.text).toBe("aina's BOBO could use some company");
    expect(watchModel(m)!.nudges[0]!.text).toBe("aina's BOBO could use some company");
  });
  test("S19 and S18 texts", () => {
    expect(HARD_DAY.question).toBe("Want me to let your Care Circle know you could use a hug?");
    expect(HARD_DAY.sent).toBe("Sent. They'll only see that BOBO could use some company.");
    expect(sendLabel(0)).toBe("Send");
    expect(sendLabel(1)).toBe("Send to 1 friend");
    expect(sendLabel(3)).toBe("Send to 3 friends");
    expect(FRIEND_TEXT.empty).toBe("No friends yet. Add a friend by username or friend code.");
    expect(FRIEND_TEXT.error).toBe("Couldn't load friends.");
  });
  test("vibe weather: an icon AND a word (never colour or numbers)", () => {
    expect(vibeOf("sunny")).toEqual({ icon: "☀️", word: "Sunny" });
    expect(vibeOf("rain")).toEqual({ icon: "🌧️", word: "Rainy" });
    expect(vibeOf(null)).toEqual({ icon: "·", word: "No check-in yet" });
  });
  test("last check-in in plain words", () => {
    const now = Date.parse("2026-11-30T10:00:00.000Z");
    expect(lastCheckInText("2026-11-30T09:58:00.000Z", now)).toBe("Checked in just now");
    expect(lastCheckInText("2026-11-30T07:00:00.000Z", now)).toBe("Checked in 3 h ago");
    expect(lastCheckInText("2026-11-27T10:00:00.000Z", now)).toBe("Checked in 3 days ago");
    expect(lastCheckInText(null, now)).toBe("No check-in yet");
  });
});

describe("the nudge poller: every 2 s while visible, 30 s when hidden (TRD §8)", () => {
  function fakeTimers() {
    const queue: { fn: () => void; ms: number }[] = [];
    return { queue, set: (fn: () => void, ms: number) => { queue.push({ fn, ms }); return queue.length; }, clear: () => {} };
  }
  test("first call gets a cursor; later calls send it; only new nudges reach the handler", async () => {
    const sinces: (string | null)[] = [];
    const batches = [
      { nudges: [], now: "T1" },
      { nudges: [{ id: 5, type: "hug", from: "jason" }], now: "T2" },
      { nudges: [], now: "T3" },
    ];
    const api = { nudges: async (since: string | null) => { sinces.push(since); return batches.shift()!; } };
    const got: any[] = [];
    const t = fakeTimers();
    const poller = createNudgePoller({ api, onNudges: (n: any[]) => got.push(...n), visible: () => true, setTimer: t.set, clearTimer: t.clear });
    await poller.tick();
    await poller.tick();
    await poller.tick();
    expect(sinces).toEqual([null, "T1", "T2"]);
    expect(got).toEqual([{ id: 5, type: "hug", from: "jason" }]);
    expect(t.queue.map((x) => x.ms)).toEqual([POLL_MS.visible, POLL_MS.visible, POLL_MS.visible]);
  });
  test("hidden tab → 30 s; a failed poll keeps polling with the same cursor", async () => {
    let visible = false;
    let fail = true;
    const sinces: (string | null)[] = [];
    const api = { nudges: async (since: string | null) => { sinces.push(since); if (fail) throw new Error("offline"); return { nudges: [], now: "T1" }; } };
    const t = fakeTimers();
    const poller = createNudgePoller({ api, onNudges: () => {}, visible: () => visible, setTimer: t.set, clearTimer: t.clear });
    await poller.tick();
    fail = false;
    visible = true;
    await poller.tick();
    expect(sinces).toEqual([null, null]);
    expect(t.queue.map((x) => x.ms)).toEqual([POLL_MS.hidden, POLL_MS.visible]);
    expect(POLL_MS).toEqual({ visible: 2000, hidden: 30000 });
  });
  test("stop() stops", async () => {
    const t = fakeTimers();
    const poller = createNudgePoller({ api: { nudges: async () => ({ nudges: [], now: "T" }) }, onNudges: () => {}, visible: () => true, setTimer: t.set, clearTimer: t.clear });
    poller.stop();
    await poller.tick();
    expect(t.queue).toHaveLength(0);
  });
});

describe("S19 opens only when the server offers it; nothing is sent on its own", () => {
  test("a check-in's reply carries offerHardDayNudge through the store to S5", async () => {
    const calls: string[] = [];
    const api = {
      me: async () => ({ user: { id: 1 }, has_pet: true, pet: { name: "BOBO", hp: 80 }, growth: { points: 0 }, quests: [] }),
      mood: async (b: any) => { calls.push(`mood:${b.mood}:${b.intensity}`); return { offerHardDayNudge: b.intensity >= 4 }; },
    };
    const store = createStore({ api, storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} }, online: () => true });
    await store.load({ userId: 1 });
    expect(await store.checkIn({ mood: "sad", intensity: 5 })).toMatchObject({ ok: true, offerHardDayNudge: true });
    expect(await store.checkIn({ mood: "sad", intensity: 2 })).toMatchObject({ ok: true, offerHardDayNudge: false });
    expect(calls).toEqual(["mood:sad:5", "mood:sad:2"]); // no nudge call anywhere
  });
});

import { readFileSync as readFc } from "node:fs";
import { join as joinFc } from "node:path";
import { findRoute as findFc } from "../public/js/routes.js";
describe("friend chat (4 Dec 2026)", () => {
  test("/friends/:username/chat is a route; the friend card's Chat opens it (no more talk nudge from the card)", () => {
    expect(findFc("/friends/jason/chat")?.route.view).toBe("friendChat");
    expect(findFc("/friends/jason")?.route.view).toBe("garden");
    const card = readFc(joinFc(import.meta.dir, "../public/js/views/care_circle.js"), "utf8");
    expect(card).toContain("/chat`");
    expect(card).not.toContain('api.sendNudge(f.username, "talk")');
  });
});
