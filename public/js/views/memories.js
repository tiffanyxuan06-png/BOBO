// S11 Memories timeline, S12 Memory detail and the S9 Save memory card (prompt 3-C).
// App Flow S9, S11, S12, Journey 9, §4 states; PRD F08. Unstyled on purpose: the design teammate owns the look.
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { MOODS } from "../pet.js";
import {
  canSaveMemory, draftFromSuggestion, formatMemoryDate, groupByDate, memoriesPath, memoryErrors, moodTag,
  TEXT_MAX, TITLE_MAX,
} from "../memory_rules.js";
import { petImage } from "./pet_figure.js";

const message = (err) => (err?.status ? err.message : copy.errors.offline);

// ---------- shared: title / text / mood fields with errors under each field ----------

function memoryForm({ draft, idPrefix, submitLabel, onSubmit, onCancel, cancelLabel = copy.memories.cancel }) {
  const title = el("input", { id: `${idPrefix}-title`, name: "title", maxlength: TITLE_MAX, value: draft.title ?? "", "aria-describedby": `${idPrefix}-title-error` });
  const text = el("textarea", { id: `${idPrefix}-text`, name: "text", rows: 4, maxlength: TEXT_MAX, "aria-describedby": `${idPrefix}-text-error` });
  text.value = draft.text ?? "";
  const mood = el("select", { id: `${idPrefix}-mood`, name: "mood" }, [
    el("option", { value: "" }, copy.memories.noMood),
    ...MOODS.map((m) => el("option", { value: m.id, selected: draft.mood === m.id }, m.label)),
  ]);
  const titleError = el("p", { class: "field-error", id: `${idPrefix}-title-error`, hidden: true });
  const textError = el("p", { class: "field-error", id: `${idPrefix}-text-error`, hidden: true });
  const formError = el("p", { class: "form-error", role: "alert", hidden: true });
  const save = el("button", { class: "btn primary", type: "submit" }, submitLabel);

  const values = () => ({ title: title.value, text: text.value, mood: mood.value || null });
  function refresh() {
    const errors = memoryErrors(values());
    for (const [input, box, key] of [[title, titleError, "title"], [text, textError, "text"]]) {
      const show = input.dataset.touched && errors[key];
      box.textContent = show || "";
      box.hidden = !show;
      if (show) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    save.disabled = !canSaveMemory(values()) || save.hasAttribute("aria-busy");
  }
  for (const input of [title, text]) {
    input.addEventListener("input", () => { input.dataset.touched = "1"; formError.hidden = true; refresh(); });
    input.addEventListener("blur", () => { input.dataset.touched = "1"; refresh(); });
  }

  const form = el("form", { class: "form memory-form", novalidate: true }, [
    el("div", { class: "field" }, [el("label", { for: title.id }, copy.memories.title), title, titleError]),
    el("div", { class: "field" }, [el("label", { for: text.id }, copy.memories.text), text, textError]),
    el("div", { class: "field" }, [el("label", { for: mood.id }, copy.memories.mood), mood]),
    formError,
    el("div", { class: "actions" }, [
      save,
      onCancel ? el("button", { class: "btn", type: "button", onclick: onCancel }, cancelLabel) : null,
    ]),
  ]);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!canSaveMemory(values())) return;
    save.setAttribute("aria-busy", "true");
    save.disabled = true;
    formError.hidden = true;
    try {
      await onSubmit(values());
    } catch (err) {
      formError.textContent = message(err);
      formError.hidden = false;
      if (err?.field === "title" || err?.field === "text") (err.field === "title" ? title : text).focus();
    } finally {
      save.removeAttribute("aria-busy");
      refresh();
    }
  });
  refresh();
  queueMicrotask(() => title.focus({ preventScroll: true }));
  return form;
}

// ---------- S9: Save memory card (inside Chat) ----------

