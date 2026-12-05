// S21b Death screen and S22 Memorial garden with the memorial card (prompt 4-C, UI · C45; PRD F14, F11;
// App Flow S21b, S22, Journey 6 steps 5–6, Journey 8). The cause of death is never shown in the garden (C45).
import { loadStatus } from "./load_status.js";
import { copy } from "../copy.js";
import { el, pxIcon } from "../dom.js";
import { FLOWERS_SENT, cardData, deathText, lifeSpan, markDeathSeen, newFlowerSlots } from "../memorial_rules.js";
import { openCrisisCard } from "./crisis.js";
import { drawMemorialCard, loadFooterAssets, loadMemorialCardArt, shareCard } from "./card.js";
import { assets } from "../assets.js";
import { config } from "../config.js";
import { petImage } from "./pet_figure.js";

const tzOf = (store) => store.state.model?.settings?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
const errorText = (err) => (err?.status ? err.message : copy.errors.connect);

// ---------- S21b ----------
export function renderDeath({ store, state }) {
  const root = el("div", { class: "death" });
  function draw() {
    const m = store.state.model;
    if (!m) return root.replaceChildren(loadStatus({ store, state }, draw));
    if (m.quiet) return root.replaceChildren(el("p", { class: "status" }, copy.memorial.quietNote));
    const last = m.last_pet;
    if (m.pet || !last) return root.replaceChildren(el("a", { class: "btn primary", href: "/home" }, copy.memorial.home));
    markDeathSeen(state.user?.id, last); // shown once; Home shows the "rests" card after this
    const t = deathText(last.name);
    const help = el("button", { class: "btn", type: "button" }, t.answers[2]);
    help.addEventListener("click", () => openCrisisCard(help)); // Need help → S10 (crisis card)
    root.replaceChildren(
      el("p", { class: "death-message" }, t.message),
      el("h2", {}, t.question),
      el("div", { class: "actions" }, [
        el("a", { class: "btn", href: "/memorial" }, t.answers[0]), // I'm okay → closes (to S22)
        el("a", { class: "btn", href: "/home/mood" }, t.answers[1]), // Not great → S5 check-in
        help,
      ]),
      el("div", { class: "actions" }, [
        el("a", { class: "btn primary", href: "/memorial" }, copy.memorial.visit),
        el("a", { class: "btn welcome-btn", href: "/stork?new=1" }, copy.memorial.welcome), // App Flow Journey 6 step 6, from S21b too (yj, 4 Dec 2026)
      ]),
    );
  }
  if (!store.state.model) store.load({ userId: state.user?.id }).then(draw);
  draw();
  return root;
}

// ---------- S22 Memorial garden (UI · C45; S23 merged in): the canvas Memorial board ----------
// The garden scene (R.I.P. stone with the BOBO the owner chose resting on it, falling petals, a butterfly and the
// flowers on the lawn), "In memory of", Send a flower (up to 8 a day across all tombs), "Who rests on the stone"
// (owner only), Left by friends. The cause is never shown here.
const SVG_NS = "http://www.w3.org/2000/svg";
const svgOf = (viewBox, cls, paths) => {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", cls);
  for (const [part, d] of paths) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("class", part);
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
};
// The one-colour 12×12 flower (Send button, Left by friends): colour n of the 7 friend colours.
const flowerSvg = (n) => {
  const svg = svgOf(assets.flower.icon.viewBox, "px-flower", [["fill", assets.flower.icon.d]]);
  svg.setAttribute("data-flower", String(n));
  return svg;
};
// A planted flower: three stacked pictures (sprout, bud, bloom). A new one plays the three in 1.1 s; others show the bloom.
function plantedFlower() {
  const f = assets.flower;
  return [
    svgOf(f.viewBox, "bloom-stage q1", [["stem", f.sprout.stem]]),
    svgOf(f.viewBox, "bloom-stage q2", [["stem", f.bud.stem], ["outline", f.bud.outline], ["petals", f.bud.petals]]),
    svgOf(f.viewBox, "bloom-stage q3", [["stem", f.bloom.stem], ["outline", f.bloom.outline], ["petals", f.bloom.petals], ["centre", f.bloom.centre]]),
  ];
}
// Lawn spot (0–63, from the server) → a place on the open lawn below the stone. The first 8 stand like the canvas
// board: two staggered rows of four. Each later 8 sits a little beside and between the earlier ones.
const spotStyle = (slot) => {
  const lawn = config.memorialScene.lawn;
  const spot = lawn.spots[slot % 8];
  const layer = Math.floor(slot / 8) % 8;
  const x = spot.x + lawn.shiftX[layer % lawn.shiftX.length];
  const y = spot.y - lawn.shiftY[layer % lawn.shiftY.length];
  return `left:${x}%;top:${y}%`;
};
const bloomColour = (slot) => (slot % 8) + 1; // the board's 8 petal colours, in lawn order

