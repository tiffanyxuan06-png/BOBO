// Debug pass (docs/UIUX_RECHECK_LOG.md "Debug pass"): one small test for each front-end fix.
import { afterEach, describe, expect, test } from "bun:test";
import { createStore } from "../public/js/store.js";
import { normalizeMe } from "../public/js/home_rules.js";
import { renderHome } from "../public/js/views/home.js";
import { renderProfile } from "../public/js/views/profile.js";
import { renderMood } from "../public/js/views/mood.js";
import { renderRestMode } from "../public/js/views/rest_mode.js";
import { mountDemoPanel } from "../public/js/views/demo_panel.js";
import { FakeElement } from "./fake_dom";
import { renderSetMemory, renderSetQuiet, renderSetSound } from "../public/js/views/settings.js";
import { renderChat, resetChat } from "../public/js/views/chat.js";
import { renderCareCircle, renderNudgeInbox } from "../public/js/views/care_circle.js";
import { renderFaint } from "../public/js/views/faint.js";
import { renderReminder } from "../public/js/views/reminder.js";
import { renderColours } from "../public/js/views/colours.js";
import { renderMemories } from "../public/js/views/memories.js";
import { renderDeath, renderMemorial } from "../public/js/views/memorial.js";
import { renderStork } from "../public/js/views/stork.js";
import { mountWatch } from "../public/js/views/watch.js";
import { renderTutorial } from "../public/js/views/tutorial.js";
import { openCrisisCard } from "../public/js/views/crisis.js";
import { renderFriendChat } from "../public/js/views/friend_chat.js";
import { bobosDay } from "../public/js/reminder_rules.js";
import { installDom, settle } from "./fake_dom";

const ME = {
  user: { id: 7, username: "tester" }, has_pet: true, is_demo: false,
  settings: { timezone: "Asia/Kuala_Lumpur", quiet_start: "21:00", quiet_end: "06:30", memory_mode: "off", music_on: false, reminders: { water: false } },
  pet: { name: "Mochi", colour: "blue", hp: 64, revives_left: 2, status: "alive", items: [] },
  growth: { points: 200, colours: ["red", "blue"] },
  stress: { level: "none", value: null }, quests: [], nudges: [{ id: 1, type: "talk", from: "kai" }],
};

/** A view context whose store starts empty, as after opening the address directly. */
function context(api: Record<string, any> = {}, me: any = ME): any {
  const full: any = { me: async () => me, chatWarmup: async () => {}, ...api };
  const went: string[] = [];
  const store = createStore({ api: full, storage: null as any, online: () => true });
  return {
    api: full, store, went, state: { user: { id: 7, username: "tester" }, has_pet: true, is_demo: false },
    navigate: (to: string) => went.push(to), onLeave() {}, toast() {}, signOutBlock: () => [], signedOut() {},
  };
}
let undo = () => {};
afterEach(() => undo());
const at = (path: string) => { undo = installDom(path); };

describe("screens that need the account: loading, then error + Retry, then content", () => {
  const screens: [string, (ctx: any) => any, string][] = [
    ["/home/reminder", renderReminder, ".empty"],
    ["/body/faint", renderFaint, ".status"],
    ["/death", renderDeath, ".btn"],
    ["/me/rest-mode", renderRestMode, "form"],
    ["/me/care-circle/nudge", renderNudgeInbox, ".friend-card"],
  ];
  for (const [path, render, ready] of screens) {
    test(path, async () => {
      at(path);
      let down = true;
      const root: any = render(context({ me: async () => { if (down) throw Object.assign(new Error("down"), { status: 500 }); return ME; } }));
      expect(root.querySelector("[role=status]")).not.toBeNull();
      await settle();
      expect(root.querySelector("[role=alert]")).not.toBeNull();
      down = false;
      await root.querySelector("[role=alert]").querySelector("button").fire("click");
      await settle();
      expect(root.textContent).not.toContain("Retry");
      expect(root.querySelector(ready)).not.toBeNull();
    });
  }
});

