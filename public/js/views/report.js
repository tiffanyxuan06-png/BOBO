// "My 7-day report" (opened from Body; PRD F05, F13). The server counts; this screen only shows the facts.
import { copy } from "../copy.js";
import { dayTitle } from "../body_rules.js";
import { el } from "../dom.js";
import { moodTileEmote, MOODS } from "../pet.js";
import { basedOnText, momentLines, patternLines } from "../report_rules.js";
import { petImage } from "./pet_figure.js";

export function renderReport({ api, store }) {
  const root = el("div", { class: "body-tab report" });
  const text = copy.report;
  const petName = store.state.model?.pet?.name;

  function moment(m) {
    const label = MOODS.find((x) => x.id === m.mood)?.label ?? m.mood;
    return el("li", { class: "report-moment" }, [
      petImage({ emote: moodTileEmote(m.mood, m.intensity), name: petName, size: "small", still: true }),
      el("div", {}, [
        el("h3", {}, text.moment(dayTitle(m.date), m.time, label, m.intensity)),
        ...momentLines(m).map((line) => el("p", {}, line)),
      ]),
    ]);
  }

  // Newest first.
  const group = (id, title, moments, none) => el("section", { class: "card", "aria-labelledby": id }, [
    el("h2", { id }, title),
    moments.length ? el("ul", { class: "plain-list" }, [...moments].reverse().map(moment)) : el("p", { class: "muted" }, none),
  ]);

  function draw(r) {
    const intro = el("p", { class: "report-week" }, [
      text.week(dayTitle(r.start), dayTitle(r.end)), " ",
      ...r.sources.map((s) => el("span", { class: "demo-badge" }, s)),
    ]);
    const based = el("section", { class: "card", "aria-labelledby": "report-based" }, [
      el("h2", { id: "report-based" }, text.based),
      el("p", {}, basedOnText(r.based_on)),
      el("p", { class: "muted" }, text.privacy),
    ]);
    if (!r.based_on.checkins) {
      root.replaceChildren(intro, el("div", { class: "empty-state" }, [
        el("p", { class: "empty" }, text.empty),
        el("a", { class: "btn primary", href: "/home/mood" }, text.checkIn),
      ]), based);
      return;
    }
    root.replaceChildren(
      intro,
      group("report-happier", text.happier, r.lighter, text.noHappier),
      group("report-harder", text.harder, r.harder, text.noHarder),
      el("section", { class: "card", "aria-labelledby": "report-together" }, [
        el("h2", { id: "report-together" }, text.together),
        el("ul", { class: "plain-list" }, patternLines(r.patterns, r.based_on).map((line) => el("li", {}, line))),
        r.patterns ? el("p", { class: "muted" }, text.notCause) : "",
      ]),
      based,
    );
  }

  async function load() {
    root.setAttribute("aria-busy", "true");
    root.replaceChildren(el("p", { class: "status", role: "status" }, text.loading));
    try {
      draw(await api.report());
    } catch {
      root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, text.error),
        el("button", { class: "btn", type: "button", onclick: load }, copy.errors.retry),
      ]));
    } finally {
      root.removeAttribute("aria-busy");
    }
  }

  load();
  return root;
}
