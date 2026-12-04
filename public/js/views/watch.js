// S15 watch simulator (PRD F09, C52; App Flow S15). Always labelled "simulated", with demo data.
// Desktop: beside the phone. Phone: opens from the ⌚ toggle on Home. Seven features on six pages:
// Face (BOBO, HP segments, revive stars, stress face from HRV, next reminder with Done / Later),
// Log (one-tap log with Undo), Activity (detected workout / sleep: Log it / Not me, today's tracked numbers),
// Friends (hug back, a flower for the stone), Clock (pixel flip clock, bedtime look) and Stickers (pack picker).
// Reminders and nudges come from the SAME store as the phone, so Done on the watch updates the phone at once.
// GET /api/watch adds the stress reading, the day's numbers and the chosen sticker pack.
// Canvas Watch boards (yj, 4 Dec 2026): the Face page shows a 5-level stress gauge; when stress is busy or high it
// shows "Stress is rising" with Breathe with BOBO (1 minute, in 4 s and out 6 s, nothing saved). A Dial page shows
// BOBO as watch-face complications (time, BOBO card with HP and next reminder, HP / stars / steps circles).
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el, tabKeys } from "../dom.js";
import { settingsPatch } from "../home_rules.js";
import { breathePhase } from "../body_rules.js";
import { STRESS_LOOKS } from "../pet.js";
import { WATCH_LATER_MINUTES, watchModel } from "../reminder_rules.js";
import { petImage } from "./pet_figure.js";

export const showWatch = (state) => !!(state.user && state.has_pet);

const t = () => copy.watch;
// HRV band → sticker 0 great · 1 good · 2 okay · 3 low (UI · WatchPacks: "the face follows your HRV").
const BAND = { relaxed: 0, calm: 0, steady: 1, busy: 2, high: 3 };
const LEVELS = ["relaxed", "calm", "steady", "busy", "high"];
const RISING = new Set(["busy", "high"]);

