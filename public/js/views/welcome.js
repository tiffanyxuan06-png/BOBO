// S1 Welcome and S1b Demo Login (App Flow §1, §3 Onboarding; PRD F12, F15).
// Unstyled on purpose: the design teammate owns the look (CLAUDE.md rule 11).
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { petImage } from "./pet_figure.js";

// S1: the AI notice is visible before anything else (App Flow Journey 1, step 1).
// Layout from first_run_preview_v5 welcome(): centred, BOBO greeting (32), title, story, two chunky buttons.
export function renderWelcome() {
  return el("div", { class: "welcome" }, [
    el("p", { class: "notice", role: "note" }, [
      el("strong", {}, copy.welcome.disclosure),
      copy.welcome.disclosureMore,
    ]),
    el("div", { class: "welcome-hero" }, petImage({ emote: 32 })),
    el("h2", {}, copy.welcome.tagline),
    el("p", { class: "welcome-story" }, copy.welcome.story),
    el("p", {}, copy.welcome.intro),
    el("div", { class: "actions" }, [
      // Start → S25 tutorial (Part 1 mandatory, Part 2 skippable) → S26 sign-up (App Flow Journey 1).
      el("a", { class: "btn primary", href: "/tutorial" }, "Start"),
      el("a", { class: "btn", href: "/demo-login" }, copy.welcome.demo),
    ]),
    el("p", { class: "center" }, [
      copy.welcome.haveAccount,
      el("a", { class: "link-btn", href: "/auth?mode=signin" }, copy.welcome.signIn),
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