/** "Save this little win?" with Save / Edit / Not now. Nothing is saved without a tap (PRD F08). */
export function saveMemoryCard({ api, suggestion, onDone }) {
  const draft = draftFromSuggestion(suggestion);
  const card = el("section", { class: "memory-card", "aria-labelledby": `memory-q-${draft.source_message_id}` });
  const status = el("p", { role: "status", class: "visually-hidden" });

  async function save(values) {
    await api.saveMemory({ ...values, source_message_id: draft.source_message_id });
    card.replaceChildren(el("p", {}, [copy.memories.saved, " ", el("a", { href: "/memories" }, copy.memories.seeAll)]));
    onDone?.("saved");
  }

  function showSummary() {
    const error = el("p", { class: "form-error", role: "alert", hidden: true });
    const saveBtn = el("button", { class: "btn primary", type: "button" }, copy.memories.save);
    saveBtn.addEventListener("click", async () => {
      saveBtn.disabled = true;
      saveBtn.setAttribute("aria-busy", "true");
      try {
        await save({ title: draft.title, text: draft.text, mood: null });
      } catch (err) {
        error.textContent = message(err);
        error.hidden = false;
        saveBtn.disabled = false;
        saveBtn.removeAttribute("aria-busy");
      }
    });
    card.replaceChildren(
      el("p", { class: "memory-q", id: `memory-q-${draft.source_message_id}` }, copy.memories.saveQuestion),
      el("blockquote", { class: "memory-summary" }, draft.text),
      el("div", { class: "actions" }, [
        saveBtn,
        el("button", { class: "btn", type: "button", onclick: showEdit }, copy.memories.edit),
        // Not now: discards the suggestion. No request, so no row (PRD F08, TRD §14 F08).
        el("button", { class: "btn", type: "button", onclick: () => { card.remove(); onDone?.("not_now"); } }, copy.memories.notNow),
      ]),
      error,
      status,
    );
  }

  function showEdit() {
    card.replaceChildren(
      el("p", { class: "memory-q", id: `memory-q-${draft.source_message_id}` }, copy.memories.editTitle),
      memoryForm({ draft, idPrefix: `s9-${draft.source_message_id}`, submitLabel: copy.memories.save, onSubmit: save, onCancel: showSummary }),
    );
  }

  showSummary();
  return card;
}

// ---------- S11: Memories timeline ----------

export function renderMemories({ api }) {
  const filters = { q: "", mood: null, thisWeek: false };

  const search = el("input", { id: "memory-search", type: "search", name: "q", autocomplete: "off", maxlength: config.searchMax });
  const chips = el("div", { class: "chips", role: "group", "aria-label": copy.memories.filters });
  const results = el("div", { class: "memory-results", "aria-live": "polite" });

  function chip(label, pressed, onClick) {
    return el("button", { class: "btn chip", type: "button", "aria-pressed": String(pressed), onclick: onClick }, label);
  }
  function drawChips() {
    chips.replaceChildren(
      chip(copy.memories.thisWeek, filters.thisWeek, () => { filters.thisWeek = !filters.thisWeek; drawChips(); load(); }),
      ...MOODS.map((m) => chip(m.label, filters.mood === m.id, () => {
        filters.mood = filters.mood === m.id ? null : m.id;
        drawChips();
        load();
      })),
    );
  }

  function memoryItem(m) {
    const tag = moodTag(m);
    return el("li", {}, el("a", { class: "memory-item", href: `/memories/${m.id}` }, [
      tag ? petImage({ emote: tag.emote, size: "small", still: true }) : null,
      el("span", { class: "memory-item-text" }, [
        el("strong", {}, m.title),
        tag ? el("span", { class: `mood-tag mood-${tag.source}` }, tag.text) : null,
      ]),
    ]));
  }

  let requestId = 0;
  async function load() {
    const mine = ++requestId;
    results.setAttribute("aria-busy", "true");
    results.replaceChildren(el("p", { role: "status", class: "status" }, copy.memories.loading));
    try {
      const { memories } = await api.memories(memoriesPath(filters));
      if (mine !== requestId) return; // a newer search replaced this one
      const filtered = filters.q.trim() || filters.mood || filters.thisWeek;
      if (!memories.length) {
        results.replaceChildren(el("p", { class: "empty" }, filtered ? copy.memories.noMatch : copy.memories.empty));
      } else {
        results.replaceChildren(...groupByDate(memories).map((g) =>
          el("section", { class: "memory-day", "aria-label": formatMemoryDate(g.date) }, [
            el("h3", {}, formatMemoryDate(g.date)),
            el("ul", { class: "list" }, g.memories.map(memoryItem)),
          ])));
      }
    } catch (err) {
      if (mine !== requestId) return;
      results.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, copy.memories.loadError),
        el("button", { class: "btn", type: "button", onclick: load }, copy.errors.retry),
      ]));
    } finally {
      if (mine === requestId) results.removeAttribute("aria-busy");
    }
  }

  let typingTimer = null;
  search.addEventListener("input", () => {
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => { filters.q = search.value; load(); }, config.searchWaitMs);
  });

  // "Ready · Your week with BOBO" card → S13 recap player (UI · C40). Hidden until the recap has loaded and the
  // week holds something to replay (Journey 7: an empty week shows no card, never a "missed" note).
  const banner = el("a", { class: "banner replay-banner recap-card", href: "/memories/recap", hidden: true });
  api.recap().then((r) => {
    const [week, mood, mem, proud] = r.slides;
    if (!(mood.days_checked || mem.count || proud.checkins || proud.water || proud.good_nights)) return;
    banner.replaceChildren(
      el("span", { class: "pill" }, copy.recap.ready),
      el("b", {}, copy.recap.weekTitle),
      el("small", {}, copy.memories.recapLine(copy.recap.range(week.start, week.end), copy.recap.memories(mem.count))),
    );
    banner.setAttribute("aria-label", copy.memories.recapLabel(copy.recap.range(week.start, week.end)));
    banner.hidden = false;
  }, () => {});

  drawChips();
  load();
  return el("div", { class: "memories" }, [
    banner,
    el("div", { class: "field" }, [el("label", { for: "memory-search" }, copy.memories.search), search]),
    chips,
    results,
    el("div", { class: "actions" }, [el("a", { class: "btn", href: "/chat?mode=ask" }, copy.memories.ask)]),
  ]);
}