describe("screens opened directly (empty store) show the account's own data", () => {
  test("B1: Settings pages show the saved settings, never the built-in defaults", async () => {
    at("/settings/sound");
    const sound: any = renderSetSound(context());
    expect(sound.querySelector("[name=music_on]")).toBeNull(); // nothing to tick until the settings are here
    await settle();
    expect(sound.querySelector("[name=music_on]").checked).toBe(false);
    at("/settings/memory");
    const memory: any = renderSetMemory(context());
    await settle();
    expect(memory.querySelector("[value=off]").checked).toBe(true);
    at("/settings/quiet");
    const quiet: any = renderSetQuiet(context());
    await settle();
    expect(quiet.querySelector("#quiet-from").value).toBe("21:00");
  });

  test("B1: a Settings page offers Try again when the settings can't be loaded", async () => {
    at("/settings/sound");
    const root: any = renderSetSound(context({ me: async () => { throw Object.assign(new Error("down"), { status: 500 }); } }));
    await settle();
    expect(root.querySelector("[role=alert]")).not.toBeNull();
    expect(root.querySelector("[name=music_on]")).toBeNull();
  });

  test("B6: Chat's header shows the pet's own name and colour", async () => {
    at("/chat");
    resetChat();
    const root: any = renderChat(context());
    await settle();
    expect(root.querySelector(".chat-name").textContent).toBe("Mochi");
    expect(root.querySelector(".pet").getAttribute("data-colour")).toBe("blue");
    expect(root.querySelector(".pet-img").getAttribute("alt")).toStartWith("Mochi ");
    expect(root.querySelector(".typing").textContent).toContain("Mochi is typing");
  });

  test("B7: Care Circle shows the waiting letter", async () => {
    at("/me/care-circle");
    const root: any = renderCareCircle(context({ friends: async () => ({ friends: [], incoming: [], outgoing: [], max: 8 }) }));
    await settle();
    expect(root.querySelector(".cc-letter")?.textContent).toContain("kai would like to talk");
  });

  test("B10: your own Memorial offers a new BOBO, and dates use the account's time zone", async () => {
    at("/memorial");
    const tomb = { id: 1, name: "Kopi", born_at: "2026-10-24T17:00:00Z", died_at: "2026-11-20T17:00:00Z", cause: null, flowers: 0 };
    // Honolulu: a zone no test machine is likely to run in, so the browser's own zone can't pass by luck.
    const me = { ...ME, pet: null, last_pet: { name: "Kopi", status: "dead" }, settings: { ...ME.settings, timezone: "Pacific/Honolulu" } };
    let meDone = false;
    const slowMe = async () => { await new Promise((r) => setTimeout(r, 2)); meDone = true; return me; };
    const garden = { owner: true, username: "mochi_fan", featured: { ...tomb, died_at: "2026-11-21T05:00:00Z", days_lived: 27 }, memorials: [{ ...tomb, died_at: "2026-11-21T05:00:00Z", days_lived: 27 }], flowers: [], left_today: 8 };
    const root: any = renderMemorial(context({ me: slowMe, memorialGarden: async () => garden }));
    await settle();
    await settle();
    expect(meDone).toBe(true);
    expect(root.textContent).toContain("Welcome a new BOBO");
    expect(root.textContent).toContain("24 Oct – 20 Nov 2026"); // 05:00 UTC is still the day before in Honolulu
    expect((normalizeMe(me as any).settings as any).timezone).toBe("Pacific/Honolulu");
  });

  test("What BOBO needed: the owner sees a gentle line from the cause; a friend's garden never does (yj, 5 Dec 2026)", async () => {
    for (const owner of [true, false]) {
      at("/memorial");
      const tomb = { id: 1, name: "Kopi", colour: "brown", born_at: "2026-03-12T04:00:00Z", died_at: "2026-04-30T04:00:00Z", cause: owner ? "hunger" : undefined, flowers: 0, days_lived: 49, days_resting: 3 };
      const garden: any = { owner, featured: tomb, memorials: [tomb], flowers: [], left_by_friends: 0, sent_today: 0, left_today: 8 };
      const root: any = renderMemorial(context({ memorialGarden: async () => garden }));
      await settle();
      await settle();
      const note = root.querySelector(".mg-needed");
      if (!owner) { expect(note).toBeNull(); continue; }
      expect(note.querySelector("summary").textContent).toBe("What Kopi neededOnly you see this");
      expect(note.querySelector("summary .mg-caret .px-icon")).not.toBeNull();
      expect(note.textContent).toContain("Kopi missed meals with you most that week.");
      expect(note.textContent).toContain("Your new BOBO will nudge you about meals.");
      expect(root.textContent).toContain("Friends never see the cause.");
    }
  });

  test("S22 Memorial board: scene, owner chooser, Left by friends, limit and no cause", async () => {
    at("/memorial");
    const tomb = (id: number, name: string) => ({ id, name, colour: "brown", born_at: "2026-03-12T04:00:00Z", died_at: "2026-04-30T04:00:00Z", cause: "neglect", best_memory: null, items: [], revives_used: 0, flowers: 14, days_lived: 49 });
    const garden: any = {
      owner: true, featured: tomb(1, "Kopi"), memorials: [tomb(1, "Kopi"), tomb(2, "Mochi")],
      flowers: [{ id: 1, slot: 0, sent_on: "2026-12-04", mine: true }, { id: 2, slot: 9, sent_on: "2026-12-04", mine: false }],
      left_by_friends: 10, sent_today: 2, left_today: 6, limit: 8,
    };
    let featured: number | null = null;
    const root: any = renderMemorial(context({ memorialGarden: async () => garden, setFeatured: async (id: number) => { featured = id; return { ok: true }; } }));
    await settle();
    await settle();
    const scene = root.querySelector(".mg-scene");
    expect(scene.getAttribute("role")).toBe("img");
    expect(scene.querySelectorAll(".mg-flower").length).toBe(2);
    expect(root.textContent).toContain("In memory of Kopi");
    expect(root.textContent).toContain("Send a flower to Kopi");
    expect(root.textContent).toContain("+2 from you today");
    expect(root.querySelector(".mg-chooser legend").textContent).toBe("Who rests on the stone");
    expect(root.querySelectorAll(".mg-radio").length).toBe(2);
    expect(root.querySelector(".mg-left-row").getAttribute("aria-label")).toBe("10 flowers left by friends");
    expect(root.querySelector(".mg-more").textContent).toBe("+3");
    expect(root.textContent).not.toContain("neglect"); // the cause is never shown (C45)
    expect(root.querySelector(".mg-needed")).toBeNull(); // a cause with no gentle line shows nothing
    await root.querySelectorAll(".mg-radio")[1].fire("change");
    await settle();
    expect(featured).toBe(2);

    garden.left_today = 0;
    const full: any = renderMemorial(context({ memorialGarden: async () => garden }));
    await settle();
    await settle();
    const send = full.querySelector(".mg-send");
    expect(send.textContent).toContain("8 flowers today. Come back tomorrow");
    expect(send.disabled).toBe(true);
  });
});


