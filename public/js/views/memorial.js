// S21b Death screen, S22 Memorial, S23 Tomb detail and the memorial card (prompt 4-C; PRD F14, F11;
// App Flow S21b, S22, S23, Journey 6 steps 5–6, Journey 8). Unstyled: the design teammate owns the look.
// The cause of death: owner only, never on a card, never for friends (the server leaves it out for friends).
import { el } from "../dom.js";
import { cardLines, deathText, lifeSpan, MEMORIAL_TEXT, tombText } from "../memorial_rules.js";
import { ROOM_ITEMS } from "../home_rules.js";
import { openCrisisCard } from "./crisis.js";
import { drawMemorialCard, loadFooterAssets, shareCard } from "./card.js";

const tzOf = (store) => store.state.model?.settings?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
const errorText = (err) => (err?.status ? err.message : "Couldn't connect. Try again.");

// ---------- S21b ----------
export function renderDeath({ store, state }) {
  const root = el("div", { class: "death" });
  function draw() {
    const m = store.state.model;
    if (!m) return root.replaceChildren(el("p", { class: "status", role: "status" }, "Loading…"));
    if (m.quiet) return root.replaceChildren(el("p", { class: "status" }, MEMORIAL_TEXT.quietNote));
    const last = m.last_pet;
    if (m.pet || !last) return root.replaceChildren(el("a", { class: "btn primary", href: "/home" }, "Home"));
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
      el("div", { class: "actions" }, el("a", { class: "btn primary", href: "/memorial" }, "Visit Memorial")),
    );
  }
  if (!store.state.model) store.load({ userId: state.user?.id }).then(draw);
  draw();
  return root;
}

// ---------- S22 ----------
export function renderMemorial({ api, store, state }) {
  const root = el("div", { class: "memorial" });
  const friend = new URLSearchParams(location.search).get("user");

  async function load() {
    root.replaceChildren(el("p", { class: "status", role: "status" }, MEMORIAL_TEXT.loading));
    try {
      // The store holds the account's time zone and whether a BOBO is living; it is empty on a direct load.
      const [{ memorials, owner }] = await Promise.all([api.memorials(friend), store.state.model ? null : store.load({ userId: state.user?.id })]);
      const tz = tzOf(store);
      const tiles = memorials.map((m) => el("li", {}, el("a", { class: "tomb-tile", href: `/memorial/${m.id}` }, [
        el("span", { class: "tomb-stone", "aria-hidden": "true" }, "🪦"),
        el("strong", {}, m.name),
        el("span", { class: "muted" }, lifeSpan(m, tz)),
        owner && m.cause ? el("span", { class: "tomb-cause" }, tombText(m, tz)) : null,
        el("span", {}, `🌸 ${m.flowers}`),
      ])));
      // "Welcome a new BOBO" (App Flow S22): only for your own Memorial, when there is no living BOBO.
      const model = store.state.model;
      const welcome = owner && model && !model.pet
        ? el("a", { class: "btn primary", href: "/stork?new=1" }, MEMORIAL_TEXT.welcome)
        : null;
      root.replaceChildren(...[
        friend ? el("p", { class: "muted" }, `Visiting @${friend}'s Memorial`) : null,
        memorials.length ? el("ul", { class: "tomb-grid" }, tiles) : el("p", { class: "empty" }, MEMORIAL_TEXT.empty),
        welcome,
      ].filter(Boolean));
    } catch {
      root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, MEMORIAL_TEXT.error),
        el("button", { class: "btn", type: "button", onclick: load }, "Retry"),
      ]));
    }
  }
  load();
  return root;
}

// ---------- S23 ----------
export function renderTomb({ api, store, toast, state }, params) {
  const root = el("div", { class: "tomb" });

  async function load() {
    root.replaceChildren(el("p", { class: "status", role: "status" }, MEMORIAL_TEXT.loading));
    let r;
    try {
      [r] = await Promise.all([api.memorial(params.id), store.state.model ? null : store.load({ userId: state.user?.id })]);
    } catch (err) {
      return root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, err?.status === 404 ? "This tomb isn't here." : MEMORIAL_TEXT.error),
        err?.status === 404 ? el("a", { class: "btn", href: "/memorial" }, "Memorial") : el("button", { class: "btn", type: "button", onclick: load }, "Retry"),
      ]));
    }
    const m = r.memorial;
    const tz = tzOf(store);
    const flowersLine = el("p", { class: "flowers", "aria-live": "polite" }, `🌸 ${m.flowers} ${m.flowers === 1 ? "flower" : "flowers"}`);
    const note = el("p", { class: "status", hidden: !m.sent_today }, MEMORIAL_TEXT.flowersAlready);
    const flowersBtn = el("button", { class: "btn primary", type: "button", disabled: m.sent_today }, "Send flowers");
    const error = el("p", { class: "form-error", role: "alert", hidden: true });
    flowersBtn.addEventListener("click", async () => {
      flowersBtn.disabled = true;
      try {
        const f = await api.sendFlowers(m.id);
        m.flowers = f.flowers;
        flowersLine.textContent = `🌸 ${f.flowers} ${f.flowers === 1 ? "flower" : "flowers"}`;
        note.hidden = false;
        toast?.(f.already ? MEMORIAL_TEXT.flowersAlready : MEMORIAL_TEXT.flowersSent);
      } catch (err) {
        error.textContent = errorText(err);
        error.hidden = false;
        flowersBtn.disabled = false;
      }
    });
    const shareBtn = el("button", { class: "btn", type: "button" }, "Share memorial card");
    shareBtn.addEventListener("click", async () => {
      shareBtn.disabled = true;
      try {
        const canvas = drawMemorialCard(cardLines(m, tz), await loadFooterAssets()); // never the cause (PRD F14)
        const how = await shareCard(canvas, `${m.name}-memorial.png`);
        toast?.(how === "shared" ? "Shared" : "Card saved");
      } catch (err) {
        if (err?.name !== "AbortError") { error.textContent = "Couldn't make the card."; error.hidden = false; }
      } finally {
        shareBtn.disabled = false;
      }
    });
    const items = m.items.map((i) => ROOM_ITEMS[i]).filter(Boolean);
    root.replaceChildren(...[
      r.owner ? null : el("p", { class: "muted" }, `Visiting @${r.owner_username}'s Memorial`),
      el("span", { class: "tomb-stone", "aria-hidden": "true" }, "🪦"),
      el("h2", {}, m.name),
      el("p", { class: "muted" }, lifeSpan(m, tz)),
      r.owner && m.cause ? el("p", { class: "tomb-cause" }, tombText(m, tz)) : null,
      el("section", { "aria-labelledby": "life-story" }, [
        el("h3", { id: "life-story" }, "Life story"),
        el("ul", { class: "list-plain" }, [
          r.owner && m.best_memory ? el("li", {}, `Best memory: ${m.best_memory}`) : null,
          items.length ? el("li", {}, `Room: ${items.join(", ")}`) : null,
          r.owner ? el("li", {}, `Revives used: ${m.revives_used} of 3`) : null,
        ].filter(Boolean)),
      ]),
      flowersLine,
      el("div", { class: "actions" }, [flowersBtn, shareBtn]),
      note,
      error,
    ].filter(Boolean));
  }
  load();
  return root;
}
