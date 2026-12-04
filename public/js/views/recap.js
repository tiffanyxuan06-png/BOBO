// S13 Weekly recap player (UI · C40; App Flow §1 "S13"): 4 slides (your week · your mood · you saved ·
// BOBO is proud of you) that play by themselves. Tap the left / right half to go back / on, hold to pause,
// or use the Pause button; Close goes back. At the end: Save recap (a PNG card) and Watch again.
// Data: GET /api/recap (own data only; never chat text, notes or a "missed" mark).
import { config } from "../config.js";
import { copy } from "../copy.js";
import { assets } from "../assets.js";
import { el, pxIcon } from "../dom.js";
import { shortMemoryDate } from "../memory_rules.js";
import { MOODS } from "../pet.js";
import { downloadCard, drawReplayCard, loadFooterAssets } from "./card.js";
import { petImage } from "./pet_figure.js";

const t = copy.recap;
const icon = (name) => pxIcon(assets.icons.viewBox, assets.icons[name]);

export function renderRecap(ctx) {
  const { api, onLeave, navigate } = ctx;
  const bobo = (emote, size = "small") => petImage({ emote, name: ctx.store?.state.model?.pet?.name, colour: ctx.store?.state.model?.pet?.colour, size, still: true });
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
    // Canvas Recap board (yj, 4 Dec 2026): ink-edged bars (the current one fills over the slide's time),
    // Close and Pause as square pixel buttons, the slide in the middle, Save / Watch again always at the bottom.
    const bars = el("ol", { class: "recap-bars", "aria-hidden": "true" }, slides.map((_, k) => el("li", { class: k < i || (k === i && ended) ? "done" : k === i ? "now" : "" }, el("span", {}))));
    bars.style.setProperty("--recap-ms", `${config.recapSlideMs}ms`);
    if (paused || still()) bars.classList.add("still");
    const pauseBtn = el("button", { class: "ib recap-btn", type: "button", "aria-label": paused ? t.play : t.pause, "aria-pressed": String(paused), onclick: () => { paused = !paused; draw(index); schedule(); } }, icon(paused ? "play" : "pause"));
    const close = el("button", { class: "ib recap-btn", type: "button", "aria-label": t.close, onclick: () => navigate("/memories") }, icon("close"));
    const stage = el("div", { class: `recap-stage recap-${slides[i].kind}`, "aria-live": "polite" }, slide(slides[i]));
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
      el("div", { class: "recap-top" }, [bars, el("div", { class: "recap-row" }, [close, pauseBtn])]),
      el("div", { class: "recap-body" }, [stage, ended ? null : back, ended ? null : next]),
      el("div", { class: "recap-end" }, [
        el("button", { class: "btn primary", type: "button", onclick: save }, t.save),
        el("button", { class: "btn btn-s", type: "button", onclick: () => show(0) }, t.again),
      ]),
      el("p", { class: "hint recap-how" }, t.howTo),
    ]);
  }

  function slide(s) {
    switch (s.kind) {
      case "week":
        return [bobo(config.recapEmotes.week, "large"), el("h2", { class: "h" }, t.weekTitle), el("p", { class: "muted" }, t.range(s.start, s.end))];
      case "mood": {
        const top = MOODS.find((m) => m.label === s.word);
        return [
          el("p", { class: "lbl" }, t.moodLabel),
          el("h2", { class: "h" }, s.word ? t.mostly(s.word) : t.noMood),
          el("ol", { class: "mood-strip" }, s.strip.map((d) => el("li", { "aria-label": d.mood ? t.dayMood(d.date, moodWord(d.mood)) : t.dayNone(d.date) }, [
            d.mood
              ? el("span", { class: `blob blob-${d.mood}`, "aria-hidden": "true" }, bobo(moodEmote(d.mood)))
              : el("span", { class: "blob-empty", "aria-hidden": "true" }),
            el("span", { class: "day-letter", "aria-hidden": "true" }, t.dayLetter(d.date)),
          ]))),
          el("p", { class: "muted" }, t.checked(s.days_checked)),
          top ? bobo(top.emote, "large") : null,
        ].filter(Boolean);
      }
      case "memories":
        return [
          el("p", { class: "lbl" }, t.saved),
          el("h2", { class: "h" }, t.memories(s.count)),
          (s.items ?? []).length
            ? el("ul", { class: "recap-memories" }, s.items.map((m) => {
                const mood = MOODS.find((x) => x.id === m.mood);
                return el("li", { class: "card" }, [
                  el("span", { class: `blob blob-${m.mood ?? "none"}`, "aria-hidden": "true" }, mood ? bobo(mood.emote) : null),
                  el("span", {}, [el("strong", {}, m.title), el("small", { class: "hint" }, copy.memories.rowLine(shortMemoryDate(m.memory_date), mood ? { label: mood.label, source: m.mood_source === "ai" ? "ai" : "user" } : null))]),
                ]);
              }))
            : el("p", { class: "muted" }, t.noMemories),
        ];
      case "proud":
        return [
          bobo(config.recapEmotes.proud, "large"),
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
const moodEmote = (id) => MOODS.find((m) => m.id === id)?.emote ?? 18;
