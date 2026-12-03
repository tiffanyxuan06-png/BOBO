// Prompt 2-C front-end logic tests: emotes, feel-with sequence, banner order, optimistic log,
// S2 name, S3 settings allow-list, crisis numbers, reduced-motion CSS. Screens are checked by hand.
import { describe, expect, test } from "bun:test";
import {
  emoteFor,
  feelWith,
  frameAt,
  growthLevel,
  logReaction,
  moodTileEmote,
  MOODS,
  STRESS_LOOKS,
  stressLevel,
  tapReaction,
  EMOTES,
} from "../public/js/pet.js";
import {
  COPY,
  hpBand,
  nameError,
  normalizeMe,
  petNameFrom,
  pickBanner,
  questTarget,
  reviveStars,
  settingsPatch,
} from "../public/js/home_rules.js";
import { createStore } from "../public/js/store.js";
import { CRISIS_LINES } from "../public/js/crisis.js";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");

// ---------- emoteFor (PRD F02, F13, F14) ----------

describe("emoteFor: BOBO's own look", () => {
  test("fainted → 04 dizzy; dead → no emote", () => {
    expect(emoteFor({ status: "fainted", hp: 0 })).toBe(4);
    expect(emoteFor({ status: "dead", hp: 0 })).toBeNull();
  });

  test("low HP looks tired: ≤40 → 23 drowsy, ≤20 → 06 sleepy", () => {
    expect(emoteFor({ hp: 40 })).toBe(23);
    expect(emoteFor({ hp: 21 })).toBe(23);
    expect(emoteFor({ hp: 20 })).toBe(6);
    expect(emoteFor({ hp: 1 })).toBe(6);
  });

  test("low HP never shows 25 sad or 26 crying, in any state", () => {
    const seen = new Set<number | null>();
    for (let hp = 0; hp <= 100; hp++) {
      for (const status of ["alive", "fainted", "dead"]) {
        for (const level of Object.keys(STRESS_LOOKS)) {
          for (const resting of [true, false]) {
            seen.add(emoteFor({ hp, status, stressLevel: level, resting }));
          }
        }
      }
    }
    expect(seen.has(25)).toBe(false);
    expect(seen.has(26)).toBe(false);
  });

  test("quiet hours → 24 sleeping, over low HP and stress; faint and safety still win (Emotion v2.2)", () => {
    expect(emoteFor({ hp: 100, quiet: true, stressLevel: "high" })).toBe(24);
    expect(emoteFor({ hp: 20, quiet: true })).toBe(24);
    expect(emoteFor({ status: "fainted", hp: 0, quiet: true })).toBe(4);
    expect(emoteFor({ hp: 100, quiet: true, safety: true })).toBe(9);
  });

  // PRD F13 table, 5 levels (UI · C37, C52): the same bands as the server (server/body.ts stressLevel).
  test("stress looks: no data 03, relaxed 16, calm 18, steady 09, busy 28, high 27", () => {
    expect(emoteFor({ hp: 100, stressLevel: "none" })).toBe(3);
    expect(emoteFor({ hp: 100, stressLevel: "relaxed" })).toBe(16);
    expect(emoteFor({ hp: 100, stressLevel: "calm" })).toBe(18);
    expect(emoteFor({ hp: 100, stressLevel: "steady" })).toBe(9);
    expect(emoteFor({ hp: 100, stressLevel: "busy" })).toBe(28);
    expect(emoteFor({ hp: 100, stressLevel: "high" })).toBe(27);
    expect(Object.fromEntries(Object.entries(STRESS_LOOKS).map(([k, v]: any) => [k, v.word])))
      .toEqual({ none: "No data", relaxed: "Relaxed", calm: "Calm", steady: "Steady", busy: "Busy", high: "High" });
    expect(STRESS_LOOKS.calm.line).toBe("Nice and calm.");
  });

  test("stress score bands match the server: 0–20, 21–40, 41–60, 61–80, 81–100", () => {
    expect([null, 0, 20, 21, 40, 41, 60, 61, 80, 81, 100].map(stressLevel)).toEqual(
      ["none", "relaxed", "relaxed", "calm", "calm", "steady", "steady", "busy", "busy", "high", "high"],
    );
  });

  test("every emote number used has a PNG on disk", () => {
    for (const file of Object.values(EMOTES)) expect(existsSync(join(root, "assets/emotes", file))).toBe(true);
  });
});

