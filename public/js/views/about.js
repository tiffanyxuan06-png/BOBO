// S24 About BOBO (prompt 5-A; PRD §9 S24 row, F12; App Flow S24): the problem, what BOBO is and is not,
// what it uses, credits and the known limits.
import { el } from "../dom.js";
import { ABOUT, ABOUT_LIMITS } from "../safety_rules.js";

export function renderAbout() {
  const section = (title, ...children) => el("section", { class: "section" }, [el("h3", {}, title), ...children]);
  return el("div", { class: "about" }, [
    section("Why BOBO", el("p", {}, ABOUT.problem)),
    section("What BOBO is", el("p", {}, ABOUT.is)),
    section("What BOBO is not", el("p", {}, ABOUT.isNot)),
    section("What it uses", el("p", {}, ABOUT.uses)),
    section("Known limits", el("ul", { class: "plain-list" }, ABOUT_LIMITS.map((l) => el("li", {}, l)))),
    section("Credits", el("p", {}, ABOUT.credits)),
  ]);
}