test("Home bell is pixel art in three gold layers (edge, gold, shine), not an emoji", async () => {
  at("/home");
  const bar: any = new FakeElement("header");
  bar.setAttribute("class", "topbar");
  const help: any = new FakeElement("button");
  help.setAttribute("class", "help-btn");
  help.before = (n: any) => bar.append(n); // the fake DOM has no before(); order does not matter here
  bar.append(help);
  (globalThis.document as any).body.append(bar);
  renderHome(context({ me: async () => ME }));
  await settle();
  const bell = bar.querySelectorAll("a").find((a: any) => a.getAttribute("data-key") === "bell");
  const svg = bell.querySelector(".px-bell");
  expect(svg.getAttribute("aria-hidden")).toBe("true");
  expect(svg.querySelectorAll("path").map((p: any) => p.getAttribute("class"))).toEqual(["px-bell-edge", "px-bell-gold", "px-bell-shine"]);
  expect(bell.textContent).not.toContain("\u{1F514}");
  expect(bell.getAttribute("aria-label")).toBeTruthy();
  bar.remove();
});

test("after a death, Home shows the calm rests card with Visit Memorial and Welcome a new BOBO (yj, 4 Dec 2026)", async () => {
  at("/home");
  const me: any = { ...ME, pet: null, last_pet: { name: "Kopi", status: "dead", memorial_id: 3 } };
  const root: any = renderHome(context({ me: async () => me }));
  await settle();
  expect(root.querySelector(".rests-card h2").textContent).toBe("Kopi rests in your Memorial.");
  expect(root.querySelectorAll(".rests-card a").map((a: any) => a.getAttribute("href"))).toEqual(["/memorial", "/stork?new=1"]);
});

test("after a death, Home keeps its header (avatar, greeting, bell) and BOBO sleeps (yj, 5 Dec 2026)", async () => {
  at("/home");
  const bar: any = new FakeElement("header");
  bar.setAttribute("class", "topbar");
  const help: any = new FakeElement("button");
  help.setAttribute("class", "help-btn");
  help.before = (n: any) => bar.append(n);
  bar.append(help);
  (globalThis.document as any).body.append(bar);
  const me: any = { ...ME, pet: null, last_pet: { name: "Kopi", status: "dead", memorial_id: 3 } };
  const root: any = renderHome(context({ me: async () => me }));
  await settle();
  expect(bar.querySelector(".home-tools").hidden).toBe(false);
  expect(bar.querySelectorAll("a").some((x: any) => x.getAttribute("data-key") === "bell")).toBe(true);
  expect(root.querySelector(".rests-card img").getAttribute("src")).toContain("24_");
  bar.remove();
});