// ---------- Feel with, then comfort (App Flow Journey 3) ----------

describe("feel with, then comfort", () => {
  const seq = (mood: string, i: number) => feelWith(mood, i).map((f) => f.emote);

  test("Sad 4 shows 26 crying, then 15 loving", () => {
    expect(seq("sad", 4)).toEqual([26, 15]);
    const frames = feelWith("sad", 4);
    expect(frameAt(frames, 0)).toBe(26);
    expect(frameAt(frames, 1499)).toBe(26);
    expect(frameAt(frames, 1500)).toBe(15); // about 1.5 s
  });

  test("Sad 5 → 26 → 15; Sad 1–3 → 25 → 15", () => {
    expect(seq("sad", 5)).toEqual([26, 15]);
    for (const i of [1, 2, 3]) expect(seq("sad", i)).toEqual([25, 15]);
  });

  test("Angry → 27 → 09; Stressed → 28 → 09", () => {
    expect(seq("angry", 3)).toEqual([27, 9]);
    expect(seq("stressed", 5)).toEqual([28, 9]);
  });

  test("Happy / Calm / Tired stay 18 / 09 / 23", () => {
    expect(seq("happy", 3)).toEqual([18]);
    expect(seq("calm", 3)).toEqual([9]);
    expect(seq("tired", 3)).toEqual([23]);
  });

  test("every negative feeling ends in a comforting face (D23)", () => {
    for (const mood of ["sad", "angry", "stressed"]) {
      for (let i = 1; i <= 5; i++) expect([15, 9]).toContain(feelWith(mood, i).at(-1)!.emote);
    }
  });

  test("S5 tiles: 6 moods, Sad tile turns to 26 at intensity 4–5", () => {
    expect(MOODS.map((m) => m.emote)).toEqual([18, 9, 23, 28, 25, 27]);
    expect(moodTileEmote("sad", 3)).toBe(25);
    expect(moodTileEmote("sad", 4)).toBe(26);
  });

  test("reaction finishes, then BOBO goes back to its own look", () => {
    expect(frameAt(feelWith("sad", 4), 3000)).toBeNull();
  });

  test("S6 reactions: meal 11, water 12; tap → 01 / 21 / 05", () => {
    expect(logReaction("meal")[0].emote).toBe(11);
    expect(logReaction("water")[0].emote).toBe(12);
    expect(tapReaction(() => 0)[0].emote).toBe(1);
    expect(tapReaction(() => 0.5)[0].emote).toBe(21);
    expect(tapReaction(() => 0.99)[0].emote).toBe(5);
  });
});

// ---------- Growth (PRD F02) ----------

describe("growth bar", () => {
  test("levels at 30 / 80 / 150 / 250 / 400 / 600 / 850", () => {
    expect(growthLevel(0)).toEqual({ level: 0, points: 0, prev: 0, next: 30 });
    expect(growthLevel(70)).toEqual({ level: 1, points: 70, prev: 30, next: 80 });
    expect(growthLevel(80).level).toBe(2);
    expect(growthLevel(850)).toEqual({ level: 7, points: 850, prev: 850, next: null });
  });
});

// ---------- One banner at a time (App Flow §7) ----------

