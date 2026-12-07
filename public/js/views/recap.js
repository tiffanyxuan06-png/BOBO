// S13 Weekly recap player (UI · C40; App Flow §1 "S13"): 4 slides (your week · your mood · you saved ·
// BOBO is proud of you) that play by themselves. Tap the left / right half to go back / on, hold to pause,
// or use the Pause button; Close goes back. Save recap saves the slide on screen as a picture; Watch again.
// Data: GET /api/recap (own data only; never chat text, notes or a "missed" mark).
import { config } from "../config.js";
import { copy } from "../copy.js";
import { assets } from "../assets.js";
import { el, pxIcon } from "../dom.js";
import { recapSlideBlocks, recapSlideEmotes } from "../recap_rules.js";
import { downloadCard, drawRecapCard, loadFooterAssets, loadRecapFaces } from "./card.js";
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
      // 7 Dec 2026: on the last slide, Share (make share cards, S13 Life Replay) sits right of Pause.
      el("div", { class: "recap-top" }, [bars, el("div", { class: "recap-row" }, [
        pauseBtn,
        i === slides.length - 1 ? el("a", { class: "ib recap-btn", href: "/memories/replay", "aria-label": t.share }, icon("share")) : null,
      ])]),
      el("div", { class: "recap-body" }, [stage, ended ? null : back, ended ? null : next]),
      el("div", { class: "recap-end" }, [
        el("button", { class: "btn primary", type: "button", onclick: save }, t.save),
        // 4 Dec: one way out (the top bar's back arrow); Watch again only once the last slide is on screen.
        ended || i === slides.length - 1 ? el("button", { class: "btn btn-s", type: "button", onclick: () => show(0) }, t.again) : null,
      ]),
      el("p", { class: "hint recap-how" }, t.howTo),
    ]);
  }

  // The slide is drawn from recap_rules.recapSlideBlocks(), the same description the saved picture uses.
  function slide(s) {
    return recapSlideBlocks(s).map((b) => {
      switch (b.type) {
        case "pet": return bobo(b.emote, b.size === "large" ? "large" : "small");
        case "label": return el("p", { class: "lbl" }, b.text);
        case "title": return el("h2", { class: "h" }, b.text);
        case "muted": return el("p", { class: "muted" }, b.text);
        case "strip":
          return el("ol", { class: "mood-strip" }, b.days.map((d) => el("li", { "aria-label": d.label }, [
            d.mood
              ? el("span", { class: `blob blob-${d.mood}`, "aria-hidden": "true" }, bobo(d.emote))
              : el("span", { class: "blob-empty", "aria-hidden": "true" }),
            el("span", { class: "day-letter", "aria-hidden": "true" }, d.letter),
          ])));
        case "memories":
          return el("ul", { class: "recap-memories" }, b.items.map((m) => el("li", { class: "card" }, [
            el("span", { class: `blob blob-${m.mood ?? "none"}`, "aria-hidden": "true" }, m.emote != null ? bobo(m.emote) : null),
            el("span", {}, [el("strong", {}, m.title), el("small", { class: "hint" }, m.line)]),
          ])));
        case "stats":
          return el("ul", { class: "stats" }, b.items.map((x) => el("li", { class: "stat" }, [el("b", {}, x.value), el("span", {}, x.label)])));
        default:
          return null;
      }
    }).filter(Boolean);
  }

  // Save recap: the slide on screen as a picture, drawn from the same blocks, with the share footer (PRD F11).
  // No notes, no chat text, no user id. The words and numbers come from GET /api/recap.
  async function save(e) {
    const button = e?.currentTarget;
    if (button) button.disabled = true;
    try {
      const s = data.slides[index];
      const blocks = recapSlideBlocks(s);
      const pet = ctx.store?.state.model?.pet;
      const [footer, faces] = await Promise.all([loadFooterAssets(), loadRecapFaces(recapSlideEmotes(blocks))]);
      const canvas = await drawRecapCard({ blocks, colour: pet?.colour, faces, footer });
      await downloadCard(canvas, t.file(data.slides[0].end, s.kind));
      ctx.toast(t.savedToast);
    } catch {
      ctx.toast(copy.errors.connect);
    } finally {
      if (button) button.disabled = false;
    }
  }

  onLeave(() => clearTimeout(timer));
  load();
  return root;
}
