// S4 Home (App Flow §3 "Home and logging", §4 states, §7 banner order; PRD F02, F03, F06, F10, F13, F14).
// Layout: Cindy's approved Home Concept F "BOBO's Cozy Home" (design-previews/BOBO_UIUX_Final/01_approved/
// home_concept_F): name + level pill and HP row at the top, a layered pixel room with BOBO, a dialogue box
// under the room pointing up at BOBO, then copy.home.today. Every control calls the same store
// functions as before (no second reward path); the server still decides HP, quests and unlocks.
import { assets } from "../assets.js";
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { hpBand, pickBanner, questTarget, reviveStars } from "../home_rules.js";
import { emoteFor, frameAt, growthLevel, reactionLength, STRESS_LOOKS } from "../pet.js";
import { petImage, setEmote } from "./pet_figure.js";
import { reminderCard } from "./reminder.js";

// BOBO's clock: the browser's plus the demo fast-forward offset from /api/me (0 for real accounts).
const petNow = (model) => Date.now() + (model.clock_offset_ms ?? 0);

// ---------- Room art (Concept F placeholder pixel art, drawn at 3× on a 144 × 108 base) ----------
const { px: PX, cx: CX, baseW: BASE_W, height: ROOM_H, petSize: PET_SIZE } = config.room;
const sprites = assets.room.sprites;

// Window weather shows the watch stress level (F13); relaxed and steady are a clear sky.
const SKY = { none: "none", busy: "busy", high: "high" };

const reducedMotion = () =>
  document.documentElement.dataset.reducedMotion === "true" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Day / evening / night for the room light, from BOBO's clock; quiet hours are always night. */
function timeOfDay(model) {
  if (model.quiet) return "night";
  const timeZone = model.settings.timezone; // the account's own zone, like the server's quiet hours
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone }).format(petNow(model)));
  if (h >= config.room.hours.dayFrom && h < config.room.hours.eveFrom) return "day";
  if (h >= config.room.hours.eveFrom && h < config.room.hours.nightFrom) return "eve";
  return "night";
}

