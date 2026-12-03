// S25 Onboarding tutorial (PRD v3.3 C26; App Flow Journey 1; TRD §7; UI · Onboard1–4).
// Browser only: this file never imports the API client or the store, so it cannot write to the server.
// 4 steps with Skip on each. Step 4 opens sign-up (S26), or Home for someone already signed in who replays it.
// Someone signed in who replays it from Settings first watches the stork opening again (it played once, after
// sign-up, on S2); Skip or "Continue" there moves on to step 1. The opening only draws pictures: nothing is saved.
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { MOODS } from "../pet.js";
import { canSkip, CARE_GAINS, createTutorial, STEPS, TUTORIAL_PET } from "../tutorial_rules.js";
import { petImage } from "./pet_figure.js";
import { storkOpening } from "./stork_opening.js";

// One tutorial at a time; cleared after sign-up (app.js calls clearTutorial) and when it ends.
const tutorial = createTutorial();
export const clearTutorial = () => tutorial.clear();

export function renderTutorial(ctx) {
  const { navigate, state } = ctx;
  const root = el("div", { class: "tutorial" });
  const t = copy.tutorial;
  const finishTo = () => (state.user ? "/home" : "/auth?mode=signup");
  const finish = () => {
    tutorial.clear();
    navigate(finishTo(), { replace: true });
  };

  function energy() {
    return el("div", { class: "energy tutorial-hp" }, [
      el("p", { class: "energy-word" }, t.energy(tutorial.hp)),
      el("div", { class: "bar", role: "img", "aria-label": t.hpLabel(tutorial.hp) }, el("span", { style: `width:${tutorial.hp}%` })),
    ]);
  }

  // The step's own content and action.
  function stepBody(s) {
    const next = (label = t.continue) => el("button", { class: "btn primary", type: "button", onclick: () => { tutorial.next(); draw(); } }, label);
    switch (s.id) {
      case "care":
        return [
          energy(),
          el("ul", { class: "care-gains" }, CARE_GAINS.map((g) => el("li", {}, [el("span", {}, t.gainWord[g.type]), el("b", {}, t.gain(g.gain))]))),
          el("section", { class: "card try-it", "aria-labelledby": "try-it" }, [
            el("p", { class: "lbl", id: "try-it" }, t.tryIt),
            el("p", {}, t.eatenQuestion),
            tutorial.mealLogged
              ? el("p", { class: "hint", role: "status" }, t.mealLogged)
              : el("button", { class: "btn btn-p", type: "button", onclick: () => { tutorial.logMeal(); draw(); } }, t.eaten),
          ]),
          el("p", { class: "hint" }, t.busyDay),
          next(),
        ];
      case "checkin":
        return [
          el("fieldset", { class: "moods tutorial-moods" }, [
            el("legend", { class: "visually-hidden" }, s.title),
            ...MOODS.map((m) => el("button", {
              class: "mood", type: "button", "aria-pressed": String(tutorial.mood === m.id),
              onclick: () => { tutorial.pickMood(m.id, m.emote); draw(); },
            }, [petImage({ emote: m.emote, name: TUTORIAL_PET.name, size: "small", still: true }), el("span", {}, m.label)])),
          ]),
          next(),
        ];
      case "account":
        return state.user
          ? [el("button", { class: "btn primary", type: "button", onclick: finish }, t.back)]
          : [
              el("button", { class: "btn primary", type: "button", onclick: finish }, t.create),
              el("a", { class: "btn btn-g", href: "/auth" }, t.signIn),
            ];
      default:
        return [next()];
    }
  }

  function draw() {
    const s = tutorial.current;
    root.replaceChildren(
      el("div", { class: "tutorial-top" }, [
        el("p", { class: "tutorial-part" }, [t.step(tutorial.step + 1, STEPS.length), " ", el("span", { class: "demo-badge" }, TUTORIAL_PET.label)]),
        canSkip(s) ? el("button", { class: "btn btn-g", type: "button", onclick: finish }, t.skip) : null,
      ].filter(Boolean)),
      el("section", { class: "tutorial-scene", "aria-live": "polite", "aria-labelledby": "tutorial-title" }, [
        petImage({ emote: tutorial.emote, name: t.practice(TUTORIAL_PET.name) }),
        el("h2", { id: "tutorial-title", class: "h" }, s.title),
        el("p", { class: "tutorial-text" }, s.text),
      ]),
      el("div", { class: "actions" }, stepBody(s)),
    );
  }

  tutorial.clear(); // a refresh or a new visit always starts again from step 1 (App Flow §4)
  if (state.user) {
    // The replay's first part: the stork brings the box again, then the four steps.
    const opening = storkOpening({ onDone: () => { root.classList.remove("stork-opening"); draw(); }, doneLabel: t.continue });
    root.classList.add("stork-opening"); // full screen under the top bar, like S2
    root.replaceChildren(el("p", { class: "tutorial-part tutorial-opening-label" }, [t.opening, " ", el("span", { class: "demo-badge" }, TUTORIAL_PET.label)]), opening.node);
    ctx.onLeave(opening.stop);
  } else draw();
  ctx.onLeave(() => tutorial.clear());
  return root;
}