export function renderMemorial({ api, store, state, toast, onLeave }) {
  const root = el("div", { class: "memorial garden-memorial" });
  const friend = new URLSearchParams(location.search).get("user");
  const t = copy.memorial;
  const scene = config.memorialScene;
  let g = null;
  let planted = new Set(); // lawn spots of the flowers just sent (here or on the watch): they grow in, once

  async function load() {
    root.replaceChildren(el("p", { class: "status", role: "status" }, t.loading));
    try {
      // The store holds the account's time zone and whether a BOBO is living; it is empty on a direct load.
      [g] = await Promise.all([api.memorialGarden(friend), store.state.model ? null : store.load({ userId: state.user?.id })]);
      draw();
    } catch {
      root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, t.error),
        el("button", { class: "btn", type: "button", onclick: load }, copy.errors.retry),
      ]));
    }
  }

  function gardenScene(f) {
    const art = assets.memorialScene;
    return el("div", { class: "mg-scene", role: "img", "aria-label": t.sceneLabel(f.name, g.flowers.length) }, [
      el("img", { class: "mg-art", src: art.src, alt: "", draggable: "false" }),
      ...Array.from({ length: scene.petals }, (_, i) => el("img", {
        class: "mg-petal", src: art.petal, alt: "", "aria-hidden": "true",
        style: `left:${12 + i * 22}%;animation-delay:${(i * scene.petalGapS).toFixed(1)}s`,
      })),
      el("div", { class: "mg-drift", "aria-hidden": "true" }, el("div", { class: "mg-bfly", style: `background-image:url(${art.butterfly})` })),
      ...g.flowers.map((fl) => {
        const node = el("span", { class: `mg-flower bloom-${bloomColour(fl.slot)}${planted.has(fl.slot) ? " grow" : ""}`, style: spotStyle(fl.slot) });
        node.append(...plantedFlower());
        return node;
      }),
      el("span", { class: "mg-rest", style: `left:${art.stone.x}%;top:${art.stone.y}%` },
        petImage({ emote: 24, name: f.name, colour: f.colour, size: "small", still: true })),
    ]);
  }

  // "What BOBO needed", owner only: the server sends `cause` only to the owner (yj, 5 Dec 2026).
  function neededNote(f) {
    const lines = g.owner ? t.neededLines[f.cause]?.(f.name) : null;
    if (!lines) return null;
    return el("details", { class: "card mg-needed" }, [
      // A pixel ">" shows it opens: right when closed, down when open (yj, 5 Dec 2026)
      el("summary", {}, [el("span", { class: "mg-caret", "aria-hidden": "true" }, pxIcon(assets.icons.viewBox, assets.icons.chevron)), t.needed(f.name), el("small", { class: "hint" }, t.onlyYou)]),
      el("p", {}, lines[0]),
      el("p", { class: "hint" }, lines[1]),
    ]);
  }

  function draw() {
    const tz = tzOf(store);
    const model = store.state.model;
    const welcome = g.owner && model && !model.pet ? el("a", { class: "btn welcome-btn", href: "/stork?new=1" }, t.welcome) : null;
    if (!g.featured) {
      return root.replaceChildren(...[friend ? el("p", { class: "muted" }, t.friends(friend)) : null, el("p", { class: "empty" }, t.empty), welcome].filter(Boolean));
    }
    const f = g.featured;
    const error = el("p", { class: "form-error", role: "alert", hidden: true });

    // Send a flower: one press plants one flower that stays. After 8 today the button says so and rests.
    const send = g.left_today
      ? el("button", { class: "btn btn-p mg-send", type: "button" }, [flowerSvg(1), t.sendTo(f.name)])
      : el("button", { class: "btn btn-s mg-send", type: "button", disabled: true }, [flowerSvg(5), t.limitReached]);
    send.addEventListener("click", async () => {
      send.disabled = true;
      error.hidden = true;
      try {
        const r = await api.sendFlowers(f.id);
        document.dispatchEvent(new CustomEvent(FLOWERS_SENT, { detail: { from: "phone" } })); // the watch reloads
        planted = new Set([r.slot]);
        g = { ...g, left_today: r.left_today, sent_today: g.sent_today + 1, flowers: [...g.flowers, { id: -Date.now(), slot: r.slot, mine: true }] };
        g.memorials = g.memorials.map((m) => (m.id === f.id ? { ...m, flowers: r.flowers } : m));
        g.featured = { ...f, flowers: r.flowers };
        toast?.(t.flowersSent);
        draw();
        root.querySelector(".mg-send")?.focus({ preventScroll: true });
      } catch (err) {
        error.textContent = errorText(err);
        error.hidden = false;
        send.disabled = !g.left_today;
      }
    });

    // Who rests on the stone: the owner picks a tile (a radio group); visitors don't see the chooser.
    let chooser = null;
    if (g.owner) {
      const tiles = g.memorials.map((m) => {
        const id = `stone-${m.id}`;
        const radio = el("input", { class: "mg-radio", type: "radio", id, name: "featured", value: String(m.id), checked: m.id === f.id });
        radio.addEventListener("change", async () => {
          try {
            await api.setFeatured(m.id);
            planted = new Set();
            await load();
            root.querySelector(`#${id}`)?.focus({ preventScroll: true });
          } catch (err) {
            error.textContent = errorText(err);
            error.hidden = false;
          }
        });
        return el("div", { class: "mg-tile-wrap" }, [
          radio,
          el("label", { for: id, class: "mg-tile" }, [
            el("span", { class: "mg-check", "aria-hidden": "true" }, t.check),
            petImage({ emote: 24, name: m.name, colour: m.colour, size: "small", still: true }),
            el("span", { class: "mg-tile-name" }, m.name),
            el("small", { class: "hint mg-tile-meta" }, t.tileResting(m.days_resting)), // yj, 5 Dec 2026
            el("small", { class: "hint mg-tile-meta" }, t.flowers(m.flowers)),
          ]),
        ]);
      });
      chooser = el("fieldset", { class: "card mg-chooser" }, [
        el("legend", {}, el("span", { class: "lbl" }, t.whoRests)),
        el("div", { class: "mg-tiles", role: "radiogroup", "aria-label": t.chooseStone }, tiles),
        el("p", { class: "hint mg-life" }, [t.stoneLine(f.name, lifeSpan(f, tz), f.days_lived), " · ", el("span", { class: "mg-count" }, t.flowerCount(f.flowers))]),
      ]);
    }

    const shown = Math.min(g.left_by_friends, scene.leftByShown);
    const leftBy = el("section", { class: "card mg-left" }, [
      el("p", { class: "lbl" }, t.leftBy),
      g.left_by_friends
        ? el("div", { class: "mg-left-row", role: "img", "aria-label": t.leftByLabel(g.left_by_friends) }, [
            ...Array.from({ length: shown }, (_, i) => flowerSvg(i + 1)),
            g.left_by_friends > shown ? el("span", { class: "hint mg-more", "aria-hidden": "true" }, t.more(g.left_by_friends - shown)) : null,
          ])
        : el("p", { class: "hint" }, t.noneYet),
    ]);

    const share = el("button", { class: "btn btn-s", type: "button" }, t.share);
    share.addEventListener("click", async () => {
      share.disabled = true;
      try {
        const [footer, art] = await Promise.all([loadFooterAssets(), loadMemorialCardArt()]);
        const canvas = drawMemorialCard(cardData(g.featured, tz), footer, art); // this BOBO's card; never the cause (PRD F14)
        const how = await shareCard(canvas, t.filename(f.name));
        toast?.(how === "shared" ? t.shared : t.saved);
      } catch (err) {
        if (err?.name !== "AbortError") { error.textContent = t.cardError; error.hidden = false; }
      } finally {
        share.disabled = false;
      }
    });

    root.replaceChildren(...[
      friend ? el("p", { class: "muted mg-visiting" }, t.friends(friend)) : null,
      gardenScene(f),
      el("div", { class: "mg-memory" }, [
        el("h2", { class: "mg-title" }, [t.inMemory(f.name), el("span", { class: "mg-heart", "aria-hidden": "true" }, t.heart)]),
        g.owner ? null : el("p", { class: "hint mg-life" }, t.lifeLine(lifeSpan(f, tz), f.days_lived, f.flowers)),
        el("p", { class: "hint" }, t.privacyNote),
      ]),
      neededNote(f),
      el("div", { class: "mg-actions" }, [
        send,
        g.sent_today ? el("p", { class: "hint mg-today", role: "status" }, t.fromYou(g.sent_today)) : el("p", { class: "hint mg-today", role: "status" }),
      ]),
      chooser,
      leftBy,
      el("p", { class: "hint mg-stay" }, t.stayNote),
      g.owner ? share : null,
      welcome,
      error,
    ].filter(Boolean));
  }
  // A flower sent on the watch: reload this garden from the server (no loading screen) and grow the new ones in.
  async function heard(e) {
    if (e.detail?.from === "phone" || !g) return;
    try {
      const next = await api.memorialGarden(friend);
      planted = new Set(newFlowerSlots(g.flowers, next.flowers));
      g = next;
      draw();
    } catch {
      // Keep what is shown; the next visit loads it again.
    }
  }
  document.addEventListener(FLOWERS_SENT, heard);
  onLeave?.(() => document.removeEventListener(FLOWERS_SENT, heard));
  load();
  return root;
}
