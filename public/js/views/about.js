// S24 About BOBO (prompt 5-A; PRD §9 S24 row, F12; App Flow S24): the problem, what BOBO is and is not,
// what it uses, credits and the known limits.
import { copy } from "../copy.js";
import { el } from "../dom.js";

export function renderAbout() {
  const h = copy.about.headings;
  const section = (title, ...children) => el("section", { class: "section" }, [el("h3", {}, title), ...children]);
  return el("div", { class: "about" }, [
    section(h.why, el("p", {}, copy.about.problem)),
    section(h.what, el("p", {}, copy.about.is)),
    section(h.not, el("p", {}, copy.about.isNot)),
    section(h.uses, el("p", {}, copy.about.uses)),
    section(h.limits, el("ul", { class: "plain-list" }, copy.about.limits.map((l) => el("li", {}, l)))),
    section(h.credits, el("p", {}, copy.about.credits)),
  ]);
}
