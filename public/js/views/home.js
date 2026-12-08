// S4 Home (App Flow §3 "Home and logging", §4 states, §7 banner order; PRD F02, F03, F06, F10, F13, F14).
// Layout: the UI/UX canvas Home board (3 Dec): avatar + greeting with 🔔 and Need help, the week strip, the
// room card (room in a pixel frame, energy word, segmented bar, level and revives), the "Up next" card,
// Today's tiny things as three coloured tiles, the mood row and "Log something else". The room art and its
// hotspots are Concept F's. Every control calls the same store functions as before (no second reward path);
// the server still decides HP, quests and unlocks.
import { myReminders } from "./my_reminders.js";
import { monthLink } from "../agenda_rules.js";
import { assets } from "../assets.js";
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el, pxArt } from "../dom.js";
import { hpBand, pickBanner, questTarget, reviveStars } from "../home_rules.js";
import { emoteFor, frameAt, growthLevel, MOODS, reactionLength, STRESS_LOOKS } from "../pet.js";
import { petImage, setEmote } from "./pet_figure.js";
import { reminderCard } from "./reminder.js";
import { showUndo, undoBar } from "./log.js";
import { dropLeadEmoji } from "../reminder_rules.js";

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
  const mine = myReminders(ctx); // Home: your one-time reminders (team decision, 5 Dec 2026)
  const root = el("div", { class: "home" });
  let petLine = ""; // the one cheerful line after tapping BOBO
  let reactionTimer = null;
  let replyCard = null; // the reminder card being answered: kept across redraws until its follow-up is done
  let lampOn = true; // the lamp is a light switch only: it changes nothing on the server

  // Canvas Home header (UI · C30): the avatar and greeting (→ S30 Profile) take the title's place; the bell and
  // the watch sit beside Need help. Removed again when Home is left.
  const topbar = document.querySelector(".topbar");
  const namePill = el("a", { class: "home-head", href: "/profile", "data-key": "profile" });
  const hpRow = el("div", { class: "home-tools" });
  document.body.classList.add("home-screen");
  topbar?.querySelector("h1")?.after(namePill);
  topbar?.querySelector(".help-btn")?.before(hpRow);
  // Name, avatar letter and this week's moods come from GET /api/profile: on each visit (app.js redraws the screen
  // when BOBO's day changes) and on a sync (a check-in on the watch or another device). QA 5 Dec.
  let profile = null;
  const loadProfile = () => ctx.api.profile?.().then((p) => { profile = p; draw(); }, () => {});
  loadProfile();
  document.addEventListener("bobo:sync", loadProfile);
  // Silent chat warm-up here too, so the AI is awake by the time Chat opens (8 Dec). Throttled server-side.
  ctx.api.chatWarmup?.()?.catch(() => {});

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
      // After a death: app.js opens S21b the first time; then this calm card (yj, 4 Dec 2026). Quiet hours: a quiet note (PRD F14).
      if (model.quiet) return el("p", { class: "status" }, copy.home.quiet);
      const last = model.last_pet;
      return el("section", { class: "card rests-card", "aria-labelledby": "rests-title" }, [
        petImage({ emote: config.restsEmote, name: last.name, colour: last.colour ?? undefined, size: "small", still: true }),
        el("h2", { id: "rests-title" }, copy.home.rests(last.name)),
        el("div", { class: "actions" }, [
          el("a", { class: "btn primary", href: "/memorial" }, copy.memorial.visit),
          el("a", { class: "btn welcome-btn", href: "/stork?new=1" }, copy.memorial.welcome),
        ]),
      ]);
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
    const strip = weekStrip(model);
    if (strip) frag.append(strip);
    frag.append(
      el("section", { class: "room-card", "aria-label": copy.home.roomLabel(model.pet.name) }, [scene.node, energy(model)]),
      dialogue(model),
      ...today(model),
      ...feelRow(model),
      mine.node, // your one-time reminders (5 Dec), the same node across redraws
      el("a", { class: "btn btn-s log-more", href: "/home/log", "data-key": "log" }, [el("span", { class: "log-plus", "aria-hidden": "true" }, copy.home.addGlassIcon), copy.home.logMore]),
    );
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

  // ---------- Header: avatar + greeting · 🔔 · ⌚ ----------
  function drawTop() {
    const model = store.state.model;
    // The header stays after a death too: avatar, greeting and bell (yj, 5 Dec 2026).
    const show = !!(model?.pet || model?.last_pet);
    namePill.hidden = hpRow.hidden = !show;
    if (!show) return;
    const name = profile?.name ?? ctx.state.user?.username ?? "";
    const letter = profile?.avatar_letter ?? name.charAt(0).toUpperCase();
    const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: model.settings.timezone }).format(petNow(model)));
    namePill.setAttribute("aria-label", copy.home.profileLabel(store.state.colourDot));
    namePill.replaceChildren(
      el("span", { class: "avatar", "aria-hidden": "true" }, [letter, store.state.colourDot ? el("span", { class: "dot" }) : null]),
      el("span", { class: "greet", "aria-hidden": "true" }, [el("small", {}, copy.home.greeting(hour)), el("b", {}, name)]),
    );

    const remindersWaiting = model.reminders_due.length;
    hpRow.replaceChildren(
      el(
        "a",
        { class: "ib", href: "/home/reminder", "data-key": "bell", "aria-label": copy.home.reminders(remindersWaiting) },
        [pxArt(assets.bell.viewBox, assets.bell.layers, "px-bell"), remindersWaiting ? el("span", { class: "count", "aria-hidden": "true" }, String(remindersWaiting)) : null],
      ),
    );
  }

  // ---------- Week strip: this week's check-ins (a face for each day with one; never a "missed" mark) ----------
  function weekStrip(model) {
    const days = profile?.week_moods;
    if (!days) return null;
    const today = days.at(-1)?.date;
    return el("ol", { class: "week-strip", "aria-label": copy.home.weekLabel }, days.map((d) => {
      const date = new Date(`${d.date}T12:00:00Z`);
      const wd = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(date);
      const num = date.getUTCDate();
      // 7 Dec 2026: each day (date and face) opens Body → Month with that day selected and its agenda below.
      return el("li", { class: `wd${d.date === today ? " is-today" : ""}${d.before_start ? " is-before" : ""}` },
        el("a", { class: "wd-link", href: monthLink(d.date), "aria-label": copy.home.dayLink(copy.home.dayLabel(wd, num, d.date === today, d.mood)) }, [
          el("span", { "aria-hidden": "true" }, wd),
          el("b", { "aria-hidden": "true" }, String(num)),
          d.mood ? moodBlob(d.mood, model, "blob-xs") : d.before_start ? null : el("i", { class: "blob-empty", "aria-hidden": "true" }),
        ]));
    }));
  }

  // ---------- Energy under the room: word + bar + level + revives (opens "How HP works") ----------
  function energy(model) {
    const pet = model.pet;
    const g = growthLevel(model.growth_points);
    const stars = reviveStars(pet.revives_left);
    return el("div", { class: "energy", "data-band": hpBand(pet.hp) }, [
      el("p", { class: "energy-word" }, energyWords(pet.hp)),
      el("div", { class: "seg-bar", role: "img", "aria-label": copy.home.hpLabel(pet.hp, stars.label) }, el("span", { style: `width:${pet.hp}%` })),
      el("div", { class: "row energy-sub" }, [
        el("span", { class: "hint" }, copy.home.petLevel(pet.name, g.level)),
        el("button", { class: "btn btn-g revives", type: "button", "data-key": "hp", "aria-haspopup": "dialog", onclick: openHpSheet }, copy.home.revivesLeft(pet.revives_left)),
      ]),
    ]);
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
    // The canvas shows the whole room inside the card: draw it at 3× and scale the frame to fit.
    const avail = (document.getElementById("view")?.clientWidth || config.room.fallbackWidth) - config.room.cardInset;
    const scale = Math.min(1, avail / (BASE_W * PX));
    const minTap = Math.ceil(config.room.minTap / scale); // still 44 px on screen after scaling
    const crop = 0;
    const gx = (x) => (x + CX - crop) * PX; // composition grid → css px
    const box = (x, y, w, h) => `left:${gx(x)}px;top:${y * PX}px;width:${w * PX}px;height:${h * PX}px`;
    const art = (name, x, y, cls = "", attrs = {}) =>
      el("img", { class: `px L ${cls}`, src: sprites[name].src, alt: "", draggable: "false", style: box(x, y, ...sprites[name].size), ...attrs });
    // An invisible button or link over an object; at least 44 × 44 px; reachable with Tab and Enter.
    const hot = (tag, x, y, w, h, label, attrs = {}) => {
      let L = gx(x), T = y * PX, Wd = w * PX, Ht = h * PX;
      if (Wd < minTap) { L -= (minTap - Wd) / 2; Wd = minTap; }
      if (Ht < minTap) { T -= (minTap - Ht) / 2; Ht = minTap; }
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
      art(lampOn ? "flamp" : "f_lamp_off", 1, 26, "furn"),
      art("f_hplant", 84, 1, "furn"),
      art("f_shelf", 98, 14, "furn"),
      // Room unlocks (F10): the cozy bedroom comes with the "Take a rest" quest, the picnic with "Eat a meal".
      ...(bedOpen
        ? [art("bed", 74, 58, "bed"), art("moon", 62, 64, "bed")]
        : [art("bed_g", 74, 58, "bed ghost"), art("moon_g", 62, 64, "bed ghost")]),
      art("rug", 30, 79, "furn"),
      ...(picnicOpen
        ? [art("picnic", 2, 85, "picnic")]
        : [art("picnic_g", 2, 85, "picnic ghost")]),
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
        onclick: (e) => {
          if (e?.currentTarget?.dataset.dragged) return; // a drag to the bed already handled it
          petLine = look.line;
          store.tap();
        },
      },
      petImage({ emote: currentEmote(), name: pet.name, colour: pet.colour }),
    );

    const hotspots = [
      // F13: the window weather is the watch stress level; its word is in the label (demo data, labelled on Body).
      hot("a", 24, 7, 52, 36, copy.home.windowStress(copy.home.windowLabel, model.has_watch_data ? copy.home.stressDemo(look.word) : copy.home.noWatch), { href: "/body", "data-key": "window" }),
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

    const W = BASE_W * PX, H = ROOM_H * PX;
    const inner = el(
      "section",
      { class: `room time-${t}`, "aria-label": copy.home.roomLabel(pet.name), style: `width:${W}px;height:${H}px;transform:scale(${scale})` },
      [...layers.filter(Boolean), petBtn, ...hotspots],
    );
    const node = el("div", { class: "room-frame", style: `width:${Math.round(W * scale)}px;height:${Math.round(H * scale)}px` }, inner);
    return { node, tail: cx };
  }

  // Bowl, cup and bed log through the same quick log as S6 (HP once per 3 h; the server decides).
  async function feed(e, type) {
    if (e?.currentTarget?.dataset.dragged) return; // a drag already handled it
    const r = await store.log(type);
    if (r?.error) return ctx.toast(r.error);
    if (r?.queued) return ctx.toast(copy.home.savedOffline);
    showUndo(ctx, type, r?.logId, r?.hpGiven); // same bar as Quick log: what it gave, and Undo (UX review, 5 Dec)
  }

  // Optional: drag the bowl or the cup onto BOBO, or BOBO onto the bed (yj, 5 Dec 2026). Tapping the bowl, cup
  // or bed does exactly the same, so dragging is never needed.
  let drag = null;
  function onPointerDown(e) {
    const pet = e.target.closest(".room .pet-tap");
    const t = pet ?? e.target.closest(".room [data-feed]");
    if (!t || e.button > 0) return;
    const src = pet ? pet.querySelector("img") : root.querySelector(`.room img[data-feed="${t.dataset.feed}"]`);
    if (!src) return;
    if (pet) e.preventDefault(); // no native image drag (it cancels the pointer events) and no focus ring left on BOBO
    endDrag(); // a drag left over from a cancelled gesture never stays on screen
    const r = src.getBoundingClientRect();
    drag = { t, src, kind: pet ? "rest" : t.dataset.feed, toBed: !!pet, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, ghost: null };
  }
  function onPointerMove(e) {
    if (!drag) return;
    if (!drag.ghost) {
      if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < config.room.dragStart) return;
      const r = drag.src.getBoundingClientRect();
      drag.ghost = drag.src.cloneNode();
      drag.ghost.className = "px drag-ghost";
      drag.ghost.setAttribute("draggable", "false");
      drag.ghost.style.cssText = `width:${r.width}px;height:${r.height}px`;
      document.body.append(drag.ghost);
    }
    drag.ghost.style.left = `${e.clientX - drag.dx}px`;
    drag.ghost.style.top = `${e.clientY - drag.dy}px`;
  }
  // Always clears the drag and its ghost: on drop, on a cancelled gesture, and when Home closes.
  function endDrag() {
    const d = drag;
    drag = null;
    d?.ghost?.remove();
    return d;
  }
  function onPointerUp(e) {
    const d = endDrag();
    if (!d?.ghost) return; // no drag, or a plain tap: the click handler logs it
    d.t.dataset.dragged = "1"; // swallow the click that follows the drag
    setTimeout(() => delete d.t.dataset.dragged, 0);
    const p = root.querySelector(d.toBed ? '.room [data-key="bed"]' : ".pet-tap")?.getBoundingClientRect();
    if (!p || e.clientX < p.left || e.clientX > p.right || e.clientY < p.top || e.clientY > p.bottom) return;
    if (d.toBed && !store.state.model?.pet?.items?.includes("cozy_bedroom")) return ctx.toast(copy.home.bedLockedToast); // locked: say how to unlock
    feed(null, d.kind);
  }
  root.addEventListener("pointerdown", onPointerDown);
  document.addEventListener("pointermove", onPointerMove);
  document.addEventListener("pointerup", onPointerUp);
  document.addEventListener("pointercancel", endDrag);
  root.addEventListener("dragstart", (e) => e.preventDefault());

  // ---------- "Up next" card under the room (a waiting reminder, a banner, or BOBO's line) ----------
  function dialogue(model) {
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
      // The pixel icon replaces the emoji at the start of the reminder's words (canvas: "Have you eaten yet?").
      const text = REMINDER_ART[reminder.type] ? dropLeadEmoji(banner.text) : banner.text;
      replyCard = reminderCard({ ...reminder, text }, ctx, {
        later: copy.home.reminderLater,
        head: copy.home.upNext(reminder.slot), icon: reminderIcon(reminder.type),
      });
      body = [replyCard];
    } else if (banner) {
      body = [
        el("p", { class: "bl" }, [banner.text, banner.detail ? el("span", { class: "banner-detail" }, copy.home.bannerDetail(banner.detail)) : null]),
        el("div", { class: "ba" }, [
          el("a", { class: "btn btn-p", href: banner.to, "data-key": "banner" }, copy.home.bannerAction[banner.kind] ?? copy.home.open),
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
    return el("section", { class: `dlg${banner ? " has" : " compact"}`, "aria-label": copy.home.says(pet.name), "aria-live": "polite", "data-kind": banner?.kind ?? "line" }, [
      banner?.kind === "reminder" ? null : el("p", { class: "lbl" }, copy.home.says(pet.name)),
      ...body,
      ...sub.map((t) => el("p", { class: "bs" }, t)),
    ]);
  }

  // ---------- Today's tiny things: three coloured tiles (canvas Home board) ----------
  function today(model) {
    const items = model.quests.slice(0, 3);
    const done = items.filter((q) => q.status === "done").length;
    return [
      el("div", { class: "sec-row" }, [
        el("h2", { class: "sec", id: "quests-title" }, copy.home.today),
        // New hugs show in Friends only, not on Home (QA 7 Dec).
        items.length ? el("span", { class: "hint cnt", "aria-label": copy.home.questCountLabel(done, items.length) }, copy.home.questCount(done, items.length)) : null,
      ]),
      items.length
        ? el("ul", { class: "tiles", "aria-labelledby": "quests-title" }, items.map(tile))
        : el("p", { class: "empty" }, copy.home.noQuests),
      model.is_demo ? el("p", { class: "hint" }, [el("span", { class: "demo-badge" }, copy.app.demo), copy.home.demoReset]) : null,
    ].filter(Boolean); // spread into append(): a null would show as the text "null" (UX review, 5 Dec)
  }

  // Pixel art for each tile and the Up next icon (the room's own sprites).
  const QUEST_ART = { eat_meal: "bowl", drink_water: "cup", take_rest: "moon" };
  const REMINDER_ART = { meal: "bowl", water: "cup", rest: "moon", sleep_winddown: "moon" };
  const spriteImg = (name) => el("img", { class: "px", src: sprites[name].src, alt: "", draggable: "false" });
  const reminderIcon = (type) => (REMINDER_ART[type] ? spriteImg(REMINDER_ART[type]) : copy.home.questIcon);

  function tile(q) {
    const info = copy.home.quests[q.type] ?? { icon: copy.home.questIcon, title: q.title ?? q.type, small: "" };
    const state = copy.home.questState[q.status] ?? "";
    let foot;
    if (q.status === "done") foot = el("span", { class: "tile-done" }, copy.home.questDone);
    else if (q.status !== "open") foot = el("span", { class: "tile-state" }, state);
    else if (q.type === "drink_water" && q.need > 1) {
      foot = el("div", { class: "row" }, [
        el("b", { "aria-label": copy.home.questProgressLabel(q.progress ?? 0, q.need) }, copy.home.questProgress(q.progress ?? 0, q.need)),
        el("button", { class: "ib ib-sm", type: "button", "data-key": `glass-${q.id}`, "aria-label": copy.home.addGlass, onclick: () => feed(null, "water") }, el("span", { "aria-hidden": "true" }, copy.home.addGlassIcon)),
      ]);
    } else {
      foot = el("a", { class: "chip chip-sm", href: questTarget(q), "data-key": `quest-${q.id}`, "aria-label": copy.home.questLabel(info) }, copy.home.questStart);
    }
    return el("li", { class: "tile", "data-status": q.status, "data-type": q.type }, [
      el("span", { class: "tile-icon", "aria-hidden": "true" }, QUEST_ART[q.type] ? spriteImg(QUEST_ART[q.type]) : info.icon),
      el("p", { class: "tile-title" }, [info.title, state && q.status !== "open" ? el("span", { class: "visually-hidden" }, copy.home.questStateLabel(state)) : null]),
      el("p", { class: "tile-small" }, info.small),
      el("div", { class: "tile-foot" }, foot),
      q.status === "open"
        ? el("button", {
            class: "tile-skip", type: "button", "data-key": `skip-${q.id}`, "aria-label": copy.home.skipLabel(info.title),
            onclick: async () => {
              const r = await store.skipQuest(q.id);
              if (r.error) return ctx.toast(r.error);
              // A mis-tap can be taken back (UX review, 5 Dec 2026).
              undoBar(copy.home.skipped(info.title), async () => {
                const u = await store.skipQuest(q.id, true);
                if (u.error) ctx.toast(u.error);
              });
            },
          }, copy.home.skip)
        : null,
    ]);
  }

  // ---------- How are you feeling? Five moods → S5 with that mood picked; More → S5 ----------
  function feelRow(model) {
    const quick = MOODS.filter((m) => copy.home.quickMoods.includes(m.id));
    return [
      el("div", { class: "sec-row" }, [
        el("h2", { class: "sec", id: "feel-title" }, copy.home.feeling),
        el("a", { class: "text-link", href: "/home/mood", "data-key": "checkin" }, copy.home.more),
      ]),
      el("ul", { class: "moods-card", "aria-labelledby": "feel-title" }, quick.map((m) => el("li", {}, el("a", { class: "mood", href: `/home/mood?mood=${m.id}`, "data-key": `mood-${m.id}` }, [
        moodBlob(m.id, model),
        el("span", {}, m.label),
      ])))),
    ];
  }

  // A mood face in its coloured pixel square (week strip and mood row).
  function moodBlob(mood, model, size = "") {
    const m = MOODS.find((x) => x.id === mood);
    return el("span", { class: `blob ${size} blob-${mood}`, "aria-hidden": "true" },
      petImage({ emote: m?.emote ?? 18, name: model.pet.name, colour: model.pet.colour, size: "small", still: true }));
  }

  // "Happy & full (100%)": the percentage is quieter, as on the canvas.
  function energyWords(hp) {
    const [word, pct] = copy.home.energyWord(hp).split(" (");
    return [word, " ", el("span", { class: "muted" }, `(${pct}`)];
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
    document.removeEventListener("bobo:sync", loadProfile);
    mine.stop();
    clearTimeout(reactionTimer);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerup", onPointerUp);
    document.removeEventListener("pointercancel", endDrag);
    endDrag();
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