// ---------- S12: Memory detail (read, edit, delete with confirm) ----------

export function renderMemory({ api, navigate, toast }, params) {
  const root = el("div", { class: "memory-detail" }, el("p", { role: "status", class: "status" }, copy.memories.loading));
  let memory = null;

  function showRead() {
    const tag = moodTag(memory);
    root.replaceChildren(
      el("article", {}, [
        el("h2", {}, memory.title),
        el("p", { class: "muted" }, formatMemoryDate(memory.memory_date)),
        tag ? el("p", { class: `mood-tag mood-${tag.source}` }, tag.text) : null,
        el("p", { class: "memory-text" }, memory.text),
      ]),
      el("div", { class: "actions" }, [
        el("button", { class: "btn primary", type: "button", onclick: showEdit }, copy.memories.edit),
        el("button", { class: "btn danger", type: "button", onclick: confirmDelete }, copy.memories.remove),
      ]),
    );
  }

  function showEdit() {
    root.replaceChildren(memoryForm({
      draft: memory,
      idPrefix: "s12",
      submitLabel: copy.memories.save,
      onCancel: showRead,
      onSubmit: async (values) => {
        ({ memory } = await api.updateMemory(memory.id, values));
        showRead();
        toast?.(copy.memories.updated);
      },
    }));
  }

  // Confirm in a dialog: copy.memories.keep is first and the default focus; Delete is the second, deliberate tap.
  function confirmDelete(event) {
    const opener = event.currentTarget;
    const error = el("p", { class: "form-error", role: "alert", hidden: true });
    const keep = el("button", { class: "btn primary", type: "button" }, copy.memories.keep);
    const del = el("button", { class: "btn danger", type: "button" }, copy.memories.remove);
    const dialog = el("dialog", { class: "sheet", "aria-labelledby": "delete-memory-q" }, [
      el("p", { id: "delete-memory-q" }, copy.memories.deleteConfirm),
      el("div", { class: "actions" }, [keep, del]),
      error,
    ]);
    keep.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => { dialog.remove(); opener?.isConnected && opener.focus(); });
    del.addEventListener("click", async () => {
      del.disabled = true;
      del.setAttribute("aria-busy", "true");
      try {
        await api.deleteMemory(memory.id);
        dialog.close();
        toast?.(copy.memories.removed);
        navigate("/memories", { replace: true });
      } catch (err) {
        error.textContent = message(err);
        error.hidden = false;
        del.disabled = false;
        del.removeAttribute("aria-busy");
      }
    });
    document.body.append(dialog);
    dialog.showModal();
    keep.focus();
  }

  async function load() {
    root.replaceChildren(el("p", { role: "status", class: "status" }, copy.memories.loading));
    try {
      ({ memory } = await api.memory(params.id));
      showRead();
    } catch (err) {
      const gone = err?.status === 404;
      root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, gone ? copy.memories.notFound : copy.memories.loadError),
        gone ? el("a", { class: "btn", href: "/memories" }, copy.memories.back) : el("button", { class: "btn", type: "button", onclick: load }, copy.errors.retry),
      ]));
    }
  }

  load();
  return root;
}