export function mountWatch(container, { api, store, toast }) {
  const status = el("p", { class: "visually-hidden", role: "status" });
  let page = "face";
  let info = null; // GET /api/watch
  let detected = [];
  let garden = null;
  let clock24 = true;
  let undo = null; // { logId, type, timer }
  let tick = null;
  let breathe = null; // { start, timer } while Breathe with BOBO runs on the watch

  const say = (text) => { status.textContent = text; };

  async function refresh() {
    if (!store.state.model?.pet) return;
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

  // ---------- pages ----------
  function facePage(w) {
    const level = info?.stress?.level ?? "none";
    const look = STRESS_LOOKS[level] ?? STRESS_LOOKS.none; // 5 levels, as the server (PRD F13)
    // HP and stars from the store (updated at once by phone or watch taps); 10 segments of 10 HP.
    const pet = store.state.model?.pet;
    const segs = pet ? Math.round(pet.hp / 10) : info?.hp_segments ?? 0;
    const stars = pet?.revives_left ?? info?.revives_left ?? 0;
    const pack = t().packs[info?.pack ?? "everyday"];
    const sticker = pack.stickers[BAND[level] ?? 1];
    const reminder = w.reminder
      ? el("section", { class: "watch-reminder", "aria-label": t().reminder }, [
          el("p", { class: "lbl" }, t().upNext),
          el("p", {}, w.reminder.text),
          el("div", { class: "watch-actions" }, [
            el("button", { class: "btn primary", type: "button", onclick: (e) => act(e.currentTarget, () => store.respondReminder(w.reminder.type, "done")) }, t().done),
            el("button", { class: "btn", type: "button", onclick: (e) => act(e.currentTarget, () => store.respondReminder(w.reminder.type, "later", WATCH_LATER_MINUTES), t().snoozed) }, t().later),
          ]),
        ])
      : el("p", { class: "empty" }, t().none);
    if (breathe) return breathePage(w);
    // The 5-level gauge (canvas WatchF2Stress): the current level is marked; the word and HRV say it in text.
    const gauge = level === "none"
      ? el("p", { class: "muted" }, t().noHrv)
      : el("div", { class: "watch-gauge" }, [
          el("div", { class: "gauge-bar", "aria-hidden": "true" }, LEVELS.map((l) => el("span", { class: `lv-${l}${l === level ? " on" : ""}` }))),
          el("p", { class: "muted" }, info?.stress?.hrv != null ? t().hrvLine(look.word, info.stress.hrv) : look.word),
        ]);
    const rising = RISING.has(level)
      ? el("section", { class: "watch-alert", role: "status" }, [
          el("p", { class: "watch-alert-title" }, t().rising),
          info?.stress?.hrv != null ? el("p", { class: "muted" }, t().hrvDropped(info.stress.hrv)) : null,
          el("button", { class: "btn primary", type: "button", onclick: startBreathe }, t().breathe),
        ])
      : null;
    return [
      rising,
      el("div", { class: `watch-face level-${level}` }, [
        // Same face as the phone (emoteFor): fainted, safety, quiet hours and low HP come before the stress face.
        petImage({ emote: w.emote, name: w.name, colour: w.colour, size: "small" }),
        el("p", { class: "watch-sticker" }, sticker),
        el("p", { class: "watch-hp" }, [el("span", { class: "visually-hidden" }, t().hp), t().hpText(w.hpText)]),
        el("div", { class: "hp-segs", role: "img", "aria-label": t().segLabel(segs) }, Array.from({ length: 10 }, (_, i) => el("span", { class: i < segs ? "on" : "" }))),
        el("p", { class: "watch-stars", "aria-label": t().starsLabel(stars) }, t().stars(stars)),
        gauge,
      ]),
      reminder,
    ].filter(Boolean);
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
      el("div", { class: "watch-breathe", role: "timer", "aria-live": "polite" }, [
        petImage({ emote: 9, name: w.name, colour: w.colour, size: "small" }),
        el("p", { class: "watch-alert-title" }, p.phase),
        el("p", { class: "muted" }, t().secondsLeft(p.left)),
      ]),
      el("button", { class: "btn", type: "button", onclick: stopBreathe }, t().stopBreathe),
    ];
  }

  // Dial (canvas WatchF3Face): BOBO as watch-face complications, from the same numbers as the Face page.
  function dialPage(w) {
    const tz = store.state.model?.settings?.timezone;
    const at = info?.now ? new Date(info.now) : new Date(Date.now() + (store.state.model?.clock_offset_ms ?? 0));
    const pet = store.state.model?.pet;
    const segs = pet ? Math.round(pet.hp / 10) : info?.hp_segments ?? 0;
    const stars = pet?.revives_left ?? info?.revives_left ?? 0;
    const look = STRESS_LOOKS[info?.stress?.level ?? "none"] ?? STRESS_LOOKS.none;
    const steps = info?.today?.steps;
    const circle = (label, value) => el("li", { class: "dial-circle", "aria-label": label }, el("span", { "aria-hidden": "true" }, value));
    return [
      el("div", { class: "watch-dial" }, [
        el("p", { class: "dial-date" }, new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", timeZone: tz }).format(at)),
        el("p", { class: "dial-time" }, new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(at)),
        el("section", { class: "dial-card", "aria-label": t().dialCard }, [
          petImage({ emote: w.emote, name: w.name, colour: w.colour, size: "small", still: true }),
          el("div", {}, [
            el("p", {}, [el("b", {}, t().dialName(w.name, look.word)), " ", el("span", { class: "muted" }, t().lv(info?.level ?? 0))]),
            el("div", { class: "hp-segs", role: "img", "aria-label": t().segLabel(segs) }, Array.from({ length: 10 }, (_, i) => el("span", { class: i < segs ? "on" : "" }))),
            el("p", { class: "muted" }, w.reminder ? t().dialNext(w.reminder.text) : t().none),
          ]),
        ]),
        el("ul", { class: "dial-circles" }, [
          circle(t().segLabel(segs), t().dialHp(segs)),
          circle(t().starsLabel(stars), t().stars(stars)),
          circle(steps == null ? t().steps : t().stepsLabel(steps), steps == null ? "·" : t().stepsShort(steps)),
        ]),
      ]),
      el("p", { class: "hint" }, t().dialHow),
    ];
  }

  function logPage() {
    const tiles = t().logTypes.map((x) => el("button", {
      class: "btn watch-log", type: "button",
      onclick: async (e) => {
        const r = await act(e.currentTarget, () => store.log(x.type), t().logged(x.label));
        if (r?.logId) {
          clearTimeout(undo?.timer);
          undo = { logId: r.logId, label: x.label, timer: setTimeout(() => { undo = null; draw(); }, config.undoMs) };
          draw();
        }
      },
    }, [el("span", { "aria-hidden": "true" }, x.icon), x.label]));
    return [
      el("p", { class: "lbl" }, t().quickLog),
      el("div", { class: "watch-grid" }, tiles),
      undo
        ? el("div", { class: "undo-bar watch-undo", role: "status" }, [
            el("span", {}, t().logged(undo.label)),
            el("button", { class: "btn btn-g", type: "button", onclick: async (e) => {
              const id = undo.logId;
              clearTimeout(undo.timer);
              undo = null;
              await act(e.currentTarget, () => store.undoLog(id), copy.log.undone);
              draw();
            } }, copy.log.undo),
          ])
        : el("p", { class: "hint" }, t().oneTap),
    ];
  }

  function activityPage() {
    const d = detected[0];
    const today = info?.today ?? {};
    const row = (k, v) => el("div", {}, [el("dt", {}, k), el("dd", {}, v ?? copy.body.noReading)]);
    return [
      d
        ? el("section", { class: "watch-detected", "aria-label": t().detectedLabel }, [
            el("p", {}, copy.bodyRange.detected(d.kind, d.minutes, d.start_at, store.state.model?.settings?.timezone)),
            el("div", { class: "watch-actions" }, [
              el("button", { class: "btn primary", type: "button", onclick: (e) => answer(e.currentTarget, d, "confirm") }, copy.bodyRange.logIt),
              el("button", { class: "btn", type: "button", onclick: (e) => answer(e.currentTarget, d, "dismiss") }, copy.bodyRange.notMe),
            ]),
          ])
        : null,
      el("p", { class: "lbl" }, t().tracked),
      el("dl", { class: "watch-today" }, [
        row(t().sleep, today.sleep_minutes == null ? null : copy.body.hoursShort(today.sleep_minutes)),
        row(t().exercise, today.workout_minutes == null ? null : t().minutes(today.workout_minutes)),
        row(t().steps, today.steps == null ? null : today.steps.toLocaleString("en-GB")),
      ]),
    ].filter(Boolean);
  }

  async function answer(button, d, action) {
    await act(button, async () => {
      try {
        const r = await api.actOnDetected(d.id, action);
        detected = detected.filter((x) => x.id !== d.id);
        if (r.pet) await store.load({ userId: store.state.model?.user?.id });
        return { ok: true };
      } catch (err) {
        return { error: err?.status ? err.message : copy.errors.connect };
      }
    }, action === "confirm" ? copy.bodyRange.logged(d.kind) : copy.bodyRange.dismissed);
    draw();
  }

  function friendsPage(w) {
    const hugs = w.nudges.map((n) => el("li", {}, [
      el("p", {}, n.text),
      el("button", { class: "btn", type: "button", onclick: (e) => act(e.currentTarget, async () => {
        try {
          await api.sendHug(n.from); // TRD §8: POST /api/nudges { to, type: "hug" }
          await api.readNudge(n.id); // answered on the watch: it leaves the phone too
          await store.load({ userId: store.state.model?.user?.id });
          toast?.(copy.careCircle.hugSent);
          return { ok: true };
        } catch (err) {
          return { error: err?.status ? err.message : copy.errors.connect };
        }
      }) }, t().hugBack),
    ]));
    const f = garden?.featured;
    return [
      hugs.length ? el("ul", { class: "watch-nudges", "aria-label": t().nudges }, hugs) : el("p", { class: "empty" }, t().noHugs),
      f
        ? el("section", { class: "watch-flower" }, [
            el("p", {}, t().flowers(f.name, garden.flowers.length)),
            el("button", { class: "btn", type: "button", disabled: !garden.left_today, onclick: (e) => act(e.currentTarget, async () => {
              try {
                await api.sendFlowers(f.id);
                garden = await api.memorialGarden();
                return { ok: true };
              } catch (err) {
                return { error: err?.status ? err.message : copy.errors.connect };
              }
            }, t().flowerSent).then(draw) }, t().sendFlower),
          ])
        : null,
    ].filter(Boolean);
  }

  function clockPage() {
    const tz = store.state.model?.settings?.timezone;
    const at = info?.now ? new Date(info.now) : new Date(Date.now() + (store.state.model?.clock_offset_ms ?? 0));
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: clock24 ? "h23" : "h12", timeZone: tz })
      .formatToParts(at).map((p) => [p.type, p.value]));
    const hour24 = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: tz }).format(at));
    const night = hour24 >= 21 || hour24 < 6;
    const digits = `${parts.hour}${parts.minute}`.split("");
    return [
      el("div", { class: `flip-clock${night ? " night" : ""}`, role: "timer", "aria-label": t().timeLabel(`${parts.hour}:${parts.minute}`) }, [
        el("p", { class: "lbl", "aria-hidden": "true" }, night ? t().night : t().day(hour24)),
        el("p", { class: "flip-digits", "aria-hidden": "true" }, [
          el("b", {}, digits[0]), el("b", {}, digits[1]), el("span", {}, ":"), el("b", {}, digits[2]), el("b", {}, digits[3]),
        ]),
        el("p", { class: "muted" }, new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: tz }).format(at)),
      ]),
      el("button", { class: "btn btn-g", type: "button", "aria-pressed": String(!clock24), onclick: () => { clock24 = !clock24; draw(); } }, t().twelveHour),
    ];
  }

  function stickersPage() {
    const chosen = info?.pack ?? store.state.model?.settings?.watch_pack ?? "everyday";
    return [
      el("fieldset", { class: "watch-packs" }, [
        el("legend", { class: "lbl" }, t().pickPack),
        ...Object.entries(t().packs).map(([id, pack]) => {
          const input = el("input", { type: "radio", name: "watch-pack", id: `pack-${id}`, value: id, checked: id === chosen });
          input.addEventListener("change", async () => {
            const body = settingsPatch("watch_pack", id);
            if (!body) return;
            try {
              await api.settings(body);
              info = { ...info, pack: id };
              say(t().packSaved(pack.name));
              draw();
            } catch (err) {
              toast?.(err?.status ? err.message : copy.errors.connect);
              draw();
            }
          });
          return el("div", { class: "choice" }, [input, el("label", { for: `pack-${id}` }, [el("b", {}, pack.name), el("small", {}, pack.stickers.join(" · "))])]);
        }),
      ]),
      el("p", { class: "hint" }, t().packHow),
    ];
  }

  function draw() {
    const w = watchModel(store.state.model);
    if (!w) {
      const label = el("p", { class: "watch-label" }, [t().title, el("span", { class: "demo-badge" }, t().simulated)]);
      const m = store.state.model;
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
    const pages = { face: facePage, dial: dialPage, log: logPage, activity: activityPage, friends: friendsPage, clock: clockPage, stickers: stickersPage };
    const nav = el("div", { class: "watch-nav", role: "tablist", "aria-label": t().pagesLabel }, Object.keys(pages).map((id) => el("button", {
      class: "watch-tab", type: "button", role: "tab", id: `watch-tab-${id}`, "aria-controls": "watch-page", "aria-selected": String(id === page), tabindex: id === page ? "0" : "-1",
      onclick: () => { page = id; draw(); refresh(); },
    }, t().pages[id])));
    nav.addEventListener("keydown", (e) => tabKeys(e, nav));
    container.replaceChildren(
      el("h2", { class: "watch-label", id: "watch-title" }, [t().title, el("span", { class: "demo-badge" }, w.label)]),
      nav,
      el("div", { class: "watch-screen", id: "watch-page", role: "tabpanel", "aria-labelledby": `watch-tab-${page}` }, pages[page](w)),
      status,
    );
    if (focusedId) document.getElementById(focusedId)?.focus();
  }

  store.subscribe(draw);
  draw();
  refresh();
  tick = setInterval(refresh, config.watchTickMs);
  return () => { clearInterval(tick); clearInterval(breathe?.timer); };
}
