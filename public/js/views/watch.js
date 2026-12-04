// S15 watch simulator (PRD F09, C52; App Flow S15). Always labelled "simulated", with demo data.
// Desktop: beside the phone. Phone: opens from the ⌚ toggle on Home.
// Canvas Watch boards (4 Dec 2026, every design approved one by one): a black watch with a crown and a cream screen,
// each screen titled in orange with the time. Nine screens:
//   BOBO (room, HP bar, revive stars; low HP "needs care"; fainted → Use a revive star), Stress (BOBO's face follows
//   the stress reading, level card with a slider, "Stress is rising" + Breathe with BOBO), Dial (complications and
//   every complication size), Log (today's counts, logged card with Undo), Activity (detected workout / sleep, Today
//   cards), Up next (reminder, then the after-Done / after-Later screen), Friends (the friend's BOBO in their garden,
//   the memorial garden), Clock (flip tiles, bedtime look, settings saved on the account) and Stickers (sticker face,
//   info face, pack picker).
// Every number comes from the server: GET /api/watch (stress, today's logs, the newest nudge, clock settings, pack)
// and the SAME store as the phone (HP, stars, reminders), so an action on the watch updates the phone at once.
import { assets } from "../assets.js";
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el, tabKeys } from "../dom.js";
import { settingsPatch } from "../home_rules.js";
import { breathePhase } from "../body_rules.js";
import { nudgeLine } from "../friends_rules.js";
import { FLOWERS_SENT } from "../memorial_rules.js";
import { STRESS_LOOKS } from "../pet.js";
import { WATCH_LATER_MINUTES, watchModel } from "../reminder_rules.js";
import { petImage } from "./pet_figure.js";

export const showWatch = (state) => !!(state.user && state.has_pet);

const t = () => copy.watch;
const W = () => config.watch;
// HRV band → sticker 0 great · 1 good · 2 okay · 3 low (UI · WatchPacks: "the face follows your HRV").
const BAND = { relaxed: 0, calm: 0, steady: 1, busy: 2, high: 3 };
const LEVELS = ["relaxed", "calm", "steady", "busy", "high"];
const RISING = new Set(["busy", "high"]);
const PAGES = ["face", "stress", "dial", "log", "activity", "remind", "friends", "clock", "stickers"];