describe("Home shows one banner, in §7 order", () => {
  const base = () =>
    normalizeMe({
      user: { id: 1 },
      has_pet: true,
      pet: { name: "BOBO", hp: 100, revives_left: 3, status: "alive", warning: null },
    });
  const everything = () => {
    const m = base();
    m.pet!.status = "fainted";
    m.pet!.hp = 0;
    m.pet!.warning = 20;
    m.nudges = [{ id: 1, type: "talk", from: "Jason" }];
    m.reminders_due = [{ id: 2, type: "meal" }];
    m.daily_prompt = true;
    return m;
  };

  test("with everything waiting, the order is 1 → 6, one at a time", () => {
    const m = everything();
    const order: number[] = [];
    // Clear the winner each round and check the next one is the next priority.
    for (let i = 0; i < 6; i++) {
      const b = pickBanner(m, 0);
      if (!b) break;
      order.push(b.priority);
      if (b.priority === 1) { m.pet!.status = "alive"; m.pet!.hp = 15; m.pet!.warning = 20; }
      else if (b.priority === 2) { m.pet!.hp = 35; m.pet!.warning = 40; }
      else if (b.priority === 3) { m.pet!.hp = 80; m.pet!.warning = null; }
      else if (b.priority === 4) m.nudges = [];
      else if (b.priority === 5) m.reminders_due = [];
      else if (b.priority === 6) m.daily_prompt = false;
    }
    expect(order).toEqual([1, 2, 3, 4, 5, 6]);
    expect(pickBanner(m, 0)).toBeNull();
  });

  test("pickBanner returns a single banner, never a list", () => {
    const b = pickBanner(everything(), 0);
    expect(Array.isArray(b)).toBe(false);
    expect(b!.kind).toBe("fainted");
  });

  test("fainted banner shows revives left and time left, or paused in rest mode", () => {
    const m = base();
    m.pet!.status = "fainted";
    m.pet!.revives_left = 2;
    m.pet!.revive = { deadline: new Date(5 * 3_600_000 + 30 * 60_000).toISOString(), paused: false };
    const b = pickBanner(m, 0)!;
    expect(b.text).toBe("BOBO fainted. Revive (2 left)");
    expect(b.detail).toBe("5 h 30 min left");
    m.pet!.revive = { paused: true };
    expect(pickBanner(m, 0)!.detail).toMatch(/paused/);
  });

  test("no faint or HP warning banners during quiet hours (F14)", () => {
    const m = everything();
    m.quiet = true;
    expect(pickBanner(m, 0)!.kind).toBe("nudge");
  });

  test("warning wording is tired / gentle, never blaming (D23)", () => {
    const m = base();
    m.pet!.warning = 20;
    expect(pickBanner(m, 0)!.text).toBe("BOBO is tired, a snack would help 🌻");
    m.pet!.warning = 40;
    const b = pickBanner(m, 0)!;
    expect(b.extra!.label).toBe("Rest mode"); // 40% comes with the rest mode offer
    for (const word of ["skipped", "forgot", "failed", "neglect", "your fault", "should have"]) {
      expect(b.text.toLowerCase()).not.toContain(word);
    }
  });
});

// ---------- HP bar, stars, quests ----------

describe("HP bar and quests", () => {
  test("HP colour band: green 60–100, amber 21–59, red 0–20", () => {
    expect([100, 60, 59, 21, 20, 0].map(hpBand)).toEqual(["high", "high", "mid", "mid", "low", "low"]);
  });

  test("revive stars have words for screen readers", () => {
    expect(reviveStars(2)).toEqual({ text: "★★☆", label: "2 of 3 revives left" });
  });

  test("a quest opens the matching log (server quest types, care.ts QUESTS)", () => {
    expect(questTarget({ type: "eat_meal" })).toBe("/home/log?type=meal");
    expect(questTarget({ type: "drink_water" })).toBe("/home/log?type=water");
    expect(questTarget({ type: "take_rest" })).toBe("/home/log?type=rest");
    expect(questTarget({ type: "unknown" })).toBe("/home/log");
  });
});

// ---------- Optimistic log, then reconcile (NFR01, TRD §14 F01) ----------

