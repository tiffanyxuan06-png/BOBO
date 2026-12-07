// S15 watch simulator (5 Dec, Tiffany: back to the 4-page watch — Home · Health · Check-in · Reminders — with the
// team's one-time reminders on Reminders, every page fitting the screen and swipe left / right between pages) (PRD F09, C52; App Flow S15). Always labelled "simulated", with demo data.
// Desktop: beside the phone. Second device: alone at /watch with the same account (dual device, 4 Dec 2026).
// Four sections from the watch design brief (Tiffany, 4 Dec 2026): quick things on the wrist, details on the phone.
//   Home      – date, big time, battery (when the device shares it), BOBO and how it feels, rings for steps toward
//               the daily goal, active minutes and energy (HP). BOBO celebrates the step goal and suggests a break.
//   Health    – live stress (an estimate), steps, active minutes, calories (estimated from steps), sleep, a detected
//               activity to confirm, and Start / Stop an activity by hand. No heart rate: the watch data has none.
//   Check-in  – six BOBO mood faces; one tap saves the same check-in as the phone (POST /api/moods).
//   Reminders – the next reminder with Done / Later and BOBO's reaction; how many more wait.
// Clock, Friends (hug + memorial), Dial and Sticker packs live on the phone. Look: the canvas wireframe style.
// Every number comes from the server: GET /api/watch and the SAME store as the phone (HP, stars, reminders).
import { assets } from "../assets.js";
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el, tabKeys } from "../dom.js";
import { breathePhase } from "../body_rules.js";
import { MOODS, STRESS_LOOKS } from "../pet.js";
import { dropLeadEmoji, WATCH_LATER_MINUTES, watchModel } from "../reminder_rules.js";
import { petImage } from "./pet_figure.js";
import { colourFriend, HUG_MOMENT_MS, hugPair } from "./hug_moment.js";

export const showWatch = (state) => !!(state.user && state.has_pet);

const t = () => copy.watch;
const W = () => config.watch;
const RISING = new Set(["busy", "high"]);
const PAGES = ["face", "health", "checkin", "remind"];
// Your one-time reminders that already popped up on this page, so each buzzes once (kept across Home redraws).
const alerted = new Set();

/** Estimates shown as "≈" / "est." on the watch (no calorie or distance sensor in the demo data). */
export const estimates = (steps) => ({ kcal: Math.round(steps * 0.04), km: Math.round(steps * 0.00075 * 10) / 10 });

