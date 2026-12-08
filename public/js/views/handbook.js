// Handbook (Profile › BOBO handbook; artifact design, 7 Dec 2026): a spiral notebook you flip page by page.
// Swipe (scroll-snap), the ‹ › buttons, the dots or the arrow keys turn pages. ?s=flow|level|use|care opens there.
import { assets } from "../assets.js";
import { copy } from "../copy.js";
import { el, pxArt } from "../dom.js";
import { emoteSrc } from "../pet.js";

// Fixed decorative drawings from assets.handbook (no user data in them), built from markup.
const art = (markup) => {
  const t = document.createElement("template");
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
};
// The memorial garden's pixel flower (assets.flower.bloom), petals in one colour.
function flower(_, i) {
  const b = assets.flower.bloom;
  return pxArt(assets.flower.viewBox, [
    { d: b.petals, cls: "p" }, { d: b.centre, cls: "c" }, { d: b.outline, cls: "o" }, { d: b.stem, cls: "s" },
  ], `hb-flower f${i + 1}`);
}

const sticker = (n, cls = "") => el("img", { class: `hb-sticker ${cls}`, src: emoteSrc(n), alt: "", draggable: "false" });

export function renderHandbook() {
  const h = copy.handbook;
  // The text goes in .nb-body (it scrolls on a short screen); a BOBO sticker, if last, stays below it, always visible.
  const page = (paper, tape, children) => {
    const last = children[children.length - 1];
    const bobo = last?.classList?.contains("hb-sticker") ? [last] : [];
    const text = bobo.length ? children.slice(0, -1) : children;
    return el("section", { class: `nb-page paper-${paper}` }, [el("span", { class: `nb-tape tape-${tape}`, "aria-hidden": "true" }), el("div", { class: "nb-body" }, text), ...bobo]);
  };
  const steps = (from, to) => el("ol", { class: "hb-steps", start: from + 1 }, h.flow.slice(from, to).map((f, i) =>
    el("li", {}, [el("span", { class: "hb-num", "aria-hidden": "true" }, String(from + i + 1)), el("span", {}, [el("b", {}, f.title), " ", f.text])])));

  const cover = el("section", { class: "nb-page nb-cover" }, [
    el("div", { class: "hb-checks", "aria-hidden": "true" }),
    el("div", { class: "hb-sky" }, [
      art(assets.handbook.sun),
      art(assets.handbook.cloud), art(assets.handbook.cloud), art(assets.handbook.cloud),
      el("img", { class: "hb-stork s1", src: assets.stork.stork.up, alt: "", draggable: "false" }),
      el("img", { class: "hb-stork s2", src: assets.stork.stork.downEmpty, alt: "", draggable: "false" }),
      art(assets.handbook.sparkle),
      el("div", { class: "hb-label" }, [
        el("h2", { class: "hb-label-title" }, h.coverTitle),
        el("p", { class: "hb-label-sub" }, h.coverSub),
        el("p", { class: "hb-label-tag" }, h.coverTag),
      ]),
      art(assets.handbook.grass),
      ...Array.from({ length: 7 }, flower),
      art(assets.handbook.heart),
      sticker(18, "hb-cover-bobo"),
      el("p", { class: "hb-open" }, [h.swipeOpen, el("span", { "aria-hidden": "true" }, " ›")]),
    ]),
  ]);

  // [section id, page]: the id lets ?s= open the first page of a section.
  const pages = [
    ["cover", cover],
    ["flow", page("lined", 0, [el("h3", {}, h.flowTitle), el("p", {}, h.flowIntro), steps(0, 4), sticker(32)])],
    ["flow", page("dots", 1, [el("h3", {}, h.flowTitle2), steps(4, 7), el("p", { class: "hb-bubble" }, h.flowBubble), sticker(31)])],
    ["level", page("lined", 2, [el("h3", {}, h.levelTitle), el("p", {}, h.levelIntro),
      el("ul", { class: "hb-points" }, h.earn.map((e) => el("li", {}, [el("span", {}, e.what), el("b", {}, e.pts)]))),
      el("p", { class: "hb-tip" }, [el("b", {}, h.tipLabel), " ", h.levelTip]), sticker(18)])],
    ["level", page("dots", 3, [el("h3", {}, h.levelsTitle), el("p", { class: "hb-small" }, h.levelsHint),
      el("ul", { class: "hb-ladder" }, h.levels.map((pts, i) => el("li", {}, [
        el("span", { class: "hb-dot", "aria-hidden": "true" }), el("b", {}, h.lv(i + 1)), el("span", {}, h.pts(pts)),
      ])))])],
    ["level", page("lined", 0, [el("h3", {}, h.questsTitle), el("p", {}, h.questsIntro),
      el("ul", { class: "hb-quests" }, h.quests.map((q) => el("li", {}, [art(assets.handbook.quest[q.id]), el("span", {}, [el("b", {}, q.title), el("br"), q.text])]))), sticker(11)])],
    ["use", page("dots", 1, [el("h3", {}, h.useTitle),
      el("ul", { class: "hb-tabs" }, h.use.map((u) => el("li", {}, [el("span", { class: "hb-pill" }, u.tab), el("span", {}, u.text)]))), sticker(13, "small")])],
    ["care", page("lined", 2, [el("h3", {}, h.careTitle),
      el("ul", { class: "hb-hearts" }, h.care.map((r) => el("li", {}, [art(assets.handbook.heart), el("span", {}, r)]))),
      el("p", { class: "hb-help" }, [el("b", {}, h.helpLabel), " ", h.helpNote]), sticker(7)])],
  ];

  const track = el("div", { class: "nb-track", tabindex: "0", "aria-label": h.cardTitle }, pages.map(([, p], i) => {
    p.setAttribute("aria-roledescription", "page");
    p.setAttribute("aria-label", h.pageOf(i + 1, pages.length));
    return p;
  }));
  const rings = el("div", { class: "nb-rings", "aria-hidden": "true" }, Array.from({ length: 16 }, () => el("span")));
  const count = el("p", { class: "nb-count", "aria-live": "polite" });
  const prev = el("button", { class: "nb-btn", type: "button", "aria-label": h.prev }, "‹");
  const next = el("button", { class: "nb-btn next", type: "button", "aria-label": h.next }, "›");
  const at = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
  const go = (i, smooth = true) => track.scrollTo({ left: Math.max(0, Math.min(pages.length - 1, i)) * track.clientWidth, behavior: smooth ? "smooth" : "instant" });
  const dots = pages.map((_, i) => el("button", { class: "nb-dot", type: "button", "aria-label": h.goTo(i + 1), onclick: () => go(i) }));
  const sync = () => {
    const i = at();
    count.textContent = h.pageOf(i + 1, pages.length);
    prev.disabled = i === 0;
    next.disabled = i === pages.length - 1;
    dots.forEach((d, j) => d.toggleAttribute("aria-current", j === i));
  };
  prev.addEventListener("click", () => go(at() - 1));
  next.addEventListener("click", () => go(at() + 1));
  track.addEventListener("scroll", sync, { passive: true });
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(at() + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(at() - 1); }
  });

  const want = new URLSearchParams(location.search).get("s");
  requestAnimationFrame(() => {
    const i = pages.findIndex(([id]) => id === want);
    if (i > 0) go(i, false);
    sync();
  });

  return el("div", { class: "handbook" }, [
    count,
    el("div", { class: "nb" }, [rings, track]),
    el("div", { class: "nb-nav" }, [prev, el("div", { class: "nb-dots" }, dots), next]),
  ]);
}
