// S16 Body (prompt 4-B; PRD F13; App Flow S16, §4 states). Today's watch stress timeline (15-min squares
// coloured by level, with the level in words in the detail), sleep shading, mood dots, a stepped 7-day HRV line
// and a summary card. Every value is labelled with its source ("demo"). Unstyled: the design teammate owns the look.
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { barDetail, hrvChart, latestBar, rowsOf, summaryLines } from "../body_rules.js";

const SVG = "http://www.w3.org/2000/svg";
const svg = (tag, attrs = {}, children = []) => {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  node.append(...children);
  return node;
};

export function renderBody({ api, store }) {
  const root = el("div", { class: "body-tab" });

  function loading() {
    root.setAttribute("aria-busy", "true");
    root.replaceChildren(
      el("p", { class: "status", role: "status" }, copy.body.loading),
      el("div", { class: "skeleton skeleton-chart", "aria-hidden": "true" }),
      el("div", { class: "skeleton skeleton-chart", "aria-hidden": "true" }),
    );
  }

  function sourceBadge(day) {
    return day.sources.length ? el("span", { class: "demo-badge" }, day.sources.join(", ")) : null;
  }

  // ---------- the timeline: 4 rows × 24 squares; a 44 px stepper picks one square for its detail ----------
  function timeline(day) {
    let selected = latestBar(day.bars);
    const detail = el("p", { class: "bar-detail", id: "bar-detail", "aria-live": "polite" });
    const range = el("input", { type: "range", id: "bar-pick", min: 0, max: 95, step: 1, value: selected, "aria-describedby": "bar-detail" });
    const squares = [];
    const grid = el("div", { class: "stress-grid", role: "img", "aria-label": copy.body.timelineLabel },
      rowsOf(day.bars).map((row) => el("div", { class: "stress-row" }, [
        el("span", { class: "row-label", "aria-hidden": "true" }, row.label),
        el("div", { class: "squares" }, row.bars.map((b, j) => {
          const sq = el("span", {
            class: `sq level-${b.level}${b.sleep ? " sleep" : ""}${b.mood ? " has-mood" : ""}`,
            "data-i": row.start + j,
            "aria-hidden": "true",
          }, b.mood ? el("span", { class: "mood-dot" }) : null);
          sq.addEventListener("click", () => select(row.start + j)); // pointer shortcut; the stepper is the accessible way
          squares.push(sq);
          return sq;
        })),
      ])));
    function select(i) {
      selected = Math.max(0, Math.min(95, i));
      range.value = String(selected);
      detail.textContent = barDetail(day.bars[selected]);
      for (const sq of squares) sq.classList.toggle("selected", Number(sq.dataset.i) === selected);
    }
    range.addEventListener("input", () => select(Number(range.value)));
    select(selected);
    return el("section", { class: "card", "aria-labelledby": "timeline-title" }, [
      el("h2", { id: "timeline-title" }, [copy.body.timelineTitle, sourceBadge(day)]),
      grid,
      el("p", { class: "legend" }, copy.body.legend),
      el("div", { class: "bar-picker" }, [
        el("button", { class: "icon-btn", type: "button", "aria-label": copy.body.earlier, onclick: () => select(selected - 1) }, copy.body.previous),
        el("label", { for: "bar-pick", class: "visually-hidden" }, copy.body.time),
        range,
        el("button", { class: "icon-btn", type: "button", "aria-label": copy.body.later, onclick: () => select(selected + 1) }, copy.body.next),
      ]),
      detail,
    ]);
  }

  // ---------- 7-day HRV: a stepped line; gaps break it ----------
  function hrv(day) {
    const box = config.hrvBox;
    const c = hrvChart(day.hrv, box);
    const drawing = svg("svg", { viewBox: `0 0 ${box.width} ${box.height + box.labels}`, class: "hrv-chart", role: "img", "aria-label": c.label }, [
      ...c.segments.map((seg) => svg("polyline", { points: seg.map((p) => p.join(",")).join(" "), class: "hrv-line", fill: "none" })),
      ...c.points.filter(Boolean).map((p) => svg("circle", { cx: p[0], cy: p[1], r: box.dot, class: "hrv-point" })),
      ...day.hrv.map((d, i) => svg("text", { x: box.pad + (i * (box.width - 2 * box.pad)) / 6, y: box.height + box.labelDrop, "text-anchor": "middle", class: "hrv-day" },
        [new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(new Date(`${d.date}T00:00:00Z`))])),
    ]);
    return el("section", { class: "card", "aria-labelledby": "hrv-title" }, [
      el("h2", { id: "hrv-title" }, [copy.body.hrvTitle, sourceBadge(day)]),
      drawing,
      el("p", {}, c.label),
      el("p", { class: "muted" }, copy.body.hrvNote),
      // The same numbers as a table, for screen readers.
      el("table", { class: "visually-hidden" }, [
        el("caption", {}, copy.body.hrvTable),
        el("tbody", {}, day.hrv.map((d) => el("tr", {}, [el("th", { scope: "row" }, d.date), el("td", {}, d.hrv == null ? copy.body.noReading : String(d.hrv))]))),
      ]),
    ]);
  }

  function summary(day) {
    return el("section", { class: "card", "aria-labelledby": "summary-title" }, [
      el("h2", { id: "summary-title" }, [copy.body.today, sourceBadge(day)]),
      el("dl", { class: "summary" }, summaryLines(day.summary).flatMap(([k, v]) => [el("dt", {}, k), el("dd", {}, v)])),
    ]);
  }

  function empty() {
    const btn = el("button", { class: "btn primary", type: "button" }, copy.body.loadWeek);
    const error = el("p", { class: "form-error", role: "alert", hidden: true });
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
      try {
        store.applyMe(await api.loadDemoWeek());
        await load();
      } catch (err) {
        error.textContent = err?.status ? err.message : copy.errors.connect;
        error.hidden = false;
        btn.disabled = false;
        btn.removeAttribute("aria-busy");
      }
    });
    return el("div", { class: "empty-state" }, [el("p", { class: "empty" }, copy.body.empty), btn, error]);
  }

  async function load() {
    loading();
    try {
      const day = await api.body();
      root.replaceChildren(...(day.has_data ? [timeline(day), hrv(day), summary(day)] : [empty()]));
    } catch {
      root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, copy.body.error),
        el("button", { class: "btn", type: "button", onclick: load }, copy.errors.retry),
      ]));
    } finally {
      root.removeAttribute("aria-busy");
    }
  }

  load();
  return root;
}
