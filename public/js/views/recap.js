// S13 Weekly recap player (UI · C40; App Flow §1 "S13"): 4 slides (your week · your mood · you saved ·
// BOBO is proud of you) that play by themselves. Tap the left / right half to go back / on, hold to pause,
// or use the Pause button; Close goes back. At the end: Save recap (a PNG card) and Watch again.
// Data: GET /api/recap (own data only; never chat text, notes or a "missed" mark).
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { MOODS } from "../pet.js";
import { downloadCard, drawReplayCard, loadFooterAssets } from "./card.js";

const t = copy.recap;

export function renderRecap(ctx) {
  const { api, onLeave, navigate } = ctx;
  const root = el("div", { class: "recap" });
  let data = null;
  let index = 0;
  let paused = false;
  let timer = null;
  let ended = false;
  const still = () => document.documentElement.dataset.reducedMotion === "true" || matchMedia("(prefers-reduced-motion: reduce)").matches;

  async function load() {
    root.replaceChildren(el("p", { class: "status", role: "status" }, copy.errors.loading));
    try {
      data = await api.recap();
      show(0);
    } catch (err) {
      root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, err?.status ? err.message : copy.errors.connect),
        el("button", { class: "btn primary", type: "button", onclick: load }, copy.app.tryAgain),
      ]));
    }
  }

  function schedule() {
    clearTimeout(timer);
    // Reduced motion: slides wait for a tap instead of moving on by themselves.
    if (paused || ended || still()) return;
    timer = setTimeout(() => show(index + 1), config.recapSlideMs);
  }

  function show(i) {
    const slides = data.slides;
    if (i < 0) i = 0;
    if (i >= slides.length) {
      ended = true;
      clearTimeout(timer);
      return draw(slides.length - 1);
    }
    index = i;
    ended = false;
    draw(i);
    schedule();
  }

  function draw(i) {
    const slides = data.slides;
    const bars = el("ol", { class: "recap-bars", "aria-hidden": "true" }, slides.map((_, k) => el("li", { class: k < i || (k === i && ended) ? "done" : k === i ? "now" : "" })));
    const pauseBtn = el("button", { class: "ib", type: "button", "aria-pressed": String(paused), onclick: () => { paused = !paused; draw(index); schedule(); } }, paused ? t.play : t.pause);
    const close = el("button", { class: "ib", type: "button", "aria-label": t.close, onclick: () => navigate("/memories") }, t.closeIcon);
    const stage = el("div", { class: "recap-stage", "aria-live": "polite" }, slide(slides[i]));
    // Tap zones: left half back, right half on (buttons, so a keyboard can use them too).
    // A tap moves; a hold (longer than config.recapHoldMs) only pauses, and letting go resumes without skipping.
    let downAt = 0;
    const tap = (step) => () => {
      if (downAt && Date.now() - downAt > config.recapHoldMs) { downAt = 0; return; }
      downAt = 0;
      show(index + step);
    };
    const back = el("button", { class: "recap-zone left", type: "button", "aria-label": t.previous, onclick: tap(-1) });
    const next = el("button", { class: "recap-zone right", type: "button", "aria-label": t.next, onclick: tap(1) });
    for (const zone of [back, next]) {
      zone.addEventListener("pointerdown", () => { downAt = Date.now(); clearTimeout(timer); });
      zone.addEventListener("pointerup", () => schedule());
      zone.addEventListener("pointercancel", () => { downAt = 0; schedule(); });
    }
    root.replaceChildren(...[
      el("div", { class: "recap-top" }, [bars, el("div", { class: "row" }, [pauseBtn, close])]),
      el("div", { class: "recap-body" }, [stage, ended ? null : back, ended ? null : next]),
      ended
        ? el("div", { class: "actions recap-end" }, [
            el("button", { class: "btn primary", type: "button", onclick: save }, t.save),
            el("button", { class: "btn", type: "button", onclick: () => show(0) }, t.again),
          ])
        : el("p", { class: "hint" }, t.howTo),
    ].filter(Boolean));
  }

  function slide(s) {
    switch (s.kind) {
      case "week":
        return [el("p", { class: "lbl" }, t.ready), el("h2", { class: "h" }, t.weekTitle), el("p", {}, t.range(s.start, s.end))];
      case "mood":
        return [
          el("p", { class: "lbl" }, t.moodLabel),
          el("h2", { class: "h" }, s.word ? t.mostly(s.word) : t.noMood),
          el("ol", { class: "mood-strip" }, s.strip.map((d) => el("li", { class: d.mood ? `mood-${d.mood}` : "empty", "aria-label": d.mood ? t.dayMood(d.date, moodWord(d.mood)) : t.dayNone(d.date) }, [
            el("span", { "aria-hidden": "true" }, t.dayLetter(d.date)),
            el("i", { "aria-hidden": "true" }, d.mood ? copy.profile.moodIcon[d.mood] : ""),
          ]))),
          el("p", {}, t.checked(s.days_checked)),
        ];
      case "memories":
        return [
          el("p", { class: "lbl" }, t.saved),
          el("h2", { class: "h" }, t.memories(s.count)),
          s.titles.length ? el("ul", { class: "plain-list" }, s.titles.map((x) => el("li", {}, x))) : el("p", { class: "muted" }, t.noMemories),
        ];
      case "proud":
        return [
          el("h2", { class: "h" }, t.proud),
          el("ul", { class: "stats" }, [
            el("li", { class: "stat" }, [el("b", {}, String(s.checkins)), el("span", {}, t.checkins(s.checkins))]),
            el("li", { class: "stat" }, [el("b", {}, String(s.water)), el("span", {}, t.glasses(s.water))]),
            el("li", { class: "stat" }, [el("b", {}, String(s.good_nights)), el("span", {}, t.nights(s.good_nights))]),
          ]),
        ];
      default:
        return [];
    }
  }

  // Save recap: one square PNG with the week's words and counts (no notes, no chat text, no user id).
  async function save() {
    const [week, mood, mem, proud] = data.slides;
    const lines = [
      { size: "title", text: t.weekTitle },
      { size: "small", text: t.range(week.start, week.end) },
      { size: "big", text: mood.word ? t.mostly(mood.word) : t.noMood },
      { size: "body", text: t.memories(mem.count) },
      { size: "body", text: t.cardCounts(proud.checkins, proud.water, proud.good_nights) },
    ];
    const canvas = drawReplayCard({ lines, format: "square", hero: null, assets: await loadFooterAssets() });
    await downloadCard(canvas, t.file(week.end));
    ctx.toast(t.savedToast);
  }

  onLeave(() => clearTimeout(timer));
  load();
  return root;
}

const moodWord = (id) => MOODS.find((m) => m.id === id)?.label ?? id;
