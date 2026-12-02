// S27 Demo Controls (App Flow §3 "S27"; PRD F15; TRD §7): beside the phone, desktop only, demo accounts only.
// Stress slider → a demo watch reading, BOBO changes within 1 s. +1 day / +3 days → moves BOBO's clock; HP
// is recalculated. Hiding this panel is NOT the access control: the server refuses /api/demo/* for real
// accounts (403). Everything here is labelled "demo".
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { STRESS_LOOKS, stressLevel } from "../pet.js";

/** Shown only to a signed-in demo account (the CSS also hides it on phones). */
export const showDemoPanel = (state) => !!(state.user && state.is_demo);

const describe = (v) => copy.demoPanel.score(v, STRESS_LOOKS[stressLevel(v)].word);

/** Status + error lines shared by the panel's controls. */
function feedback() {
  const status = el("p", { class: "save-status", role: "status", "aria-live": "polite" });
  const error = el("p", { class: "form-error", role: "alert", hidden: true });
  return {
    status,
    error,
    ok(text) {
      status.textContent = text;
      error.hidden = true;
    },
    fail(err) {
      error.textContent = err.status ? err.message : copy.errors.connect;
      error.hidden = false;
    },
  };
}

/** The stress slider. Requests go one at a time, in order, so the last slider position always wins. */
function stressSlider({ api, store }, fb) {
  const slider = el("input", { id: "demo-stress", type: "range", min: 0, max: 100, step: 1, value: config.demoSliderStart, "aria-describedby": "demo-stress-out" });
  const out = el("output", { id: "demo-stress-out", for: "demo-stress" }, STRESS_LOOKS.none.word); // until there is a reading
  let timer = null;
  let sending = Promise.resolve();
  const send = (value) => {
    sending = sending.then(async () => {
      try {
        store.applyMe(await api.demoStress(value));
        fb.ok(copy.demoPanel.stressSet(describe(value)));
      } catch (err) {
        fb.fail(err);
      }
    });
  };
  slider.addEventListener("input", () => {
    out.textContent = describe(Number(slider.value));
    clearTimeout(timer);
    timer = setTimeout(() => send(Number(slider.value)), config.sliderWaitMs);
  });
  slider.addEventListener("change", () => {
    clearTimeout(timer);
    send(Number(slider.value));
  });
  // Follow the latest reading (page reload, nightly reset) unless the presenter is dragging it.
  const sync = (v) => {
    if (v == null || document.activeElement === slider) return;
    slider.value = String(v);
    out.textContent = describe(v);
  };
  const node = el("div", { class: "field" }, [el("label", { for: "demo-stress" }, copy.demoPanel.stress), slider, out]);
  return { node, sync };
}

/** +1 day and +3 days. */
function fastForwardButtons({ api, store, toast }, fb) {
  const buttons = [];
  const press = async (b, days) => {
    for (const x of buttons) x.disabled = true;
    b.setAttribute("aria-busy", "true");
    try {
      const me = await api.demoFastForward(days);
      store.applyMe(me);
      const fainted = me.pet?.status === "fainted";
      fb.ok(copy.demoPanel.moved(days, fainted ? copy.demoPanel.fainted(me.pet.name) : me.pet ? copy.demoPanel.hp(me.pet.hp) : ""));
      if (fainted) toast(copy.demoPanel.faintedToast(me.pet.name));
    } catch (err) {
      fb.fail(err);
    } finally {
      for (const x of buttons) x.disabled = false;
      b.removeAttribute("aria-busy");
    }
  };
  for (const { days, label } of copy.demoPanel.forward) {
    const b = el("button", { class: "btn", type: "button" }, label);
    b.addEventListener("click", () => press(b, days));
    buttons.push(b);
  }
  return el("div", { class: "field" }, [el("p", { class: "field-label" }, copy.demoPanel.clock), el("div", { class: "actions demo-days" }, buttons)]);
}

export function mountDemoPanel(container, ctx) {
  const fb = feedback();
  const stress = stressSlider(ctx, fb);
  container.replaceChildren(
    el("h2", { id: "demo-panel-title" }, [copy.demoPanel.title, el("span", { class: "demo-badge" }, copy.app.demo)]),
    el("p", { class: "hint" }, copy.demoPanel.intro),
    stress.node,
    fastForwardButtons(ctx, fb),
    fb.status,
    fb.error,
  );
  return ctx.store.subscribe((s) => stress.sync(s.model?.stress_value));
}