test("after a death the watch reminds the person to welcome a new BOBO on the phone, with no buttons", async () => {
  at("/home");
  const dead: any = { ...ME, pet: null, last_pet: { name: "Kopi", status: "dead", memorial_id: 3 } };
  const ctx = context({ me: async () => dead });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  expect(box.querySelector(".watch-rests").textContent).toContain("Kopi rests in your Memorial.");
  expect(box.querySelector(".watch-rests").textContent).toContain("Welcome a new BOBO on your phone");
  expect(box.querySelectorAll("button").length).toBe(0);
  stop();
});
test("Watch Stress (team picture, 4 Dec): busy shows the level, HRV, the score, a tip and Breathe with BOBO", async () => {
  at("/home");
  const ctx = context({ watch: async () => ({ stress: { level: "busy", hrv: 24, value: 70 }, level: 2, today: { steps: 4210 } }) });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  // Canvas Watch frame: the black body with a crown around the screen.
  expect(box.querySelector(".watch-device .watch-crown")).not.toBeNull();
  expect(box.querySelector(".watch-device #watch-page")).not.toBeNull();
  await box.querySelector("#watch-tab-stress").fire("click");
  await settle();
  expect(box.querySelector(".w-level").className).toContain("lv-busy");
  expect(box.querySelector(".w-split").textContent).toContain("24");
  expect(box.querySelector(".w-split").textContent).toContain("70");
  expect(box.querySelector(".w-tip").textContent).toContain("slow breath");
  const breathe = box.querySelectorAll("#watch-page button").find((b: any) => b.textContent === "Breathe with BOBO");
  await breathe.fire("click");
  await settle();
  expect(box.querySelector(".watch-breathe")).not.toBeNull();
  await box.querySelector(".w-back").fire("click"); // the back arrow goes to Home
  await settle();
  expect(box.querySelector("#watch-tab-face").getAttribute("aria-selected")).toBe("true");
  stop();
});
test("Watch Home: time, BOBO in the meadow, stress and steps, sleep and the HP card (no heart rate)", async () => {
  at("/home");
  const ctx = context({ watch: async () => ({ stress: { level: "calm", value: 30 }, today: { steps: 3000, sleep_minutes: 462, workout_minutes: 15 } }) });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  expect(box.querySelector("#watch-tab-face").getAttribute("aria-selected")).toBe("true");
  expect(box.querySelector(".w-home-clock")).not.toBeNull();
  expect(box.querySelector(".w-meadow")).not.toBeNull();
  const pills = box.querySelectorAll(".w-pill");
  expect(pills.length).toBe(3);
  expect(pills[0].getAttribute("aria-label")).toBe("Stress Calm, 30 of 100");
  expect(pills[1].textContent).toContain("3,000");
  expect(pills[2].textContent).toContain("7h 42m");
  expect(box.querySelector(".w-hp-bar").getAttribute("style")).toContain("--hp:");
  expect(box.querySelector("#watch-page").textContent).not.toContain("bpm");
  stop();
});
test("Watch Health: four tiles and the HRV week line with 'Within your usual range'", async () => {
  at("/home");
  const hrv_week = [50, 48, 52, null, 50, 49, 51].map((hrv, i) => ({ date: `2026-11-2${i + 1}`, hrv }));
  const ctx = context({ watch: async () => ({ stress: { level: "steady", value: 48, hrv: 50, measured_at: "2026-11-30T01:30:00Z", hrv_week }, today: { steps: 4320, sleep_minutes: 462, workout_minutes: 12 } }) });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  await box.querySelector("#watch-tab-health").fire("click");
  await settle();
  expect(box.querySelectorAll(".w-stat").length).toBe(4);
  expect(box.querySelectorAll(".w-chart-dot").length).toBe(6); // one per day with a reading
  expect(box.querySelector(".w-bubble").textContent).toBe("Within your usual range.");
  stop();
});
test("Watch Activity: Quick Log saves the same log as the phone; water drops follow the reminder times", async () => {
  at("/home");
  const logs: any[] = [];
  const ctx = context({
    watch: async () => ({ stress: { level: "none" }, today: { steps: 5000, kcal_est: 200 }, logs_today: { water: { count: 2, goal: 4 } } }),
    detected: async () => ({ detected: [] }),
    log: async (b: any) => { logs.push(b); return { log: { id: 9, hp_given: 5 } }; },
  });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  await box.querySelector("#watch-tab-activity").fire("click");
  await settle();
  expect(box.querySelectorAll(".w-drop-on").length).toBe(2);
  expect(box.querySelectorAll(".w-drop").length).toBe(2);
  expect(box.querySelector(".w-foot").textContent).toContain("≈ 200 kcal");
  await box.querySelector("#watch-log-water").fire("click");
  await settle();
  expect(logs[0]).toMatchObject({ type: "water" });
  expect(box.querySelector("#watch-log-water").className).toContain("on");
  stop();
});
test("Watch Reminders lists today's one-time reminders set on the phone (Later today)", async () => {
  at("/home");
  const ctx = context({ watch: async () => ({ stress: { level: "none" }, now: "2026-11-30T04:45:00Z",
    reminders_today: [{ id: 4, label: "Call mum", time: "17:30", remind_at: "2026-11-30T09:30:00Z", due: false }] }) });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  await box.querySelector("#watch-tab-remind").fire("click");
  await settle();
  const today = box.querySelector(".w-later");
  expect(today.textContent).toContain("Later today");
  expect(today.textContent).toContain("17:30");
  expect(today.textContent).toContain("Call mum");
  // BOBO stays above the list; only the list scrolls.
  const rest = box.querySelector(".w-rest");
  expect(rest.className).toContain("w-rest-list");
  expect(rest.querySelector(".w-bobo")).toBeTruthy();
  expect(today.querySelector(".w-later-list").getAttribute("tabindex")).toBe("0");
  stop();
});
test("Watch Reminders with nothing waiting and nothing later: BOBO rests in the middle", async () => {
  at("/home");
  const ctx = context({ watch: async () => ({ stress: { level: "none" }, now: "2026-11-30T04:45:00Z", reminders_today: [] }) });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  await box.querySelector("#watch-tab-remind").fire("click");
  await settle();
  const rest = box.querySelector(".w-rest");
  expect(rest.className).not.toContain("w-rest-list");
  expect(rest.querySelector(".w-bobo")).toBeTruthy();
  expect(box.querySelector(".w-later")).toBeFalsy();
  stop();
});
test("Watch: when a one-time reminder's time comes it pops up on any screen with a short buzz, once", async () => {
  at("/home");
  let due = false;
  const replies: any[] = [];
  const buzz: any[] = [];
  Object.defineProperty(globalThis.navigator, "vibrate", { value: (p: any) => { buzz.push(p); return true; }, configurable: true });
  const ctx = context({
    watch: async () => ({ stress: { level: "none" }, now: "2026-11-30T09:30:05Z", reminders_today: [{ id: 4, label: "Call mum", time: "17:30", remind_at: "2026-11-30T09:30:00Z", due }] }),
    respondCustom: async (id: number, reply: string) => { replies.push([id, reply]); due = false; return { reminder: { id, reply } }; },
  });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  await box.querySelector("#watch-tab-health").fire("click"); // the person is on another screen
  await settle();
  expect(box.querySelector(".w-alert")).toBeNull();
  due = true;
  (globalThis as any).document.dispatchEvent({ type: "bobo:sync" }); // the time came (or the phone changed something)
  await settle();
  const alert = box.querySelector(".w-alert");
  expect(alert.textContent).toContain("Call mum");
  expect(alert.textContent).toContain("17:30");
  expect(buzz.length).toBe(1);
  expect(box.querySelector("#watch-tab-health").getAttribute("aria-selected")).toBe("true"); // it didn't move you
  await alert.querySelectorAll("button").find((b: any) => b.textContent === "Done").fire("click");
  await settle();
  expect(replies).toEqual([[4, "done"]]);
  expect(box.querySelector(".w-alert")).toBeNull();
  (globalThis as any).document.dispatchEvent({ type: "bobo:sync" });
  await settle();
  expect(buzz.length).toBe(1); // once per reminder
  stop();
  delete (globalThis.navigator as any).vibrate;
});
test("Watch: a redraw keeps where you scrolled on the same screen; a new screen starts at the top", async () => {
  at("/home");
  const ctx = context({ watch: async () => ({ stress: { level: "none" }, today: { steps: 5000 } }), detected: async () => ({ detected: [] }) });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  await box.querySelector("#watch-tab-activity").fire("click");
  await settle();
  box.querySelector("#watch-page").scrollTop = 80;
  await box.querySelector("#watch-log-water").fire("click"); // any redraw (a log, a sync, the timer)
  await settle();
  expect(box.querySelector("#watch-page").scrollTop).toBe(80);
  await box.querySelector("#watch-tab-checkin").fire("click");
  await settle();
  expect(box.querySelector("#watch-page").scrollTop).toBe(0);
  stop();
});
test("Watch Check-in: one tap on a BOBO face saves the same check-in as the phone", async () => {
  at("/home");
  const sent: any[] = [];
  const ctx = context({ watch: async () => ({ stress: { level: "none" } }), mood: async (b: any) => { sent.push(b); return { mood: { id: 1, ...b } }; } });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  await box.querySelector("#watch-tab-checkin").fire("click");
  await settle();
  // Same colour code as the phone's mood row (5 Dec).
  expect(box.querySelector("#watch-mood-calm .blob").className).toContain("blob-calm");
  expect(box.querySelector("#watch-mood-angry .blob").className).toContain("blob-angry");
  await box.querySelector("#watch-mood-calm").fire("click");
  await settle();
  expect(sent[0]).toMatchObject({ mood: "calm", intensity: 3 });
  expect(box.querySelector("#watch-page").textContent).toContain("on your phone too");
  stop();
});
test("Watch 5: a fainted BOBO shows Use a revive star, which calls POST /api/pet/revive", async () => {
  at("/home");
  let revived = 0;
  const fainted = { ...ME, pet: { ...ME.pet, hp: 0, status: "fainted" } };
  const ctx = context({ watch: async () => ({ stress: { level: "none" }, level: 1 }), revive: async () => { revived++; return { ok: true }; } }, fainted);
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  const use = box.querySelectorAll("#watch-page button").find((b: any) => b.textContent.includes("Use a revive star"));
  expect(use.disabled).toBe(false);
  await use.fire("click");
  await settle();
  expect(revived).toBe(1);
  stop();
});
test("B15: on Home, Not yet keeps its follow-up question while the store updates, and Close ends it", async () => {
  at("/home");
  const due = { type: "meal", text: "🍙 Have you eaten yet?", slot: "12:30" };
  const followUp = { question: "Busy or not hungry?", options: [{ label: "Busy", text: "Even a small snack counts." }] };
  let me: any = { ...ME, nudges: [], reminders_due: [due] };
  const ctx = context({ me: async () => me, respondReminder: async () => { me = { ...me, reminders_due: [] }; return { ok: true, follow_up: followUp }; } });
  const root: any = renderHome(ctx);
  await settle();
  const notYet = root.querySelectorAll(".reminder-card button").find((b: any) => b.textContent === "Not yet");
  await notYet.fire("click");
  await settle();
  expect(root.querySelector(".dlg").textContent).toContain("Busy or not hungry?");
  await root.querySelector(".reminder-card button").fire("click"); // "Busy"
  expect(root.querySelector(".dlg").textContent).toContain("Even a small snack counts.");
  await root.querySelectorAll(".reminder-card a").at(-1).fire("click"); // Close
  expect(ctx.went).toEqual(["/home"]);
});