export function renderHome(ctx) {
  const { store, onLeave } = ctx;
  const root = el("div", { class: "home" });
  let petLine = ""; // the one cheerful line after tapping BOBO
  let reactionTimer = null;
  let replyCard = null; // the reminder card being answered: kept across redraws until its follow-up is done
  let lampOn = true; // the lamp is a light switch only: it changes nothing on the server

  // Concept F's two top rows: the name pill joins the top bar (beside ♪ and Need help), the HP row sits
  // under it. Both stay put while the room scrolls. They are removed again when Home is left.
  const topbar = document.querySelector(".topbar");
  const namePill = el("div", { class: "home-name" });
  const hpRow = el("div", { class: "home-row2" });
  document.body.classList.add("home-screen");
  topbar?.querySelector("h1")?.after(namePill);
  topbar?.after(hpRow);

  const draw = () => {
    // Keep keyboard focus on the same control across redraws.
    const key = document.activeElement?.dataset?.key;
    drawTop();
    root.replaceChildren(content());
    if (key) document.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
    scheduleReaction();
  };

  // While a reaction plays (feel-with, eating, tap), swap only the image at each frame boundary.
  function scheduleReaction() {
    clearTimeout(reactionTimer);
    const { reaction, model } = store.state;
    if (!reaction || !model?.pet) return;
    const elapsed = Date.now() - reaction.startedAt;
    if (elapsed >= reactionLength(reaction.frames)) return;
    let t = 0;
    for (const f of reaction.frames) {
      t += f.ms;
      if (t > elapsed) break;
    }
    reactionTimer = setTimeout(() => {
      setEmote(root.querySelector(".room"), currentEmote(), model.pet.name);
      scheduleReaction();
    }, t - elapsed + 10);
  }

  function currentEmote() {
    const { model, reaction } = store.state;
    const pet = model.pet;
    const playing = reaction ? frameAt(reaction.frames, Date.now() - reaction.startedAt) : null;
    if (pet.status !== "alive") return emoteFor({ status: pet.status, hp: pet.hp });
    return (
      playing ??
      emoteFor({ status: pet.status, hp: pet.hp, resting: !!pet.resting_until, stressLevel: model.stress_level, safety: model.safety, quiet: model.quiet })
    );
  }

  function content() {
    const { model, loading, error, offline } = store.state;
    if (loading && !model) return loadingState();
    if (!model) return errorState(error);
    if (!model.pet && model.last_pet) {
      // After a death: app.js sends Home to S21b, except in quiet hours (PRD F14: no death shown then).
      return el("p", { class: "status" }, model.quiet ? copy.home.quiet : copy.errors.loading);
    }
    if (!model.pet) return errorState(copy.home.loadError);

    const frag = document.createDocumentFragment();
    if (offline) frag.append(el("p", { class: "offline-banner", role: "status" }, copy.home.offline));
    if (model.pet.status === "dead") {
      frag.append(el("section", { class: "room room-dead", "aria-label": copy.home.roomLabel(model.pet.name) }, [
        el("p", {}, copy.home.passedAway(model.pet.name)),
        el("a", { class: "btn primary", href: "/memorial" }, copy.home.goMemorial),
      ]));
      return frag;
    }
    const scene = room(model);
    frag.append(scene.node, dialogue(model, scene.tail), today(model));
    return frag;
  }

  function loadingState() {
    return el("div", { class: "home-loading", role: "status", "aria-busy": "true" }, [
      el("div", { class: "skeleton skeleton-room", "aria-hidden": "true" }),
      el("div", { class: "skeleton skeleton-bar", "aria-hidden": "true" }),
      el("div", { class: "skeleton skeleton-bar", "aria-hidden": "true" }),
      el("p", { class: "visually-hidden" }, copy.app.loading),
    ]);
  }

  function errorState(message) {
    return el("div", { class: "status", role: "alert" }, [
      el("p", {}, message || copy.home.loadError),
      el("button", { class: "btn primary", type: "button", "data-key": "retry", onclick: () => store.load({ userId: ctx.state.user?.id }) }, copy.app.tryAgain),
    ]);
  }

  // ---------- Top rows: name + level pill · HP, revive stars · 🔔 · ⌚ · Care Circle ----------
  function drawTop() {
    const model = store.state.model;
    const pet = model?.pet;
    namePill.hidden = hpRow.hidden = !pet;
    if (!pet) return;
    const g = growthLevel(model.growth_points);
    const span = g.next == null ? 1 : g.next - g.prev;
    const part = g.next == null ? 1 : (g.points - g.prev) / span;
    namePill.replaceChildren(
      el("b", { class: "home-name-text" }, pet.name),
      el("span", { class: "lv", "aria-hidden": "true" }, copy.home.level(g.level)),
      el("span", { class: "gro", "aria-hidden": "true" }, el("i", { style: `width:${Math.round(part * 100)}%` })),
      el("span", { class: "visually-hidden" }, copy.home.growthLabel(g.level, g.points, g.next)),
    );

    const stars = reviveStars(pet.revives_left);
    const remindersWaiting = model.reminders_due.length;
    const nudgesWaiting = model.nudges.length;
    const watchOpen = document.body.classList.contains("watch-open");
    hpRow.replaceChildren(
      el(
        "button",
        {
          class: "hp", type: "button", "data-key": "hp", "data-band": hpBand(pet.hp), "aria-haspopup": "dialog",
          "aria-label": copy.home.hpLabel(pet.hp, stars.label), onclick: openHpSheet,
        },
        [
          el("span", { class: "hrt", "aria-hidden": "true" }, copy.home.heart),
          el("span", { class: "bar", "aria-hidden": "true" }, el("i", { style: `width:${pet.hp}%` })),
          el("b", { class: "hp-number", "aria-hidden": "true" }, copy.home.hp(pet.hp)),
          el("span", { class: "stars", "aria-hidden": "true" }, stars.text),
        ],
      ),
      el(
        "a",
        { class: "ib", href: "/home/reminder", "data-key": "bell", "aria-label": copy.home.reminders(remindersWaiting) },
        [el("span", { "aria-hidden": "true" }, copy.home.bell), remindersWaiting ? el("span", { class: "count", "aria-hidden": "true" }, String(remindersWaiting)) : null],
      ),
      el(
        "button",
        {
          class: "ib watch-toggle", type: "button", "data-key": "watch", "aria-controls": "watch",
          "aria-expanded": String(watchOpen), "aria-label": copy.home.watchLabel,
          onclick: (e) => {
            const open = document.body.classList.toggle("watch-open");
            e.currentTarget.setAttribute("aria-expanded", String(open));
          },
        },
        el("span", { "aria-hidden": "true" }, copy.home.watch),
      ),
      // Care Circle shortcut from Home (PRD v3); Friends is not a tab in this build.
      el(
        "a",
        { class: "ib", href: "/me/care-circle", "data-key": "friends", "aria-label": copy.home.circleLabel(nudgesWaiting) },
        [el("span", { "aria-hidden": "true" }, copy.home.circle), nudgesWaiting ? el("span", { class: "count", "aria-hidden": "true" }, String(nudgesWaiting)) : null],
      ),
    );
  }

  let hpSheet = null;
  function openHpSheet() {
    const dialog = (hpSheet = el("dialog", { class: "sheet", "aria-labelledby": "hp-sheet-title" }, [
      el("h2", { id: "hp-sheet-title" }, copy.home.hpTitle),
      el("ul", { class: "plain-list" }, copy.home.hpRules.map((t) => el("li", {}, t))),
      el("div", { class: "actions" }, el("button", { class: "btn primary", type: "button", onclick: () => dialog.close() }, copy.home.close)),
    ]));
    dialog.addEventListener("close", () => {
      dialog.remove();
      hpSheet = null;
      document.querySelector('[data-key="hp"]')?.focus();
    });
    document.body.append(dialog);
    dialog.showModal();
  }

  // ---------- The room (Concept F layers) ----------
  function room(model) {
    const { pet } = model;
    const width = Math.min(document.getElementById("view")?.clientWidth || config.room.fallbackWidth, BASE_W * PX);
    const crop = Math.floor((BASE_W - Math.floor(width / PX)) / 2);
    const gx = (x) => (x + CX - crop) * PX; // composition grid → css px
    const box = (x, y, w, h) => `left:${gx(x)}px;top:${y * PX}px;width:${w * PX}px;height:${h * PX}px`;
    const art = (name, x, y, cls = "", attrs = {}) =>
      el("img", { class: `px L ${cls}`, src: sprites[name].src, alt: "", draggable: "false", style: box(x, y, ...sprites[name].size), ...attrs });
    // An invisible button or link over an object; at least 44 × 44 px; reachable with Tab and Enter.
    const hot = (tag, x, y, w, h, label, attrs = {}) => {
      let L = gx(x), T = y * PX, Wd = w * PX, Ht = h * PX;
      if (Wd < config.room.minTap) { L -= (config.room.minTap - Wd) / 2; Wd = config.room.minTap; }
      if (Ht < config.room.minTap) { T -= (config.room.minTap - Ht) / 2; Ht = config.room.minTap; }
      return el(tag, { class: "hot L", "aria-label": label, style: `left:${L}px;top:${T}px;width:${Wd}px;height:${Ht}px`, ...(tag === "button" ? { type: "button" } : {}), ...attrs });
    };

    const t = timeOfDay(model);
    const level = model.has_watch_data ? model.stress_level : "none";
    const look = STRESS_LOOKS[level] ?? STRESS_LOOKS.none;
    const sky = SKY[level];
    const due = model.reminders_due[0]?.type;
    const picnicOpen = pet.items.includes("picnic_blanket");
    const bedOpen = pet.items.includes("cozy_bedroom");
    const still = reducedMotion();

    const layers = [
      el("img", { class: "px L base", src: sprites.f_base.src, alt: "", draggable: "false", style: `left:${-crop * PX}px;top:0;width:${BASE_W * PX}px;height:${config.room.baseH * PX}px` }),
      art(`f_scene_${t}`, 24, 7, "scene"),
      sky ? art(`f_wx_${sky}`, 24, 7, "wx") : null,
      level === "high" && !still ? el("div", { class: "L wx rain", style: box(24, 7, 52, 36) }) : null,
      art("f_window", 16, 3, "furn"),
      // F13: the stress word sits on the window as weather; every watch value is demo data (labelled).
      el("p", { class: "wtag L", style: `left:${gx(36)}px;top:${47 * PX}px` }, model.has_watch_data
        ? [copy.home.stress(look.word, model.stress_value), el("small", {}, copy.home.stressSource)]
        : [copy.home.noWatch, el("small", {}, copy.home.noWatchHint)]),
      art(lampOn ? "flamp" : "f_lamp_off", 1, 26, "furn"),
      art("f_hplant", 84, 1, "furn"),
      art("f_shelf", 98, 14, "furn"),
      // Room unlocks (F10): the cozy bedroom comes with the "Take a rest" quest, the picnic with "Eat a meal".
      ...(bedOpen
        ? [art("bed", 74, 58, "bed"), art("moon", 62, 64, "bed")]
        : [art("bed_g", 74, 58, "bed ghost"), art("moon_g", 62, 64, "bed ghost"), el("span", { class: "lock L", style: `left:${gx(84)}px;top:${68 * PX}px` }, copy.home.bedLockedTag)]),
      art("rug", 30, 79, "furn"),
      ...(picnicOpen
        ? [art("picnic", 2, 85, "picnic")]
        : [art("picnic_g", 2, 85, "picnic ghost"), el("span", { class: "lock L", style: `left:${gx(10)}px;top:${90 * PX}px` }, copy.home.picnicLockedTag)]),
      art("f_tray", 86, 92, "furn"),
      art("bowl", 88, 88, "furn feed", { "data-feed": "meal" }),
      art("cup", 104, 85, "furn feed", { "data-feed": "water" }),
      art("frame", 81, 29, "furn"),
      el("div", { class: `L light ${t}${lampOn ? " lampon" : ""}` }),
      t === "night" ? el("div", { class: "L light moonlight" }) : null,
      t === "night" && lampOn ? el("div", { class: "L glow", style: `left:${gx(8) - config.room.glow}px;top:${31 * PX - config.room.glow}px` }) : null,
      due === "meal" ? art("sparkle", 92, 82, "fx spk") : null,
      due === "meal" ? art("steam", 93, 83, "fx steam") : null,
      due === "water" ? art("sparkle", 106, 79, "fx spk") : null,
      model.quiet ? art("zzz", 70, 40, "fx zzz") : null,
    ];

    // BOBO: same tap as before (a short shy / surprised / wink reaction).
    const reaction = store.state.reaction;
    const elapsed = reaction ? Date.now() - reaction.startedAt : Infinity;
    const bouncing = reaction?.bounce && elapsed < config.room.bounceMs;
    const hopping = reaction?.frames.some((f) => f.emote === 31) && elapsed < reactionLength(reaction.frames); // celebrate hop
    const cx = gx(58);
    const bottom = 92 * PX;
    const petBtn = el(
      "button",
      {
        class: `pet-tap L${hopping ? " hop" : bouncing ? " bounce" : ""}`,
        type: "button",
        "data-key": "pet",
        "aria-label": copy.home.tapPet(pet.name),
        style: `left:${cx - PET_SIZE / 2}px;top:${bottom - PET_SIZE}px;width:${PET_SIZE}px;height:${PET_SIZE}px`,
        onclick: () => {
          petLine = look.line;
          store.tap();
        },
      },
      petImage({ emote: currentEmote(), name: pet.name, colour: pet.colour }),
    );

    const hotspots = [
      hot("a", 24, 7, 52, 36, copy.home.windowLabel, { href: "/body", "data-key": "window" }),
      hot("button", 1, 26, 14, 40, copy.home.lampLabel(lampOn), {
        "data-key": "lamp", "aria-pressed": String(lampOn),
        onclick: () => { lampOn = !lampOn; draw(); },
      }),
      hot("button", 88, 87, 16, 10, copy.home.bowlLabel, { "data-key": "bowl", "data-feed": "meal", onclick: (e) => feed(e, "meal") }),
      hot("button", 103, 84, 11, 13, copy.home.cupLabel, { "data-key": "cup", "data-feed": "water", onclick: (e) => feed(e, "water") }),
      bedOpen
        ? hot("button", 74, 60, 46, 26, copy.home.bedLabel, { "data-key": "bed", onclick: (e) => feed(e, "rest") })
        : hot("button", 66, 60, 54, 26, copy.home.bedLocked, { "data-key": "bed", onclick: () => ctx.toast(copy.home.bedLockedToast) }),
      picnicOpen
        ? hot("button", 2, 85, 30, 14, copy.home.picnicLabel, { "data-key": "picnic", onclick: () => { petLine = copy.home.picnicLine; store.tap(); } })
        : hot("button", 2, 85, 30, 14, copy.home.picnicLocked, { "data-key": "picnic", onclick: () => ctx.toast(copy.home.picnicLockedToast) }),
    ];

    const node = el(
      "section",
      { class: `room time-${t}`, "aria-label": copy.home.roomLabel(pet.name), style: `height:${ROOM_H * PX}px` },
      [...layers.filter(Boolean), petBtn, ...hotspots],
    );
    return { node, tail: cx };
  }

  // Bowl, cup and bed log through the same quick log as S6 (HP once per 3 h; the server decides).
  async function feed(e, type) {
    if (e?.currentTarget?.dataset.dragged) return; // a drag already handled it
    const r = await store.log(type);
    if (r?.error) return ctx.toast(r.error);
    ctx.toast(r?.queued ? copy.home.savedOffline : copy.home.logged[type]);
  }

  // Optional: drag the bowl or the cup onto BOBO. Tapping does exactly the same, so dragging is never needed.
  let drag = null;
  function onPointerDown(e) {
    const t = e.target.closest(".room [data-feed]");
    if (!t || e.button > 0) return;
    const src = root.querySelector(`.room img[data-feed="${t.dataset.feed}"]`);
    if (!src) return;
    const r = src.getBoundingClientRect();
    drag = { t, src, kind: t.dataset.feed, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, ghost: null };
  }
  function onPointerMove(e) {
    if (!drag) return;
    if (!drag.ghost) {
      if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < config.room.dragStart) return;
      const r = drag.src.getBoundingClientRect();
      drag.ghost = drag.src.cloneNode();
      drag.ghost.className = "px drag-ghost";
      drag.ghost.style.cssText = `width:${r.width}px;height:${r.height}px`;
      document.body.append(drag.ghost);
    }
    drag.ghost.style.left = `${e.clientX - drag.dx}px`;
    drag.ghost.style.top = `${e.clientY - drag.dy}px`;
  }
  function onPointerUp(e) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.ghost) return; // a plain tap: the click handler logs it
    d.ghost.remove();
    d.t.dataset.dragged = "1"; // swallow the click that follows the drag
    setTimeout(() => delete d.t.dataset.dragged, 0);
    const p = root.querySelector(".pet-tap")?.getBoundingClientRect();
    if (p && e.clientX > p.left && e.clientX < p.right && e.clientY > p.top && e.clientY < p.bottom) feed(null, d.kind);
  }
  root.addEventListener("pointerdown", onPointerDown);
  document.addEventListener("pointermove", onPointerMove);
  document.addEventListener("pointerup", onPointerUp);

  // ---------- Dialogue box under the room, its notch pointing up at BOBO ----------
  function dialogue(model, tail) {
    const pet = model.pet;
    const banner = pickBanner(model, petNow(model));
    const sub = [];
    if (pet.resting_until) {
      const days = Math.max(1, Math.ceil((Date.parse(pet.resting_until) - petNow(model)) / 86_400_000));
      sub.push(copy.home.restLeft(days));
    }
    if (model.shield_until && Date.parse(model.shield_until) > petNow(model)) sub.push(copy.home.shield);

    let body;
    if (replyCard?.hasAttribute("aria-busy") || replyCard?.hasAttribute("data-follow-up")) {
      body = [replyCard];
    } else if (banner?.kind === "reminder") {
      // The waiting reminder with its 4 replies, right under BOBO (PRD F03).
      const reminder = model.reminders_due[0];
      replyCard = reminderCard({ ...reminder, text: banner.text }, ctx, { done: copy.home.reminderDone, later: copy.home.reminderLater });
      body = [
        replyCard,
        reminder.type === "meal" || reminder.type === "water"
          ? el("small", { class: "tip" }, copy.home.dragTip(reminder.type, pet.name))
          : null,
      ];
    } else if (banner) {
      body = [
        el("p", { class: "bl" }, [banner.text, banner.detail ? el("span", { class: "banner-detail" }, copy.home.bannerDetail(banner.detail)) : null]),
        el("div", { class: "ba" }, [
          el("a", { class: "btn primary", href: banner.to, "data-key": "banner" }, copy.home.bannerAction[banner.kind] ?? copy.home.open),
          banner.extra ? el("a", { class: "btn", href: banner.extra.to, "data-key": "banner-extra" }, banner.extra.label) : null,
          banner.dismissible
            ? el("button", {
                class: "btn", type: "button", "data-key": "banner-dismiss",
                onclick: async () => {
                  const r = await store.dismissDailyPrompt();
                  if (r.error) ctx.toast(r.error);
                },
              }, copy.home.notToday)
            : null,
        ]),
      ];
    } else {
      const look = STRESS_LOOKS[model.has_watch_data ? model.stress_level : "none"] ?? STRESS_LOOKS.none;
      body = [el("p", { class: "bl" }, petLine || look.line)];
    }
    return el("section", { class: `dlg${banner ? " has" : " compact"}`, style: `--tail:${tail}px`, "aria-label": copy.home.says(pet.name), "aria-live": "polite", "data-kind": banner?.kind ?? "line" }, [
      el("span", { class: "dn", "aria-hidden": "true" }, pet.name),
      ...body,
      ...sub.map((t) => el("p", { class: "bs" }, t)),
    ]);
  }

  // ---------- Today's tiny things: 3 quest notes, Check in, Log, weather report ----------
  function today(model) {
    const items = model.quests.slice(0, 3);
    const done = items.filter((q) => q.status === "done").length;
    const hugs = model.nudges.filter((n) => n.type === "hug").length; // real, unread hugs only
    return el("section", { class: "today", "aria-labelledby": "quests-title" }, [
      el("div", { class: "th" }, [
        el("h2", { id: "quests-title" }, copy.home.today),
        hugs ? el("a", { class: "pill", href: "/me/care-circle/nudge", "data-key": "hugs" }, copy.home.hugs(hugs)) : null,
        items.length ? el("span", { class: "cnt", "aria-label": copy.home.questCountLabel(done, items.length) }, copy.home.questCount(done, items.length)) : null,
      ]),
      items.length
        ? el("ul", { class: "notes" }, items.map(note))
        : el("p", { class: "empty" }, copy.home.noQuests),
      el("div", { class: "row3" }, [
        el("a", { class: "btn chip", href: "/home/mood", "data-key": "checkin" }, [el("span", { "aria-hidden": "true" }, copy.home.checkInIcon), copy.home.checkIn]),
        el("a", { class: "btn chip", href: "/home/log", "data-key": "log" }, [el("span", { "aria-hidden": "true" }, copy.home.logIcon), copy.home.log]),
        model.has_watch_data
          ? el("a", { class: "wx-btn", href: "/body", "data-key": "weather" }, [
              el("span", {}, [el("span", { "aria-hidden": "true" }, copy.home.reportIcon), copy.home.report]),
              el("small", {}, copy.home.stressDemo(copy.home.stress((STRESS_LOOKS[model.stress_level] ?? STRESS_LOOKS.none).word, model.stress_value))),
            ])
          : loadWeekButton(),
      ]),
      model.is_demo ? el("p", { class: "hint" }, [el("span", { class: "demo-badge" }, copy.app.demo), copy.home.demoReset]) : null,
    ]);
  }

  function note(q) {
    const info = copy.home.quests[q.type] ?? { icon: copy.home.questIcon, title: q.title ?? q.type, small: "" };
    const state = copy.home.questState[q.status] ?? "";
    return el("li", { class: "note", "data-status": q.status, "data-type": q.type }, [
      q.status === "open"
        ? el("a", { class: "note-main", href: questTarget(q), "data-key": `quest-${q.id}`, "aria-label": copy.home.questLabel(info) }, noteBody(info))
        : el("div", { class: "note-main" }, [...noteBody(info), el("span", { class: "visually-hidden" }, copy.home.questStateLabel(state))]),
      q.status === "open"
        ? el("button", {
            class: "note-skip", type: "button", "data-key": `skip-${q.id}`, "aria-label": copy.home.skipLabel(info.title),
            onclick: async () => {
              const r = await store.skipQuest(q.id);
              if (r.error) ctx.toast(r.error);
            },
          }, copy.home.skip)
        : el("span", { class: "note-state", "aria-hidden": "true" }, state),
    ]);
  }
  const noteBody = (info) => [
    el("span", { class: "note-icon", "aria-hidden": "true" }, info.icon),
    el("b", {}, info.title),
    el("small", {}, info.small),
  ];

  // "Load demo week" (PRD F01): the labelled watch week, into this account's empty state.
  function loadWeekButton() {
    const label = () => [el("span", {}, [el("span", { "aria-hidden": "true" }, copy.home.reportIcon), copy.home.noWatch]), el("small", {}, copy.home.loadWeek)];
    const b = el("button", { class: "wx-btn", type: "button", "data-key": "load-week" }, label());
    b.addEventListener("click", async () => {
      b.disabled = true;
      b.setAttribute("aria-busy", "true");
      b.replaceChildren(el("span", {}, copy.home.loadingWeek));
      try {
        store.applyMe(await ctx.api.loadDemoWeek());
        ctx.toast(copy.home.weekLoaded);
      } catch (err) {
        ctx.toast(err.status ? err.message : copy.errors.connect);
        b.disabled = false;
        b.removeAttribute("aria-busy");
        b.replaceChildren(...label());
      }
    });
    return b;
  }

  // The room's width depends on the phone: redraw when it changes (rotation, desktop resize).
  let lastWidth = document.getElementById("view")?.clientWidth ?? 0;
  const onResize = () => {
    const w = document.getElementById("view")?.clientWidth ?? 0;
    if (w !== lastWidth) {
      lastWidth = w;
      draw();
    }
  };
  window.addEventListener("resize", onResize);

  const unsubscribe = store.subscribe(draw);
  onLeave(() => {
    unsubscribe();
    clearTimeout(reactionTimer);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerup", onPointerUp);
    drag?.ghost?.remove();
    hpSheet?.remove(); // never leave the sheet open over the next screen
    namePill.remove();
    hpRow.remove();
    document.body.classList.remove("home-screen");
  });
  draw();
  store.load({ userId: ctx.state.user?.id }); // settle on every visit (Journey 3 step 1)
  return root;
}
