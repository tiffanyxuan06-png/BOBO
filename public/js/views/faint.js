// S21 Faint & revive (prompt 4-C; PRD F14; App Flow S21, Journey 6 step 4). Never shown in quiet hours.
// Revive (uses 1 of N stars) → "Now pick one care action" (Snack / Water / Rest) → BOBO wakes at 60%.
// Turn on rest mode → pauses HP and the 24 h revive window; it resumes from the time that was left.
import { el } from "../dom.js";
import { CARE_TILES, MEMORIAL_TEXT, reviveStatus } from "../memorial_rules.js";
import { reviveStars } from "../home_rules.js";
import { petImage } from "./pet_figure.js";

const errorText = (err) => (err?.status ? err.message : "Couldn't connect. Try again.");

export function renderFaint({ api, store, navigate, toast, state, onLeave }) {
  const root = el("div", { class: "faint" });
  let restOpen = false;

  function draw() {
    const m = store.state.model;
    if (!m) return root.replaceChildren(el("p", { class: "status", role: "status" }, "Loading…"));
    if (m.quiet) return root.replaceChildren(el("p", { class: "status" }, MEMORIAL_TEXT.quietNote), el("a", { class: "btn", href: "/home" }, "Home"));
    const pet = m.pet;
    if (!pet || pet.status !== "fainted") {
      return root.replaceChildren(el("p", { class: "status" }, pet ? `${pet.name} is awake.` : "There's no BOBO here right now."), el("a", { class: "btn primary", href: "/home" }, "Home"));
    }
    const stars = reviveStars(pet.revives_left);
    const error = el("p", { class: "form-error", role: "alert", hidden: true });
    const showError = (err) => { error.textContent = errorText(err); error.hidden = false; };
    const offset = m.clock_offset_ms ?? 0;
    const countdown = el("p", { class: "countdown", "aria-live": "off" }, reviveStatus(pet.revive, Date.now() + offset));

    const parts = [
      petImage({ emote: 4, name: pet.name, colour: pet.colour }),
      el("h2", {}, `${pet.name} fainted`),
      el("p", { class: "stars" }, [el("span", { "aria-hidden": "true" }, stars.text), el("span", { class: "visually-hidden" }, stars.label)]),
      countdown,
    ];

    if (pet.revive?.revived) {
      // Step 2: one care action wakes BOBO at 60% (the log's own rules apply).
      parts.push(el("h3", {}, MEMORIAL_TEXT.pickCare), el("div", { class: "actions care-tiles" }, CARE_TILES.map((c) =>
        el("button", { class: "btn primary", type: "button", onclick: async (e) => {
          e.currentTarget.disabled = true;
          const r = await store.log(c.type, c.value);
          if (r?.error) return showError({ status: 1, message: r.error });
          if (store.state.model?.pet?.status === "alive") {
            toast?.(MEMORIAL_TEXT.revived);
            navigate("/home", { replace: true });
          } else draw();
        } }, c.label))));
    } else {
      const revive = el("button", { class: "btn primary", type: "button", disabled: pet.revives_left < 1 },
        pet.revives_left < 1 ? "No revives left" : `Revive ${pet.name} (uses 1 of ${pet.revives_left})`);
      revive.addEventListener("click", async () => {
        revive.disabled = true;
        revive.setAttribute("aria-busy", "true");
        try {
          await api.revive();
          await store.load({ userId: state.user?.id });
          draw();
          root.querySelector(".care-tiles button")?.focus();
        } catch (err) {
          showError(err);
          revive.disabled = false;
          revive.removeAttribute("aria-busy");
        }
      });
      parts.push(el("div", { class: "actions" }, revive));
    }

    // Rest mode (TRD §5.3): pauses HP and the revive window; 1–3 days, once a month.
    if (pet.revive?.paused) parts.push(el("p", { class: "status" }, MEMORIAL_TEXT.resting));
    else {
      const days = el("div", { class: "actions", role: "group", "aria-label": "Rest for", hidden: !restOpen }, [1, 2, 3].map((d) =>
        el("button", { class: "btn chip", type: "button", onclick: async () => {
          try {
            await api.restMode({ action: "start", days: d });
            await store.load({ userId: state.user?.id });
            toast?.(MEMORIAL_TEXT.resting);
            draw();
          } catch (err) { showError(err); }
        } }, `${d} ${d === 1 ? "day" : "days"}`)));
      parts.push(el("button", { class: "btn", type: "button", "aria-expanded": String(restOpen), onclick: () => { restOpen = !restOpen; draw(); } }, "Turn on rest mode"), days);
    }
    parts.push(error);
    root.replaceChildren(...parts);
  }

  // The countdown moves on screen without a reload.
  const timer = setInterval(() => {
    const m = store.state.model;
    const c = root.querySelector(".countdown");
    if (c && m?.pet?.revive) c.textContent = reviveStatus(m.pet.revive, Date.now() + (m.clock_offset_ms ?? 0));
  }, 30_000);
  const unsubscribe = store.subscribe(() => { if (!root.querySelector("[aria-busy]")) draw(); });
  onLeave?.(() => { clearInterval(timer); unsubscribe(); });

  if (!store.state.model) store.load({ userId: state.user?.id });
  draw();
  return root;
}
