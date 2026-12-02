// What a screen shows while the account isn't in the store yet: loading, or the error with Retry.
import { copy } from "../copy.js";
import { el } from "../dom.js";

export function loadStatus({ store, state }, redraw) {
  const s = store.state;
  if (s.loading || !s.error) return el("p", { class: "status", role: "status" }, copy.errors.loading);
  const retry = () => {
    const done = store.load({ userId: state.user?.id });
    redraw(); // shows loading
    return done.then(redraw);
  };
  return el("div", { class: "status", role: "alert" }, [
    el("p", {}, s.error),
    el("button", { class: "btn", type: "button", onclick: retry }, copy.errors.retry),
  ]);
}
