// S13 Life Replay (prompt 4-E; PRD F11; App Flow S13, Journey 7, §4 states). Unstyled on purpose.
// 5 slides + summary, an eye toggle per stat (stress, HRV, HP, chat, notes hidden by default), 9:16 / 1:1,
// drawn on a canvas. The preview IS the PNG: the same canvas is shared or downloaded.
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { emoteSrc } from "../pet.js";
import { cardLines, SLIDES, STAT_LABELS, toggleHidden } from "../replay_rules.js";
import { downloadCard, drawReplayCard, FORMATS, loadEmote, loadFooterAssets, shareCard } from "./card.js";

export function renderReplay(ctx) {
  const { api, toast } = ctx;
  const root = el("div", { class: "replay" });
  let data = null;
  let slide = 0;
  let format = "story";
  let canvas = null;
  let drawing = 0; // only the latest draw is shown

  const errorLine = el("p", { class: "form-error", role: "alert", hidden: true });

  async function load() {
    root.replaceChildren(el("p", { role: "status" }, copy.replay.loading));
    try {
      data = await api.replay();
      if (!data.enough) {
        root.replaceChildren(el("p", { class: "empty" }, copy.replay.empty), el("a", { class: "btn", href: "/home/log" }, copy.replay.logSomething));
        return;
      }
      draw();
    } catch {
      root.replaceChildren(
        el("div", { class: "status", role: "alert" }, [
          el("p", {}, copy.replay.error),
          el("button", { class: "btn primary", type: "button", onclick: load }, copy.app.tryAgain),
        ]),
      );
    }
  }

  // Render the canvas for the current slide and format, then the controls around it.
  async function draw() {
    const mine = ++drawing;
    const s = SLIDES[slide];
    const lines = cardLines(s.id, data, data.hidden);
    const showHero = data.pet && data.pet.status !== "dead";
    const [hero, assets] = await Promise.all([showHero ? loadEmote(emoteSrc(s.id === "hello" ? 19 : 18)) : null, loadFooterAssets()]);
    if (mine !== drawing) return;
    canvas = drawReplayCard({ lines, format, hero, colour: data.pet?.colour, assets });
    const preview = el("img", {
      class: "replay-preview",
      src: canvas.toDataURL("image/png"),
      alt: lines.map((l) => l.text).join(". "), // the card's text, for screen readers
      width: FORMATS[format].w,
      height: FORMATS[format].h,
    });
    root.replaceChildren(header(s), preview, toggles(s), formatPicker(), actions(), errorLine);
  }

  function header(s) {
    const prev = el("button", { class: "btn", type: "button", disabled: slide === 0, "aria-label": copy.replay.previous, onclick: () => go(-1) }, copy.body.previous);
    const next = el("button", { class: "btn", type: "button", disabled: slide === SLIDES.length - 1, "aria-label": copy.replay.next, onclick: () => go(1) }, copy.body.next);
    return el("div", { class: "replay-nav" }, [prev, el("h2", { "aria-live": "polite" }, copy.replay.position(s.title, slide + 1, SLIDES.length)), next]);
  }
  const go = (d) => {
    slide = Math.min(SLIDES.length - 1, Math.max(0, slide + d));
    draw();
  };

  // 👁 per stat (App Flow §3 S13). Saved per week on the server; the card redraws at once.
  function toggles(s) {
    if (!s.stats.length) return el("p", { class: "hint" }, copy.replay.noStats);
    return el("fieldset", { class: "field replay-toggles" }, [
      el("legend", {}, copy.replay.show),
      ...s.stats.map((key) => {
        const hidden = data.hidden.includes(key);
        return el(
          "button",
          { class: "btn chip", type: "button", "aria-pressed": String(!hidden), onclick: () => flip(key) },
          [el("span", { "aria-hidden": "true" }, hidden ? copy.replay.hiddenIcon : copy.replay.shownIcon), copy.replay.stat(STAT_LABELS[key], hidden)],
        );
      }),
    ]);
  }
  async function flip(key) {
    const before = data.hidden;
    data.hidden = toggleHidden(before, key);
    errorLine.hidden = true;
    draw();
    try {
      await api.replayHidden(data.week.start, data.hidden);
    } catch (err) {
      data.hidden = before;
      draw();
      errorLine.textContent = err.status ? err.message : copy.errors.connect;
      errorLine.hidden = false;
    }
  }

  function formatPicker() {
    return el("div", { class: "segmented", role: "group", "aria-label": copy.replay.format },
      Object.keys(FORMATS).map((id) =>
        el("button", { type: "button", "aria-pressed": String(format === id), onclick: () => { format = id; draw(); } }, copy.replay.formats[id])));
  }

  function actions() {
    const filename = () => copy.replay.filename(data.week.start, SLIDES[slide].id);
    const run = async (button, how) => {
      button.disabled = true;
      errorLine.hidden = true;
      try {
        const r = await how(canvas, filename());
        toast?.(r === "shared" ? copy.replay.shared : copy.replay.downloaded);
      } catch (err) {
        if (err?.name !== "AbortError") {
          errorLine.textContent = copy.replay.error;
          errorLine.hidden = false;
        }
      } finally {
        button.disabled = false;
      }
    };
    const share = el("button", { class: "btn primary", type: "button" }, copy.replay.share);
    share.addEventListener("click", () => run(share, shareCard)); // share sheet, or download without one
    const download = el("button", { class: "btn", type: "button" }, copy.replay.download);
    download.addEventListener("click", () => run(download, downloadCard));
    return el("div", { class: "actions replay-actions" }, [share, download]);
  }

  load();
  return root;
}
