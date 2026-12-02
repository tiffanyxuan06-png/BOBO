// S1 Welcome and S1b Demo Login (App Flow §1, §3 Onboarding; PRD F12, F15).
// Unstyled on purpose: the design teammate owns the look (CLAUDE.md rule 11).
import { el } from "../dom.js";
import { petImage } from "./pet_figure.js";

// Q7 story line as written in first_run_preview_v5 (layout pending Cindy's approval; story approved, Q7).
const STORY = "In a distant, magical kingdom in the sky, storks deliver newborn BOBOs to the people waiting for them. One is waiting for you.";

// S1: the AI notice is visible before anything else (App Flow Journey 1, step 1).
// Layout from first_run_preview_v5 welcome(): centred, BOBO greeting (32), title, story, two chunky buttons.
export function renderWelcome() {
  return el("div", { class: "welcome" }, [
    el("p", { class: "notice", role: "note" }, [
      el("strong", {}, "BOBO is an AI, not a therapist. "),
      "It's a wellness companion, not a doctor or an emergency service. For people aged 18 and over.",
    ]),
    el("div", { class: "welcome-hero" }, petImage({ emote: 32 })),
    el("h2", {}, "Your life grows a little life."),
    el("p", { class: "welcome-story" }, STORY),
    el("p", {}, "BOBO is a little hamster that feels your day. Look after yourself, and BOBO grows with you."),
    el("div", { class: "actions" }, [
      // Start → S25 tutorial (Part 1 mandatory, Part 2 skippable) → S26 sign-up (App Flow Journey 1).
      el("a", { class: "btn primary", href: "/tutorial" }, "Start"),
      el("a", { class: "btn", href: "/demo-login" }, "Load Demo Experience"),
    ]),
    el("p", { class: "center" }, [
      "Already have an account? ",
      el("a", { class: "link-btn", href: "/auth?mode=signin" }, "Sign in"),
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
    button.textContent = "Opening the demo…";
    error.hidden = true;
    try {
      await api.demoLogin(slot);
      await afterSignIn(); // loads has_pet / is_demo, then goes Home (or S2 if no pet yet)
    } catch (err) {
      error.textContent = err.status ? err.message : "Couldn't connect. Try again.";
      error.hidden = false;
      for (const b of buttons) b.disabled = false;
      button.removeAttribute("aria-busy");
      button.textContent = label;
    }
  }

  for (const [slot, label] of [["aina", "Enter as Aina"], ["jason", "Enter as Jason"]]) {
    const button = el("button", { class: "btn primary", type: "button" }, label);
    button.addEventListener("click", () => enter(slot, button, label));
    buttons.push(button);
  }

  return el("section", { "aria-labelledby": "demo-heading" }, [
    el("div", { class: "sheet-head" }, [
      el("h2", { id: "demo-heading" }, ["Load Demo Experience ", el("span", { class: "demo-badge" }, "demo")]),
      el("button", { class: "icon-btn", type: "button", "aria-label": "Close", onclick: () => navigate("/welcome", { replace: true }) }, "✕"),
    ]),
    el("p", {}, "Try BOBO without signing up. Aina and Jason are ready-made demo friends with a week of demo data. Demo data resets every night."),
    el("p", { class: "hint" }, "To try friends, open a second browser window and enter as the other person."),
    el("div", { class: "actions" }, buttons),
    error,
  ]);
}
