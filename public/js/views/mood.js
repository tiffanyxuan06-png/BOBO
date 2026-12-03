// S5 Mood check-in (PRD F08; App Flow Journey 3 step 4, §3).
// 6 BOBO-face tiles, intensity 1–5, optional note and tags. Save → Home, where BOBO first feels it
// with the user (~1.5 s) and then comforts (pet.js feelWith).
// A low check-in OFFERS the hard-day nudge (S19, prompt 4-D); nothing is sent until the user ticks friends.
import { config } from "../config.js";
import { copy } from "../copy.js";
import { openHardDaySheet } from "./care_circle.js";
import { el } from "../dom.js";
import { moodTileEmote, MOODS } from "../pet.js";
import { petImage, setEmote } from "./pet_figure.js";

const NOTE_MAX = 500; // TRD §12

export function parseTags(text) {
  return [...new Set(String(text ?? "").split(",").map((t) => t.trim().slice(0, config.tags.length)).filter(Boolean))].slice(0, config.tags.max);
}

/** Mood tiles: radio buttons, each labelled with a BOBO face and a word. */
function moodTiles(name, onPick) {
  return MOODS.map((m) => {
    const id = `mood-${m.id}`;
    const radio = el("input", { type: "radio", id, name: "mood", value: m.id, class: "tile-input" });
    radio.addEventListener("change", () => onPick(m.id));
    return el("div", { class: "mood-tile", "data-mood": m.id }, [
      radio,
      // The face sits in its mood's coloured square, the same colours as Home's mood row and week strip.
      el("label", { for: id }, [
        el("span", { class: `blob blob-lg blob-${m.id}`, "aria-hidden": "true" }, petImage({ emote: m.emote, name, size: "small", still: true })),
        el("span", {}, m.label),
      ]),
    ]);
  });
}

/** Intensity 1–5 (default 3). */
function intensityPicker(initial, onChange) {
  return config.intensity.levels.map((n) => {
    const id = `intensity-${n}`;
    const radio = el("input", { type: "radio", id, name: "intensity", value: String(n), checked: n === initial });
    radio.addEventListener("change", () => onChange(n));
    return el("span", { class: "intensity-option" }, [radio, el("label", { for: id }, String(n))]);
  });
}

function noteField() {
  const note = el("textarea", { id: "mood-note", name: "note", maxlength: NOTE_MAX, rows: 3, "aria-describedby": "mood-note-count" });
  const count = el("p", { class: "hint", id: "mood-note-count" }, copy.mood.noteCount(0, NOTE_MAX));
  note.addEventListener("input", () => (count.textContent = copy.mood.noteCount(note.value.length, NOTE_MAX)));
  return { note, node: el("div", { class: "field" }, [el("label", { for: "mood-note" }, copy.mood.note), note, count]) };
}

export function renderMood(ctx) {
  const { store, navigate, toast } = ctx;
  let mood = null;
  let intensity = config.intensity.start;

  const save = el("button", { class: "btn primary", type: "submit", disabled: true, "aria-describedby": "mood-save-hint" }, copy.mood.save);
  const saveHint = el("p", { class: "hint", id: "mood-save-hint" }, copy.mood.pickFirst);
  const petName = store.state.model?.pet?.name;
  const tiles = moodTiles(petName, (id) => {
    mood = id;
    save.disabled = false;
    saveHint.hidden = true;
  });
  const sadTile = tiles.find((t) => t.dataset.mood === "sad");
  const levels = intensityPicker(intensity, (n) => {
    intensity = n;
    setEmote(sadTile, moodTileEmote("sad", n), petName); // Sad shows 26 crying at 4–5
  });
  const { note, node: noteNode } = noteField();
  const tags = el("input", { id: "mood-tags", name: "tags", autocomplete: "off", "aria-describedby": "mood-tags-hint" });
  // UI · C36: friends see this check-in as mood weather only when it stays on (default on).
  const share = el("input", { type: "checkbox", role: "switch", class: "switch", id: "mood-share", name: "share_weather", checked: true, "aria-describedby": "mood-share-hint" });
  const preset = new URLSearchParams(location.search).get("mood");

  const form = el("form", { class: "form mood-form", novalidate: true }, [
    el("fieldset", { class: "field" }, [el("legend", {}, copy.mood.question), el("div", { class: "mood-grid" }, tiles)]),
    el("fieldset", { class: "field" }, [
      el("legend", {}, copy.mood.strength),
      el("p", { class: "hint" }, copy.mood.strengthHint),
      el("div", { class: "intensity" }, levels),
    ]),
    noteNode,
    el("div", { class: "field" }, [
      el("label", { for: "mood-tags" }, copy.mood.tags),
      tags,
      el("p", { class: "hint", id: "mood-tags-hint" }, copy.mood.tagsHint(config.tags.max)),
    ]),
    el("div", { class: "set-row" }, [
      el("label", { for: "mood-share", class: "set-row-text" }, [el("b", {}, copy.mood.share), el("small", { id: "mood-share-hint" }, copy.mood.shareHint)]),
      share,
    ]),
    saveHint,
    save,
    el("a", { class: "btn btn-g", href: "/home" }, copy.mood.skip),
  ]);
  // Home's mood row opens this page with ?mood=…: that tile starts picked.
  const presetRadio = preset && form.querySelector(`input[name=mood][value="${CSS.escape(preset)}"]`);
  if (presetRadio) {
    presetRadio.checked = true;
    mood = preset;
    save.disabled = false;
    saveHint.hidden = true;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!mood) return;
    const pending = store.checkIn({ mood, intensity, note: note.value.trim().slice(0, NOTE_MAX), tags: parseTags(tags.value), share_weather: share.checked });
    navigate("/home"); // BOBO's feel-with sequence plays on Home straight away
    pending.then((r) => {
      toast(r?.error ?? copy.mood.saved);
      if (r?.offerHardDayNudge) openHardDaySheet(ctx);
    });
  });

  return form;
}
