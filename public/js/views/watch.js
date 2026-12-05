// S15 watch simulator (PRD F09, C52; App Flow S15). Always labelled "simulated", with demo data.
// Desktop: beside the phone. Second device: alone at /watch with the same account (dual device, 4 Dec 2026).
// Screens (team picture, 4 Dec 2026), each with a back arrow to Home, its title and the time:
//   Home      – date, big time, battery (when the device shares it), BOBO in the meadow and its reaction, live stress ·
//               steps, sleep, and the HP card (bar + revive stars). The picture's heart rate is the stress score here:
//               the watch data has no heart rate (team choice, 4 Dec).
//   Health    – Health Overview: active minutes, HRV, sleep, steps; HRV over 7 days with "Within your usual range".
//   Stress    – the level (Steady…), HRV and the stress score, a gentle tip, BOBO breathing, Breathe with BOBO.
//   Activity  – a detected activity (Log it / Not me) or Start / Stop, Quick Log (meal, water, rest, move), water
//               against the user's own reminder times, kcal (an estimate from steps) and sleep.
//   Check-in  – six BOBO mood faces; one tap saves the same check-in as the phone (POST /api/moods).
//   Reminders – the next reminder with Done / Later and BOBO's reaction; how many more wait.
// Every number comes from the server: GET /api/watch and the SAME store as the phone (HP, stars, reminders).
import { assets } from "../assets.js";
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el, pxIcon, tabKeys } from "../dom.js";
import { breathePhase } from "../body_rules.js";
import { MOODS, STRESS_LOOKS } from "../pet.js";
import { dropLeadEmoji, WATCH_LATER_MINUTES, watchModel } from "../reminder_rules.js";
import { hrvChart, hrvRange, waterDrops } from "../watch_rules.js";
import { petImage } from "./pet_figure.js";

export const showWatch = (state) => !!(state.user && state.has_pet);

const t = () => copy.watch;
// Same words as the phone's Quick log (yj, 5 Dec 2026)
const logLabel = (type) => copy.log.types.find((x) => x.type === type)?.label ?? type;
const W = () => config.watch;
const RISING = new Set(["busy", "high"]);
const LIVE = new Set(["face", "health", "stress"]);
// Your one-time reminders that already popped up on this page, so each buzzes once (kept across Home redraws).
const alerted = new Set();
const PAGES = ["face", "health", "stress", "activity", "checkin", "remind"];