function fakeApi(start: { hp: number; growth: number }, latencyMs = 30) {
  let hp = start.hp;
  let growth = start.growth;
  const calls: string[] = [];
  const wait = () => new Promise((r) => setTimeout(r, latencyMs));
  const me = () => ({
    user: { id: 7 },
    has_pet: true,
    pet: { name: "BOBO", hp, revives_left: 3, status: "alive", warning: null },
    growth: { points: growth },
    quests: [{ id: 1, type: "eat_meal", status: hp > start.hp ? "done" : "open" }],
  });
  return {
    calls,
    api: {
      me: async () => { calls.push("me"); await wait(); return me(); },
      log: async (body: { type: string; client_id: string; client_time: string }) => {
        calls.push(`log:${body.type}`);
        expect(body.client_id).toBeTruthy();
        expect(Number.isNaN(Date.parse(body.client_time))).toBe(false);
        await wait();
        if (body.type === "meal") hp = Math.min(100, hp + 20);
        growth += 2;
        return { ok: true };
      },
      mood: async () => { await wait(); growth += 5; return { ok: true }; },
    },
  };
}

const memoryStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe("logging a meal updates HP, growth and BOBO's face within 1 s", () => {
  test("face and growth change at once (< 100 ms); HP and quest match the server within 1 s", async () => {
    const { api, calls } = fakeApi({ hp: 60, growth: 10 });
    const store = createStore({ api, storage: memoryStorage(), online: () => true, newId: () => "id-1" });
    await store.load();
    expect(store.state.model!.pet!.hp).toBe(60);

    const t0 = performance.now();
    const done = store.log("meal");
    // Synchronous part = what the user sees on tap.
    expect(performance.now() - t0).toBeLessThan(100);
    expect(frameAt(store.state.reaction!.frames, 0)).toBe(11); // 11 eating
    expect(store.state.model!.growth_points).toBe(12); // +2 shown at once

    await done;
    const elapsed = performance.now() - t0;
    expect(elapsed).toBeLessThan(1000);
    expect(store.state.model!.pet!.hp).toBe(80); // server's HP, not a guess
    expect(store.state.model!.growth_points).toBe(12);
    expect(store.state.model!.quests[0].status).toBe("done");
    expect(calls).toEqual(["me", "log:meal", "me"]);
  });

  test("a meal that completes an open quest also celebrates (31)", async () => {
    const { api } = fakeApi({ hp: 60, growth: 0 });
    const store = createStore({ api, storage: memoryStorage(), online: () => true });
    await store.load();
    store.log("meal");
    const emotes = store.state.reaction!.frames.map((f) => f.emote);
    expect(emotes).toEqual([11, 31]);
  });

  test("HP is not guessed: a second meal within 3 h (server gives 0 HP) never flickers", async () => {
    const { api } = fakeApi({ hp: 100, growth: 0 });
    const store = createStore({ api, storage: memoryStorage(), online: () => true });
    await store.load();
    const p = store.log("meal");
    expect(store.state.model!.pet!.hp).toBe(100);
    await p;
    expect(store.state.model!.pet!.hp).toBe(100);
  });

  test("Sad 4 check-in: BOBO shows 26, then 15", async () => {
    const { api } = fakeApi({ hp: 50, growth: 0 });
    let clock = 0;
    const store = createStore({ api, storage: memoryStorage(), online: () => true, now: () => clock });
    await store.load();
    const p = store.checkIn({ mood: "sad", intensity: 4 });
    const r = store.state.reaction!;
    expect(frameAt(r.frames, clock - r.startedAt)).toBe(26);
    clock += 1500;
    expect(frameAt(r.frames, clock - r.startedAt)).toBe(15);
    await p;
  });
});

