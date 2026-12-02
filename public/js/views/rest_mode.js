// Me > Rest mode (prompt 5-A; App Flow S14 "Pick 1–3 days; shows days left this month"; TRD §5.2; uses the
// 2-A route POST /api/rest-mode). HP doesn't drop while it's on, and a fainted BOBO's revive window pauses.
import { loadStatus } from "./load_status.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";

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
    const intro = el("p", {}, copy.restMode.intro);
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
    const choices = [1, 2, 3].map((n) =>
      el("label", { class: "check" }, [el("input", { type: "radio", name: "rest-days", value: String(n), checked: n === 1 }), el("span", {}, copy.restMode.days(n))]));
    const start = el("button", { class: "btn primary", type: "submit" }, copy.restMode.start);
    const form = el("form", { class: "form", novalidate: true }, [
      el("fieldset", { class: "field" }, [el("legend", {}, copy.restMode.question), ...choices]),
      el("p", { class: "hint" }, copy.restMode.available),
      start,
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
