// S25 Onboarding tutorial (PRD v3.3 C26; App Flow Journey 1; TRD §7; UI · Onboard1–4).
// Browser only: this file never imports the API client or the store, so it cannot write to the server.
// 4 steps with Skip on each. Step 4 opens sign-up (S26), or Home for someone already signed in who replays it.
// Canvas Onboard1–4 boards (yj, 4 Dec 2026): a 4-part progress bar with Skip on top, a back arrow from step 2, and
// for someone signed out step 3's Continue goes straight to the sign-up page, which is drawn as step 4.
// Someone signed in who replays it from Settings first watches the stork opening again (it played once, after
// sign-up, on S2); Skip or "Continue" there moves on to step 1. The opening only draws pictures: nothing is saved.
import { copy } from "../copy.js";
import { assets } from "../assets.js";
import { el } from "../dom.js";
import { MOODS } from "../pet.js";
import { canSkip, CARE_GAINS, createTutorial, STEPS, TUTORIAL_PET } from "../tutorial_rules.js";
import { petImage } from "./pet_figure.js";
import { storkOpening } from "./stork_opening.js";

// One tutorial at a time; cleared after sign-up (app.js calls clearTutorial) and when it ends.
const tutorial = createTutorial();
export const clearTutorial = () => tutorial.clear();

/** The 4-part progress bar on top of each step (and of sign-up, drawn as step 4). */
export function progressBar(n, of) {
  return el("div", { class: "tut-progress", role: "img", "aria-label": copy.tutorial.step(n, of) },
    Array.from({ length: of }, (_, i) => el("span", { class: i < n ? "on" : null })));
}

export function renderTutorial(ctx) {
  const { navigate, state } = ctx;
  const root = el("div", { class: "tutorial" });
  const t = copy.tutorial;
  const finishTo = () => (state.user ? "/home" : "/auth?mode=signup");
  const finish = () => {
    tutorial.clear();
    navigate(finishTo(), { replace: true });
  };

  // Step 2's energy card: a small BOBO, "BOBO's energy" with the %, and the bar.
  function energy() {
    return el("section", { class: "card tut-energy" }, [
      petImage({ emote: tutorial.emote, name: t.practice(TUTORIAL_PET.name), size: "small", still: true }),
      el("div", { class: "tut-energy-text" }, [
        el("p", { class: "row" }, [el("span", { class: "lbl" }, t.energyLabel), el("b", {}, t.pct(tutorial.hp))]),
        el("div", { class: "level-bar", role: "img", "aria-label": t.hpLabel(tutorial.hp) }, el("span", { style: `width:${tutorial.hp}%` })),
      ]),
    ]);
  }
  const ART = { meal: "bowl", water: "cup", rest: "moon" };
  const sprite = (name) => el("img", { class: "px", src: assets.room.sprites[name].src, alt: "", draggable: "false" });
  const back = () => el("button", { class: "btn tut-back", type: "button", "aria-label": t.backStep, onclick: () => { tutorial.prev(); draw(); } }, el("span", { "aria-hidden": "true" }, t.backIcon));
  // Continue; for someone signed out, step 3's Continue opens sign-up (drawn as step 4 there).
  const next = (label = t.continue) => el("button", {
    class: "btn primary", type: "button",
    onclick: () => {
      if (!state.user && STEPS[tutorial.step + 1]?.id === "account") return finish();
      tutorial.next();
      draw();
    },
  }, label);

  // The step's own content and action.
  // The step's own content (between the title and the buttons).
  function stepBody(s) {
    switch (s.id) {
      case "care":
        return [
          energy(),
          el("ul", { class: "tut-gains" }, CARE_GAINS.map((g) => el("li", { "data-type": g.type }, [
            el("span", { class: "tile-icon", "aria-hidden": "true" }, sprite(ART[g.type])),
            el("b", {}, t.gainWord[g.type]),
            el("span", { class: "hint" }, t.gain(g.gain)),
          ]))),
          el("section", { class: "card try-it", "aria-labelledby": "try-it" }, [
            el("div", { class: "row" }, [
              el("span", { class: "tile-icon", "aria-hidden": "true" }, sprite("bowl")),
              el("div", {}, [el("p", { class: "lbl", id: "try-it" }, t.tryIt), el("p", { class: "try-q" }, t.eatenQuestion)]),
            ]),
            tutorial.mealLogged
              ? el("p", { class: "hint", role: "status" }, t.mealLogged)
              : el("button", { class: "btn btn-s", type: "button", onclick: () => { tutorial.logMeal(); draw(); } }, t.eaten),
          ]),
          el("p", { class: "tut-note" }, [el("span", { class: "tile-icon", "aria-hidden": "true" }, sprite("moon")), el("span", {}, t.busyDay)]),
        ];
      case "checkin":
        return [
          el("fieldset", { class: "tut-moods" }, [
            el("legend", { class: "visually-hidden" }, s.title),
            ...MOODS.map((m) => el("button", {
              class: "tut-mood", type: "button", "aria-pressed": String(tutorial.mood === m.id),
              onclick: () => { tutorial.pickMood(m.id, m.emote); draw(); },
            }, [
              el("span", { class: `blob blob-lg blob-${m.id}`, "aria-hidden": "true" }, petImage({ emote: m.emote, name: TUTORIAL_PET.name, size: "small", still: true })),
              el("span", { class: "tut-mood-name" }, m.label),
            ])),
          ]),
        ];
      default:
        return [];
    }
  }

  // The buttons at the bottom: back arrow (from step 2) and Continue, or Back to BOBO at the end of a replay.
  function actions(s) {
    if (s.id === "account") return [back(), el("button", { class: "btn primary", type: "button", onclick: finish }, t.back)];
    return tutorial.step > 0 ? [back(), next()] : [next()];
  }

  function draw() {
    const s = tutorial.current;
    const first = s.id === "meet";
    root.replaceChildren(
      el("div", { class: "tutorial-top" }, [
        progressBar(tutorial.step + 1, STEPS.length),
        el("span", { class: "demo-badge" }, TUTORIAL_PET.label),
        canSkip(s) ? el("button", { class: "btn btn-g", type: "button", onclick: finish }, t.skip) : null,
      ]),
      // Step 1: BOBO's two lines at the top and BOBO in the middle; the others: big title, line, content.
      el("section", { class: `tutorial-scene${first ? " tut-meet" : ""}`, "aria-live": "polite", "aria-labelledby": "tutorial-title" }, first
        ? [
            el("h2", { id: "tutorial-title", class: "h muted" }, s.title),
            el("p", { class: "h tut-say" }, s.text),
            el("div", { class: "tut-hero" }, petImage({ emote: tutorial.emote, name: t.practice(TUTORIAL_PET.name) })),
          ]
        : [
            el("h2", { id: "tutorial-title", class: "h" }, s.title),
            el("p", { class: "muted" }, s.text),
            ...stepBody(s),
          ]),
      el("div", { class: "actions tut-actions" }, actions(s)),
    );
  }

  tutorial.clear(); // a refresh or a new visit always starts again from step 1 (App Flow §4)
  // Back from the sign-up page (drawn as step 4) returns to step 3.
  const from = new URLSearchParams(location.search).get("step");
  if (from) tutorial.goTo(from);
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
