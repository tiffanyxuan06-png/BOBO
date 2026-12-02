// S25 Onboarding tutorial (prompt 4-F; PRD F15; App Flow Journey 1 steps 2–3; TRD §7). Unstyled on purpose.
// Browser only: this file never imports the API client or the store, so it cannot write to the server.
// Part 1 has no Skip; Part 2 has "Skip anytime" on every step. The end opens sign-up (S26), or Home for
// someone already signed in who replays it from Me.
import { el } from "../dom.js";
import { canSkip, createTutorial, TUTORIAL_PET } from "../tutorial_rules.js";
import { petImage } from "./pet_figure.js";

// One tutorial at a time; cleared after sign-up (app.js calls clearTutorial) and when it ends.
const tutorial = createTutorial();
export const clearTutorial = () => tutorial.clear();

export function renderTutorial(ctx) {
  const { navigate, state } = ctx;
  const root = el("div", { class: "tutorial" });
  const finishTo = () => (state.user ? "/home" : "/auth?mode=signup");
  const finish = () => {
    tutorial.clear();
    navigate(finishTo(), { replace: true });
  };

  function hpBar() {
    return el("div", { class: "hp tutorial-hp" }, [
      el("span", { class: "hp-label" }, "HP"),
      el("progress", { class: "hp-bar", max: 100, value: tutorial.hp, "data-band": tutorial.hp <= 20 ? "low" : tutorial.hp < 60 ? "mid" : "high", "aria-label": "Practice BOBO's HP" }),
      el("span", { class: "hp-number" }, `${tutorial.hp}%`),
    ]);
  }

  function pet() {
    if (tutorial.current.id === "tomb") return el("p", { class: "tutorial-tomb", "aria-label": "A tomb with flowers" }, "🪦 🌸🌸");
    return petImage({ emote: tutorial.emote, name: `${TUTORIAL_PET.name} (practice)` });
  }

  // The step's own action: Done on the reminder, Revive + water on S21, otherwise Next.
  function stepActions(s) {
    const btn = (label, onclick, primary = true) => el("button", { class: `btn${primary ? " primary" : ""}`, type: "button", onclick }, label);
    const next = (label = "Next") => btn(label, () => { tutorial.next(); draw(); });
    switch (s.id) {
      case "reminder":
        return tutorial.mealLogged
          ? [el("p", { class: "hint", role: "status" }, "Meal logged. HP refilled and BOBO is celebrating!"), next("Continue")]
          : [btn("Done", () => { tutorial.logMeal(); draw(); })];
      case "notice":
        return [next("Continue")];
      case "neglect":
        return [
          el("ol", { class: "tutorial-timeline", "aria-label": "Three quiet days" },
            tutorial.timeline.map((d, i) => el("li", {}, `Day ${i}: ${d.hp}%${d.hp === 20 ? " · gentle warning" : ""}`))),
          next(),
        ];
      case "faint":
        return [btn("Revive", () => { tutorial.goTo("revive"); draw(); })];
      case "revive":
        return tutorial.revived
          ? [el("p", { class: "hint", role: "status" }, `BOBO woke up with ${tutorial.hp} HP!`), next()]
          : [btn("Log water", () => { tutorial.revive(); draw(); })];
      case "tomb":
        return [btn(state.user ? "Back to BOBO" : "Create my account", finish)];
      default:
        return [next()];
    }
  }

  function draw() {
    const s = tutorial.current;
    const partLabel = s.part === 1 ? "Part 1 of 2" : "Part 2 of 2";
    root.replaceChildren(
      el("p", { class: "tutorial-part" }, [partLabel, " ", el("span", { class: "demo-badge" }, TUTORIAL_PET.label)]),
      el("section", { class: "tutorial-scene", "aria-live": "polite", "aria-labelledby": "tutorial-text" }, [
        pet(),
        hpBar(),
        el("p", { id: "tutorial-text", class: "tutorial-text" }, s.text),
      ]),
      el("div", { class: "actions" }, [
        ...stepActions(s),
        // "Skip anytime" on every Part 2 step; never in Part 1 (PRD F15).
        canSkip(s) ? el("button", { class: "btn", type: "button", onclick: finish }, "Skip anytime") : null,
      ]),
    );
  }

  tutorial.clear(); // a refresh or a new visit always starts again from Part 1 (App Flow §4)
  draw();
  ctx.onLeave(() => tutorial.clear());
  return root;
}
