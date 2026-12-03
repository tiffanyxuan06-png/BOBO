// HP engine tests (prompt 2-A; TRD §14 F14 rows), on a fake clock (bun:test setSystemTime).
// Profile timezone is Asia/Kuala_Lumpur (UTC+8); default quiet hours 23:00–08:00 local.
// "12:00 local" = 04:00Z, so most windows here start and end outside quiet hours.
import { afterEach, describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-hp-test-")), "bobo.db");
const { db } = await import("./db");
const { now } = await import("./clock");
const hp = await import("./hp");
if (!db.filename.startsWith(tmpdir())) throw new Error("hp.test.ts must run on a temp database");

afterEach(() => setSystemTime()); // back to the real clock

const H = 3600_000;
const DAY = 24 * H;
const at = (iso: string) => setSystemTime(new Date(iso));
let n = 0;

function makeProfile(extra: Record<string, unknown> = {}): number {
  const t = new Date().toISOString();
  const name = `hp_user_${++n}`;
  const { id } = db
    .query("INSERT INTO users (username, email, password_hash, age_confirmed_at, pdpa_consent_at, created_at) VALUES (?, ?, 'x', ?, ?, ?) RETURNING id")
    .get(name, `${name}@test.invalid`, t, t, t) as { id: number };
  db.query("INSERT INTO profiles (id) VALUES (?)").run(id);
  for (const [k, v] of Object.entries(extra)) db.query(`UPDATE profiles SET ${k} = ? WHERE id = ?`).run(v as any, id);
  return id;
}

// A pet whose first 24 h window starts at `anchor`.
function makePet(profileId: number, anchor: string, extra: Record<string, unknown> = {}): number {
  const { id } = db
    .query("INSERT INTO pets (profile_id, window_anchor, born_at) VALUES (?, ?, ?) RETURNING id")
    .get(profileId, anchor, anchor) as { id: number };
  for (const [k, v] of Object.entries(extra)) db.query(`UPDATE pets SET ${k} = ? WHERE id = ?`).run(v as any, id);
  return id;
}

const log = (profileId: number, type: string, iso: string) =>
  db.query("INSERT INTO logs (profile_id, type, logged_at) VALUES (?, ?, ?)").run(profileId, type, iso);
const pet = (id: number) => db.query("SELECT * FROM pets WHERE id = ?").get(id) as any;
const windows = (petId: number) =>
  db.query("SELECT * FROM hp_windows WHERE pet_id = ? ORDER BY window_start").all(petId) as any[];

// Day 1 window: 30 Nov 12:00 local → 1 Dec 12:00 local.
const D0 = "2026-11-30T04:00:00.000Z";
const iso = (ms: number) => new Date(ms).toISOString();
const plus = (base: string, ms: number) => iso(Date.parse(base) + ms);

describe("now(user)", () => {
  test("real users get the real time; only demo profiles use clock_offset_ms", () => {
    at(D0);
    expect(now({ is_demo: 0, clock_offset_ms: 5 * DAY }).toISOString()).toBe(D0);
    expect(now({ is_demo: 1, clock_offset_ms: 5 * DAY }).toISOString()).toBe(plus(D0, 5 * DAY));
  });
});

describe("HP drops only by the rules; daily cap (TRD §14 F14)", () => {
  const settleAfterOneDay = (setup: (p: number) => void) => {
    const p = makeProfile();
    const id = makePet(p, D0);
    setup(p);
    at(plus(D0, DAY + H)); // 1 Dec 13:00 local: one window has closed
    hp.settle(p);
    return { id, w: windows(id)[0], pet: pet(id) };
  };

  test("only a meal logged → −20 (sleep missing)", () => {
    const r = settleAfterOneDay((p) => log(p, "meal", plus(D0, 2 * H)));
    expect(r.w).toMatchObject({ meal_missing: 0, sleep_missing: 1, nothing_logged: 0, hp_lost: 20 });
    expect(r.pet.hp).toBe(80);
  });

  test("only sleep logged → −20 (meal missing)", () => {
    const r = settleAfterOneDay((p) => log(p, "sleep", plus(D0, 14 * H)));
    expect(r.w).toMatchObject({ meal_missing: 1, sleep_missing: 0, nothing_logged: 0, hp_lost: 20 });
    expect(r.pet.hp).toBe(80);
  });

  test("a watch sleep block counts as sleep", () => {
    const r = settleAfterOneDay((p) => {
      log(p, "meal", plus(D0, 2 * H));
      db.query("INSERT INTO body_signals (profile_id, measured_at, sleep_block, source) VALUES (?, ?, 1, 'demo')").run(p, plus(D0, 15 * H));
    });
    expect(r.w).toMatchObject({ meal_missing: 0, sleep_missing: 0, hp_lost: 0 });
    expect(r.pet.hp).toBe(100);
  });

  test("meal and sleep logged → 0", () => {
    const r = settleAfterOneDay((p) => { log(p, "meal", plus(D0, 2 * H)); log(p, "sleep", plus(D0, 14 * H)); });
    expect(r.w.hp_lost).toBe(0);
    expect(r.pet.hp).toBe(100);
  });

  test("a mood check-in only → meal and sleep missing → −40", () => {
    const r = settleAfterOneDay((p) =>
      db.query("INSERT INTO moods (profile_id, mood, intensity, logged_at) VALUES (?, 'calm', 2, ?)").run(p, plus(D0, 3 * H)));
    expect(r.w).toMatchObject({ meal_missing: 1, sleep_missing: 1, nothing_logged: 0, hp_lost: 40 });
  });

  test("a fully quiet day → 20 + 20 + 10 capped at 40", () => {
    const r = settleAfterOneDay(() => {});
    expect(r.w).toMatchObject({ meal_missing: 1, sleep_missing: 1, nothing_logged: 1, hp_lost: 40 });
    expect(r.pet.hp).toBe(60);
  });

  test("a log just outside the window doesn't count for it", () => {
    const r = settleAfterOneDay((p) => log(p, "meal", plus(D0, DAY + 1)));
    expect(r.w.meal_missing).toBe(1);
  });
});

describe("3 quiet days: 100 → 60 → 20 → 0 → fainted", () => {
  test("one step per day, then faint with a 24 h revive deadline", () => {
    const p = makeProfile();
    const id = makePet(p, D0);
    const hps: number[] = [];
    for (let d = 1; d <= 3; d++) {
      at(plus(D0, d * DAY + H));
      hp.settle(p);
      hps.push(pet(id).hp);
    }
    expect(hps).toEqual([60, 20, 0]);
    const fainted = pet(id);
    expect(fainted.status).toBe("fainted");
    expect(fainted.fainted_at).toBe(plus(D0, 3 * DAY));
    expect(fainted.revive_deadline).toBe(plus(D0, 4 * DAY));
    expect(windows(id).every((w: any) => w.applied_at)).toBe(true);
  });

  test("coming back after 3 quiet days does all three in one settle", () => {
    const p = makeProfile();
    const id = makePet(p, D0);
    at(plus(D0, 3 * DAY + H));
    const r = hp.settle(p);
    expect(r.applied).toBe(3);
    expect(pet(id)).toMatchObject({ hp: 0, status: "fainted" });
  });

  test("no window is made after the faint", () => {
    const p = makeProfile();
    const id = makePet(p, D0);
    at(plus(D0, 3 * DAY + 20 * H)); // nearly a 4th window, revive deadline not yet passed
    hp.settle(p);
    expect(windows(id).length).toBe(3);
  });
});

describe("protected windows cost nothing", () => {
  test("a window that overlaps rest mode → 0 ('rest')", () => {
    const p = makeProfile({ rest_from: plus(D0, 20 * H), rest_to: plus(D0, 30 * H) }); // partial overlap is enough
    const id = makePet(p, D0);
    at(plus(D0, DAY + H));
    hp.settle(p);
    expect(windows(id)[0]).toMatchObject({ protected: "rest", hp_lost: 0 });
    expect(pet(id).hp).toBe(100);
  });

  test("a window that overlaps the 72 h shield → 0 ('shield')", () => {
    const p = makeProfile({ shield_until: plus(D0, 2 * H) }); // shield started 70 h before D0
    const id = makePet(p, D0);
    at(plus(D0, DAY + H));
    hp.settle(p);
    expect(windows(id)[0]).toMatchObject({ protected: "shield", hp_lost: 0 });
    expect(pet(id).hp).toBe(100);
  });

  test("low check-in → shield for 72 h → fast-forward 3 days → HP unchanged", () => {
    const p = makeProfile({ shield_until: plus(D0, 72 * H) });
    const id = makePet(p, D0);
    at(plus(D0, 3 * DAY + H));
    hp.settle(p);
    expect(pet(id).hp).toBe(100);
    expect(windows(id).map((w: any) => w.protected)).toEqual(["shield", "shield", "shield"]);
  });

  test("a rest block that ended before the window starts doesn't protect it", () => {
    const p = makeProfile({ rest_from: plus(D0, -3 * DAY), rest_to: plus(D0, -DAY) });
    const id = makePet(p, D0);
    at(plus(D0, DAY + H));
    hp.settle(p);
    expect(windows(id)[0].protected).toBeNull();
    expect(pet(id).hp).toBe(60);
  });
});

describe("quiet hours delay (TRD §0)", () => {
  // Window starts 1 Dec 02:00 local (30 Nov 18:00Z) and ends 2 Dec 02:00 local, inside quiet hours.
  const Q0 = "2026-11-30T18:00:00.000Z";
  const quietEnd = "2026-12-02T00:00:00.000Z"; // 2 Dec 08:00 local

  test("a window ending in quiet hours changes nothing until quiet hours end, then applies", () => {
    const p = makeProfile();
    const id = makePet(p, Q0);
    at(plus(Q0, DAY + 30 * 60_000)); // 02:30 local
    hp.settle(p);
    expect(pet(id).hp).toBe(100);
    expect(windows(id)).toHaveLength(1);
    expect(windows(id)[0]).toMatchObject({ hp_lost: 40, applied_at: null });

    at(plus(quietEnd, -60_000)); // 07:59 local
    hp.settle(p);
    expect(pet(id).hp).toBe(100);

    at(quietEnd); // 08:00 local
    hp.settle(p);
    expect(pet(id).hp).toBe(60);
    expect(windows(id)[0].applied_at).toBe(quietEnd);
  });

  test("no faint during quiet hours: it happens when they end, dated then", () => {
    const p = makeProfile();
    const id = makePet(p, Q0, { hp: 20 });
    at(plus(Q0, DAY + H)); // 03:00 local
    hp.settle(p);
    expect(pet(id)).toMatchObject({ hp: 20, status: "alive" });
    expect(hp.petView(p).warning).toBeNull(); // no warning shown in quiet hours

    at(plus(quietEnd, 5 * 60_000));
    hp.settle(p);
    expect(pet(id)).toMatchObject({ hp: 0, status: "fainted", fainted_at: quietEnd, revive_deadline: plus(quietEnd, DAY) });
  });

  test("a window that ended before quiet hours, settled during them, is held too", () => {
    const p = makeProfile();
    const id = makePet(p, D0); // ends 1 Dec 12:00 local
    at("2026-12-01T16:00:00.000Z"); // 2 Dec 00:00 local, quiet
    hp.settle(p);
    expect(pet(id).hp).toBe(100);
    at("2026-12-02T00:30:00.000Z"); // 08:30 local
    hp.settle(p);
    expect(pet(id).hp).toBe(60);
  });

  test("held rows apply in order, each max 40, and stop at the faint", () => {
    const p = makeProfile();
    const id = makePet(p, plus(Q0, -2 * DAY)); // three windows, each ending at 02:00 local
    at(plus(Q0, DAY + H)); // 03:00 local, quiet: nothing is deducted while now is in quiet hours
    hp.settle(p);
    expect(pet(id).hp).toBe(100);
    expect(windows(id).map((w: any) => [w.hp_lost, w.applied_at])).toEqual([[40, null], [40, null], [40, null]]);
    at(quietEnd);
    const r = hp.settle(p);
    expect(r.applied).toBe(3);
    expect(pet(id)).toMatchObject({ hp: 0, status: "fainted", fainted_at: quietEnd });
  });
});

describe("settle is idempotent", () => {
  test("running settle twice changes nothing", () => {
    const p = makeProfile();
    const id = makePet(p, D0);
    log(p, "meal", plus(D0, H));
    at(plus(D0, 2 * DAY + H));
    hp.settle(p);
    const before = { pet: pet(id), windows: windows(id) };
    const again = hp.settle(p);
    expect(again.applied).toBe(0);
    expect({ pet: pet(id), windows: windows(id) }).toEqual(before);
  });
});

describe("revive, wake and death helpers (used fully in 4-C)", () => {
  const faintedPet = (extra: Record<string, unknown> = {}) => {
    const p = makeProfile();
    const id = makePet(p, D0, {
      hp: 0, status: "fainted", fainted_at: D0, revive_deadline: plus(D0, DAY), ...extra,
    });
    return { p, id };
  };

  test("revive uses a star; a care action then wakes BOBO at 60 HP with a fresh window", () => {
    const { p, id } = faintedPet();
    at(plus(D0, 2 * H));
    expect(hp.revive(p)).toEqual({ ok: true });
    expect(pet(id)).toMatchObject({ revives_left: 2, revive_tapped_at: plus(D0, 2 * H) });
    expect(hp.revive(p)).toEqual({ ok: false, reason: "already_revived" });

    at(plus(D0, 5 * H));
    expect(hp.wake(p)).toBe(true);
    expect(pet(id)).toMatchObject({
      status: "alive", hp: 60, window_anchor: plus(D0, 5 * H),
      fainted_at: null, revive_deadline: null, revive_tapped_at: null,
    });
  });

  test("a care action without tapping Revive doesn't wake BOBO", () => {
    const { p, id } = faintedPet();
    at(plus(D0, 2 * H));
    expect(hp.wake(p)).toBe(false);
    expect(pet(id).status).toBe("fainted");
  });

  test("no care within 24 h of the faint → death, a tomb with the cause", () => {
    const p = makeProfile();
    const id = makePet(p, D0);
    log(p, "meal", plus(D0, H)); // day 1: meal only → sleep missing
    at(plus(D0, 4 * DAY + 5 * H)); // 13:00 local: faint at day 3, deadline day 4 passed
    hp.settle(p);
    const dead = pet(id);
    expect(dead).toMatchObject({ status: "dead", died_at: plus(D0, 4 * DAY), cause: "exhaustion" });
    const tomb = db.query("SELECT * FROM memorials WHERE pet_id = ?").get(id) as any;
    expect(tomb).toMatchObject({ profile_id: p, name: "BOBO", cause: "exhaustion", revives_used: 0, died_at: plus(D0, 4 * DAY) });
  });

  test("cause: meals missing most → hunger; quiet days (tie) → loneliness", () => {
    const quiet = makeProfile();
    const q = makePet(quiet, D0);
    // 3 fully quiet days: meal and sleep both missing every day → tie → loneliness.
    at(plus(D0, 4 * DAY + H));
    hp.settle(quiet);
    expect(pet(q)).toMatchObject({ status: "dead", cause: "loneliness" });

    const p2 = makeProfile();
    const id2 = makePet(p2, D0, { hp: 40 });
    for (let d = 0; d < 2; d++) log(p2, "sleep", plus(D0, d * DAY + 14 * H)); // 2 days: sleep, no meal
    at(plus(D0, 3 * DAY + 2 * H)); // faint after day 2 (40 → 20 → 0), deadline day 3 passed
    hp.settle(p2);
    expect(pet(id2)).toMatchObject({ status: "dead", cause: "hunger" });
  });

  test("fainting with no stars left → death at once", () => {
    const p = makeProfile();
    const id = makePet(p, D0, { hp: 40, revives_left: 0 });
    at(plus(D0, DAY + H));
    hp.settle(p);
    expect(pet(id)).toMatchObject({ status: "dead", died_at: plus(D0, DAY) });
  });

  test("no death during quiet hours: it happens when they end", () => {
    // Faint at 1 Dec 02:00 local → deadline 2 Dec 02:00 local (quiet).
    const { p, id } = faintedPet({ fainted_at: "2026-11-30T18:00:00.000Z", revive_deadline: "2026-12-01T18:00:00.000Z" });
    at("2026-12-01T20:00:00.000Z"); // 04:00 local
    hp.settle(p);
    expect(pet(id).status).toBe("fainted");
    at("2026-12-02T00:00:00.000Z"); // 08:00 local
    hp.settle(p);
    expect(pet(id)).toMatchObject({ status: "dead", died_at: "2026-12-02T00:00:00.000Z" });
  });

  test("rest mode pauses the revive countdown and resumes the time left", () => {
    const { p, id } = faintedPet(); // deadline D0 + 24 h
    at(plus(D0, 6 * H)); // 18 h left
    expect(hp.startRest(p, 1)).toEqual({ ok: true });
    expect(pet(id)).toMatchObject({ revive_deadline: null, revive_remaining_ms: 18 * H });

    at(plus(D0, 6 * H + DAY - 1)); // rest still on; past the old deadline
    hp.settle(p);
    expect(pet(id).status).toBe("fainted");

    at(plus(D0, 6 * H + DAY + H)); // rest ended on its own 1 h ago → 18 h from its end
    hp.settle(p);
    expect(pet(id)).toMatchObject({ status: "fainted", revive_deadline: plus(D0, 6 * H + DAY + 18 * H), revive_remaining_ms: null });
  });

  test("ending rest mode early resumes the countdown from now", () => {
    const { p, id } = faintedPet();
    at(plus(D0, 6 * H));
    hp.startRest(p, 3);
    at(plus(D0, 10 * H));
    expect(hp.endRest(p)).toEqual({ ok: true });
    expect(pet(id).revive_deadline).toBe(plus(D0, 10 * H + 18 * H));
  });

  test("revive is allowed while the countdown is paused", () => {
    const { p, id } = faintedPet();
    at(plus(D0, 6 * H));
    hp.startRest(p, 3);
    at(plus(D0, 30 * H)); // past the original deadline, but paused
    expect(hp.revive(p)).toEqual({ ok: true });
    expect(hp.wake(p)).toBe(true);
    expect(pet(id)).toMatchObject({ status: "alive", hp: 60 });
  });
});

describe("rest mode rules", () => {
  test("once a calendar month, 1, 3 or 7 days (UI · C49); refused while on", () => {
    const p = makeProfile();
    at(D0); // 30 Nov local
    expect(hp.startRest(p, 2)).toEqual({ ok: false, reason: "bad_days" });
    expect(hp.startRest(p, 4)).toEqual({ ok: false, reason: "bad_days" });
    expect(hp.startRest(p, 7)).toEqual({ ok: true });
    expect(hp.startRest(p, 1)).toEqual({ ok: false, reason: "already_on" });
    expect(hp.endRest(p)).toEqual({ ok: true });
    expect(hp.endRest(p)).toEqual({ ok: false, reason: "not_on" });
    expect(hp.startRest(p, 1)).toEqual({ ok: false, reason: "used_this_month" });
    at("2026-12-01T04:00:00.000Z"); // next local month
    expect(hp.startRest(p, 1)).toEqual({ ok: true });
  });

  test("starting rest mode settles first, so earlier windows are charged before the block starts", () => {
    const p = makeProfile();
    const id = makePet(p, D0);
    at(plus(D0, DAY + H));
    hp.startRest(p, 3);
    expect(pet(id).hp).toBe(60);
    expect(windows(id)[0].protected).toBeNull();
  });
});

describe("pets: create on S2 Next, rename, one living pet", () => {
  test("first call creates BOBO with 100 HP, 3 stars, anchored at now(user)", () => {
    const p = makeProfile();
    at(D0);
    const r = hp.nameOrCreatePet(p, "Mochi");
    expect(r).toMatchObject({ ok: true, created: true });
    const row = db.query("SELECT * FROM pets WHERE profile_id = ?").get(p) as any;
    expect(row).toMatchObject({ name: "Mochi", hp: 100, revives_left: 3, status: "alive", window_anchor: D0, born_at: D0, colour: "ginger" });
  });

  test("second call renames; still one pet", () => {
    const p = makeProfile();
    hp.nameOrCreatePet(p, "Mochi");
    expect(hp.nameOrCreatePet(p, "Bun")).toMatchObject({ ok: true, created: false });
    expect(db.query("SELECT name FROM pets WHERE profile_id = ?").all(p)).toEqual([{ name: "Bun" }]);
  });

  test("a demo profile's pet is anchored at its shifted clock", () => {
    const p = makeProfile({ is_demo: 1, clock_offset_ms: 2 * DAY });
    at(D0);
    hp.nameOrCreatePet(p, "BOBO");
    expect((db.query("SELECT window_anchor FROM pets WHERE profile_id = ?").get(p) as any).window_anchor).toBe(plus(D0, 2 * DAY));
  });

  test("after a death, S2 can't make a new pet here (that's 'Welcome a new BOBO', 4-C)", () => {
    const p = makeProfile();
    makePet(p, D0, { status: "dead", died_at: D0, cause: "hunger" });
    expect(hp.nameOrCreatePet(p, "Again")).toEqual({ ok: false, reason: "pet_dead" });
  });
});
