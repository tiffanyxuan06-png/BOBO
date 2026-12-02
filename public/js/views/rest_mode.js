// Me > Rest mode (prompt 5-A; App Flow S14 "Pick 1–3 days; shows days left this month"; TRD §5.2; uses the
// 2-A route POST /api/rest-mode). HP doesn't drop while it's on, and a fainted BOBO's revive window pauses.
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
      error.textContent = err?.status ? err.message : "Couldn't connect. Try again.";
      error.hidden = false;
    }
  }

  function draw() {
    const m = store.state.model;
    if (!m) return root.replaceChildren(el("p", { role: "status" }, "Loading…"));
    const intro = el("p", {}, "For exams, travel or a busy week: BOBO rests with you and HP doesn't drop. Once a month, for 1 to 3 days.");
    if (m.rest.active_until) {
      root.replaceChildren(intro,
        el("p", { class: "status-line", role: "status" }, `Rest mode is on until ${dayText(m.rest.active_until, m.settings.timezone)}.`),
        el("div", { class: "actions" }, el("button", { class: "btn", type: "button", onclick: () => send({ action: "end" }, "Rest mode ended") }, "End rest mode")),
        error);
      return;
    }
    if (m.rest.used_this_month) {
      root.replaceChildren(intro, el("p", { class: "status-line" }, "Rest mode was used this month. It will be ready again next month."), error);
      return;
    }
    const choices = [1, 2, 3].map((n) =>
      el("label", { class: "check" }, [el("input", { type: "radio", name: "rest-days", value: String(n), checked: n === 1 }), el("span", {}, `${n} ${n === 1 ? "day" : "days"}`)]));
    const start = el("button", { class: "btn primary", type: "submit" }, "Start rest mode");
    const form = el("form", { class: "form", novalidate: true }, [
      el("fieldset", { class: "field" }, [el("legend", {}, "How long?"), ...choices]),
      el("p", { class: "hint" }, "Available this month: 1 rest of up to 3 days."),
      start,
      error,
    ]);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const days = Number(new FormData(form).get("rest-days"));
      send({ action: "start", days }, `Rest mode is on for ${days} ${days === 1 ? "day" : "days"}`);
    });
    root.replaceChildren(intro, form);
  }

  onLeave(store.subscribe(draw));
  draw();
  store.load({ userId: state.user?.id });
  return root;
}