describe("offline logs are queued and sent later (decision 3)", () => {
  test("offline: face changes, log is queued with its client_time; back online it is sent once", async () => {
    const { api, calls } = fakeApi({ hp: 60, growth: 0 });
    let isOnline = true;
    let clock = Date.parse("2026-12-01T04:00:00Z");
    const store = createStore({ api, storage: memoryStorage(), online: () => isOnline, now: () => clock, newId: () => "q-1" });
    await store.load();

    isOnline = false;
    const r = await store.log("meal");
    expect(r).toEqual({ queued: true });
    expect(store.queued()).toBe(1);
    expect(store.state.offline).toBe(true);
    expect(calls.filter((c) => c.startsWith("log")).length).toBe(0);

    isOnline = true;
    clock += 60 * 60_000;
    await store.flush();
    expect(store.queued()).toBe(0);
    expect(calls.filter((c) => c === "log:meal").length).toBe(1);
    expect(store.state.model!.pet!.hp).toBe(80);
  });

  // Review fix: a temporary server problem must never lose a queued log.
  const queuedStore = async (logImpl: (b: unknown) => Promise<unknown>, clockStart = Date.parse("2026-12-01T04:00:00Z")) => {
    const { api } = fakeApi({ hp: 60, growth: 0 });
    let isOnline = true;
    let clock = clockStart;
    let n = 0;
    const store = createStore({ api: { ...api, log: logImpl }, storage: memoryStorage(), online: () => isOnline, now: () => clock, newId: () => `id-${++n}` });
    await store.load();
    isOnline = false;
    await store.log("meal");
    await store.log("water");
    isOnline = true;
    return { store, advance: (ms: number) => (clock += ms) };
  };
  const httpError = (status: number) => Object.assign(new Error("x"), { status });

  test.each([401, 429, 500, 503])("HTTP %i while sending: queued logs are kept for later", async (status) => {
    const { store } = await queuedStore(async () => { throw httpError(status); });
    await store.flush();
    expect(store.queued()).toBe(2);
  });

  test("HTTP 400 (refused for good): that log is dropped, the next one is still sent", async () => {
    const sent: string[] = [];
    const { store } = await queuedStore(async (b: any) => { if (b.type === "meal") throw httpError(400); sent.push(b.type); return { ok: true }; });
    await store.flush();
    expect(store.queued()).toBe(0);
    expect(sent).toEqual(["water"]);
  });

  test("logs older than 72 h are dropped (the server would ignore their time)", async () => {
    const sent: string[] = [];
    const { store, advance } = await queuedStore(async (b: any) => { sent.push(b.type); return { ok: true }; });
    advance(73 * 3_600_000);
    await store.flush();
    expect(store.queued()).toBe(0);
    expect(sent).toEqual([]);
  });

  test("two flushes at once send each log only once", async () => {
    const sent: string[] = [];
    const { store } = await queuedStore(async (b: any) => { sent.push(b.type); await new Promise((r) => setTimeout(r, 20)); return { ok: true }; });
    await Promise.all([store.flush(), store.flush()]);
    expect(sent).toEqual(["meal", "water"]);
  });

  test("signing in again (store.clear) keeps queued logs; they're sent for the same user", async () => {
    const sent: string[] = [];
    const { store } = await queuedStore(async (b: any) => { sent.push(b.type); return { ok: true }; });
    store.clear();
    expect(store.queued()).toBe(2);
    await store.load();
    expect(sent).toEqual(["meal", "water"]);
  });

  test("first load offline with a saved view: shows it with the offline banner", async () => {
    const storage = memoryStorage();
    const { api } = fakeApi({ hp: 70, growth: 0 });
    const s1 = createStore({ api, storage, online: () => true });
    await s1.load({ userId: 7 });

    const down = { me: async () => { throw new Error("Can't reach BOBO right now."); } };
    const s2 = createStore({ api: down, storage });
    await s2.load({ userId: 7 });
    expect(s2.state.offline).toBe(true);
    expect(s2.state.model!.pet!.hp).toBe(70);
    expect(s2.state.error).toBeNull();

    // Another user on the same browser never sees it.
    const s3 = createStore({ api: down, storage });
    await s3.load({ userId: 8 });
    expect(s3.state.model).toBeNull();
    expect(s3.state.error).toBeTruthy();
  });

  test("offline banner and empty-state wording (App Flow §4)", () => {
    expect(COPY.offline).toBe("You're offline. Changes will be saved when you're back.");
    expect(COPY.empty).toBe("No watch data. Load demo week or log something.");
  });
});

