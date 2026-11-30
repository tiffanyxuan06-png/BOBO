// S13 Life Replay (prompt 4-E; PRD F11; App Flow S13, Journey 7, §4 states). Unstyled on purpose.
// 5 slides + summary, an eye toggle per stat (stress, HRV, HP, chat, notes hidden by default), 9:16 / 1:1,
// drawn on a canvas. The preview IS the PNG: the same canvas is shared or downloaded.
import { el } from "../dom.js";
import { emoteSrc } from "../pet.js";
import { cardLines, REPLAY_TEXT, SLIDES, STAT_LABELS, toggleHidden } from "../replay_rules.js";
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
    root.replaceChildren(el("p", { role: "status" }, REPLAY_TEXT.loading));
    try {
      data = await api.replay();
      if (!data.enough) {
        root.replaceChildren(el("p", { class: "empty" }, REPLAY_TEXT.empty), el("a", { class: "btn", href: "/home/log" }, "Log something"));
        return;
      }
      draw();
    } catch {
      root.replaceChildren(
        el("div", { class: "status", role: "alert" }, [
          el("p", {}, REPLAY_TEXT.error),
          el("button", { class: "btn primary", type: "button", onclick: load }, "Try again"),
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
    const prev = el("button", { class: "btn", type: "button", disabled: slide === 0, "aria-label": "Previous slide", onclick: () => go(-1) }, "‹");
    const next = el("button", { class: "btn", type: "button", disabled: slide === SLIDES.length - 1, "aria-label": "Next slide", onclick: () => go(1) }, "›");
    return el("div", { class: "replay-nav" }, [prev, el("h2", { "aria-live": "polite" }, `${s.title} · ${slide + 1} of ${SLIDES.length}`), next]);
  }
  const go = (d) => {
    slide = Math.min(SLIDES.length - 1, Math.max(0, slide + d));
    draw();
  };

  // 👁 per stat (App Flow §3 S13). Saved per week on the server; the card redraws at once.
  function toggles(s) {
    if (!s.stats.length) return el("p", { class: "hint" }, "The pet is the hero. Your stats come next.");
    return el("fieldset", { class: "field replay-toggles" }, [
      el("legend", {}, "Show on the card"),
      ...s.stats.map((key) => {
        const hidden = data.hidden.includes(key);
        return el(
          "button",
          { class: "btn chip", type: "button", "aria-pressed": String(!hidden), onclick: () => flip(key) },
          [el("span", { "aria-hidden": "true" }, hidden ? "🙈 " : "👁 "), `${STAT_LABELS[key]}: ${hidden ? "hidden" : "shown"}`],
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
      errorLine.textContent = err.status ? err.message : "Couldn't connect. Try again.";
      errorLine.hidden = false;
    }
  }

  function formatPicker() {
    return el("div", { class: "segmented", role: "group", "aria-label": "Card format" },
      Object.entries(FORMATS).map(([id, f]) =>
        el("button", { type: "button", "aria-pressed": String(format === id), onclick: () => { format = id; draw(); } }, f.label)));
  }

  function actions() {
    const filename = () => `my-bobo-week-${data.week.start}-${SLIDES[slide].id}.png`;
    const run = async (button, how) => {
      button.disabled = true;
      errorLine.hidden = true;
      try {
        const r = await how(canvas, filename());
        toast?.(r === "shared" ? REPLAY_TEXT.shared : REPLAY_TEXT.downloaded);
      } catch (err) {
        if (err?.name !== "AbortError") {
          errorLine.textContent = REPLAY_TEXT.error;
          errorLine.hidden = false;
        }
      } finally {
        button.disabled = false;
      }
    };
    const share = el("button", { class: "btn primary", type: "button" }, "Share");
    share.addEventListener("click", () => run(share, shareCard)); // share sheet, or download without one
    const download = el("button", { class: "btn", type: "button" }, "Download");
    download.addEventListener("click", () => run(download, downloadCard));
    return el("div", { class: "actions replay-actions" }, [share, download]);
  }

  load();
  return root;
}
