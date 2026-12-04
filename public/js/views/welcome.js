// S1 Welcome and S1b Demo Login (App Flow §1, §3 Onboarding; PRD F12, F15).
// Unstyled on purpose: the design teammate owns the look (CLAUDE.md rule 11).
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { petImage } from "./pet_figure.js";

// Canvas Main board (yj, 4 Dec 2026), value first: Sign in at the top right, BOBO waving, the tagline, one line on
// what BOBO is, "Meet your BOBO" and "Try the demo first", and the AI notice (not a therapist, 18+) with
// "Need help now?" in small type at the bottom. The notice is on the first screen, before any sign-up.
export function renderWelcome({ openHelp } = {}) {
  return el("div", { class: "welcome welcome-v2" }, [
    el("a", { class: "btn btn-g welcome-signin", href: "/auth?mode=signin" }, copy.welcome.signIn),
    el("div", { class: "welcome-hero" }, petImage({ emote: 32 })),
    el("h2", { class: "h" }, copy.welcome.tagline),
    el("p", { class: "muted" }, copy.welcome.intro),
    el("div", { class: "actions" }, [
      // Meet your BOBO → S25 tutorial (4 steps, Skip on each) → S26 sign-up → S2 stork (App Flow Journey 1).
      el("a", { class: "btn primary", href: "/tutorial" }, copy.welcome.start),
      el("a", { class: "btn btn-g", href: "/demo-login" }, copy.welcome.demo),
    ]),
    el("p", { class: "welcome-notice", role: "note" }, [
      copy.welcome.disclosure,
      " ",
      el("button", { class: "link-btn", type: "button", onclick: () => openHelp?.() }, copy.welcome.helpNow),
    ]),
  ]);
}

// S1b: one tap into a demo account (Journey 2). The server checks the demo flag; this screen only asks.
export function renderDemoLogin({ api, navigate, afterSignIn }) {
  const error = el("p", { class: "form-error inline", role: "alert", hidden: true });
  const buttons = [];

  async function enter(slot, button, label) {
    for (const b of buttons) b.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = copy.demoLogin.opening;
    error.hidden = true;
    try {
      await api.demoLogin(slot);
      await afterSignIn(); // loads has_pet / is_demo, then goes Home (or S2 if no pet yet)
    } catch (err) {
      error.textContent = err.status ? err.message : copy.errors.connect;
      error.hidden = false;
      for (const b of buttons) b.disabled = false;
      button.removeAttribute("aria-busy");
      button.textContent = label;
    }
  }

  for (const { slot, label } of copy.demoLogin.accounts) {
    const button = el("button", { class: "btn primary", type: "button" }, label);
    button.addEventListener("click", () => enter(slot, button, label));
    buttons.push(button);
  }

  return el("section", { "aria-labelledby": "demo-heading" }, [
    el("div", { class: "sheet-head" }, [
      el("h2", { id: "demo-heading" }, [copy.demoLogin.heading, el("span", { class: "demo-badge" }, copy.app.demo)]),
      el("button", { class: "icon-btn", type: "button", "aria-label": copy.demoLogin.close, onclick: () => navigate("/welcome", { replace: true }) }, copy.demoLogin.closeIcon),
    ]),
    el("p", {}, copy.demoLogin.intro),
    el("p", { class: "hint" }, copy.demoLogin.friendsHint),
    el("div", { class: "actions" }, buttons),
    error,
  ]);
}