export function mountWatch(container, { api, store, toast }) {
  const status = el("p", { class: "visually-hidden", role: "status" });
  let page = "face";
  let info = null; // GET /api/watch
  let detected = [];
  let cheer = null; // Reminders: { kind: "done" | "later", type, hp, at, timer }
  let checked = null; // Check-in: { mood, timer } after a tap
  let activity = null; // Health: { start, timer } while a manual activity runs
  let battery = null; // { level } when navigator.getBattery exists
  let tick = null;
  let breathe = null; // { start, timer } while Breathe with BOBO runs on the watch
  let firstData = true; // the first GET /api/watch since this watch opened
  let alert = null; // the one-time reminder popping up over any screen: { id, label, time }
  let alarm = null; // timer for the next one-time reminder today
  let buzzing = null; // timer while the watch frame shakes
  let hug = null; // a friend's hug: { from, timer } while both BOBOs hug on the watch (yj, 7 Dec 2026)

  const say = (text) => { status.textContent = text; };
  const model = () => store.state.model;
  const tz = () => model()?.settings?.timezone;
  const nowDate = () => (info?.now ? new Date(info.now) : new Date(Date.now() + (model()?.clock_offset_ms ?? 0)));
  const clock24 = () => info?.clock?.h24 ?? model()?.settings?.watch_clock_24h ?? true;
  const hhmm = (d, h24 = true) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: h24 ? "h23" : "h12", timeZone: tz() }).format(d);
  const shortDate = (d) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: tz() }).format(d);
  const sprite = (name, cls = "w-art") => el("img", { class: cls, src: assets.room.sprites[name].src, alt: "", draggable: "false" });

  // The device's own battery (a second phone at /watch); nothing is shown when the browser doesn't share it.
  globalThis.navigator?.getBattery?.().then((b) => {
    const set = () => { battery = { level: Math.round(b.level * 100) }; if (page === "face") draw(); };
    set();
    b.addEventListener?.("levelchange", set);
  }).catch(() => {});

  // On a phone the watch is in the page but hidden by CSS (it shows beside the phone on desktop, or alone at /watch).
  // While hidden it doesn't fetch, so it can't poll the server or buzz the phone with a reminder nobody sees (QA 5 Dec).
  const shown = () => !container.getClientRects || container.getClientRects().length > 0;
  async function refresh() {
    if (!model()?.pet || !shown()) return;
    const before = JSON.stringify([info, detected]);
    try {
      info = await api.watch();
      if (page === "health") detected = (await api.detected()).detected;
    } catch {
      // The watch keeps its last face when a refresh fails; the phone shows the error states.
    }
    // Redraw only when something changed, so a keyboard user's focus isn't thrown away.
    const popped = checkAlerts();
    if (popped || JSON.stringify([info, detected]) !== before) draw();
    scheduleAlarm();
  }


  // One-time reminders (team decision, 5 Dec 2026): set on the phone for today, they're on the watch at once.
  // When one's time comes it pops up over whatever screen is open, with a small, short buzz, once.
  function checkAlerts() {
    // A reload forgets what already popped up: skip reminders that were overdue before this watch opened.
    // They're still in Reminders and the phone's Up next.
    if (firstData && info) {
      firstData = false;
      const now = Date.parse(info.now);
      for (const r of info.reminders_today ?? []) if (r.due && now - Date.parse(r.remind_at) > W().alertLateMs) alerted.add(r.id);
    }
    const fresh = (info?.reminders_today ?? []).find((r) => r.due && !alerted.has(r.id));
    if (!fresh) return false;
    alerted.add(fresh.id);
    alert = { id: fresh.id, label: fresh.label, time: fresh.time };
    globalThis.navigator?.vibrate?.(W().alertVibrate);
    clearTimeout(buzzing?.timer);
    buzzing = { timer: setTimeout(() => { buzzing = null; draw(); }, W().alertBuzzMs) };
    say(`${t().alertHead}: ${fresh.label}`);
    return true;
  }
  function scheduleAlarm() {
    clearTimeout(alarm);
    const now = info?.now ? Date.parse(info.now) : null;
    const next = (info?.reminders_today ?? []).filter((r) => !r.due && now != null && Date.parse(r.remind_at) > now)
      .map((r) => Date.parse(r.remind_at) - now)
      .sort((a, b) => a - b)[0];
    if (next != null) alarm = setTimeout(refresh, Math.min(next + W().alertLeadMs, W().maxTimerMs));
  }
  async function answerAlert(button, reply) {
    const a = alert;
    const res = await act(button, () => store.respondReminder("custom", reply, reply === "later" ? WATCH_LATER_MINUTES : undefined, a.id), reply === "later" ? t().snoozed : t().done);
    if (!res || res.error) return draw();
    alert = null;
    await refresh();
    draw();
  }
  // The hug moment on the watch: its plain cream screen, date and time on top, the two BOBOs hugging. Tap closes it.
  function onHug(e) {
    const from = e.detail?.from;
    if (!from || !model()?.pet) return;
    clearTimeout(hug?.timer);
    hug = { from, timer: setTimeout(() => { hug = null; draw(); }, HUG_MOMENT_MS) };
    globalThis.navigator?.vibrate?.(W().alertVibrate);
    clearTimeout(buzzing?.timer);
    buzzing = { timer: setTimeout(() => { buzzing = null; draw(); }, W().alertBuzzMs) };
    say(t().hugFrom(from));
    draw();
  }
  function hugCard() {
    const at = nowDate();
    const pair = hug.pair ??= hugPair(model()?.pet, hug.from); // kept across redraws so the walk-in plays once
    if (!hug.coloured) { hug.coloured = true; colourFriend(pair, api, hug.from); }
    return el("button", { class: "w-popup w-hug", type: "button", "aria-label": t().hugFrom(hug.from), onclick: () => { clearTimeout(hug.timer); hug = null; draw(); } }, [
      el("span", { class: "w-hug-time" }, [el("span", { class: "w-date" }, shortDate(at)), el("span", { class: "w-clock" }, hhmm(at, clock24()))]),
      pair,
      el("span", { class: "w-hug-tag" }, t().hugFrom(hug.from)),
    ]);
  }
  function alertCard() {
    return el("div", { class: "w-popup", role: "alertdialog", "aria-labelledby": "w-alert-title", "aria-describedby": "w-alert-time" }, [
      el("p", { class: "w-m", id: "w-alert-time" }, [t().alertHead, " · ", t().alertTime(alert.time)]),
      el("p", { class: "w-h", id: "w-alert-title" }, alert.label),
      el("div", { class: "w-pair" }, [
        btn(t().done, (e) => answerAlert(e.currentTarget, "done")),
        btn(t().later, (e) => answerAlert(e.currentTarget, "later"), true),
      ]),
      el("button", { class: "w-alert-close", type: "button", "aria-label": t().alertCloseLabel, onclick: () => { alert = null; draw(); } }, t().alertClose),
    ]);
  }

  // One action at a time: a store update redraws the watch with fresh, enabled buttons mid-request,
  // so without this a double tap saves twice (QA 5 Dec). Returns null when a tap is ignored.
  let busy = false;
  async function act(button, fn, done = t().done) {
    if (busy) return null;
    busy = true;
    button.disabled = true;
    const r = await fn().finally(() => { busy = false; });
    button.disabled = false;
    say(r?.error ? r.error : done);
    if (r?.error) toast?.(r.error);
    return r;
  }
  const tryApi = (fn) => async () => {
    try {
      await fn();
      return { ok: true };
    } catch (err) {
      return { error: err?.status ? err.message : copy.errors.connect };
    }
  };
  const go = (id) => { page = id; draw(); refresh(); };

  // ---------- shared pieces (canvas wireframe style: cream cards, ink outline, pixel heads, rust buttons) ----------
  const head = (title, cls = "") => el("div", { class: "w-head" }, [
    el("p", { class: `w-title${cls ? ` ${cls}` : ""}` }, title),
    el("p", { class: "w-time" }, hhmm(nowDate(), clock24())),
  ]);
  const card = (children, cls = "") => el("div", { class: `w-card${cls ? ` ${cls}` : ""}` }, children);
  const btn = (label, onclick, secondary = false, attrs = {}) =>
    el("button", { class: `w-btn${secondary ? " s" : ""}`, type: "button", onclick, ...attrs }, label);
  const bobo = (w, emote, cls = "w-bobo", still = false) => el("span", { class: cls }, petImage({ emote, name: w.name, colour: w.colour, size: "small", still }));
  const petState = () => {
    const pet = model()?.pet;
    return { segs: pet ? Math.round(pet.hp / 10) : info?.hp_segments ?? 0, stars: pet?.revives_left ?? info?.revives_left ?? 0, hp: pet?.hp ?? info?.hp ?? 0 };
  };
  const stressNow = () => {
    const level = info?.stress?.level ?? "none";
    return { level, look: STRESS_LOOKS[level] ?? STRESS_LOOKS.none, value: info?.stress?.value ?? null, hrv: info?.stress?.hrv ?? null };
  };
  // A progress ring: --p is 0–100 (CSS conic-gradient); the label is read out, the number is shown.
  const ring = (label, value, p, cls) => el("li", { class: `w-ring ${cls}`, style: `--p: ${Math.max(0, Math.min(100, p))}`, "aria-label": label }, [
    el("b", { "aria-hidden": "true" }, value),
    el("small", { "aria-hidden": "true" }, t().ringNames[cls]),
  ]);

  // ---------- Home ----------
  function facePage(w) {
    const p = petState();
    const s = stressNow();
    const at = nowDate();
    const today = info?.today ?? {};
    const goal = W().stepGoal;
    const steps = today.steps ?? null;
    const active = today.workout_minutes ?? null;
    const fainted = w.status === "fainted";
    const low = fainted || p.hp <= W().lowHp;
    const goalDone = steps != null && steps >= goal;
    const rising = RISING.has(s.level);
    // BOBO's reaction: celebrate the goal, suggest a break when stress rises, look tired at low energy.
    const emote = fainted || low ? w.emote : goalDone ? W().emotes.done : rising ? s.look.emote : w.emote;
    const line = fainted ? t().fainted(w.name) : low ? t().aboutToFaint(w.name) : goalDone ? t().goalDone : rising ? t().needBreak : s.level !== "none" ? t().feels(w.name, s.look.word.toLowerCase()) : t().hi(w.name);
    const parts = [
      el("div", { class: "w-home-top" }, [
        el("p", { class: "w-date" }, shortDate(at)),
        battery ? el("p", { class: "w-battery", "aria-label": t().batteryLabel(battery.level) }, [el("span", { class: "w-battery-ico", style: `--b: ${battery.level}`, "aria-hidden": "true" }), `${battery.level}%`]) : null,
      ].filter(Boolean)),
      el("p", { class: "w-clock w-home-clock" }, hhmm(at, clock24())),
      el("div", { class: "w-home-bobo" }, [
        bobo(w, emote, `w-bobo w-sm${low ? " w-sway" : goalDone ? " w-hop" : " w-bob"}`, false),
        el("p", { class: `w-m${low ? " low" : ""}` }, line),
      ]),
      el("ul", { class: "w-rings" }, [
        ring(steps == null ? t().steps : t().stepsOf(steps, goal), steps == null ? "—" : t().stepsShort(steps), steps == null ? 0 : (steps / goal) * 100, "steps"),
        ring(active == null ? t().activeNone : t().activeLabel(active), active == null ? "—" : String(active), active == null ? 0 : (active / W().activeGoal) * 100, "active"),
        ring(t().segLabel(p.segs), `${p.hp}`, p.hp, "energy"),
      ]),
    ];
    if (fainted) {
      parts.push(btn([el("span", { class: "w-star-ico", "aria-hidden": "true" }, t().starIcon), p.stars ? t().useStar : t().noStars], async (e) => {
        await act(e.currentTarget, tryApi(async () => { await api.revive(); await store.load({ userId: model()?.user?.id }); }), t().revived(w.name));
        draw();
      }, false, { disabled: !p.stars }));
    } else if (rising) {
      parts.push(btn(t().breathe, () => { go("health"); startBreathe(); }, true));
    }
    return parts;
  }

  // ---------- Health ----------
  const mmss = (ms) => `${String(Math.floor(ms / 60_000)).padStart(2, "0")}:${String(Math.floor((ms % 60_000) / 1000)).padStart(2, "0")}`;
  function startActivity() {
    activity = { start: Date.now(), timer: setInterval(() => page === "health" && draw(), 1000) };
    draw();
  }
  async function stopActivity(button) {
    const minutes = Math.max(1, Math.round((Date.now() - activity.start) / 60_000));
    clearInterval(activity.timer);
    activity = null;
    await act(button, () => store.log("exercise", String(minutes)), t().activitySaved(minutes));
    await refresh();
    draw();
  }
  // Health = the wireframe's info face (Tiffany's reference, 4 Dec): one glance, no scrolling needed.
  //   top: today's meal / water / rest (filled when logged) · date + big time
  //   card: BOBO's stress face, "Feeling calm", "● 9:30 · HRV 52 ms" (● = live), the 5-step slider
  //   rings: ♥ energy (HP) · cup water (count of goal) · steps
  //   last line: active · kcal (est.) · sleep — the page ends there (Tiffany, 5 Dec). Breathe lives on Home.
  const LEVELS = ["relaxed", "calm", "steady", "busy", "high"];
  const slider = (s) => el("div", { class: "w-slider", role: "img", "aria-label": t().sliderLabel(s.look.word, s.value), style: `--at: ${s.value}%` }, [
    el("span", { class: "w-slider-track", "aria-hidden": "true" }, LEVELS.map((l) => el("span", { class: `lv-${l}` }))),
    el("span", { class: "w-slider-knob", "aria-hidden": "true" }),
  ]);
  const iconRing = (label, icon, value, p, cls) => el("li", { class: `w-ring w-ring-icon ${cls}`, style: `--p: ${Math.max(0, Math.min(100, p))}`, "aria-label": label }, [
    el("span", { class: "w-ring-ico", "aria-hidden": "true" }, icon),
    el("b", { "aria-hidden": "true" }, value),
  ]);
  function healthPage(w) {
    if (breathe) return breathePage(w);
    const s = stressNow();
    const rising = RISING.has(s.level);
    const p = petState();
    const at = nowDate();
    const today = info?.today ?? {};
    const logs = info?.logs_today ?? {};
    const est = today.steps == null ? null : estimates(today.steps);
    const measured = info?.stress?.measured_at ? hhmm(new Date(info.stress.measured_at), clock24()) : null;
    const done = (type) => (logs[type]?.count ?? 0) > 0;
    const status = (type, art) => el("span", { class: `w-status${done(type) ? " on" : ""}`, title: t().statusLabel(type, done(type)), "aria-label": t().statusLabel(type, done(type)) }, sprite(art, "w-status-art"));
    const water = logs.water ?? { count: 0, goal: null };
    return [
      el("div", { class: "w-info-top" }, [
        el("div", { class: "w-statuses" }, [status("meal", "bowl"), status("water", "cup"), status("rest", "moon")]),
        el("div", { class: "w-dial-time" }, [el("p", { class: "w-date" }, shortDate(at)), el("p", { class: "w-clock" }, hhmm(at, clock24()))]),
      ]),
      s.value == null
        ? card(el("p", { class: "w-m" }, t().noHrv), "w-info")
        : card([
            el("div", { class: "w-info-row" }, [
              bobo(w, s.look.emote, `w-bobo w-xs${rising ? " w-shake" : ""}`, true),
              el("div", {}, [
                el("b", {}, t().feeling(s.look.word.toLowerCase())),
                el("p", { class: "w-m" }, [el("span", { class: "w-live-dot", "aria-hidden": "true" }), ` ${measured ?? ""}${s.hrv != null ? ` · ${t().hrvMs(s.hrv)}` : ""}`]),
              ]),
            ]),
            slider(s),
          ], `w-info${rising ? " w-alert" : ""}`),
      el("ul", { class: "w-rings" }, [
        iconRing(t().segLabel(p.segs), t().heart, String(p.hp), p.hp, "energy"),
        iconRing(water.goal ? t().countToday(water.count, water.goal) : t().waterCount(water.count), sprite("cup", "w-ring-art"), water.goal ? `${water.count}/${water.goal}` : String(water.count), water.goal ? (water.count / water.goal) * 100 : 0, "water"),
        iconRing(today.steps == null ? t().steps : t().stepsOf(today.steps, W().stepGoal), t().stepsIcon, today.steps == null ? "—" : t().stepsShort(today.steps), today.steps == null ? 0 : (today.steps / W().stepGoal) * 100, "steps"),
      ]),
      el("p", { class: "w-hint w-center" }, t().todayLine(
        today.workout_minutes == null ? "—" : t().minutes(today.workout_minutes),
        today.active_kcal != null ? String(today.active_kcal) : est ? `≈ ${est.kcal}` : "—", // Apple's active energy, else BOBO's estimate
        today.sleep_minutes == null ? "—" : copy.body.hoursShort(today.sleep_minutes),
      )),
    ].filter(Boolean);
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

  // ---------- Check-in: six BOBO faces, one tap (the same POST /api/moods as the phone) ----------
  function checkinPage(w) {
    if (checked) {
      const m = MOODS.find((x) => x.id === checked.mood);
      return [
        head(t().heads.checkin),
        el("div", { class: "w-cheer" }, [
          bobo(w, m?.emote ?? w.emote, "w-bobo w-big w-hop"),
          el("p", { class: "w-h" }, t().checkinThanks(m?.label ?? "")),
          el("p", { class: "w-m" }, t().checkinSynced),
        ]),
      ];
    }
    return [
      head(t().heads.checkin),
      el("p", { class: "w-h w-center" }, t().checkinQ),
      el("div", { class: "w-moods", role: "group", "aria-label": t().checkinQ }, MOODS.map((m) => el("button", {
        class: "w-mood", type: "button", id: `watch-mood-${m.id}`,
        onclick: async (e) => {
          const r = await act(e.currentTarget, () => store.checkIn({ mood: m.id, intensity: 3 }), t().checkinThanks(m.label));
          if (!r || r.error) return; // null: a second tap while the first is saving
          clearTimeout(checked?.timer);
          checked = { mood: m.id, timer: setTimeout(() => { checked = null; draw(); }, W().cheerMs) };
          draw();
        },
      }, [petImage({ emote: m.emote, name: m.label, size: "small", still: true }), el("span", {}, m.label)]))),
    ];
  }

  // ---------- Reminders: the next one, Done / Later, then BOBO's reaction ----------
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
      return [el("div", { class: "w-cheer" }, [
        el("span", { class: "w-hearts", "aria-hidden": "true" }, [t().heart, t().heart, t().heart].map((h) => el("span", {}, h))),
        bobo(w, W().emotes.done, "w-bobo w-big w-hop"),
        el("p", { class: "w-h" }, t().cheers[cheer.type] ?? t().cheers.custom),
        line ? el("p", { class: "w-m" }, line) : null,
      ].filter(Boolean))];
    }
    if (cheer?.kind === "later") {
      return [el("div", { class: "w-cheer" }, [
        bobo(w, W().emotes.later, "w-bobo w-big w-bob"),
        el("p", { class: "w-h" }, t().okay),
        el("p", { class: "w-m" }, t().askAgain(cheer.at)),
      ])];
    }
    const due = model()?.reminders_due ?? [];
    const r = w.reminder;
    if (!r) {
      // Nothing waiting: BOBO rests in the middle; with later reminders BOBO stays on top and only the list scrolls.
      const list = todayList();
      if (!list) return [head(t().heads.reminders), bobo(w, W().emotes.empty, "w-bobo w-big w-bob"), el("p", { class: "w-note" }, t().allDone)]; // as before 5 Dec
      return [head(t().heads.reminders), el("div", { class: `w-rest${list ? " w-rest-list" : ""}` }, [
        bobo(w, W().emotes.empty, "w-bobo w-big w-bob"), el("p", { class: "w-note" }, t().allDone), list,
      ].filter(Boolean))];
    }
    const art = W().reminderArt[r.type];
    return [
      head(t().heads.reminders),
      card([
        el("span", { class: "w-ico", "aria-hidden": "true" }, art ? sprite(art) : bobo(w, W().reminderEmote, "w-bobo w-xs", true)),
        el("div", {}, [
          due[0]?.slot ? el("p", { class: "w-m" }, t().slotLine(due[0].slot, t().reminderKinds[r.type] ?? t().reminderKinds.custom)) : null,
          el("p", { class: "w-h" }, art ? dropLeadEmoji(r.text) : r.text), // the picture stands in for the emoji, as on the phone
        ].filter(Boolean)),
      ], "w-remind"),
      el("div", { class: "w-pair" }, [
        btn(t().done, async (e) => {
          const type = r.type;
          const res = await act(e.currentTarget, () => store.respondReminder(type, "done", undefined, r.id ?? null));
          if (!res || res.error) return draw();
          await refresh();
          showCheer({ kind: "done", type, hp: res?.log?.hp_given ?? 0 });
        }),
        btn(t().later, async (e) => {
          const res = await act(e.currentTarget, () => store.respondReminder(r.type, "later", WATCH_LATER_MINUTES, r.id ?? null), t().snoozed);
          if (!res || res.error) return draw();
          showCheer({ kind: "later", type: r.type, at: hhmm(new Date(nowDate().getTime() + WATCH_LATER_MINUTES * 60_000), clock24()) });
        }, true),
      ]),
      due.length > 1 ? el("p", { class: "w-hint" }, t().moreWaiting(due.length - 1)) : null,
      todayList(),
    ].filter(Boolean);
  }

  function todayList() {
    const later = (info?.reminders_today ?? []).filter((x) => !x.due);
    if (!later.length) return null;
    return el("section", { class: "w-later", "aria-labelledby": "w-later-title" }, [
      el("p", { class: "w-m", id: "w-later-title" }, t().laterToday),
      el("ul", { class: "w-later-list", tabindex: "0", "aria-labelledby": "w-later-title" }, later.map((x) => el("li", {}, [el("b", {}, x.time), " ", x.label]))),
    ]);
  }

  // 5 Dec (Tiffany): a page always fits the watch screen — no scrolling. When the content is taller, it is shrunk
  // (CSS zoom through --fit) just enough to fit, never below MIN_FIT.
  const MIN_FIT = 0.6;
  function fit(screen) {
    if (!screen?.style?.setProperty || !screen.clientHeight) return; // not laid out (tests, hidden)
    screen.style.setProperty("--fit", "1");
    for (let i = 0, f = 1; i < 3 && screen.scrollHeight > screen.clientHeight + 1; i++) {
      f = Math.max(MIN_FIT, f * (screen.clientHeight / screen.scrollHeight));
      screen.style.setProperty("--fit", String(f));
    }
  }
  // Swipe left / right on the screen for the next / previous page (the tabs and arrow keys still work).
  const SWIPE_PX = 40;
  function swipeable(screen) {
    let from = null;
    let swiped = false;
    screen.addEventListener("pointerdown", (e) => { from = { x: e.clientX, y: e.clientY }; swiped = false; });
    screen.addEventListener("pointerup", (e) => {
      if (!from || breathe) return;
      const dx = e.clientX - from.x;
      const dy = e.clientY - from.y;
      from = null;
      if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const next = PAGES[PAGES.indexOf(page) + (dx < 0 ? 1 : -1)];
      if (!next) return; // no wrap-around at the first / last page
      swiped = true;
      go(next);
    });
    screen.addEventListener("click", (e) => { if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; } }, true); // a swipe is not a tap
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
    const pages = { face: facePage, health: healthPage, checkin: checkinPage, remind: remindPage };
    const nav = el("div", { class: "watch-nav", role: "tablist", "aria-label": t().pagesLabel }, PAGES.map((id) => el("button", {
      class: "watch-tab", type: "button", role: "tab", id: `watch-tab-${id}`, "aria-controls": "watch-page", "aria-selected": String(id === page), tabindex: id === page ? "0" : "-1",
      onclick: () => go(id),
    }, t().pages[id])));
    nav.addEventListener("keydown", (e) => tabKeys(e, nav));
    container.replaceChildren(
      el("h2", { class: "watch-label", id: "watch-title" }, [t().title, el("span", { class: "demo-badge" }, info?.simulated === false ? t().realWatch : w.label)]),
      nav,
      el("div", { class: `watch-device${buzzing ? " w-buzz" : ""}` }, [
        el("span", { class: "watch-crown", "aria-hidden": "true" }),
        el("span", { class: "watch-button", "aria-hidden": "true" }),
        el("div", { class: `watch-screen w-page-${page}`, id: "watch-page", role: "tabpanel", "aria-labelledby": `watch-tab-${page}` }, pages[page](w)),
        alert ? alertCard() : hug ? hugCard() : null, // a one-time reminder pops up over any screen (team, 5 Dec)
      ].filter(Boolean)),
      status,
    );
    const screen = container.querySelector("#watch-page");
    fit(screen);
    for (const img of screen?.querySelectorAll?.("img") ?? []) if (!img.complete) img.addEventListener("load", () => fit(screen), { once: true }); // BOBO's picture changes the height
    swipeable(screen);
    if (focusedId) document.getElementById(focusedId)?.focus();
  }

  document.addEventListener("bobo:sync", refresh); // dual device: the phone changed something
  document.addEventListener("bobo:hug", onHug);
  const refit = () => fit(container.querySelector?.("#watch-page"));
  window.addEventListener?.("resize", refit); // a resized window or pane: the page still fits

  // On /watch the pet loads after the watch mounts, and refresh() waits for a pet: fetch the watch data as soon as it's there.
  store.subscribe(() => { draw(); if (!info && model()?.pet) refresh(); });
  draw();
  refresh();
  // Every 5 s on Home (the time) and Health (live stress), otherwise every 30 s.
  let ticks = 0;
  tick = setInterval(() => {
    if ((page === "health" || page === "face") && !breathe && !activity) refresh().then(draw);
    else if (++ticks % Math.round(config.watchTickMs / W().liveTickMs) === 0) refresh();
  }, W().liveTickMs);
  return () => { window.removeEventListener?.("resize", refit); document.removeEventListener("bobo:sync", refresh); document.removeEventListener("bobo:hug", onHug); clearTimeout(hug?.timer); clearInterval(tick); clearInterval(breathe?.timer); clearInterval(activity?.timer); clearTimeout(cheer?.timer); clearTimeout(checked?.timer); clearTimeout(alarm); clearTimeout(buzzing?.timer); };
}