test("B9: Colours never prints the word null", async () => {
  at("/me/colours");
  const root: any = renderColours(context());
  await settle();
  expect(root.textContent).toContain("Red");
  expect(root.textContent).not.toContain("null");
});

describe("B8: the recap card shows once the week has data (App Flow Journey 7; UI · C40)", () => {
  for (const enough of [true, false]) {
    test(enough ? "enough data: shown" : "not enough yet: not shown", async () => {
      at("/memories");
      const n = enough ? 2 : 0;
      const slides = [
        { kind: "week", start: "2026-11-27", end: "2026-12-03" },
        { kind: "mood", word: null, strip: [], days_checked: n },
        { kind: "memories", count: 0, titles: [] },
        { kind: "proud", checkins: n, water: 0, good_nights: 0 },
      ];
      const root: any = renderMemories(context({ memories: async () => ({ memories: [] }), recap: async () => ({ slides }) }));
      await settle();
      expect(root.querySelector(".week-box").hidden).toBe(!enough);
      if (!enough) return;
      // 0 memories: calm BOBO, no "New" pill, the line still says 0 memories; Life Replay sits under it (yj, 5 Dec 2026)
      const card = root.querySelector(".replay-banner");
      expect(card.querySelector(".pill")).toBeNull();
      expect(card.textContent).not.toContain("null"); // yj saw "null" above the title (5 Dec 2026)
      expect(card.textContent).toContain("0 memories");
      expect(card.querySelector("img").getAttribute("src")).toContain("09_");
      expect(root.querySelector('.week-actions a[href="/memories/replay"]')).not.toBeNull();
    });
  }
});

