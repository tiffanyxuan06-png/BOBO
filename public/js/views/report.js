// "My 7-day report" (opened from Body; PRD F05, F13). The server counts; this screen words the week's moods and
// why you might have felt that way (report_rules.js).
import { copy } from "../copy.js";
import { dayTitle } from "../body_rules.js";
import { el } from "../dom.js";
import { basedOnText, dayLetter, dayMomentLines, forRange, moodMix, periodLabel, previousText, reasonLines, stripDayText, stripLabel, summaryText, tryLines, weekStrip } from "../report_rules.js";
import { petImage } from "./pet_figure.js";

export function renderReport({ api, store }) {
  const root = el("div", { class: "body-tab report" });
  const text = copy.report;
  const petName = store.state.model?.pet?.name;

  function draw(r) {
    const intro = el("p", { class: "report-week" }, [
      `${forRange(r, text.yourWeek)} · `, text.week(dayTitle(r.start), dayTitle(r.end)), " ",
      ...r.sources.map((s) => el("span", { class: "demo-badge" }, s)),
    ]);
    const based = el("section", { class: "card", "aria-labelledby": "report-based" }, [
      el("h2", { id: "report-based" }, text.based),
      el("p", {}, basedOnText(r.based_on)),
      el("p", { class: "muted" }, text.privacy),
    ]);
    if (!r.based_on.checkins) {
      root.replaceChildren(intro, el("div", { class: "empty-state" }, [
        el("p", { class: "empty" }, forRange(r, text.empty)),
        el("a", { class: "btn primary", href: "/home/mood" }, text.checkIn),
      ]), based);
      return;
    }
    // 5 Dec (Tiffany): the report is about WHY this week felt the way it did — this week's moods (headline + strip)
    // → why you might have felt this way → next week you could try → what it's based on. No list of check-ins.
    root.replaceChildren(
      intro,
      headline(r),
      weekCard(r),
      el("section", { class: "card", "aria-labelledby": "report-why" }, [
        el("h2", { id: "report-why" }, forRange(r, text.why)),
        el("ul", { class: "plain-list" }, reasonLines(r).map((x) => el("li", {}, [
          el("p", {}, x.text),
          x.note ? el("p", { class: "muted report-quote" }, text.youWrote(x.note)) : null, // your own words as the evidence
        ].filter(Boolean)))),
        r.patterns ? el("p", { class: "muted" }, text.notCause) : "",
      ]),
      el("section", { class: "card", "aria-labelledby": "report-try" }, [
        el("h2", { id: "report-try" }, forRange(r, text.tryTitle)),
        el("ul", { class: "plain-list" }, tryLines(r).map((line) => el("li", {}, line))),
      ]),
      based,
    );
  }

  const headline = (r) => el("section", { class: "card report-headline", "aria-labelledby": "report-headline" }, [
    petImage({ emote: 18, name: petName, size: "small", still: true }), // happy face: a calm, friendly start
    el("div", {}, [
      el("h2", { id: "report-headline", class: "report-headline-label" }, periodLabel(r)),
      el("p", { class: "report-headline-text" }, summaryText(r)),
      el("ul", { class: "report-mood-mix", "aria-label": forRange(r, text.moodMixLabel) }, moodMix(r).map((m) =>
        el("li", { class: `report-mood mood-${m.id}` }, `${m.label} ${m.count}`))),
      previousText(r) ? el("p", { class: "muted report-headline-sub" }, previousText(r)) : null,
    ].filter(Boolean)),
  ]);

  // The strip: one button per day (tap → the day's check-ins), a legend in words, and a hidden table for screen readers.
  function weekCard(r) {
    const days = weekStrip(r);
    const detail = el("div", { class: "report-day-detail", "aria-live": "polite" }, el("p", { class: "report-day-hint" }, text.stripHint));
    const bars = (d) => el("span", { class: "report-bars", "aria-hidden": "true" }, d.lighter == null
      ? [el("span", { class: "seg seg-none" })]
      : [...Array(d.lighter).fill("happier"), ...Array(d.harder).fill("harder")].map((k) => el("span", { class: `seg seg-${k}` })));
    function show(d) {
      const lines = dayMomentLines(r, d.date);
      detail.replaceChildren(...[ // a day with no check-in has no list (replaceChildren prints null as "null")
        el("p", {}, stripDayText(d)),
        lines.length ? el("ul", { class: "plain-list" }, lines.map((line) => el("li", {}, line))) : null,
      ].filter(Boolean));
    }
    const strip = el("div", { class: `report-strip${r.range === "month" ? " month" : ""}`, role: "group", "aria-label": stripLabel(r) }, days.map((d) =>
      el("button", {
        class: "report-day", type: "button", "aria-label": stripDayText(d), "data-today": d.date === r.end ? "true" : null,
        onclick: () => show(d), onmouseenter: () => show(d),
      }, [bars(d), el("span", { class: "report-day-letter" }, dayLetter(d.date)), el("span", { class: "report-day-num" }, d.date === r.end ? text.today : String(Number(d.date.slice(8))))]),
    ));
    const legend = el("p", { class: "report-legend" }, [
      el("span", {}, [el("span", { class: "key seg-happier", "aria-hidden": "true" }), text.legendHappier]),
      el("span", {}, [el("span", { class: "key seg-harder", "aria-hidden": "true" }), text.legendHarder]),
    ]);
    const table = el("table", { class: "visually-hidden" }, [
      el("caption", {}, forRange(r, text.stripCaption)),
      el("thead", {}, el("tr", {}, [el("th", { scope: "col" }, text.tableDay), el("th", { scope: "col" }, text.legendHappier), el("th", { scope: "col" }, text.legendHarder)])),
      el("tbody", {}, days.map((d) => el("tr", {}, [
        el("th", { scope: "row" }, dayTitle(d.date)),
        el("td", {}, d.lighter == null ? "" : String(d.lighter)), // an empty day stays blank, never "no check-in" (UX review, 5 Dec 2026)
        el("td", {}, d.harder == null ? "" : String(d.harder)),
      ]))),
    ]);
    return el("section", { class: "card report-week-card", "aria-labelledby": "report-week" }, [
      el("h2", { id: "report-week" }, forRange(r, text.weekTitle)), strip, legend, detail, table,
    ]);
  }

  async function load() {
    root.setAttribute("aria-busy", "true");
    root.replaceChildren(el("p", { class: "status", role: "status" }, text.loading));
    try {
      const q = new URLSearchParams(location.search); // Body's Week / Month opens the report for the span it shows
      draw(await api.report(q.get("range") === "month" ? "month" : "week", q.get("date")));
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
