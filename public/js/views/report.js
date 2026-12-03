// "My 7-day report" (opened from Body; PRD F05, F13). The server counts; this screen only shows the facts.
import { copy } from "../copy.js";
import { dayTitle } from "../body_rules.js";
import { el } from "../dom.js";
import { moodTileEmote, MOODS } from "../pet.js";
import { basedOnText, dayLetter, dayMoments, dayMomentLines, headlineSub, headlineText, momentId, momentLines, patternLines, stripDayText, stripLabel, weekStrip } from "../report_rules.js";
import { petImage } from "./pet_figure.js";

export function renderReport({ api, store }) {
  const root = el("div", { class: "body-tab report" });
  const text = copy.report;
  const petName = store.state.model?.pet?.name;

  function moment(m) {
    const label = MOODS.find((x) => x.id === m.mood)?.label ?? m.mood;
    // R2: "See it" in the week strip moves focus here.
    return el("li", { class: "report-moment", id: momentId(m), tabindex: "-1" }, [
      petImage({ emote: moodTileEmote(m.mood, m.intensity), name: petName, size: "small", still: true }),
      el("div", {}, [
        el("h3", {}, text.moment(dayTitle(m.date), m.time, label, m.intensity)),
        ...momentLines(m).map((line) => el("p", {}, line)),
      ]),
    ]);
  }

  // Newest first; R2 canvas: the 3 newest, then "+ N more" shows the rest. "See it" on a hidden one opens its group (reveal).
  const SHOWN = 3;
  const reveal = new Map();
  function group(id, title, moments, none) {
    const newest = [...moments].reverse();
    const list = el("ul", { class: "plain-list" }, newest.slice(0, SHOWN).map(moment));
    const more = newest.length > SHOWN ? el("button", {
      class: "btn report-more", type: "button", "aria-controls": `${id}-list`, onclick: () => showAll(),
    }, text.more(newest.length - SHOWN)) : null;
    let open = false;
    function showAll() {
      if (open || !more) return;
      open = true;
      list.append(...newest.slice(SHOWN).map(moment));
      more.remove();
    }
    for (const m of newest.slice(SHOWN)) reveal.set(momentId(m), showAll);
    list.setAttribute("id", `${id}-list`);
    return el("section", { class: "card", "aria-labelledby": id }, [
      el("h2", { id }, title),
      moments.length ? list : el("p", { class: "muted" }, none),
      more,
    ]);
  }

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
    // R1 order (canvas Report board): intro → headline → week strip → together → happier → harder → based on.
    root.replaceChildren(
      intro,
      headline(r),
      weekCard(r),
      el("section", { class: "card", "aria-labelledby": "report-together" }, [
        el("h2", { id: "report-together" }, text.together),
        el("ul", { class: "plain-list" }, patternLines(r.patterns, r.based_on).map((line) => el("li", {}, line))),
        r.patterns ? el("p", { class: "muted" }, text.notCause) : "",
      ]),
      group("report-happier", text.happier, r.lighter, text.noHappier),
      group("report-harder", text.harder, r.harder, text.noHarder),
      based,
    );
  }

  const headline = (r) => el("section", { class: "card report-headline", "aria-labelledby": "report-headline" }, [
    petImage({ emote: 18, name: petName, size: "small", still: true }), // happy face: a calm, friendly start
    el("div", {}, [
      el("h2", { id: "report-headline", class: "report-headline-label" }, text.headlineLabel),
      el("p", { class: "report-headline-text" }, headlineText(r)),
      headlineSub(r) ? el("p", { class: "muted report-headline-sub" }, headlineSub(r)) : null,
    ]),
  ]);

  // The strip: one button per day (tap → the day's counts), a legend in words, and a hidden table for screen readers.
  function weekCard(r) {
    const days = weekStrip(r);
    // R2 canvas "a day tapped": the day's counts, each check-in, and "See it" (focus moves to that check-in below).
    const detail = el("div", { class: "report-day-detail", "aria-live": "polite" }, el("p", { class: "report-day-hint" }, text.stripHint));
    const bars = (d) => el("span", { class: "report-bars", "aria-hidden": "true" }, d.lighter == null
      ? [el("span", { class: "seg seg-none" })]
      : [...Array(d.lighter).fill("happier"), ...Array(d.harder).fill("harder")].map((k) => el("span", { class: `seg seg-${k}` })));
    function show(d) {
      const first = dayMoments(r, d.date)[0];
      const go = () => { reveal.get(momentId(first))?.(); const li = document.getElementById(momentId(first)); li?.scrollIntoView?.({ block: "center" }); li?.focus(); };
      detail.replaceChildren(
        el("p", {}, stripDayText(d)),
        first ? el("ul", { class: "plain-list" }, dayMomentLines(r, d.date).map((line) => el("li", {}, line))) : null,
        first ? el("button", { class: "btn", type: "button", "aria-controls": momentId(first), onclick: go }, text.seeIt) : null,
      );
    }
    const strip = el("div", { class: "report-strip", role: "group", "aria-label": stripLabel(r) }, days.map((d) =>
      el("button", {
        class: "report-day", type: "button", "aria-label": stripDayText(d), "data-today": d.date === r.end ? "true" : null,
        onclick: () => show(d), onmouseenter: () => show(d),
      }, [bars(d), el("span", { class: "report-day-letter" }, dayLetter(d.date)), el("span", { class: "report-day-num" }, d.date === r.end ? text.today : String(Number(d.date.slice(8))))]),
    ));
    const legend = el("p", { class: "report-legend" }, [
      el("span", {}, [el("span", { class: "key seg-happier", "aria-hidden": "true" }), text.legendHappier]),
      el("span", {}, [el("span", { class: "key seg-harder", "aria-hidden": "true" }), text.legendHarder]),
      el("span", {}, [el("span", { class: "key seg-none", "aria-hidden": "true" }), text.legendNone]),
    ]);
    const table = el("table", { class: "visually-hidden" }, [
      el("caption", {}, text.stripCaption),
      el("thead", {}, el("tr", {}, [el("th", { scope: "col" }, text.tableDay), el("th", { scope: "col" }, text.legendHappier), el("th", { scope: "col" }, text.legendHarder)])),
      el("tbody", {}, days.map((d) => el("tr", {}, [
        el("th", { scope: "row" }, dayTitle(d.date)),
        el("td", {}, d.lighter == null ? text.noCheckin : String(d.lighter)),
        el("td", {}, d.harder == null ? text.noCheckin : String(d.harder)),
      ]))),
    ]);
    return el("section", { class: "card report-week-card", "aria-labelledby": "report-week" }, [
      el("h2", { id: "report-week" }, text.weekTitle), strip, legend, detail, table,
    ]);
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