test("B4: after welcoming a new BOBO the store knows it before Home opens", async () => {
  at("/stork?new=1");
  let me: any = { ...ME, pet: null, last_pet: { name: "Kopi", status: "dead" } };
  const ctx = context({ me: async () => me, newPet: async () => { me = { ...ME, pet: { ...ME.pet, name: "Nori" } }; } });
  await ctx.store.load({ userId: 7 });
  const root: any = renderStork(ctx);
  await root.querySelector("button").fire("click"); // Skip to the name form
  await root.querySelector("form").fire("submit");
  await settle();
  expect(ctx.went).toEqual(["/home"]);
  expect(ctx.store.state.model.pet?.name).toBe("Nori");
});


test("S2 stork opening: reduced motion shows the still last frame with both story lines; Skip comes first", async () => {
  at("/stork");
  const ctx = context();
  const root: any = renderStork(ctx);
  expect(root.querySelector("button").textContent).toBe("Skip");
  await settle();
  expect(root.querySelector(".stork-end").hidden).toBe(false);
  expect(root.querySelector(".stork-story").hidden).toBe(false);
  expect(root.querySelector(".stork-bird").hidden).toBe(true);
  expect(root.querySelector(".stork-box").src).toBe("/img/stork/box_open.png");
  // Canvas Intro board: "Meet Your BOBO" card, "Name your BOBO" + "or tap anywhere", and a Sound chip.
  expect(root.querySelector(".stork-end-card h2").textContent).toBe("Meet Your BOBO");
  expect(root.querySelector(".stork-end .btn.primary").textContent).toBe("Name your BOBO");
  const sound = root.querySelector(".stork-sound");
  expect(sound.getAttribute("aria-pressed")).toBe("true");
  await sound.fire("click");
  expect(sound.getAttribute("aria-pressed")).toBe("false");
  expect(sound.textContent).toBe("Sound: off");
  expect(root.querySelector(".stork-skip").hidden).toBe(true); // the end frame has its own button (UX review, 5 Dec)
});
test("S25 replay from Settings: a signed-in user sees the stork opening first, then Continue starts step 1", async () => {
  at("/tutorial");
  const ctx = context();
  const root: any = renderTutorial(ctx);
  expect(root.querySelector(".stork-stage")).toBeTruthy();
  expect(root.querySelector("#tutorial-title")).toBeFalsy();
  await settle();
  const cont = root.querySelector(".stork-end button");
  expect(cont.textContent).toBe("Continue");
  await cont.fire("click");
  expect(root.querySelector(".stork-stage")).toBeFalsy();
  expect(root.querySelector("#tutorial-title").textContent).toBe("Hi~ I'm BOBO!");
});

test("S25 before sign-up has no stork (it plays on S2 after sign-up instead)", () => {
  at("/tutorial");
  const ctx = context();
  ctx.state.user = null;
  const root: any = renderTutorial(ctx);
  expect(root.querySelector(".stork-stage")).toBeFalsy();
  expect(root.querySelector("#tutorial-title").textContent).toBe("Hi~ I'm BOBO!");
});

describe("Phase 3: values come from the account", () => {
  test("the check-in faces carry the pet's own name", async () => {
    at("/home/mood");
    const ctx = context();
    await ctx.store.load({ userId: 7 });
    const root: any = renderMood(ctx);
    for (const img of root.querySelectorAll(".pet-img")) expect(img.getAttribute("alt")).toStartWith("Mochi ");
  });

  test("Rest mode's end time uses the account's time zone", async () => {
    at("/me/rest-mode");
    const me = { ...ME, settings: { ...ME.settings, timezone: "Pacific/Honolulu" }, rest: { active_until: "2026-12-05T05:00:00Z", used_this_month: true } };
    const root: any = renderRestMode(context({}, me));
    await settle();
    expect(root.textContent).toContain("Friday 4 Dec"); // 05:00 UTC on the 5th is the evening of the 4th in Honolulu
  });

  test("Demo Controls shows no stress score until there is a reading", async () => {
    at("/home");
    const panel: any = new FakeElement("aside");
    const ctx = context();
    mountDemoPanel(panel, ctx);
    expect(panel.querySelector("output").textContent).toBe("No data");
    ctx.store.applyMe({ ...ME, stress: { level: "busy", value: 61 } });
    expect(panel.querySelector("output").textContent).toBe("61 · Busy");
  });
});

