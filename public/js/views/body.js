// S16 Body (PRD F13; App Flow S16, §4 states). One day at a time (today and 6 days back): BOBO's line, the day's
// numbers, the stress score as a 24-hour bar chart with sleep shading and check-in marks, then the last 7 days
// (mood, sleep, HRV). Every value is labelled with its source. Missing data is a gap, never 0. Never shows HP.
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { barDetail, DAYS_BACK, dayTitle, hrvChart, latestBar, moodLabel, shiftDay, summaryLines, weekday, wordFor } from "../body_rules.js";
import { moodTileEmote, STRESS_LOOKS } from "../pet.js";
import { petImage } from "./pet_figure.js";

const SVG = "http://www.w3.org/2000/svg";
const LEVELS = ["relaxed", "steady", "busy", "high"];
const svg = (tag, attrs = {}, children = []) => {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  node.append(...children);
  return node;
};

export function renderBody({ api, store, state, onLeave }) {
  const root = el("div", { class: "body-tab" });
  const text = copy.body;
  let shown = null; // the day on screen
  let asked = 0; // only the newest request may draw

  function loading() {
    root.replaceChildren(
      el("p", { class: "status", role: "status" }, text.loading),
      el("div", { class: "skeleton skeleton-chart", "aria-hidden": "true" }),
      el("div", { class: "skeleton skeleton-chart", "aria-hidden": "true" }),
    );
  }

  const badge = (sources) => (sources.length ? el("span", { class: "demo-badge" }, sources.join(", ")) : null);
  const petName = () => store.state.model?.pet?.name;

  // ---------- the day, BOBO's line and the check-in ----------
  function dayNav(day) {
    const go = (n) => load(shiftDay(day.date, n), n < 0 ? "day-prev" : "day-next");
    return el("nav", { class: "day-nav", "aria-label": text.days }, [
      el("button", { class: "icon-btn", type: "button", id: "day-prev", "aria-label": text.previousDay, disabled: day.date <= shiftDay(day.today, -DAYS_BACK), onclick: () => go(-1) }, text.previous),
      el("p", { class: "day-title", "aria-live": "polite" }, dayTitle(day.date, day.today)),
      el("button", { class: "icon-btn", type: "button", id: "day-next", "aria-label": text.nextDay, disabled: day.date >= day.today, onclick: () => go(1) }, text.next),
    ]);
  }

  const heroBox = el("section", { class: "card body-hero" });
  // Today uses the same current reading as Home (PRD C10); other days have no "current" reading.
  function drawHero() {
    if (!shown) return;
    const { day, switched } = shown;
    const m = store.state.model;
    const level = day.date === day.today && m?.has_watch_data ? m.stress_level : null;
    const look = STRESS_LOOKS[level] ?? STRESS_LOOKS.none;
    const lines = switched
      ? [text.noToday]
      : level ? [text.todayLine(look.word), look.line] : [day.summary.readings ? text.pastLine : text.noReadings];
    heroBox.replaceChildren(
      petImage({ emote: look.emote, name: petName(), colour: m?.pet?.colour, ring: level, size: "small", still: true }),
      el("div", {}, lines.map((line) => el("p", {}, line))),
    );
  }

  const feelLink = () => el("a", { class: "btn primary", href: "/home/mood" }, text.feel);
  const reportLink = () => el("a", { class: "btn", href: "/body/report" }, text.makeReport);

  function summary(day) {
    return el("section", { class: "card", "aria-labelledby": "summary-title" }, [
      el("h2", { id: "summary-title" }, [text.summaryTitle, badge(day.sources)]),
      el("dl", { class: "body-tiles" }, summaryLines(day.summary).map(([k, v]) => el("div", {}, [el("dt", {}, k), el("dd", {}, v)]))),
    ]);
  }

  // ---------- the stress score: 96 bars over 24 hours; a 44 px stepper picks one for its detail ----------
  function timeline(day) {
    const box = config.stressBox;
    const base = box.top + box.plot;
    let selected = latestBar(day.bars);
    const detail = el("p", { class: "bar-detail", id: "bar-detail", "aria-live": "polite" });
    const range = el("input", { type: "range", id: "bar-pick", min: 0, max: 95, step: 1, value: selected, "aria-describedby": "bar-detail" });
    const x = (i) => i * box.step;
    const cursor = svg("line", { class: "stress-cursor", y1: 0, y2: base });
    const chart = svg("svg", { viewBox: `0 0 ${box.width} ${base + box.axis}`, class: "stress-chart", role: "img", "aria-label": text.timelineLabel }, [
      ...day.bars.flatMap((b, i) => (b.sleep ? [svg("rect", { class: "sleep-band", x: x(i), y: box.top, width: box.step, height: box.plot })] : [])),
      svg("line", { class: "chart-axis", x1: 0, x2: box.width, y1: base, y2: base }),
      ...day.bars.flatMap((b, i) => {
        if (b.stress == null) return [];
        const h = Math.max(box.minBar, (b.stress / 100) * box.plot);
        return [svg("rect", { class: `level-${b.level}`, x: x(i), y: base - h, width: box.bar, height: h })];
      }),
      ...day.moods.map((m) => svg("circle", { class: "mood-mark", cx: x(m.bar), cy: box.markY, r: box.mark })),
      ...text.hours.map((h, i) => svg("text", {
        class: "chart-label", x: (i * box.width) / (text.hours.length - 1), y: base + box.axis - 3,
        "text-anchor": i === 0 ? "start" : i === text.hours.length - 1 ? "end" : "middle",
      }, [h])),
      cursor,
    ]);
    function select(i) {
      selected = Math.max(0, Math.min(95, i));
      range.value = String(selected);
      detail.textContent = barDetail(day.bars[selected]);
      cursor.setAttribute("x1", x(selected) + box.bar / 2);
      cursor.setAttribute("x2", x(selected) + box.bar / 2);
    }
    // Pointer shortcut; the stepper is the accessible way.
    const point = (e) => {
      const r = chart.getBoundingClientRect();
      select(Math.floor(((e.clientX - r.left) / r.width) * 96));
    };
    chart.addEventListener("click", point);
    chart.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") point(e); });
    range.addEventListener("input", () => select(Number(range.value)));
    select(selected);
    const key = (cls, label) => el("li", {}, [el("span", { class: `key ${cls}`, "aria-hidden": "true" }), label]);
    return el("section", { class: "card", "aria-labelledby": "timeline-title" }, [
      el("h2", { id: "timeline-title" }, [text.timelineTitle, badge(day.sources)]),
      chart,
      el("ul", { class: "chart-keys", "aria-label": text.legend }, [
        ...LEVELS.map((l) => key(`level-${l}`, wordFor(l))),
        key("sleep-band", text.sleep),
        key("mood-mark", text.checkInMark),
      ]),
      el("div", { class: "bar-picker" }, [
        el("button", { class: "icon-btn", type: "button", "aria-label": text.earlier, onclick: () => select(selected - 1) }, text.previous),
        el("label", { for: "bar-pick", class: "visually-hidden" }, text.time),
        range,
        el("button", { class: "icon-btn", type: "button", "aria-label": text.later, onclick: () => select(selected + 1) }, text.next),
      ]),
      detail,
      day.moods.length ? el("ul", { class: "plain-list day-moods" }, day.moods.map((m) => el("li", {}, [
        petImage({ emote: moodTileEmote(m.mood, m.intensity), name: petName(), size: "small", still: true }),
        text.moodAt(m.time, moodLabel(m.mood), m.intensity),
      ]))) : null,
    ]);
  }

  // ---------- 7 days: mood faces, sleep bars, a stepped HRV line. Gaps stay empty. ----------
  const centre = (i, box) => box.pad + (i * (box.width - 2 * box.pad)) / 6;
  const numbersTable = (caption, rows) => el("table", { class: "visually-hidden" }, [
    el("caption", {}, caption),
    el("tbody", {}, rows.map(([d, v]) => el("tr", {}, [el("th", { scope: "row" }, d), el("td", {}, v ?? text.noReading)]))),
  ]);

  function sleepChart(week) {
    const box = config.sleepBox;
    const max = Math.max(...week.map((d) => d.sleep_minutes ?? 0), 1);
    const plot = box.height - box.top;
    return svg("svg", { viewBox: `0 0 ${box.width} ${box.height}`, class: "week-chart", "aria-hidden": "true" }, [
      svg("line", { class: "chart-axis", x1: 0, x2: box.width, y1: box.height, y2: box.height }),
      ...week.flatMap((d, i) => {
        const cx = centre(i, box);
        const label = (y, t) => svg("text", { class: "chart-label", x: cx, y, "text-anchor": "middle" }, [t]);
        if (d.sleep_minutes == null) return [label(box.height - box.labelUp, text.gap)];
        const h = (d.sleep_minutes / max) * plot;
        const y = box.height - h;
        const r = Math.min(box.round, h);
        const [l, e] = [cx - box.bar / 2, cx + box.bar / 2];
        return [
          svg("path", { class: "sleep-bar", d: `M${l},${box.height}V${y + r}Q${l},${y} ${l + r},${y}H${e - r}Q${e},${y} ${e},${y + r}V${box.height}Z` }),
          label(y - box.labelUp, text.hoursShort(d.sleep_minutes)),
        ];
      }),
    ]);
  }

  function hrvLine(day) {
    const box = config.hrvBox;
    const c = hrvChart(day.hrv, box);
    // Labels only on the lowest, the highest and the newest reading.
    const newest = day.hrv.findLastIndex((d) => d.hrv != null);
    const labelled = new Set([day.hrv.findIndex((d) => d.hrv === c.min), day.hrv.findIndex((d) => d.hrv === c.max), newest]);
    return [
      svg("svg", { viewBox: `0 0 ${box.width} ${box.height}`, class: "week-chart", role: "img", "aria-label": c.label }, [
        ...c.segments.map((seg) => svg("polyline", { points: seg.map((p) => p.join(",")).join(" "), class: "hrv-line", fill: "none" })),
        ...c.points.filter(Boolean).map((p) => svg("circle", { cx: p[0], cy: p[1], r: box.dot, class: "hrv-point" })),
        ...c.points.flatMap((p, i) => (p && labelled.has(i) ? [svg("text", { x: p[0], y: day.hrv[i].hrv === c.min ? p[1] + box.labelDown : p[1] - box.labelUp, "text-anchor": "middle", class: "chart-label" }, [String(day.hrv[i].hrv)])] : [])),
      ]),
      el("p", { class: "muted" }, c.label),
      el("p", { class: "muted" }, text.hrvNote),
    ];
  }

  function week(day) {
    return el("section", { class: "card", "aria-labelledby": "week-title" }, [
      el("h2", { id: "week-title" }, [text.weekTitle, badge(day.week_sources)]),
      el("h3", {}, text.weekMood),
      el("ol", { class: "week-moods" }, day.week.map((d) => el("li", {}, [
        el("span", { class: "week-day" }, weekday(d.date)),
        d.mood
          ? petImage({ emote: moodTileEmote(d.mood, d.intensity), name: petName(), size: "small", still: true })
          : el("span", { class: "week-gap", "aria-hidden": "true" }, text.gap),
        el("span", { class: "visually-hidden" }, d.mood ? text.moodOn(moodLabel(d.mood), d.intensity) : text.noReading),
      ]))),
      el("h3", {}, text.weekSleep),
      sleepChart(day.week),
      numbersTable(text.sleepTable, day.week.map((d) => [dayTitle(d.date), d.sleep_minutes == null ? null : text.hoursShort(d.sleep_minutes)])),
      el("h3", {}, text.weekHrv),
      ...hrvLine(day),
      numbersTable(text.hrvTable, day.hrv.map((d) => [dayTitle(d.date), d.hrv])),
    ]);
  }

  function empty() {
    const btn = el("button", { class: "btn primary", type: "button" }, text.loadWeek);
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
    return el("div", { class: "empty-state" }, [el("p", { class: "empty" }, text.empty), btn, error, feelLink(), reportLink()]);
  }

  async function load(date, focusId) {
    const mine = ++asked;
    root.setAttribute("aria-busy", "true");
    if (!shown) loading();
    try {
      let day = await api.body(date);
      // Nothing yet today: open the newest day that has readings.
      const switched = !date && day.summary.readings === 0 && !!day.latest && day.latest !== day.date;
      if (switched) day = await api.body(day.latest);
      if (mine !== asked) return;
      shown = { day, switched };
      drawHero();
      const note = el("p", { class: "muted" }, text.healthNote);
      root.replaceChildren(...(day.has_data || day.date !== day.today
        ? [
          dayNav(day), heroBox, el("div", { class: "actions body-actions" }, [feelLink(), reportLink()]), summary(day),
          ...(day.summary.readings || day.moods.length ? [timeline(day)] : []), week(day), note,
        ]
        : [empty(), note]));
      if (focusId) root.querySelector(`#${focusId}`)?.focus({ preventScroll: true });
    } catch {
      if (mine !== asked) return;
      shown = null;
      root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, text.error),
        el("button", { class: "btn", type: "button", onclick: () => load(date) }, copy.errors.retry),
      ]));
    } finally {
      if (mine === asked) root.removeAttribute("aria-busy");
    }
  }

  onLeave(store.subscribe(drawHero));
  if (!store.state.model) store.load({ userId: state.user?.id });
  load();
  return root;
}
