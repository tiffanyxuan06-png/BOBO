// S25 Onboarding tutorial (prompt 4-F; PRD F15; App Flow Journey 1 steps 2–3; TRD §7). Unstyled on purpose.
// Browser only: this file never imports the API client or the store, so it cannot write to the server.
// Part 1 has no Skip; Part 2 has "Skip anytime" on every step. The end opens sign-up (S26), or Home for
// someone already signed in who replays it from Me.
import { copy } from "../copy.js";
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
      el("span", { class: "hp-label" }, copy.tutorial.hp),
      el("progress", { class: "hp-bar", max: 100, value: tutorial.hp, "data-band": tutorial.hp <= 20 ? "low" : tutorial.hp < 60 ? "mid" : "high", "aria-label": copy.tutorial.hpLabel }),
      el("span", { class: "hp-number" }, copy.home.hp(tutorial.hp)),
    ]);
  }

  function pet() {
    if (tutorial.current.id === "tomb") return el("p", { class: "tutorial-tomb", "aria-label": copy.tutorial.tombLabel }, copy.tutorial.tomb);
    return petImage({ emote: tutorial.emote, name: copy.tutorial.practice(TUTORIAL_PET.name) });
  }

  // The step's own action: Done on the reminder, Revive + water on S21, otherwise Next.
  function stepActions(s) {
    const btn = (label, onclick, primary = true) => el("button", { class: `btn${primary ? " primary" : ""}`, type: "button", onclick }, label);
    const next = (label = copy.tutorial.next) => btn(label, () => { tutorial.next(); draw(); });
    switch (s.id) {
      case "reminder":
        return tutorial.mealLogged
          ? [el("p", { class: "hint", role: "status" }, copy.tutorial.mealLogged), next(copy.tutorial.continue)]
          : [btn(copy.tutorial.done, () => { tutorial.logMeal(); draw(); })];
      case "notice":
        return [next(copy.tutorial.continue)];
      case "neglect":
        return [
          el("ol", { class: "tutorial-timeline", "aria-label": copy.tutorial.timeline },
            tutorial.timeline.map((d, i) => el("li", {}, copy.tutorial.day(i, d.hp, d.hp === 20)))),
          next(),
        ];
      case "faint":
        return [btn(copy.tutorial.revive, () => { tutorial.goTo("revive"); draw(); })];
      case "revive":
        return tutorial.revived
          ? [el("p", { class: "hint", role: "status" }, copy.tutorial.awake(tutorial.hp)), next()]
          : [btn(copy.tutorial.logWater, () => { tutorial.revive(); draw(); })];
      case "tomb":
        return [btn(state.user ? copy.tutorial.back : copy.tutorial.create, finish)];
      default:
        return [next()];
    }
  }

  function draw() {
    const s = tutorial.current;
    const partLabel = copy.tutorial.part(s.part);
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
        canSkip(s) ? el("button", { class: "btn", type: "button", onclick: finish }, copy.tutorial.skip) : null,
      ]),
    );
  }

  tutorial.clear(); // a refresh or a new visit always starts again from Part 1 (App Flow §4)
  draw();
  ctx.onLeave(() => tutorial.clear());
  return root;
}