describe("B2: Need help when signed out makes no server call", () => {
  for (const signedOut of [true, false]) {
    test(signedOut ? "signed out: no call" : "otherwise: the shield is asked for", async () => {
      at("/welcome");
      const real = globalThis.fetch;
      const urls: string[] = [];
      globalThis.fetch = (async (u: string) => { urls.push(u); return new Response("{}"); }) as any;
      try {
        openCrisisCard(null, { signedOut });
        const dialog: any = document.body.querySelector("dialog");
        expect(dialog.textContent).toContain("Are you safe right now?"); // the card itself always opens
        await dialog.querySelectorAll("button").at(-1).fire("click"); // I'm okay to continue
        await settle();
        expect(urls).toEqual(signedOut ? [] : ["/api/safety/start", "/api/safety/resume"]);
      } finally {
        globalThis.fetch = real;
      }
    });
  }
});

describe("flowers sync between the phone garden and the watch at once (no refresh)", () => {
  const tomb = { id: 1, name: "Kopi", colour: "brown", born_at: "2026-03-12T04:00:00Z", died_at: "2026-04-30T04:00:00Z", cause: null, best_memory: null, items: [], revives_used: 0, flowers: 1, days_lived: 49 };
  const gardenWith = (slots: number[]) => ({ owner: true, featured: { ...tomb, flowers: slots.length }, memorials: [{ ...tomb, flowers: slots.length }], flowers: slots.map((slot, i) => ({ id: i + 1, slot, mine: true })), left_by_friends: 0, sent_today: slots.length, left_today: 8 - slots.length, limit: 8 });

  test("a flower sent on the watch grows in the open phone garden straight away", async () => {
    at("/memorial");
    let server = gardenWith([0]);
    const root: any = renderMemorial(context({ memorialGarden: async () => server }));
    await settle();
    await settle();
    expect(root.querySelectorAll(".mg-flower").length).toBe(1);
    server = gardenWith([0, 1]); // the watch sent one
    document.dispatchEvent(new CustomEvent("bobo:flowers", { detail: { from: "watch" } }));
    await settle();
    const flowers = root.querySelectorAll(".mg-flower");
    expect(flowers.length).toBe(2);
    expect(flowers.filter((f: any) => f.className.includes("grow")).length).toBe(1); // only the new one grows
  });

  test("a flower sent on the phone tells the rest of the app (the watch no longer has a garden screen, 4 Dec E2)", async () => {
    at("/memorial");
    let server = gardenWith([0]);
    const heard: any[] = [];
    document.addEventListener("bobo:flowers", (e: any) => heard.push(e.detail));
    const ctx = context({
      memorialGarden: async () => server,
      sendFlowers: async () => { server = gardenWith([0, 1]); return { slot: 1, flowers: 2, left_today: 6 }; },
      watch: async () => ({ stress: { level: "none" } }),
    });
    const root: any = renderMemorial(ctx);
    await settle();
    await settle();
    await root.querySelector(".mg-send").fire("click");
    await settle();
    expect(heard).toContainEqual({ from: "phone" });
  });
});

// QA 5 Dec 2026: a quick double tap must not save twice, even when the screen redraws mid-request.
describe("QA 5 Dec: double taps and empty states", () => {
  test("Care Circle: a double tap on Send a hug sends one hug", async () => {
    at("/friends");
    const sent: string[] = [];
    let finish: () => void = () => {};
    const friends = async () => ({ friends: [{ username: "aina", pet_name: "Kopi", colour: null, pet_status: "alive", vibe: "sun", last_check_in: null, unread: 0 }], incoming: [], outgoing: [], max: 8 });
    const root: any = renderCareCircle(context({ friends, sendNudge: (u: string) => { sent.push(u); return new Promise<void>((r) => { finish = r; }); } }));
    await settle();
    const first = root.querySelector(".hug-btn").fire("click");
    await settle();
    const second = root.querySelector(".hug-btn").fire("click"); // the list may have redrawn: a fresh button
    finish();
    await Promise.all([first, second]);
    await settle();
    expect(sent).toEqual(["aina"]);
  });

  test("Watch Check-in: a double tap on a face saves one check-in", async () => {
    at("/home");
    const sent: any[] = [];
    let finish: (v: any) => void = () => {};
    const ctx = context({ watch: async () => ({ stress: { level: "none" } }), mood: (b: any) => { sent.push(b); return new Promise((r) => { finish = r; }); } });
    await ctx.store.load({ userId: 7 });
    const box: any = new FakeElement("aside");
    const stop = mountWatch(box, ctx);
    await settle();
    await box.querySelector("#watch-tab-checkin").fire("click");
    await settle();
    const first = box.querySelector("#watch-mood-calm").fire("click");
    await settle();
    const second = box.querySelector("#watch-mood-calm")?.fire("click");
    finish({ mood: { id: 1, mood: "calm", intensity: 3 } });
    await Promise.all([first, second]);
    await settle();
    expect(sent.length).toBe(1);
    stop();
  });

  test("Friend chat: a chat with no messages shows the empty line", async () => {
    at("/friends/aina/chat");
    const root: any = renderFriendChat(context({ friendMessages: async () => ({ friend: "aina", messages: [] }) }), { username: "aina" });
    await settle();
    expect(root.querySelector(".chat-log .empty")?.textContent).toContain("aina");
  });
});