export function mountWatch(container, { api, store, toast }) {
  const status = el("p", { class: "visually-hidden", role: "status" });
  let page = "face";
  let info = null; // GET /api/watch
  let detected = [];
  let garden = null;
  let undo = null; // { logId, type, label, timer }
  let cheer = null; // Watch 6: { kind: "done" | "later", type, hp, at, timer }
  let dialSizes = false;
  let clockSettings = false;
  let face = "sticker"; // Stickers screen: sticker | info | packs
  let tick = null;
  let breathe = null; // { start, timer } while Breathe with BOBO runs on the watch

  const say = (text) => { status.textContent = text; };
  const model = () => store.state.model;
  const tz = () => model()?.settings?.timezone;
  const nowDate = () => (info?.now ? new Date(info.now) : new Date(Date.now() + (model()?.clock_offset_ms ?? 0)));
  const clock24 = () => info?.clock?.h24 ?? model()?.settings?.watch_clock_24h ?? true;
  const nightLook = () => info?.clock?.night_look ?? model()?.settings?.watch_night_look ?? true;
  const hhmm = (d, h24 = true) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: h24 ? "h23" : "h12", timeZone: tz() }).format(d);
  const sprite = (name, cls = "w-art") => el("img", { class: cls, src: assets.room.sprites[name].src, alt: "", draggable: "false" });

  async function refresh() {
    if (!model()?.pet) return;
    const before = JSON.stringify([info, detected, garden]);
    try {
      info = await api.watch();
      if (page === "activity") detected = (await api.detected()).detected;
      if (page === "friends") garden = await api.memorialGarden().catch(() => null);
    } catch {
      // The watch keeps its last face when a refresh fails; the phone shows the error states.
    }
    // The 30 s tick redraws only when something changed, so a keyboard user's focus isn't thrown away.
    if (JSON.stringify([info, detected, garden]) !== before) draw();
  }

  async function act(button, fn, done = t().done) {
    button.disabled = true;
    const r = await fn();
    button.disabled = false;
    say(r?.error ? r.error : done);
    if (r?.error) toast?.(r.error);
    return r;
  }

  // ---------- shared pieces ----------
  const head = (title, cls = "") => el("div", { class: "w-head" }, [
    el("p", { class: `w-title${cls ? ` ${cls}` : ""}` }, title),
    el("p", { class: "w-time" }, hhmm(nowDate(), clock24())),
  ]);
  const card = (children, cls = "") => el("div", { class: `w-card${cls ? ` ${cls}` : ""}` }, children);
  const btn = (label, onclick, secondary = false, attrs = {}) =>
    el("button", { class: `w-btn${secondary ? " s" : ""}`, type: "button", onclick, ...attrs }, label);
  const segBar = (segs, low) => el("div", { class: `w-segs${low ? " low" : ""}`, role: "img", "aria-label": t().segLabel(segs) },
    Array.from({ length: 10 }, (_, i) => el("span", { class: i < segs ? "on" : "" })));
  const stars = (n) => el("span", { class: "w-stars", "aria-hidden": "true" }, Array.from({ length: 3 }, (_, i) => el("span", { class: i < n ? "on" : "" }, t().starIcon)));
  const bobo = (w, emote, cls = "w-bobo", still = false) => el("span", { class: cls }, petImage({ emote, name: w.name, colour: w.colour, size: "small", still }));
  const petState = () => {
    const pet = model()?.pet;
    return { segs: pet ? Math.round(pet.hp / 10) : info?.hp_segments ?? 0, stars: pet?.revives_left ?? info?.revives_left ?? 0, hp: pet?.hp ?? info?.hp ?? 0 };
  };
  const stressNow = () => {
    const level = info?.stress?.level ?? "none";
    return { level, look: STRESS_LOOKS[level] ?? STRESS_LOOKS.none, value: info?.stress?.value ?? null, hrv: info?.stress?.hrv ?? null };
  };
  // The 5-level slider (canvas WatchF2Stress / Packs info face): the knob sits at the stress score, 0–100.
  const slider = (s) => s.value == null
    ? null
    : el("div", { class: "w-slider", role: "img", "aria-label": t().sliderLabel(s.look.word, s.value), style: `--at: ${s.value}%` }, [
        el("span", { class: "w-slider-track", "aria-hidden": "true" }, LEVELS.map((l) => el("span", { class: `lv-${l}` }))),
        el("span", { class: "w-slider-knob", "aria-hidden": "true" }),
      ]);

  // ---------- Watch 5 · Animated BOBO: room, HP bar, revive stars; low HP and fainted ----------
  function facePage(w) {
    const p = petState();
    const fainted = w.status === "fainted";
    const low = fainted || p.hp <= W().lowHp;
    const parts = [head(w.name, low ? "low" : "")];
    if (low) {
      parts.push(bobo(w, w.emote, "w-bobo w-sway"));
    } else {
      parts.push(el("div", { class: "w-room", role: "img", "aria-label": t().roomLabel(w.name) }, [
        sprite("f_base", "w-room-bg"),
        bobo(w, w.emote, "w-bobo w-bob"),
      ]));
    }
    parts.push(el("div", { class: "w-hp" }, [
      el("p", { class: "w-row" }, [
        el("span", { class: `w-h${low ? " low" : ""}` }, t().hpOf(p.segs)),
        el("span", { class: "w-m" }, low ? t().needsCare : (info?.level == null ? "" : t().lv(info.level))),
      ]),
      segBar(p.segs, low),
    ]));
    if (fainted) {
      parts.push(el("p", { class: "w-note" }, t().fainted(w.name)));
      parts.push(btn([el("span", { class: "w-star-ico", "aria-hidden": "true" }, t().starIcon), p.stars ? t().useStar : t().noStars], async (e) => {
        await act(e.currentTarget, async () => {
          try {
            await api.revive();
            await store.load({ userId: model()?.user?.id });
            return { ok: true };
          } catch (err) {
            return { error: err?.status ? err.message : copy.errors.connect };
          }
        }, t().revived(w.name));
        draw();
      }, false, { disabled: !p.stars }));
    } else if (low) {
      parts.push(el("p", { class: "w-note" }, t().aboutToFaint(w.name)));
    } else {
      parts.push(el("p", { class: "w-row", "aria-label": t().starsLabel(p.stars) }, [stars(p.stars), el("span", { class: "w-m" }, t().revivesLeft(p.stars))]));
    }
    return parts;
  }

  // ---------- Watch 2 · Stress: the face follows the stress reading; rising → Breathe with BOBO ----------
  function stressPage(w) {
    if (breathe) return breathePage(w);
    const s = stressNow();
    const rising = RISING.has(s.level);
    return [
      head(rising ? t().heads.stress : "", ""),
      bobo(w, s.level === "none" ? w.emote : s.look.emote, `w-bobo w-big${rising ? " w-shake" : " w-bob"}`),
      rising
        ? card([
            el("p", { class: "w-h" }, t().rising),
            s.hrv != null ? el("p", { class: "w-m" }, t().hrvDropped(s.hrv)) : null,
            slider(s),
          ].filter(Boolean), "w-alert")
        : card(s.level === "none"
          ? [el("p", { class: "w-m" }, t().noHrv)]
          : [
              el("p", { class: "w-row" }, [el("span", { class: "w-h" }, s.look.word), s.hrv != null ? el("span", { class: "w-m" }, t().hrvMs(s.hrv)) : null].filter(Boolean)),
              slider(s),
            ].filter(Boolean)),
      rising ? btn(t().breathe, startBreathe) : el("p", { class: "w-hint" }, t().followsStress),
    ];
  }

  // Breathe with BOBO on the watch: the same 1-minute rhythm as the phone (body_rules.breathePhase).
  function startBreathe() {
    breathe = { start: Date.now(), timer: setInterval(() => {
      if (breathePhase((Date.now() - breathe.start) / 1000).left <= 0) stopBreathe();
      else draw();
    }, config.breatheTickMs) };
    draw();
  }
  function stopBreathe() {
    clearInterval(breathe?.timer);
    breathe = null;
    draw();
  }
  function breathePage(w) {
    const p = breathePhase((Date.now() - breathe.start) / 1000);
    return [
      head(t().heads.stress),
      el("div", { class: "watch-breathe", role: "timer", "aria-live": "polite" }, [
        bobo(w, W().emotes.empty, "w-bobo w-big w-breathe", true),
        el("p", { class: "w-h" }, p.phase),
        el("p", { class: "w-m" }, t().secondsLeft(p.left)),
      ]),
      btn(t().stopBreathe, stopBreathe, true),
    ];
  }

  // ---------- Watch 3 · Dial: BOBO as complications, and every complication size ----------
  function dialPage(w) {
    const p = petState();
    const s = stressNow();
    const steps = info?.today?.steps;
    const at = nowDate();
    const circle = (label, value, cls = "") => el("li", { class: `w-cx${cls ? ` ${cls}` : ""}`, "aria-label": label }, el("b", { "aria-hidden": "true" }, value));
    const name = t().dialName(w.name, s.look.word);
    if (dialSizes) {
      const size = (label, child, cls) => el("figure", { class: `w-size ${cls}` }, [child, el("figcaption", { class: "w-m" }, label)]);
      return [
        head(t().heads.dial),
        el("div", { class: "w-sizes" }, [
          size(t().sizes.circle, el("span", { class: "w-cx" }, bobo(w, w.emote, "w-bobo w-xs", true)), "circle"),
          size(t().sizes.corner, card(bobo(w, w.emote, "w-bobo w-xs", true), "w-corner"), "corner"),
          size(t().sizes.inline, card([el("b", {}, t().dialHp(p.segs)), el("span", { class: "w-m" }, t().hpWord)], "w-inline"), "inline"),
        ]),
        size(t().sizes.rectangle, card([bobo(w, w.emote, "w-bobo w-xs", true), el("b", {}, name)], "w-rect"), "rectangle"),
        el("p", { class: "w-hint" }, t().dialHow),
        btn(t().dialButton, () => { dialSizes = false; draw(); }, true),
      ];
    }
    return [
      el("div", { class: "watch-dial" }, [
        el("div", { class: "w-dial-top" }, [
          el("span", { class: "w-cx", "aria-hidden": "true" }, bobo(w, w.emote, "w-bobo w-xs", true)),
          el("div", { class: "w-dial-time" }, [
            el("p", { class: "w-date" }, new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", timeZone: tz() }).format(at)),
            el("p", { class: "w-clock" }, hhmm(at, clock24())),
          ]),
        ]),
        card([
          el("div", { class: "w-row" }, [bobo(w, w.emote, "w-bobo w-xs", true), el("b", {}, name), el("span", { class: "w-m" }, (info?.level == null ? "" : t().lv(info.level)))]),
          segBar(p.segs, p.hp <= W().lowHp),
          el("p", { class: "w-m" }, w.reminder ? t().dialNext(w.reminder.text) : t().none),
        ], "w-dial-card"),
        el("ul", { class: "w-cxs" }, [
          circle(t().segLabel(p.segs), t().dialHp(p.segs), "hp"),
          circle(t().starsLabel(p.stars), t().stars(p.stars), "star"),
          circle(steps == null ? t().steps : t().stepsLabel(steps), steps == null ? "·" : t().stepsShort(steps), "steps"),
        ]),
      ]),
      btn(t().sizesButton, () => { dialSizes = true; draw(); }, true),
    ];
  }

  // ---------- Watch 4 · Quick log: today's counts; logged card with Undo ----------
  const countText = (type) => {
    const c = info?.logs_today?.[type];
    if (!c) return "";
    return type === "exercise" ? t().exerciseMinutes(c.minutes, c.count) : t().countOf(c.count, c.goal);
  };
  function logPage(w) {
    if (undo) {
      const c = info?.logs_today?.[undo.type];
      return [
        head(undo.label),
        el("div", { class: "w-logged" }, [bobo(w, W().logEmotes[undo.type] ?? w.emote, "w-bobo w-big w-hop"), el("span", { class: "w-plus", "aria-hidden": "true" }, t().plusOne)]),
        card([
          el("p", { class: "w-h" }, t().logged(undo.label)),
          c ? el("p", { class: "w-m" }, undo.type === "exercise" ? t().exerciseMinutes(c.minutes, c.count) : t().countToday(c.count, c.goal)) : null,
        ].filter(Boolean), "w-undo"),
        btn(copy.log.undo, async (e) => {
          const id = undo.logId;
          clearTimeout(undo.timer);
          undo = null;
          await act(e.currentTarget, () => store.undoLog(id), copy.log.undone);
          await refresh();
          draw();
        }, true),
      ];
    }
    const tiles = t().logTypes.map((x) => el("button", {
      class: "w-tile", type: "button", id: `watch-log-${x.type}`,
      onclick: async (e) => {
        const r = await act(e.currentTarget, () => store.log(x.type), t().logged(x.label));
        if (r?.logId) {
          clearTimeout(undo?.timer);
          undo = { logId: r.logId, type: x.type, label: x.label, timer: setTimeout(() => { undo = null; draw(); }, config.undoMs) };
          await refresh();
          draw();
        }
      },
    }, [
      el("span", { class: "w-ico", "aria-hidden": "true" }, W().logArt[x.type] ? sprite(W().logArt[x.type]) : x.icon),
      el("span", { class: "w-tile-text" }, [el("b", {}, x.label), el("small", {}, countText(x.type))]),
    ]));
    return [
      head(t().heads.log),
      el("div", { class: "w-tiles" }, tiles),
      bobo(w, w.emote, "w-bobo w-sm w-bob"),
      el("p", { class: "w-hint" }, t().oneTap),
    ];
  }

  // ---------- Watch 1 · Activity: detected workout / sleep, then Today ----------
  function activityPage(w) {
    const d = detected[0];
    const today = info?.today ?? {};
    const row = (icon, label, value) => card([
      el("p", { class: "w-row" }, [el("span", { class: "w-row-l" }, [el("span", { class: "w-ico", "aria-hidden": "true" }, icon), label]), el("span", { class: "w-auto" }, t().auto)]),
      el("p", { class: "w-big-num" }, value ?? copy.body.noReading),
    ], "w-today");
    const todayCards = [
      head(t().heads.today),
      row(sprite("moon"), t().sleep, today.sleep_minutes == null ? null : copy.body.hoursShort(today.sleep_minutes)),
      row(t().exerciseIcon, t().exercise, today.workout_minutes == null ? null : t().minutes(today.workout_minutes)),
      row(t().stepsIcon, t().activity, today.steps == null ? null : today.steps.toLocaleString("en-GB")),
      el("p", { class: "w-hint" }, t().fromHealth),
    ];
    if (!d) return todayCards;
    return [
      head(t().heads.activity),
      bobo(w, W().emotes.detected, "w-bobo w-sm w-bob"),
      card([
        el("span", { class: "w-ico", "aria-hidden": "true" }, d.kind === "sleep" ? sprite("moon") : t().exerciseIcon),
        el("div", {}, [el("b", {}, t().detectedKinds[d.kind] ?? d.kind), el("p", { class: "w-m" }, t().detectedLine(d.minutes, hhmm(new Date(d.start_at))))]),
      ], "w-detected"),
      el("p", { class: "visually-hidden" }, copy.bodyRange.detected(d.kind, d.minutes, d.start_at, tz())),
      btn(copy.bodyRange.logIt, (e) => answer(e.currentTarget, d, "confirm")),
      btn(copy.bodyRange.notMe, (e) => answer(e.currentTarget, d, "dismiss"), true),
      ...todayCards,
    ];
  }

  async function answer(button, d, action) {
    await act(button, async () => {
      try {
        const r = await api.actOnDetected(d.id, action);
        detected = detected.filter((x) => x.id !== d.id);
        if (r.pet) await store.load({ userId: model()?.user?.id });
        return { ok: true };
      } catch (err) {
        return { error: err?.status ? err.message : copy.errors.connect };
      }
    }, action === "confirm" ? copy.bodyRange.logged(d.kind) : copy.bodyRange.dismissed);
    await refresh();
    draw();
  }

  // ---------- Watch 6 · Smart reminders: Up next, then BOBO's after-Done / after-Later screen ----------
  function showCheer(c) {
    clearTimeout(cheer?.timer);
    cheer = { ...c, timer: setTimeout(() => { cheer = null; draw(); }, W().cheerMs) };
    draw();
  }
  function remindPage(w) {
    if (cheer?.kind === "done") {
      const c = info?.logs_today?.[cheer.type];
      const kind = t().cheerKinds[cheer.type];
      const line = [cheer.hp ? t().cheerHp(cheer.hp) : null, c?.goal && kind ? t().cheerCount(kind, c.count, c.goal) : null].filter(Boolean).join(" · ");
      return [
        el("div", { class: "w-cheer" }, [
          el("span", { class: "w-hearts", "aria-hidden": "true" }, [t().heart, t().heart, t().heart].map((h) => el("span", {}, h))),
          bobo(w, W().emotes.done, "w-bobo w-big w-hop"),
          el("p", { class: "w-h" }, t().cheers[cheer.type] ?? t().cheers.custom),
          line ? el("p", { class: "w-m" }, line) : null,
        ].filter(Boolean)),
      ];
    }
    if (cheer?.kind === "later") {
      return [
        el("div", { class: "w-cheer" }, [
          bobo(w, W().emotes.later, "w-bobo w-big w-bob"),
          el("p", { class: "w-h" }, t().okay),
          el("p", { class: "w-m" }, t().askAgain(cheer.at)),
          card(el("p", { class: "w-m" }, t().snoozedFor(WATCH_LATER_MINUTES)), "w-chip"),
        ]),
      ];
    }
    const r = w.reminder;
    const due = model()?.reminders_due?.[0];
    if (!r) return [head(t().heads.remind), bobo(w, W().emotes.empty, "w-bobo w-big w-bob"), el("p", { class: "w-note" }, t().none)];
    const art = W().reminderArt[r.type];
    return [
      head(t().heads.remind),
      card([
        el("span", { class: "w-ico", "aria-hidden": "true" }, art ? sprite(art) : bobo(w, W().reminderEmote, "w-bobo w-xs", true)),
        el("div", {}, [
          due?.slot ? el("p", { class: "w-m" }, t().slotLine(due.slot, t().reminderKinds[r.type] ?? t().reminderKinds.custom)) : null,
          el("p", { class: "w-h" }, r.text),
        ].filter(Boolean)),
      ], "w-remind"),
      btn(t().done, async (e) => {
        const type = r.type;
        const res = await act(e.currentTarget, () => store.respondReminder(type, "done"));
        if (res?.error) return draw();
        await refresh();
        showCheer({ kind: "done", type, hp: res?.log?.hp_given ?? 0 });
      }),
      btn(t().later, async (e) => {
        const res = await act(e.currentTarget, () => store.respondReminder(r.type, "later", WATCH_LATER_MINUTES), t().snoozed);
        if (res?.error) return draw();
        showCheer({ kind: "later", type: r.type, at: hhmm(new Date(nowDate().getTime() + WATCH_LATER_MINUTES * 60_000), clock24()) });
      }, true),
      el("p", { class: "w-hint" }, t().smart),
    ];
  }

  // ---------- Friends: the friend's BOBO in their garden (hug back); the memorial garden (send a flower) ----------
  function friendsPage() {
    const f = info?.friend;
    const g = garden?.featured;
    const parts = [head(t().heads.friends)];
    if (f) {
      parts.push(el("div", { class: "w-scene", role: "img", "aria-label": t().friendLabel(f.from) }, [
        el("img", { class: "w-scene-bg", src: assets.island[0].src, alt: "", draggable: "false" }),
        el("span", { class: "w-scene-pet" }, [
          el("span", { class: "w-hearts", "aria-hidden": "true" }, [t().heart, t().heart].map((h) => el("span", {}, h))),
          petImage({ emote: W().emotes.hug, name: f.pet?.name ?? f.from, colour: f.pet?.colour ?? undefined, size: "small" }),
          el("span", { class: "w-name" }, f.from),
        ]),
      ]));
      parts.push(el("p", { class: "w-m w-center" }, f.type === "hug" ? t().hugLine(f.from) : nudgeLine(f)));
      parts.push(btn([el("span", { "aria-hidden": "true" }, t().heart), t().hugBack], (e) => act(e.currentTarget, async () => {
        try {
          await api.sendHug(f.from); // TRD §8: POST /api/nudges { to, type: "hug" }
          await api.readNudge(f.id); // answered on the watch: it leaves the phone too
          await store.load({ userId: model()?.user?.id });
          await refresh();
          toast?.(copy.careCircle.hugSent);
          return { ok: true };
        } catch (err) {
          return { error: err?.status ? err.message : copy.errors.connect };
        }
      })));
    } else {
      parts.push(el("p", { class: "w-note" }, t().noHugs));
    }
    if (g) {
      parts.push(el("p", { class: "w-title w-sub" }, t().heads.garden));
      parts.push(el("div", { class: "w-scene garden", role: "img", "aria-label": t().gardenLabel(g.name), style: `--stone-x: ${assets.memorialScene.stone.x}; --stone-y: ${assets.memorialScene.stone.y}; --stone-w: ${assets.memorialScene.stone.w}; --scene-ratio: ${assets.memorialScene.size.h / assets.memorialScene.size.w}` }, [
        el("img", { class: "w-scene-bg", src: assets.memorialScene.src, alt: "", draggable: "false" }),
        el("span", { class: "w-scene-rest" }, petImage({ emote: W().emotes.resting, name: g.name, colour: g.colour ?? undefined, size: "small", still: true })),
        el("span", { class: "w-name" }, t().flowers(g.name, garden.flowers.length)),
      ]));
      parts.push(btn(t().sendFlower, (e) => act(e.currentTarget, async () => {
        try {
          await api.sendFlowers(g.id);
          document.dispatchEvent(new CustomEvent(FLOWERS_SENT, { detail: { from: "watch" } })); // the phone garden reloads
          garden = await api.memorialGarden();
          return { ok: true };
        } catch (err) {
          return { error: err?.status ? err.message : copy.errors.connect };
        }
      }, t().flowerSent).then(draw), false, { disabled: !garden.left_today, "data-sfx": "flower" }));
    }
    return parts;
  }

  // ---------- Watch 7 · Pixel flip clock: day and bedtime looks; 12h / 24h and night look saved on the account ----------
  async function saveClock(key, value) {
    const body = settingsPatch(key, value);
    if (!body) return;
    try {
      await api.settings(body);
      info = { ...info, clock: { h24: clock24(), night_look: nightLook(), [key === "watch_clock_24h" ? "h24" : "night_look"]: value } };
      say(t().clockSaved);
    } catch (err) {
      toast?.(err?.status ? err.message : copy.errors.connect);
    }
    draw();
  }
  function clockPage(w) {
    const at = nowDate();
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: clock24() ? "h23" : "h12", timeZone: tz() })
      .formatToParts(at).map((p) => [p.type, p.value]));
    const hour24 = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: tz() }).format(at));
    // Bedtime = the user's own quiet hours (server's quiet_now), when the night look is on.
    const night = nightLook() && !!model()?.quiet;
    const digits = `${parts.hour}${parts.minute}`.split("");
    const choice = (label, on, onclick) => el("button", { class: `w-choice${on ? " on" : ""}`, type: "button", "aria-pressed": String(on), onclick }, label);
    return [
      el("div", { class: `w-clockface${night ? " night" : ""}`, role: "timer", "aria-label": t().timeLabel(`${parts.hour}:${parts.minute}`) }, [
        bobo(w, night ? W().emotes.clockNight : W().emotes.clockDay, "w-bobo w-sm w-bob", night),
        el("p", { class: "w-greet", "aria-hidden": "true" }, night ? t().night : t().day(hour24)),
        el("p", { class: "w-flips", "aria-hidden": "true" }, [
          el("b", { class: "w-flip" }, digits[0]), el("b", { class: "w-flip" }, digits[1]), el("span", {}, ":"), el("b", { class: "w-flip" }, digits[2]), el("b", { class: "w-flip" }, digits[3]),
        ]),
        el("div", { class: "w-clock-tools" }, [
          el("button", { class: "w-mini", type: "button", "aria-pressed": String(!clock24()), onclick: () => saveClock("watch_clock_24h", !clock24()) }, clock24() ? t().h24 : t().h12),
          el("button", { class: "w-mini", type: "button", "aria-expanded": String(clockSettings), "aria-label": t().settingsButton, onclick: () => { clockSettings = !clockSettings; draw(); } }, el("span", { "aria-hidden": "true" }, night ? t().night.slice(0, 1) : t().day(hour24).slice(0, 1))),
        ]),
        el("p", { class: "w-m" }, new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: tz() }).format(at)),
      ]),
      clockSettings
        ? card([
            el("p", { class: "w-h" }, t().settingsTitle),
            el("p", { class: "w-m" }, t().digitsFlip),
            el("div", { class: "w-choices" }, [choice(t().h12, !clock24(), () => saveClock("watch_clock_24h", false)), choice(t().h24, clock24(), () => saveClock("watch_clock_24h", true))]),
            el("p", { class: "w-m" }, t().nightLook),
            el("div", { class: "w-choices" }, [choice(t().atBedtime, nightLook(), () => saveClock("watch_night_look", true)), choice(t().off, !nightLook(), () => saveClock("watch_night_look", false))]),
          ], "w-settings")
        : null,
    ].filter(Boolean);
  }

  // ---------- Sticker packs: sticker face, info face, pack picker ----------
  function stickersPage(w) {
    const chosen = info?.pack ?? model()?.settings?.watch_pack ?? "everyday";
    const s = stressNow();
    const band = BAND[s.level] ?? 1;
    const pack = t().packs[chosen] ?? t().packs.everyday;
    const sticker = pack.stickers[band];
    const emote = (W().packEmotes[chosen] ?? W().packEmotes.everyday)[band];
    const measured = info?.stress?.measured_at ? hhmm(new Date(info.stress.measured_at)) : null;
    const tabs = el("div", { class: "w-faces", role: "group", "aria-label": t().facesLabel }, Object.entries(t().faces).map(([id, label]) =>
      el("button", { class: `w-choice${face === id ? " on" : ""}`, type: "button", "aria-pressed": String(face === id), onclick: () => { face = id; draw(); } }, label)));
    if (face === "packs") {
      return [
        tabs,
        el("fieldset", { class: "w-packs watch-packs" }, [
          el("legend", { class: "w-title" }, t().heads.stickers),
          ...Object.entries(t().packs).map(([id, p]) => {
            const input = el("input", { type: "radio", name: "watch-pack", id: `pack-${id}`, value: id, checked: id === chosen, class: "visually-hidden" });
            input.addEventListener("change", async () => {
              const body = settingsPatch("watch_pack", id);
              if (!body) return;
              try {
                await api.settings(body);
                info = { ...info, pack: id };
                say(t().packSaved(p.name));
              } catch (err) {
                toast?.(err?.status ? err.message : copy.errors.connect);
              }
              draw();
            });
            return el("div", { class: "w-pack" }, [input, el("label", { for: `pack-${id}`, class: `w-card w-pack-row${id === chosen ? " on" : ""}` }, [
              petImage({ emote: W().packIcons[id], name: t().packIconLabel(p.name), size: "small", still: true }),
              el("span", { class: "w-pack-name" }, [el("b", {}, p.name), el("small", {}, p.stickers.join(" · "))]),
              id === chosen ? el("span", { class: "w-tick", "aria-hidden": "true" }, t().chosen) : null,
            ].filter(Boolean))]);
          }),
        ]),
        el("p", { class: "w-hint" }, t().turnCrown),
        el("p", { class: "w-hint" }, [el("b", {}, t().howPacks), " ", t().packHow]),
      ];
    }
    if (face === "info") {
      const p = petState();
      const water = info?.logs_today?.water;
      const steps = info?.today?.steps;
      const at = nowDate();
      return [
        tabs,
        el("div", { class: "w-dial-top" }, [
          el("span", { class: "w-icons", "aria-hidden": "true" }, [sprite("bowl"), sprite("cup")]),
          el("div", { class: "w-dial-time" }, [
            el("p", { class: "w-date" }, new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", timeZone: tz() }).format(at)),
            el("p", { class: "w-clock" }, hhmm(at, clock24())),
          ]),
        ]),
        card([
          el("div", { class: "w-row" }, [petImage({ emote, name: w.name, colour: w.colour, size: "small", still: true }), el("div", {}, [el("b", {}, sticker), el("p", { class: "w-m" }, t().infoLine(measured ?? hhmm(at, clock24()), s.hrv))])]),
          slider(s),
        ].filter(Boolean), "w-info"),
        el("ul", { class: "w-cxs" }, [
          el("li", { class: "w-cx hp", "aria-label": t().segLabel(p.segs) }, el("b", { "aria-hidden": "true" }, String(p.hp))),
          el("li", { class: "w-cx", "aria-label": water ? t().countToday(water.count, water.goal) : t().steps }, el("b", { "aria-hidden": "true" }, [sprite("cup"), water ? t().countShort(water.count, water.goal) : "·"])),
          el("li", { class: "w-cx steps", "aria-label": steps == null ? t().steps : t().stepsLabel(steps) }, el("b", { "aria-hidden": "true" }, steps == null ? "·" : t().stepsShort(steps))),
        ]),
      ];
    }
    return [
      tabs,
      el("div", { class: "w-sticker" }, petImage({ emote, name: w.name, colour: w.colour, size: "small" })),
      card([
        el("p", { class: "w-h" }, t().stickerLine(s.hrv, sticker)),
        measured ? el("p", { class: "w-m" }, t().updated(measured)) : el("p", { class: "w-m" }, t().noHrv),
      ], "w-center"),
    ];
  }

  function draw() {
    const w = watchModel(model());
    if (!w) {
      const label = el("p", { class: "watch-label" }, [t().title, el("span", { class: "demo-badge" }, t().simulated)]);
      const m = model();
      // After a death, until a new BOBO comes: a reminder to welcome one on the phone; no tabs, no buttons (yj, 4 Dec 2026).
      // Quiet hours never mention the death (PRD F14).
      const last = m?.last_pet?.status === "dead" ? m.last_pet : null;
      if (!last) return container.replaceChildren(label);
      container.replaceChildren(label, el("div", { class: "watch-screen watch-rests", role: "status" }, m.quiet
        ? [el("p", {}, copy.memorial.quietNote)]
        : [
          petImage({ emote: 9, name: last.name, colour: last.colour ?? undefined, size: "small", still: true }),
          el("p", {}, copy.home.rests(last.name)),
          el("p", { class: "watch-rests-ask" }, t().welcomeOnPhone),
        ]));
      return;
    }
    const focusedId = container.contains(document.activeElement) ? document.activeElement.id : null;
    const pages = { face: facePage, stress: stressPage, dial: dialPage, log: logPage, activity: activityPage, remind: remindPage, friends: friendsPage, clock: clockPage, stickers: stickersPage };
    const nav = el("div", { class: "watch-nav", role: "tablist", "aria-label": t().pagesLabel }, PAGES.map((id) => el("button", {
      class: "watch-tab", type: "button", role: "tab", id: `watch-tab-${id}`, "aria-controls": "watch-page", "aria-selected": String(id === page), tabindex: id === page ? "0" : "-1",
      onclick: () => { page = id; draw(); refresh(); },
    }, t().pages[id])));
    nav.addEventListener("keydown", (e) => tabKeys(e, nav));
    const night = page === "clock" && nightLook() && !!model()?.quiet;
    container.replaceChildren(
      el("h2", { class: "watch-label", id: "watch-title" }, [t().title, el("span", { class: "demo-badge" }, w.label)]),
      nav,
      el("div", { class: "watch-device" }, [
        el("span", { class: "watch-crown", "aria-hidden": "true" }),
        el("span", { class: "watch-button", "aria-hidden": "true" }),
        el("div", { class: `watch-screen w-page-${page}${night ? " night" : ""}`, id: "watch-page", role: "tabpanel", "aria-labelledby": `watch-tab-${page}` }, pages[page](w)),
      ]),
      status,
    );
    if (focusedId) document.getElementById(focusedId)?.focus();
  }

  // A flower sent on the phone: reload the watch garden from the server now, not at the next 30 s tick.
  async function heard(e) {
    if (e.detail?.from === "watch" || (page !== "friends" && !garden)) return;
    const next = await api.memorialGarden().catch(() => garden);
    if (JSON.stringify(next) !== JSON.stringify(garden)) {
      garden = next;
      draw();
    }
  }
  document.addEventListener(FLOWERS_SENT, heard);

  store.subscribe(draw);
  draw();
  refresh();
  tick = setInterval(refresh, config.watchTickMs);
  return () => { document.removeEventListener(FLOWERS_SENT, heard); clearInterval(tick); clearInterval(breathe?.timer); clearTimeout(undo?.timer); clearTimeout(cheer?.timer); };
}
