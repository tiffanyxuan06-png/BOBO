// S14c Rest mode (prompt 5-A, UI · C47: 1, 3 or 7 days, once a month; TRD §5.2; uses the
// 2-A route POST /api/rest-mode). HP doesn't drop while it's on, and a fainted BOBO's revive window pauses.
import { loadStatus } from "./load_status.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { petImage } from "./pet_figure.js";

const dayText = (iso, timeZone) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone }).format(new Date(iso));

export function renderRestMode(ctx) {
  const { api, store, state, toast, onLeave } = ctx;
  const root = el("div", { class: "rest-mode" });
  const error = el("p", { class: "form-error", role: "alert", hidden: true });

  async function send(body, done) {
    error.hidden = true;
    try {
      await api.restMode(body);
      toast(done);
      await store.load({ userId: state.user?.id });
    } catch (err) {
      error.textContent = err?.status ? err.message : copy.errors.connect;
      error.hidden = false;
    }
  }

  function draw() {
    const m = store.state.model;
    if (!m) return root.replaceChildren(loadStatus({ store, state }, draw));
    // Canvas SetRest board (yj, 4 Dec 2026): sleepy BOBO, the question as the heading, radio rows in one card, the note under the button.
    const intro = el("div", { class: "intro" }, [petImage({ emote: 6 }), el("h2", { class: "h" }, copy.restMode.title), el("p", {}, copy.restMode.intro)]);
    if (m.rest.active_until) {
      root.replaceChildren(intro,
        el("p", { class: "status-line", role: "status" }, copy.restMode.onUntil(dayText(m.rest.active_until, m.settings.timezone))),
        el("div", { class: "actions" }, el("button", { class: "btn", type: "button", onclick: () => send({ action: "end" }, copy.restMode.ended) }, copy.restMode.end)),
        error);
      return;
    }
    if (m.rest.used_this_month) {
      root.replaceChildren(intro, el("p", { class: "status-line" }, copy.restMode.used), error);
      return;
    }
    // S14c (UI · C47): 1, 3 or 7 days (server REST_DAYS).
    const choices = copy.restMode.choices.map((c, i) => {
      const id = `rest-${c.days}`;
      return el("div", { class: "choice" }, [
        el("input", { type: "radio", id, name: "rest-days", value: String(c.days), checked: i === 0 }),
        el("label", { for: id }, [el("b", {}, c.label), el("small", {}, c.hint)]),
      ]);
    });
    const start = el("button", { class: "btn primary", type: "submit" }, copy.restMode.start);
    const form = el("form", { class: "form", novalidate: true }, [
      el("fieldset", { class: "set-card field" }, [el("legend", { class: "set-head" }, copy.restMode.question), ...choices]),
      start,
      el("p", { class: "hint" }, copy.restMode.available),
      error,
    ]);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const days = Number(new FormData(form).get("rest-days"));
      send({ action: "start", days }, copy.restMode.started(days));
    });
    root.replaceChildren(intro, form);
  }

  onLeave(store.subscribe(draw));
  draw();
  store.load({ userId: state.user?.id });
  return root;
}
