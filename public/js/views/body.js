// S16 Body (PRD F13; App Flow S16, §4 states). Layout: the UI/UX canvas Body boards (3 Dec, UI · C34 / C37).
// Day: day stepper (today and 6 days back), "Your stress today" with a 5-step scale and the calmest / busiest
// times, "How you felt", stress through the day (hourly bars), sleep and steps, the watch sync row.
// Week / Month: days you cared for BOBO, how you felt, sleep, HRV and stress average.
// Every watch value carries its source (demo). Missing data is a gap, never 0. Never shows HP.
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el, tabKeys } from "../dom.js";
import { DAYS_BACK, dayTitle, minutesText, moodLabel, shiftDay, weekday } from "../body_rules.js";
import { AGENDA_STATUS, bodyQuery, canStep, windowEnd } from "../agenda_rules.js";
import { MOODS, STRESS_LOOKS, stressLevel } from "../pet.js";
import { petImage } from "./pet_figure.js";

const mean = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
const lookFor = (level) => STRESS_LOOKS[level] ?? STRESS_LOOKS.none; // 5 levels, as the server (PRD F13)

export function renderBody({ api, store, state, onLeave, toast }) {
  const outer = el("div", { class: "body-tab" });
  const root = el("div", { class: "body-day", id: "body-panel", role: "tabpanel" });
  const text = copy.body;
  const rangeText = copy.bodyRange;
  // Home's week strip opens /body?range=month&date=YYYY-MM-DD: Month, with that day selected (7 Dec 2026).
  const query = bodyQuery(location.search);
  let range = query.range;
  let selected = query.date; // Month: the day whose agenda shows under the calendar
  let shown = null; // the day on screen
  let asked = 0; // only the newest request may draw

  function loading() {
    root.replaceChildren(
      el("p", { class: "status", role: "status" }, text.loading),
      el("div", { class: "skeleton skeleton-chart", "aria-hidden": "true" }),
      el("div", { class: "skeleton skeleton-chart", "aria-hidden": "true" }),
    );
  }

  const badge = (sources) => (sources?.length ? el("span", { class: "demo-badge" }, sources.join(", ")) : null);
  const petName = () => store.state.model?.pet?.name;
  const moodBlob = (mood, size = "") => el("span", { class: `blob ${size} blob-${mood}`, "aria-hidden": "true" },
    petImage({ emote: MOODS.find((m) => m.id === mood)?.emote ?? 18, name: petName(), colour: store.state.model?.pet?.colour, size: "small", still: true }));
  // 5 Dec: only Week and Month have a report, for the span they show (one day is too little to see why).
  const reportLink = (label, range, date) => el("a", { class: "btn btn-s", href: `/body/report?range=${range}&date=${date}` }, label);
  const sec = (id, title, extra) => el("div", { class: "sec-row" }, [el("h2", { class: "sec", id }, title), extra ?? null]);

  // ---------- Day: the stepper ----------
  function dayNav(day) {
    const go = (n) => load(shiftDay(day.date, n), n < 0 ? "day-prev" : "day-next");
    return el("nav", { class: "day-nav", "aria-label": text.days }, [
      el("button", { class: "ib", type: "button", id: "day-prev", "aria-label": text.previousDay, disabled: day.date <= shiftDay(day.today, -DAYS_BACK), onclick: () => go(-1) }, el("span", { "aria-hidden": "true" }, text.previous)),
      el("p", { class: "day-title", "aria-live": "polite" }, dayTitle(day.date, day.today)),
      el("button", { class: "ib", type: "button", id: "day-next", "aria-label": text.nextDay, disabled: day.date >= day.today, onclick: () => go(1) }, el("span", { "aria-hidden": "true" }, text.next)),
    ]);
  }

  // ---------- Day: "Your stress today" (today uses the same current reading as Home, PRD C10) ----------
  const heroBox = el("section", { class: "card stress-card", "aria-labelledby": "stress-title" });
  function drawHero() {
    if (!shown) return;
    const { day, switched } = shown;
    const m = store.state.model;
    const isToday = day.date === day.today;
    const live = isToday && m?.has_watch_data;
    const value = live && m.stress_value != null ? m.stress_value : mean(day.bars.map((b) => b.stress).filter((v) => v != null));
    const level = live ? m.stress_level : stressLevel(value);
    const look = lookFor(level);
    const line = switched ? text.noToday : value == null ? text.noReadings : isToday ? look.line : text.pastLine;
    const s = day.summary;
    const when = (label, at, cls) => el("div", { class: `when ${cls}` }, [
      el("span", { class: "when-icon", "aria-hidden": "true" }, text.whenIcon[cls]),
      el("div", {}, [el("p", { class: "hint" }, label), el("b", {}, at?.time ?? text.gap)]),
    ]);
    heroBox.replaceChildren(
      el("div", { class: "row stress-top" }, [
        el("div", {}, [
          el("p", { class: "lbl", id: "stress-title" }, [isToday ? text.stressToday : text.stressDay, " ", badge(day.sources)]),
          el("p", { class: "h stress-word" }, look.word),
        ]),
        el("span", { class: "stress-face" }, petImage({ emote: look.emote, name: petName(), colour: m?.pet?.colour, ring: value == null ? null : level, size: "small", still: true })),
      ]),
      el("p", { class: "hint" }, line),
      el("div", { class: "stress-scale", role: "img", "aria-label": text.scaleLabel(look.word, value) }, [
        el("div", { class: "segs", "aria-hidden": "true" }, ["relaxed", "calm", "steady", "busy", "high"].map((l) => el("span", { class: `seg level-${l}` }))),
        value == null ? null : el("span", { class: "marker", "aria-hidden": "true", style: `left:${Math.max(0, Math.min(100, value))}%` }),
        el("div", { class: "row", "aria-hidden": "true" }, [el("span", { class: "hint" }, text.scaleLow), el("span", { class: "hint" }, text.scaleHigh)]),
      ]),
      el("div", { class: "when-grid" }, [when(text.calmest, s.calmest, "calm"), when(text.busiest, s.busiest, "busy")]),
    );
  }

  // ---------- Day: how you felt (the day's latest check-in) ----------
  function felt(day) {
    const last = day.moods.at(-1);
    return el("section", { class: "card", "aria-labelledby": "felt-title" }, [
      sec("felt-title", text.felt, el("a", { class: "text-link", href: "/home/mood" }, text.checkIn)),
      last
        ? el("div", { class: "row felt-row" }, [
            moodBlob(last.mood),
            el("div", {}, [el("p", { class: "felt-word" }, text.feltLine(moodLabel(last.mood), last.intensity)), el("p", { class: "hint" }, text.feltWhen(last.time))]),
          ])
        : el("p", { class: "hint" }, text.noFelt),
    ]);
  }

  // ---------- Day: stress through the day, one bar an hour (the 15-minute readings averaged) ----------
  function hourly(day) {
    const hours = Array.from({ length: 24 }, (_, h) => {
      const q = day.bars.slice(h * 4, h * 4 + 4);
      const v = mean(q.map((b) => b.stress).filter((x) => x != null));
      return { h, time: `${String(h).padStart(2, "0")}:00`, stress: v, level: stressLevel(v), sleep: q.some((b) => b.sleep) };
    });
    const read = hours.filter((x) => x.stress != null);
    const counts = {};
    for (const x of read) counts[x.level] = (counts[x.level] ?? 0) + 1;
    const most = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
    const top = read.reduce((a, b) => (b.stress > (a?.stress ?? -1) ? b : a), null);
    const box = config.hourChart;
    const label = read.length ? text.hourLabel(read[0].time, read.at(-1).time, lookFor(most).word, top?.time) : text.hourNone;
    return el("section", { class: "card", "aria-labelledby": "hours-title" }, [
      sec("hours-title", text.hourTitle),
      el("div", { class: "hour-bars", role: "img", "aria-label": label, style: `height:${box.height}px` }, hours.map((x) => el("span", {
        class: `hour-bar ${x.stress == null ? (x.sleep ? "sleep" : "gap") : `level-${x.level}`}`,
        style: `height:${x.stress == null ? box.min : Math.round(box.min + (x.stress / 100) * (box.height - box.min))}px`,
      }))),
      el("div", { class: "row hour-axis", "aria-hidden": "true" }, text.hours.map((h) => el("span", { class: "hint" }, h))),
      read.length ? el("table", { class: "visually-hidden" }, [
        el("caption", {}, text.hourTable),
        el("tbody", {}, read.map((x) => el("tr", {}, [el("th", { scope: "row" }, x.time), el("td", {}, `${lookFor(x.level).word} (${x.stress})`)]))),
      ]) : null,
    ]);
  }

  const stat = (cls, label, value, unit, hint) => el("div", { class: `card bstat ${cls}` }, [
    el("p", { class: "stat-label" }, label),
    el("p", {}, [el("span", { class: "h stat-value" }, value), ...(unit ? [" ", el("span", { class: "muted" }, unit)] : [])]),
    el("p", { class: "hint" }, hint),
  ]);

  function dayStats(day) {
    const s = day.summary;
    return el("div", { class: "stat-pair" }, [
      stat("sleep", text.sleep, s.sleep_minutes == null ? text.gap : minutesText(s.sleep_minutes), null, s.sleep_minutes == null ? text.sleepHint : text.fromWatch),
      stat("steps", text.steps, s.steps == null ? text.gap : s.steps.toLocaleString("en-US"), null, s.steps == null ? text.stepsHint : text.fromWatch),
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
    return el("div", { class: "empty-state" }, [
      el("p", { class: "empty" }, text.empty), btn, error,
      el("a", { class: "btn btn-s", href: "/home/mood" }, text.feel),
    ]);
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
      drawSync();
      const note = el("p", { class: "hint health-note" }, text.healthNote);
      root.replaceChildren(...(day.has_data || day.date !== day.today
        ? [dayNav(day), heroBox, felt(day), hourly(day), dayStats(day), note]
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

  // ---------- Day / Week / Month (GET /api/body?range=) ----------
  const tabs = el("div", { class: "range-tabs", role: "tablist", "aria-label": rangeText.tabsLabel }, config.bodyRanges.map((r) => el("button", {
    class: "range-tab", type: "button", role: "tab", id: `range-${r}`, "aria-controls": "body-panel", "aria-selected": String(r === range), tabindex: r === range ? "0" : "-1",
    onclick: () => pick(r),
  }, rangeText.tabs[r])));

  tabs.addEventListener("keydown", (e) => tabKeys(e, tabs));

  function pick(r) {
    range = r;
    for (const b of tabs.querySelectorAll(".range-tab")) {
      b.setAttribute("aria-selected", String(b.id === `range-${r}`));
      b.setAttribute("tabindex", b.id === `range-${r}` ? "0" : "-1");
    }
    root.setAttribute("aria-labelledby", `range-${r}`);
    if (r !== "month") keepUrl(null);
    if (r === "day") return load(shown?.day.date);
    loadRange(r, r === "month" ? monthEndFor(selected) : undefined);
  }

  // The URL says which day is selected, so a refresh or Back opens the same day (history.replaceState).
  function keepUrl(date) {
    const url = date ? `/body?range=month&date=${date}` : "/body";
    if (location.pathname + location.search !== url) history.replaceState(history.state, "", url);
  }
  let knownToday = null; // the server's today (BOBO's clock), from the last Week / Month answer
  const monthEndFor = (date) => (date && knownToday ? windowEnd(date, knownToday) : undefined);

  async function loadRange(r, date, focusId) {
    const mine = ++asked;
    root.setAttribute("aria-busy", "true");
    root.replaceChildren(el("p", { class: "status", role: "status" }, text.loading));
    try {
      let data = await api.bodyRange(r, date);
      knownToday = data.today;
      // Opened with a day that isn't in this window (e.g. from a link): fetch the window that holds it.
      if (r === "month" && selected && !date) {
        const end = windowEnd(selected, data.today);
        if (end !== data.date && canReach(end, data.today)) data = await api.bodyRange(r, end);
        else if (end !== data.date) selected = null;
      }
      if (mine !== asked) return;
      root.replaceChildren(...rangeView(data).filter(Boolean));
      if (focusId) root.querySelector(`#${focusId}`)?.focus({ preventScroll: true });
    } catch {
      if (mine !== asked) return;
      root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, text.error),
        el("button", { class: "btn", type: "button", onclick: () => loadRange(r, date) }, copy.errors.retry),
      ]));
    } finally {
      if (mine === asked) root.removeAttribute("aria-busy");
    }
  }

  function rangeView(data) {
    const days = data.days;
    const month = data.range === "month";
    const label = (d) => (month ? String(Number(d.date.slice(8))) : weekday(d.date));
    const nums = (k) => days.map((d) => d[k]).filter((v) => v != null);
    const firstMood = days.find((d) => d.mood)?.mood; // the legend shows one of this span's own faces
    const hrv = nums("hrv");
    const stress = mean(nums("avg_stress"));
    const sleep = nums("sleep_minutes");

    // 4 Dec: one calendar, not two ("Days you cared for BOBO" + "How you felt" repeated the same days): the mood face
    // from that day's check-in, and a ✓ badge on days you cared for BOBO.
    const face = (d) => [
      el("span", { class: "day-face" }, [
        d.mood ? moodBlob(d.mood, "blob-sm") : el("span", { class: "blob-empty blob-sm", "aria-hidden": "true" }),
        d.cared ? el("span", { class: "day-cared", "aria-hidden": "true" }, rangeText.caredMark) : null,
      ]),
      el("span", { class: "dot-day hint", "aria-hidden": "true" }, label(d)),
    ];
    // Month (7 Dec 2026): every day is a button, with or without a record; the agenda of the picked day shows
    // under the calendar. Today has a ring; the selected day is filled (as Home's week strip).
    if (month) {
      const inSpan = (x) => x && x >= days[0].date && x <= days.at(-1).date;
      if (!inSpan(selected)) selected = inSpan(data.today) ? data.today : days[0].date;
      keepUrl(selected);
    }
    const cell = (d) => {
      if (!month) return el("li", { "aria-label": `${rangeText.dayLabel(d.date, d.mood ? moodLabel(d.mood) : null, null, null)}${d.cared ? `, ${rangeText.caredShort}` : ""}` }, face(d));
      const btn = el("button", {
        type: "button", class: `day-pick${d.date === data.today ? " is-today" : ""}${d.date === selected ? " is-selected" : ""}`,
        "data-date": d.date, "aria-pressed": String(d.date === selected),
        "aria-label": `${rangeText.pickDay(d.date, data.today, false, d.mood ? moodLabel(d.mood) : null)}${d.cared ? `, ${rangeText.caredShort}` : ""}`,
        onclick: () => choose(d.date),
      }, face(d));
      return el("li", {}, btn);
    };
    const grid = el("ol", { class: `day-dots${month ? " month" : ""}` }, days.map(cell));
    const agendaBox = month ? el("section", { class: "card agenda-card", id: "agenda", "aria-labelledby": "agenda-title", "aria-live": "polite" }) : null;
    function choose(date) {
      selected = date;
      for (const b of grid.querySelectorAll(".day-pick")) {
        const on = b.dataset.date === date;
        b.classList.toggle("is-selected", on);
        b.setAttribute("aria-pressed", String(on));
      }
      keepUrl(date);
      loadAgenda(agendaBox, date, data.today);
    }
    if (month) loadAgenda(agendaBox, selected, data.today);

    const feltCard = el("section", { class: "card", "aria-labelledby": "felt-week" }, [
      el("h2", { class: "sec", id: "felt-week" }, rangeText.feltTitle),
      grid,
      // yj 5 Dec (option A): the legend explains both marks; no "N days without a check-in" line (PRD D23).
      el("div", { class: "day-legend" }, [
        firstMood ? el("p", { class: "hint" }, [moodBlob(firstMood, "blob-xs"), ` ${rangeText.feltLegend}`]) : null,
        el("p", { class: "hint" }, [el("span", { class: "day-cared inline", "aria-hidden": "true" }, rangeText.caredMark), ` ${rangeText.caredLegend}`]),
        month ? el("p", { class: "hint" }, [el("span", { class: "today-ring", "aria-hidden": "true" }), ` ${rangeText.todayLegend}`]) : null,
      ]),
    ]);

    // Sleep: one column a day for a week; the month shows the average only (30 columns don't fit a phone).
    let sleepCard;
    if (!month) {
      const max = Math.max(...sleep, 1);
      const table = el("table", { class: "sleep-table", hidden: true }, [
        el("caption", { class: "visually-hidden" }, text.sleepTable),
        el("tbody", {}, days.map((d) => el("tr", {}, [el("th", { scope: "row" }, dayTitle(d.date)), el("td", {}, d.sleep_minutes == null ? text.noReading : minutesText(d.sleep_minutes))]))),
      ]);
      const toggle = el("button", { class: "btn btn-g table-toggle", type: "button", "aria-expanded": "false", onclick: () => {
        table.hidden = !table.hidden;
        toggle.setAttribute("aria-expanded", String(!table.hidden));
        toggle.textContent = table.hidden ? rangeText.viewTable : rangeText.hideTable;
      } }, rangeText.viewTable);
      sleepCard = el("section", { class: "card", "aria-labelledby": "sleep-week" }, [
        sec("sleep-week", rangeText.sleepTitle, el("span", { class: "tag" }, rangeText.hoursTag)),
        el("div", { class: "sleep-cols", "aria-hidden": "true" }, days.map((d) => el("div", { class: "sleep-col" }, [
          el("span", { class: "sleep-val" }, d.sleep_minutes == null ? text.gap : text.hoursShort(d.sleep_minutes)),
          el("span", { class: `sleep-track${d.sleep_minutes == null ? " none" : ""}` },
            d.sleep_minutes == null ? null : el("span", { class: "sleep-fill", style: `height:${Math.max(6, Math.round((d.sleep_minutes / max) * 100))}%` })),
          el("span", { class: "hint" }, weekday(d.date)),
        ]))),
        toggle,
        table,
      ]);
    }

    // ‹ › step one span (7 or 30 days); never past today, never more than bodyRangeBackDays back.
    // Month also steps ahead, up to a year (7 Dec 2026: future reminders show as Upcoming); Week stops at today.
    const step = days.length;
    const go = (n) => {
      const to = shiftDay(data.date, n * step);
      loadRange(data.range, !month && to > data.today ? data.today : to, n < 0 ? "day-prev" : "day-next");
    };
    const nav = el("nav", { class: "day-nav", "aria-label": rangeText.spans[data.range] }, [
      el("button", { class: "ib", type: "button", id: "day-prev", "aria-label": rangeText.earlier[data.range], disabled: shiftDay(data.date, -step) < shiftDay(data.today, -config.bodyRangeBackDays), onclick: () => go(-1) }, el("span", { "aria-hidden": "true" }, text.previous)),
      el("p", { class: "day-title range-title", "aria-live": "polite" }, rangeText.span(days[0].date, days.at(-1).date)),
      el("button", { class: "ib", type: "button", id: "day-next", "aria-label": rangeText.later[data.range], disabled: month ? !canStep(data.date, data.today, 1) : data.date >= data.today, onclick: () => go(1) }, el("span", { "aria-hidden": "true" }, text.next)),
    ]);

    return [
      nav,
      feltCard,
      agendaBox,
      sleepCard ?? null,
      el("div", { class: "stat-pair" }, [
        month ? stat("sleep", text.sleep, sleep.length ? minutesText(mean(sleep)) : text.gap, null, sleep.length ? text.fromWatch : text.sleepHint) : null,
        stat("hrv", rangeText.hrvTitle, hrv.length ? rangeText.hrvSpan(Math.min(...hrv), Math.max(...hrv)) : text.gap, hrv.length ? rangeText.msUnit : null, rangeText.readings(hrv.length, data.range)),
        stat("stress", rangeText.stressAvg, stress == null ? text.gap : lookFor(stressLevel(stress)).word, null, text.fromWatch),
      ]),
      data.connected ? null : el("p", { class: "hint" }, rangeText.notConnected),
      data.date > data.today ? null : reportLink(month ? rangeText.makeMonthly : rangeText.makeWeekly, data.range, data.date), // no report of days to come
      el("p", { class: "hint health-note" }, text.healthNote),
    ];
  }

  // A window ‹ › could reach: 90 days back (as ‹), up to a year ahead (as ›).
  const canReach = (end, today) => (end <= today ? end >= shiftDay(today, -config.bodyRangeBackDays) : end <= shiftDay(today, 365));

  // ---------- Month: the selected day's agenda (GET /api/agenda): reminders, check-ins, memories; no care logs ----------
  let agendaAsked = 0;
  async function loadAgenda(box, date, today) {
    const mine = ++agendaAsked;
    const head = el("div", { class: "sec-row" }, [
      el("h2", { class: "sec", id: "agenda-title" }, rangeText.agendaTitle(date)),
      date === today ? el("span", { class: "tag" }, rangeText.todayTag) : null,
    ]);
    box.setAttribute("aria-busy", "true");
    box.replaceChildren(head, el("p", { class: "status", role: "status" }, rangeText.agendaLoading));
    try {
      const a = await api.agenda(date);
      if (mine !== agendaAsked) return;
      box.replaceChildren(head, ...agendaBody(a).filter(Boolean)); // replaceChildren would print null as "null"
    } catch {
      if (mine !== agendaAsked) return;
      box.replaceChildren(head, el("div", { class: "status", role: "alert" }, [
        el("p", {}, rangeText.agendaError),
        el("button", { class: "btn", type: "button", onclick: () => loadAgenda(box, date, today) }, copy.errors.retry),
      ]));
    } finally {
      if (mine === agendaAsked) box.removeAttribute("aria-busy");
    }
  }

  function agendaBody(a) {
    const later = a.date >= a.today;
    const addLink = later ? el("a", { class: "text-link", href: "/home" }, rangeText.addReminder) : null;
    if (!a.reminders.length && !a.checkins.length && !a.memories.length) {
      return [el("p", { class: "empty" }, a.date > a.today ? rangeText.emptyFuture : rangeText.emptyDay), addLink].filter(Boolean);
    }
    const group = (title, items) => (items.length ? el("div", { class: "agenda-group" }, [
      el("h3", { class: "lbl" }, title),
      el("ul", { class: "agenda-list" }, items),
    ]) : null);
    const time = (t) => el("b", { class: "agenda-time" }, t);
    return [
      group(rangeText.remindersTitle, a.reminders.map((r) => el("li", { class: "agenda-item" }, [
        time(r.time),
        el("span", { class: "agenda-what" }, [r.title, r.kind === "custom" ? el("span", { class: "agenda-mine hint" }, ` · ${rangeText.yours}`) : null]),
        el("span", { class: `agenda-status status-${r.status}` }, AGENDA_STATUS[r.status] ?? r.status),
      ]))),
      group(rangeText.checkinsTitle, a.checkins.map((c) => el("li", { class: "agenda-item" }, [
        time(c.time), moodBlob(c.mood, "blob-xs"), el("span", { class: "agenda-what" }, rangeText.feltAt(moodLabel(c.mood), c.intensity)),
      ]))),
      group(rangeText.memoriesTitle, a.memories.map((m) => el("li", { class: "agenda-item" }, [
        m.mood ? moodBlob(m.mood, "blob-xs") : null,
        el("a", { class: "agenda-what text-link", href: `/memories/${m.id}` }, m.title),
      ]))),
      a.date < a.today ? el("p", { class: "hint" }, rangeText.pastNote) : addLink,
    ];
  }

  // ---------- BOBO noticed: detected workouts / sleep → Log it or Not me (POST /api/detected/:id) ----------
  const noticed = el("div", { class: "noticed" });
  async function loadDetected() {
    try {
      const r = await api.detected();
      noticed.replaceChildren(...r.detected.map((d) => {
        const card = el("section", { class: "card detected-card", "aria-label": rangeText.noticedLabel }, [
          el("h2", { class: "sec" }, rangeText.noticed),
          el("p", {}, rangeText.detected(d.kind, d.minutes, d.start_at, store.state.model?.settings?.timezone)),
        ]);
        const act = async (action, btn) => {
          for (const b of card.querySelectorAll("button")) b.disabled = true;
          try {
            const res = await api.actOnDetected(d.id, action);
            if (res.pet) store.load({ userId: state.user?.id });
            toast(action === "confirm" ? rangeText.logged(d.kind) : rangeText.dismissed);
            card.remove();
          } catch (err) {
            toast(err?.status ? err.message : copy.errors.connect);
            for (const b of card.querySelectorAll("button")) b.disabled = false;
            btn.focus();
          }
        };
        card.append(el("div", { class: "chip-row" }, [
          el("button", { class: "chip on", type: "button", onclick: (e) => act("confirm", e.currentTarget) }, rangeText.logIt),
          el("button", { class: "chip", type: "button", onclick: (e) => act("dismiss", e.currentTarget) }, rangeText.notMe),
        ]));
        return card;
      }));
    } catch {
      noticed.replaceChildren(); // optional card: nothing shown when it can't load
    }
  }

  // ---------- Watch row: latest reading, Manage devices, Sync (the simulator loads the demo week) ----------
  const syncText = el("span", {});
  const syncBtn = el("button", { class: "chip", type: "button", onclick: () => sync() }, text.sync);
  function drawSync() {
    const latest = shown?.day.latest;
    syncText.textContent = text.syncLine(latest ? dayTitle(latest, shown.day.today) : null);
  }
  async function sync() {
    syncBtn.disabled = true;
    syncBtn.setAttribute("aria-busy", "true");
    try {
      store.applyMe(await api.loadDemoWeek());
      toast(copy.devices.synced);
    } catch (err) {
      // 409: the demo week is already loaded, so the watch is up to date (same as S28).
      if (err?.status !== 409) toast(err?.status ? err.message : copy.errors.connect);
      else toast(copy.devices.upToDate);
    } finally {
      syncBtn.disabled = false;
      syncBtn.removeAttribute("aria-busy");
    }
    if (range === "day") load(shown?.day.date);
    else loadRange(range);
  }
  const syncRow = el("div", { class: "sync-row" }, [
    el("span", { class: "sync-icon", "aria-hidden": "true" }, copy.devices.watchIcon),
    el("a", { class: "sync-link", href: "/settings/devices" }, [syncText, el("b", {}, rangeText.manage)]),
    syncBtn,
  ]);
  drawSync();

  outer.append(tabs, root, noticed, syncRow);
  root.setAttribute("aria-labelledby", `range-${range}`);

  onLeave(store.subscribe(drawHero));
  if (!store.state.model) store.load({ userId: state.user?.id });
  if (range === "day") load();
  else loadRange(range);
  loadDetected();
  return outer;
}