// ---------- S2 name and S3 settings ----------

describe("S2 name", () => {
  test("empty stays BOBO; over 20 characters → error", () => {
    expect(petNameFrom("   ")).toBe("BOBO");
    expect(nameError("")).toBeNull();
    expect(nameError("a".repeat(20))).toBeNull();
    expect(nameError("a".repeat(21))).toBe("Keep it under 20 characters.");
    expect(nameError("🐹".repeat(20))).toBeNull(); // emoji count as one character
  });
});

describe("S3 saves quiet hours and memory mode through the allow-list only", () => {
  test("quiet hours and memory mode", () => {
    expect(settingsPatch("quiet_start", "22:30")).toEqual({ quiet_start: "22:30" });
    expect(settingsPatch("quiet_end", "07:00")).toEqual({ quiet_end: "07:00" });
    expect(settingsPatch("memory_mode", "manual")).toEqual({ memory_mode: "manual" });
  });

  test("invalid values send nothing", () => {
    expect(settingsPatch("quiet_start", "25:00")).toBeNull();
    expect(settingsPatch("memory_mode", "always")).toBeNull();
    expect(settingsPatch("music_on", "yes")).toBeNull();
  });

  test("fields outside the allow-list are never sent", () => {
    for (const f of ["growth_points", "is_demo", "hp", "safety_mode", "reminder:everything"]) {
      expect(settingsPatch(f, 999)).toBeNull();
    }
  });

  test("music, reminders per type", () => {
    expect(settingsPatch("music_on", false)).toEqual({ music_on: false });
    expect(settingsPatch("reminder:water", false)).toEqual({ reminders: { water: false } });
  });

  test("settings shown on S3 come from /api/me, with schema defaults", () => {
    expect(normalizeMe({}).settings).toMatchObject({ quiet_start: "23:00", quiet_end: "08:00", memory_mode: "ask", music_on: true });
    expect(normalizeMe({ settings: { quiet_start: "22:00", memory_mode: "off" } }).settings).toMatchObject({ quiet_start: "22:00", memory_mode: "off" });
  });
});

// ---------- Need help, reduced motion ----------

describe("Need help crisis card", () => {
  test("Malaysian numbers with tel: digits, 999 first, stored in the app", () => {
    expect(CRISIS_LINES[0].tel).toBe("999");
    expect(CRISIS_LINES.map((l) => l.display)).toEqual(["999", "03-7627 2929", "15555", "1800-180-066", "15999"]);
    for (const l of CRISIS_LINES) expect(l.tel).toMatch(/^\d+$/);
  });

  test("the top-bar Need help button is wired to the crisis card on every screen", () => {
    const app = readFileSync(join(root, "public/js/app.js"), "utf8");
    expect(app).toMatch(/help-btn/);
    expect(app).toMatch(/openCrisisCard/);
  });
});

describe("reduced motion stops animation", () => {
  const css = readFileSync(join(root, "public/css/app.css"), "utf8");
  test("both the OS setting and BOBO's own setting turn pet animations off", () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.pet-img[\s\S]*?animation: none/);
    expect(css).toMatch(/\[data-reduced-motion="true"\][^{]*\.pet-img[^{]*\{[^}]*animation: none/);
  });

  test("pet images are drawn pixelated", () => {
    expect(css).toMatch(/\.pet-img[^{]*\{[^}]*image-rendering: pixelated/);
  });
});
