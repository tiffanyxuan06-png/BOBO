// S21b Death screen and S22 Memorial garden with the memorial card (prompt 4-C, UI · C45; PRD F14, F11;
// App Flow S21b, S22, Journey 6 steps 5–6, Journey 8). The cause of death is never shown in the garden (C45).
import { loadStatus } from "./load_status.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { cardLines, deathText, lifeSpan } from "../memorial_rules.js";
import { openCrisisCard } from "./crisis.js";
import { drawMemorialCard, loadFooterAssets, shareCard } from "./card.js";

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
      el("div", { class: "actions" }, el("a", { class: "btn primary", href: "/memorial" }, copy.memorial.visit)),
    );
  }
  if (!store.state.model) store.load({ userId: state.user?.id }).then(draw);
  draw();
  return root;
}

// ---------- S22 Memorial garden (UI · C45; S23 merged in) ----------
// The R.I.P. stone with the BOBO the owner chose, a lawn where flowers stay, "Who rests on the stone",
// Send a flower (up to 8 a day across all tombs), Left by friends. The cause is never shown here.
export function renderMemorial({ api, store, state, toast }) {
  const root = el("div", { class: "memorial garden-memorial" });
  const friend = new URLSearchParams(location.search).get("user");
  const t = copy.memorial;
  let g = null;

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

  function draw() {
    const tz = tzOf(store);
    const model = store.state.model;
    const welcome = g.owner && model && !model.pet ? el("a", { class: "btn primary", href: "/stork?new=1" }, t.welcome) : null;
    if (!g.featured) {
      return root.replaceChildren(...[friend ? el("p", { class: "muted" }, t.friends(friend)) : null, el("p", { class: "empty" }, t.empty), welcome].filter(Boolean));
    }
    const f = g.featured;
    const error = el("p", { class: "form-error", role: "alert", hidden: true });
    const limitNote = el("p", { class: "hint", role: "status" }, g.left_today ? t.leftToday(g.left_today) : t.limitReached);

    // 64 lawn spots; each flower sits on its slot. Your own flowers are marked for screen readers too.
    const lawn = el("div", { class: "lawn", role: "img", "aria-label": t.lawnLabel(f.name, g.flowers.length) },
      Array.from({ length: 64 }, (_, i) => {
        const fl = g.flowers.find((x) => x.slot === i);
        return el("span", { class: `spot${fl ? " has" : ""}${fl?.mine ? " mine" : ""}`, "aria-hidden": "true" }, fl ? t.flowerIcon : "");
      }));

    const send = el("button", { class: "btn primary", type: "button", disabled: !g.left_today }, t.sendTo(f.name));
    send.addEventListener("click", async () => {
      send.disabled = true;
      error.hidden = true;
      try {
        const r = await api.sendFlowers(f.id);
        g = { ...g, left_today: r.left_today, sent_today: g.sent_today + 1, flowers: [...g.flowers, { id: -Date.now(), slot: r.slot, mine: true }] };
        g.memorials = g.memorials.map((m) => (m.id === f.id ? { ...m, flowers: r.flowers } : m));
        toast?.(t.flowersSent);
        draw();
      } catch (err) {
        error.textContent = errorText(err);
        error.hidden = false;
        send.disabled = !g.left_today;
      }
    });

    // Who rests on the stone: the owner picks; visitors just see the list.
    const rows = g.memorials.map((m) => {
      const info = [el("b", {}, m.name), el("small", {}, t.lifeLine(lifeSpan(m, tz), m.days_lived, m.flowers))];
      if (!g.owner) return el("li", { class: `stone-row${m.id === f.id ? " on" : ""}` }, info);
      const id = `stone-${m.id}`;
      const radio = el("input", { type: "radio", id, name: "featured", value: String(m.id), checked: m.id === f.id });
      radio.addEventListener("change", async () => {
        try {
          await api.setFeatured(m.id);
          await load();
        } catch (err) {
          error.textContent = errorText(err);
          error.hidden = false;
        }
      });
      return el("li", { class: "stone-row choice" }, [radio, el("label", { for: id }, info)]);
    });

    const share = el("button", { class: "btn", type: "button" }, t.share);
    share.addEventListener("click", async () => {
      share.disabled = true;
      try {
        const canvas = drawMemorialCard(cardLines(f, tz), await loadFooterAssets()); // never the cause (PRD F14)
        const how = await shareCard(canvas, t.filename(f.name));
        toast?.(how === "shared" ? t.shared : t.saved);
      } catch (err) {
        if (err?.name !== "AbortError") { error.textContent = t.cardError; error.hidden = false; }
      } finally {
        share.disabled = false;
      }
    });

    root.replaceChildren(...[
      friend ? el("p", { class: "muted" }, t.friends(friend)) : null,
      el("section", { class: "stone card", "aria-label": t.stoneLabel(f.name) }, [
        el("p", { class: "rip", "aria-hidden": "true" }, t.rip),
        el("h2", { class: "h" }, t.inMemory(f.name)),
        el("p", { class: "muted" }, t.lifeLine(lifeSpan(f, tz), f.days_lived, null)),
      ]),
      lawn,
      el("p", { class: "hint" }, t.privacyNote),
      send,
      limitNote,
      el("section", { class: "card", "aria-labelledby": "stone-who" }, [
        el("h3", { class: "sec", id: "stone-who" }, t.whoRests),
        el(g.owner ? "fieldset" : "div", { class: "stone-list" }, [
          g.owner ? el("legend", { class: "visually-hidden" }, t.whoRests) : null,
          el("ul", { class: "plain-list" }, rows),
        ].filter(Boolean)),
      ]),
      el("p", { class: "left-by" }, [el("b", {}, t.leftBy), ` ${t.flowerIcon} ${g.left_by_friends}`]),
      el("p", { class: "hint" }, t.stayNote),
      g.owner ? share : null,
      welcome,
      error,
    ].filter(Boolean));
  }
  load();
  return root;
}
