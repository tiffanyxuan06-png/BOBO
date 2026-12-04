// Debug pass (docs/UIUX_RECHECK_LOG.md "Debug pass"): one small test for each front-end fix.
import { afterEach, describe, expect, test } from "bun:test";
import { createStore } from "../public/js/store.js";
import { normalizeMe } from "../public/js/home_rules.js";
import { renderHome } from "../public/js/views/home.js";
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
    expect(root.textContent).toContain("24 Oct 2026 – 20 Nov 2026"); // 05:00 UTC is still the day before in Honolulu
    expect((normalizeMe(me as any).settings as any).timezone).toBe("Pacific/Honolulu");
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


test("after a death, Home shows the calm rests card with Visit Memorial and Welcome a new BOBO (yj, 4 Dec 2026)", async () => {
  at("/home");
  const me: any = { ...ME, pet: null, last_pet: { name: "Kopi", status: "dead", memorial_id: 3 } };
  const root: any = renderHome(context({ me: async () => me }));
  await settle();
  expect(root.querySelector(".rests-card h2").textContent).toBe("Kopi rests in your Memorial.");
  expect(root.querySelectorAll(".rests-card a").map((a: any) => a.getAttribute("href"))).toEqual(["/memorial", "/stork?new=1"]);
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
test("canvas B6: busy stress shows Stress is rising with the level slider and Breathe with BOBO, and the Dial page shows the complication", async () => {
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
  expect(box.querySelector(".w-alert").textContent).toContain("Stress is rising");
  expect(box.querySelectorAll(".w-alert .w-slider-track span").length).toBe(5);
  const breathe = box.querySelectorAll("#watch-page button").find((b: any) => b.textContent === "Breathe with BOBO");
  await breathe.fire("click");
  await settle();
  expect(box.querySelector(".watch-breathe")).not.toBeNull();
  await box.querySelector("#watch-tab-dial").fire("click");
  await settle();
  expect(box.querySelector(".watch-dial")).not.toBeNull();
  expect(box.querySelector(".watch-dial").textContent).toContain("Lv 2");
  stop();
});
test("Watch 4: the Log tiles show today's counts from the server, and a tap shows the logged card with Undo", async () => {
  at("/home");
  let logs = { meal: { count: 1, goal: 2 }, water: { count: 0, goal: 2 }, rest: { count: 0, goal: 1 }, exercise: { count: 0, minutes: 0 } };
  const ctx = context({
    watch: async () => ({ stress: { level: "none" }, logs_today: logs }),
    log: async () => { logs = { ...logs, meal: { count: 2, goal: 2 } }; return { log: { id: 41, hp_given: 10 }, pet: ME.pet }; },
  });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  await box.querySelector("#watch-tab-log").fire("click");
  await settle();
  expect(box.querySelector("#watch-log-meal").textContent).toContain("1 of 2");
  expect(box.querySelector("#watch-log-rest").textContent).toContain("0 of 1");
  await box.querySelector("#watch-log-meal").fire("click");
  await settle();
  expect(box.querySelector(".w-undo").textContent).toContain("2 of 2");
  expect(box.querySelectorAll("#watch-page button").some((b: any) => b.textContent === "Undo")).toBe(true);
  stop();
});
test("Watch 7: the clock's 12h / 24h choice is saved on the account through PATCH /api/settings", async () => {
  at("/home");
  const sent: any[] = [];
  const ctx = context({
    watch: async () => ({ stress: { level: "none" }, clock: { h24: true, night_look: true } }),
    settings: async (body: any) => { sent.push(body); return { settings: body }; },
  });
  await ctx.store.load({ userId: 7 });
  const box: any = new FakeElement("aside");
  const stop = mountWatch(box, ctx);
  await settle();
  await box.querySelector("#watch-tab-clock").fire("click");
  await settle();
  await box.querySelectorAll("#watch-page button").find((b: any) => b.getAttribute("aria-label") === "Clock settings").fire("click");
  await box.querySelectorAll("#watch-page .w-choice").find((b: any) => b.textContent === "12h").fire("click");
  await settle();
  expect(sent).toEqual([{ watch_clock_24h: false }]);
  expect(box.querySelectorAll("#watch-page .w-choice").find((b: any) => b.textContent === "12h").getAttribute("aria-pressed")).toBe("true");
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
      expect(root.querySelector(".replay-banner").hidden).toBe(!enough);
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
  expect(sound.textContent).toBe("Sound off");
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

  test("a flower sent on the phone tells the watch, which shows the new count from the server", async () => {
    at("/memorial");
    let server = gardenWith([0]);
    const heard: any[] = [];
    document.addEventListener("bobo:flowers", (e: any) => heard.push(e.detail));
    const ctx = context({
      memorialGarden: async () => server,
      sendFlowers: async () => { server = gardenWith([0, 1]); return { slot: 1, flowers: 2, left_today: 6 }; },
      watch: async () => ({ stress: { level: "none" } }),
    });
    await ctx.store.load({ userId: 7 });
    const box: any = new FakeElement("aside");
    const stop = mountWatch(box, ctx);
    await settle();
    await box.querySelector("#watch-tab-friends").fire("click");
    await settle();
    expect(box.querySelector(".w-scene.garden .w-name").textContent).toBe("Kopi · 1 flower");
    const root: any = renderMemorial(ctx);
    await settle();
    await settle();
    await root.querySelector(".mg-send").fire("click");
    await settle();
    expect(heard).toContainEqual({ from: "phone" });
    expect(box.querySelector(".w-scene.garden .w-name").textContent).toBe("Kopi · 2 flowers");
    stop();
  });
});