test("Watch (QA 5 Dec): a reminder already overdue when the watch opens doesn't pop up again after a reload", async () => {
  at("/home");
  const buzz: any[] = [];
  Object.defineProperty(globalThis.navigator, "vibrate", { value: (p: any) => { buzz.push(p); return true; }, configurable: true });
  const ctx = context({
    watch: async () => ({ stress: { level: "none" }, now: "2026-11-30T09:40:00Z", reminders_today: [{ id: 41, label: "Old one", time: "17:30", remind_at: "2026-11-30T09:30:00Z", due: true }] }),
  });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  expect(box.querySelector(".w-alert")).toBeNull();
  expect(buzz.length).toBe(0);
  stop();
  delete (globalThis.navigator as any).vibrate;
});

test("Watch (QA 5 Dec): a reminder with its own picture drops the emoji from the server's words", async () => {
  at("/home");
  const ctx = context({ watch: async () => ({ stress: { level: "none" } }) }, { ...ME, nudges: [], reminders_due: [{ type: "water", text: "💧 How about a glass of water?", slot: "10:00" }] });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  await box.querySelector("#watch-tab-remind").fire("click");
  await settle();
  const words = box.querySelector(".w-remind .w-h").textContent;
  expect(words).toBe("How about a glass of water?");
  stop();
});

test("Watch (QA 5 Dec): while the watch isn't shown (phone width) it doesn't fetch /api/watch", async () => {
  at("/home");
  let calls = 0;
  const ctx = context({ watch: async () => { calls++; return { stress: { level: "none" } }; } });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  box.getClientRects = () => []; // display: none, as on a phone
  const stop = mountWatch(box, ctx);
  await settle();
  (globalThis as any).document.dispatchEvent({ type: "bobo:sync" });
  await settle();
  expect(calls).toBe(0);
  stop();
});

test("Home (QA 5 Dec): the week strip reloads after a sync, without leaving Home", async () => {
  at("/home");
  let calls = 0;
  const ctx = context({ profile: async () => { calls++; return { week_moods: [] }; } });
  await ctx.store.load({ userId: 7 });
  renderHome(ctx);
  await settle();
  expect(calls).toBe(1);
  (globalThis as any).document.dispatchEvent({ type: "bobo:sync" }); // a check-in on the watch or another device
  await settle();
  expect(calls).toBe(2);
});

test("bobosDay (QA 5 Dec): BOBO's day follows the demo clock, so app.js can redraw the screen when it changes", () => {
  const base = { settings: { timezone: "Asia/Kuala_Lumpur" } };
  const today = bobosDay({ ...base, clock_offset_ms: 0 });
  const tomorrow = bobosDay({ ...base, clock_offset_ms: 86_400_000 });
  expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(tomorrow).not.toBe(today);
  expect(bobosDay(null)).toBeNull();
});

// UX review, 5 Dec 2026.
test("Home for a real (non-demo) account never prints the word null", async () => {
  at("/home");
  const root: any = renderHome(context({ me: async () => ({ ...ME, is_demo: false }) }));
  await settle();
  expect(root.querySelector("#quests-title")).toBeTruthy();
  expect(root.textContent).not.toContain("null");
});

test("Friend code (yj, 5 Dec 2026): a new code is made only after the confirm, and the dialog names the old code", async () => {
  at("/profile");
  let made = 0;
  const ctx = context({
    profile: async () => ({ name: "Tester", username: "tester", joined: "2026-11", avatar_letter: "T", friend_code: "BOBO-6QP7", week_moods: [], pet: null, stats: { days: 1, checkins: 0, memories: 0, friends: 0 } }),
    newFriendCode: async () => { made++; return { friend_code: "BOBO-NEW1" }; },
  });
  const root: any = renderProfile(ctx);
  await settle();
  const btn = root.querySelectorAll(".code-new button")[0];
  expect(btn.textContent).toBe("Make a new code");
  expect(root.textContent).toContain("People use your code to add you as a friend.");
  await btn.fire("click");
  expect(made).toBe(0);
  const dlg = (globalThis as any).document.body.querySelector("dialog");
  expect(dlg.textContent).toContain("Make a new friend code?");
  expect(dlg.textContent).toContain("No one can add you with BOBO-6QP7 after this.");
  await dlg.querySelectorAll("button")[1].fire("click"); // Make new code
  await settle();
  expect(made).toBe(1);
  expect(root.querySelector(".friend-code").textContent).toBe("BOBO-NEW1");
});