export function mountWatch(container, { api, store, toast }) {
  const status = el("p", { class: "visually-hidden", role: "status" });
  let page = "face";
  let info = null; // GET /api/watch
  let detected = [];
  let cheer = null; // Reminders: { kind: "done" | "later", type, hp, at, timer }
  let checked = null; // Check-in: { mood, timer } after a tap
  let activity = null; // Activity: { start, timer } while a manual activity runs
  let logged = null; // Activity: { type, timer } — the Quick Log tile just tapped stays highlighted
  let battery = null; // { level } when navigator.getBattery exists
  let tick = null;
  let firstData = true; // the first GET /api/watch since this watch opened
  let breathe = null; // { start, timer } while Breathe with BOBO runs on the watch
  let alert = null; // the one-time reminder popping up over any screen: { id, label, time }
  let alarm = null; // timer for the next one-time reminder today
  let buzzing = null; // timer while the watch frame shakes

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
      if (page === "activity") detected = (await api.detected()).detected;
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
  function alertCard() {
    return el("div", { class: "w-alert", role: "alertdialog", "aria-labelledby": "w-alert-title", "aria-describedby": "w-alert-time" }, [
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
  // Every screen but Home has a back arrow to Home, its title (with an icon) and the time (team picture, 4 Dec).
  const ico = (name, cls = "") => pxIcon(assets.icons.viewBox, assets.icons[name], `px-icon w-i${cls ? ` ${cls}` : ""}`);
  const svgEl = (tag, attrs) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const head = (title, icon = null) => el("div", { class: "w-head" }, [
    el("button", { class: "w-back", type: "button", "aria-label": t().back, onclick: () => go("face") }, ico("wBack")),
    el("p", { class: "w-title" }, [icon ? ico(icon, "w-spark") : null, title]),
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
  // ---------- Home (team picture, 4 Dec 2026): date, big time, BOBO in the meadow, stress · steps, sleep, HP ----------
  // The picture's heart-rate pill shows the live stress score instead: the watch data has no heart rate (chosen 4 Dec).
  const pill = (icon, text, label, cls = "") => el("p", { class: `w-pill${cls ? ` ${cls}` : ""}`, "aria-label": label }, [icon, el("span", { "aria-hidden": "true" }, text)]);
  function facePage(w) {
    const p = petState();
    const s = stressNow();
    const at = nowDate();
    const today = info?.today ?? {};
    const steps = today.steps ?? null;
    const sleep = today.sleep_minutes ?? null;
    const fainted = w.status === "fainted";
    const low = fainted || p.hp <= W().lowHp;
    const goalDone = steps != null && steps >= W().stepGoal;
    const rising = RISING.has(s.level);
    // BOBO's reaction: celebrate the goal, suggest a break when stress rises, look tired at low energy.
    const emote = fainted || low ? w.emote : goalDone ? W().emotes.done : rising ? s.look.emote : w.emote;
    const line = fainted ? t().fainted(w.name) : low ? t().aboutToFaint(w.name) : goalDone ? t().goalDone : rising ? t().needBreak : t().hi(w.name);
    const spark = () => ico("sparkle", "w-spark");
    const parts = [
      el("div", { class: "w-home-top" }, [
        el("p", { class: "w-date" }, shortDate(at)),
        battery ? el("p", { class: "w-battery", "aria-label": t().batteryLabel(battery.level) }, [el("span", { class: "w-battery-ico", style: `--b: ${battery.level}`, "aria-hidden": "true" }), `${battery.level}%`]) : null,
      ]),
      el("p", { class: "w-home-clock" }, [spark(), el("span", { class: "w-clock" }, hhmm(at, clock24())), spark()]),
      el("div", { class: "w-meadow" }, bobo(w, emote, `w-bobo w-big${low ? " w-sway" : goalDone ? " w-hop" : " w-bob"}`)),
      el("p", { class: `w-m w-center${low ? " low" : ""}` }, line),
      el("div", { class: "w-pills" }, [
        el("div", { class: "w-pill-row" }, [
          pill(ico("wPulse", "w-i-rose"), s.value == null ? "—" : t().homeStress(s.look.word, s.value), s.value == null ? t().noStress : t().homeStressLabel(s.look.word, s.value)),
          pill(ico("wWalk", "w-i-rust"), steps == null ? "—" : t().stepsNum(steps), steps == null ? t().steps : t().stepsOf(steps, W().stepGoal)),
        ]),
        pill(ico("wMoon", "w-i-ink"), sleep == null ? "—" : t().hm(sleep), sleep == null ? t().sleep : t().sleepLabel(t().hm(sleep)), "w-pill-mid"),
        el("div", { class: `w-hp${low ? " low" : ""}`, role: "img", "aria-label": `${t().segLabel(p.segs)}. ${t().starsLabel(p.stars)}` }, [
          ico("wHeart", "w-i-rose w-hp-heart"),
          el("div", { class: "w-hp-mid", "aria-hidden": "true" }, [
            el("span", { class: "w-hp-text" }, t().hpOf(p.segs)),
            el("span", { class: "w-hp-bar", style: `--hp: ${p.hp}%` }),
          ]),
          el("span", { class: "w-stars", "aria-hidden": "true" }, Array.from({ length: W().stars }, (_, i) => el("span", { class: i < p.stars ? "on" : "" }, t().starIcon))),
        ]),
      ]),
    ];
    if (fainted) {
      parts.push(btn([el("span", { class: "w-star-ico", "aria-hidden": "true" }, t().starIcon), p.stars ? t().useStar : t().noStars], async (e) => {
        await act(e.currentTarget, tryApi(async () => { await api.revive(); await store.load({ userId: model()?.user?.id }); }), t().revived(w.name));
        draw();
      }, false, { disabled: !p.stars }));
    } else if (rising) {
      parts.push(btn([ico("wWind"), t().breathe], () => { go("stress"); startBreathe(); }, true));
    }
    return parts;
  }

  // ---------- Health Overview: four tiles and HRV over 7 days with BOBO's note ----------
  // The picture's heart-rate tile shows active minutes instead (no heart rate in the watch data).
  const tile = (icon, label, value, unit, sub, aria) => el("div", { class: "w-stat", role: "group", "aria-label": aria }, [
    el("p", { class: "w-tile-head", "aria-hidden": "true" }, [icon, label]),
    el("p", { class: "w-tile-num", "aria-hidden": "true" }, [el("b", {}, value), unit ? el("small", {}, unit) : null]),
    sub ? el("p", { class: "w-tile-sub", "aria-hidden": "true" }, sub) : null,
  ]);
  function chart(week) {
    const c = W().chart;
    const pts = hrvChart(week, c.w, c.h, c.pad);
    const svg = svgEl("svg", { class: "w-chart", viewBox: `0 0 ${c.w} ${c.h}`, role: "img", "aria-label": t().hrvWeekLabel(pts.length) });
    for (let i = 1; i < 4; i++) svg.append(svgEl("line", { class: "w-chart-grid", x1: c.pad + (i * (c.w - 2 * c.pad)) / 4, x2: c.pad + (i * (c.w - 2 * c.pad)) / 4, y1: c.pad, y2: c.h - c.pad }));
    if (pts.length > 1) svg.append(svgEl("polyline", { class: "w-chart-line", points: pts.map((q) => `${q.x},${q.y}`).join(" ") }));
    for (const q of pts) svg.append(svgEl("circle", { class: "w-chart-dot", cx: q.x, cy: q.y, r: 2.5 }));
    return svg;
  }
  function healthPage(w) {
    const s = stressNow();
    const today = info?.today ?? {};
    const week = info?.stress?.hrv_week ?? [];
    const measured = info?.stress?.measured_at ? hhmm(new Date(info.stress.measured_at), clock24()) : null;
    const active = today.workout_minutes ?? null;
    const steps = today.steps ?? null;
    const sleep = today.sleep_minutes ?? null;
    const range = hrvRange(s.hrv, week, W().hrvBandPct);
    const hasWeek = week.some((d) => d.hrv != null);
    return [
      head(t().healthHead, "wChart"),
      el("div", { class: "w-tiles" }, [
        tile(ico("wFire", "w-i-rose"), t().tiles.active, active == null ? "—" : String(active), t().minUnit, t().today, active == null ? t().activeNone : t().activeLabel(active)),
        tile(ico("wPulse", "w-i-rose"), t().tiles.hrv, s.hrv == null ? "—" : String(s.hrv), t().msUnit, s.hrv == null ? null : measured, s.hrv == null ? t().noHrv : t().hrvMs(s.hrv)),
        tile(ico("wBed", "w-i-rust"), t().tiles.sleep, sleep == null ? "—" : t().hm(sleep), null, t().lastNight, sleep == null ? t().sleep : t().sleepLabel(t().hm(sleep))),
        tile(ico("wShoe", "w-i-rust"), t().tiles.steps, steps == null ? "—" : t().stepsNum(steps), t().ofGoal(W().stepGoal), null, steps == null ? t().steps : t().stepsOf(steps, W().stepGoal)),
      ]),
      card([
        el("p", { class: "w-tile-head" }, t().hrvWeek),
        hasWeek ? el("div", { class: "w-chart-row" }, [
          chart(week),
          range ? el("p", { class: "w-bubble" }, t().range[range]) : null,
        ]) : el("p", { class: "w-m" }, t().noHrvWeek),
        el("span", { class: "w-peek", "aria-hidden": "true" }, bobo(w, W().emotes.done, "w-bobo w-sm", true)),
      ], "w-chart-card"),
    ];
  }

  // ---------- Stress: the level, HRV and score, a gentle tip, BOBO breathing, Breathe with BOBO ----------
  function stressPage(w) {
    if (breathe) return breathePage(w);
    const s = stressNow();
    const measured = info?.stress?.measured_at ? hhmm(new Date(info.stress.measured_at), clock24()) : null;
    const rising = RISING.has(s.level);
    return [
      head(t().heads.stress),
      el("p", { class: `w-level lv-${s.level}` }, [ico("sparkle", "w-spark"), el("span", {}, s.value == null ? t().noStress : s.look.word), ico("sparkle", "w-spark")]),
      card([
        el("div", { class: "w-split-cell" }, [
          el("p", { class: "w-tile-head" }, [ico("wPulse", "w-i-rose"), t().tiles.hrv]),
          el("p", { class: "w-tile-num" }, [el("b", {}, s.hrv == null ? "—" : String(s.hrv)), el("small", {}, t().msUnit)]),
          measured && s.hrv != null ? el("p", { class: "w-tile-sub" }, t().measuredAt(measured)) : null,
        ]),
        el("div", { class: "w-split-cell" }, [
          el("p", { class: "w-tile-head" }, [ico("wChart", "w-i-rust"), t().tiles.stress]),
          el("p", { class: "w-tile-num", "aria-label": s.value == null ? t().noStress : t().sliderLabel(s.look.word, s.value) }, [el("b", { "aria-hidden": "true" }, s.value == null ? "—" : String(s.value)), el("small", { "aria-hidden": "true" }, t().outOf100)]),
        ]),
      ], "w-split"),
      el("p", { class: "w-tip" }, [ico("wLeaf", "w-i-sage"), t().stressTips[s.level] ?? t().stressTips.none]),
      el("div", { class: "w-halo" }, bobo(w, s.look.emote, `w-bobo w-big${rising ? " w-shake" : " w-breathe"}`)),
      btn([ico("wWind"), t().breathe], startBreathe),
    ];
  }

  // ---------- Activity: a detected activity to confirm (or Start / Stop), Quick Log, water, kcal and sleep ----------
  const mmss = (ms) => `${String(Math.floor(ms / 60_000)).padStart(2, "0")}:${String(Math.floor((ms % 60_000) / 1000)).padStart(2, "0")}`;
  function startActivity() {
    activity = { start: Date.now(), timer: setInterval(() => page === "activity" && draw(), 1000) };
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
  async function quickLog(button, type) {
    const r = await act(button, () => store.log(type), t().logged(logLabel(type)));
    if (!r || r.error) return;
    clearTimeout(logged?.timer);
    logged = { type, timer: setTimeout(() => { logged = null; draw(); }, W().loggedMs) };
    await refresh();
    draw();
  }
  function activityPage() {
    const d = detected[0];
    const today = info?.today ?? {};
    const water = info?.logs_today?.water ?? { count: 0, goal: null };
    const sleep = today.sleep_minutes ?? null;
    const drops = waterDrops(water.count, water.goal);
    const top = d
      ? card([
          el("div", { class: "w-detect-row" }, [
            ico(d.kind === "sleep" ? "wMoon" : "wWalk", "w-i-ink w-detect-ico"),
            el("div", {}, [
              el("p", { class: "w-detect-title" }, t().detectedTitle(t().detectedKinds[d.kind] ?? d.kind, d.minutes)),
              el("p", { class: "w-m" }, t().autoDetected),
            ]),
          ]),
          el("p", { class: "visually-hidden" }, copy.bodyRange.detected(d.kind, d.minutes, d.start_at, tz())),
          el("div", { class: "w-pair" }, [
            btn(copy.bodyRange.logIt, (e) => answer(e.currentTarget, d, "confirm")),
            btn(copy.bodyRange.notMe, (e) => answer(e.currentTarget, d, "dismiss"), true),
          ]),
        ], "w-detected")
      : activity
        ? card([
            el("p", { class: "w-live-tag" }, [el("span", { class: "w-live-dot", "aria-hidden": "true" }), t().activityOn]),
            el("p", { class: "w-live-num", role: "timer" }, el("b", {}, mmss(Date.now() - activity.start))),
            btn(t().stopActivity, (e) => stopActivity(e.currentTarget)),
          ], "w-activity")
        : card([el("p", { class: "w-m w-center" }, t().noDetected), btn(t().startActivity, startActivity, true)], "w-detected");
    return [
      head(t().heads.activity, "sparkle"),
      top,
      el("p", { class: "w-sub-head" }, [ico("sparkle", "w-spark"), t().quickLogHead]),
      el("div", { class: "w-logs", role: "group", "aria-label": t().quickLogHead }, W().logTypes.map((type) => el("button", {
        class: `w-log${logged?.type === type ? " on" : ""}`, type: "button", id: `watch-log-${type}`,
        onclick: (e) => quickLog(e.currentTarget, type),
      }, [ico(config.logIcons[type]), el("span", {}, logLabel(type))]))),
      card([
        el("p", { class: "w-water-line" }, [ico("wDrop", "w-i-sky"), t().waterLine(water.count, water.goal)]),
        drops.length ? el("p", { class: "w-drops", "aria-hidden": "true" }, [
          ...drops.map((on) => ico("wDrop", on ? "w-drop-on" : "w-drop")),
          water.count > water.goal ? el("span", { class: "w-drops-extra" }, t().waterExtra(water.count - water.goal)) : null,
        ]) : null,
      ], "w-water"),
      card([
        el("p", { class: "w-foot-cell" }, [ico("wFire", "w-i-rose"), today.kcal_est != null ? t().kcalEst(today.kcal_est) : "—"]),
        el("p", { class: "w-foot-cell" }, [ico("wMoon", "w-i-ink"), sleep == null ? "—" : t().sleepLine(t().hm(sleep))]),
      ], "w-foot"),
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
          if (!r || r.error) return;
          clearTimeout(checked?.timer);
          checked = { mood: m.id, timer: setTimeout(() => { checked = null; draw(); }, W().cheerMs) };
          draw();
        },
      }, [
        // The same coloured pixel square as the phone's mood row (blob-<mood>, tokens.css), with this BOBO's colour.
        el("span", { class: `blob w-mood-blob blob-${m.id}`, "aria-hidden": "true" }, petImage({ emote: m.emote, name: m.label, colour: w.colour, size: "small", still: true })),
        el("span", {}, m.label),
      ]))),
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
  /** Today's one-time reminders still to come, set on the phone (another day's appears on its date). */
  function todayList() {
    const later = (info?.reminders_today ?? []).filter((x) => !x.due);
    if (!later.length) return null;
    return el("section", { class: "w-later", "aria-labelledby": "w-later-title" }, [
      el("p", { class: "w-m", id: "w-later-title" }, t().laterToday),
      el("ul", { class: "w-later-list", tabindex: "0", "aria-labelledby": "w-later-title" }, later.map((x) => el("li", {}, [el("b", {}, x.time), " ", x.label]))),
    ]);
  }

  function draw() {
    const w = watchModel(model());
    if (!w) {
      const label = el("p", { class: "watch-label" }, [t().title, el("span", { class: "demo-badge" }, t().simulated)]);
      const m = model();
      // After a death, until a new BOBO comes: a reminder to welcome one on the phone; no tabs, no buttons (yj, 4 Dec 2026).
      // The same watch and Home face as always, in dusk colours, with BOBO asleep on the grass (yj, 5 Dec 2026).
      // Quiet hours never mention the death (PRD F14).
      const last = m?.last_pet?.status === "dead" ? m.last_pet : null;
      if (!last) return container.replaceChildren(label);
      const at = nowDate();
      const spark = () => ico("sparkle", "w-spark");
      container.replaceChildren(label, el("div", { class: "watch-device" }, [
        el("span", { class: "watch-crown", "aria-hidden": "true" }),
        el("span", { class: "watch-button", "aria-hidden": "true" }),
        el("div", { class: "watch-screen watch-rests", role: "status" }, m.quiet
          ? [el("p", { class: "w-m w-center" }, copy.memorial.quietNote)]
          : [
            el("div", { class: "w-home-top" }, [
              el("p", { class: "w-date" }, shortDate(at)),
              battery ? el("p", { class: "w-battery", "aria-label": t().batteryLabel(battery.level) }, [el("span", { class: "w-battery-ico", style: `--b: ${battery.level}`, "aria-hidden": "true" }), `${battery.level}%`]) : null,
            ]),
            el("p", { class: "w-home-clock" }, [spark(), el("span", { class: "w-clock" }, hhmm(at, clock24())), spark()]),
            el("div", { class: "w-meadow" }, el("span", { class: "w-bobo w-big" }, petImage({ emote: W().emotes.resting, name: last.name, colour: last.colour ?? undefined, size: "small", still: true }))),
            el("p", { class: "w-m w-center" }, copy.home.rests(last.name)),
            el("p", { class: "w-pill watch-rests-ask" }, t().welcomeOnPhone),
          ]),
      ]));
      return;
    }
    const focusedId = container.contains(document.activeElement) ? document.activeElement.id : null;
    // Redraws (timer, sync, a log) rebuild the screen: keep the scroll on the same page, start a new page at the top.
    const old = container.querySelector?.("#watch-page");
    const same = old && old.className.includes(`w-page-${page}`);
    const scrollTop = same ? old.scrollTop : 0;
    const listTop = same ? old.querySelector?.(".w-later-list")?.scrollTop ?? 0 : 0;
    const pages = { face: facePage, health: healthPage, stress: stressPage, activity: activityPage, checkin: checkinPage, remind: remindPage };
    const nav = el("div", { class: "watch-nav", role: "tablist", "aria-label": t().pagesLabel }, PAGES.map((id) => el("button", {
      class: "watch-tab", type: "button", role: "tab", id: `watch-tab-${id}`, "aria-controls": "watch-page", "aria-selected": String(id === page), tabindex: id === page ? "0" : "-1",
      onclick: () => go(id),
    }, t().pages[id])));
    nav.addEventListener("keydown", (e) => tabKeys(e, nav));
    container.replaceChildren(
      el("h2", { class: "watch-label", id: "watch-title" }, [t().title, el("span", { class: "demo-badge" }, w.label)]),
      nav,
      el("div", { class: `watch-device${buzzing ? " w-buzz" : ""}` }, [
        el("span", { class: "watch-crown", "aria-hidden": "true" }),
        el("span", { class: "watch-button", "aria-hidden": "true" }),
        el("div", { class: `watch-screen w-page-${page}`, id: "watch-page", role: "tabpanel", "aria-labelledby": `watch-tab-${page}` }, pages[page](w)),
        alert ? alertCard() : null,
      ].filter(Boolean)),
      status,
    );
    if (scrollTop) container.querySelector("#watch-page").scrollTop = scrollTop;
    const list = listTop ? container.querySelector(".w-later-list") : null;
    if (list) list.scrollTop = listTop;
    if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
  }

  document.addEventListener("bobo:sync", refresh); // dual device: the phone changed something

  // On /watch the pet loads after the watch mounts, and refresh() waits for a pet: fetch the watch data as soon as it's there.
  store.subscribe(() => { draw(); if (!info && model()?.pet) refresh(); });
  draw();
  refresh();
  // Every 5 s on Home (the time), Health and Stress (live stress), otherwise every 30 s.
  let ticks = 0;
  tick = setInterval(() => {
    if (LIVE.has(page) && !breathe) refresh().then(draw);
    else if (++ticks % Math.round(config.watchTickMs / W().liveTickMs) === 0) refresh();
  }, W().liveTickMs);
  return () => { document.removeEventListener("bobo:sync", refresh); clearInterval(tick); clearInterval(breathe?.timer); clearInterval(activity?.timer); clearTimeout(cheer?.timer); clearTimeout(checked?.timer); clearTimeout(logged?.timer); clearTimeout(alarm); clearTimeout(buzzing?.timer); };
}
