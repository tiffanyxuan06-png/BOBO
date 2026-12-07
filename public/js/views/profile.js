// S30 Profile (UI · C46; App Flow §1 "S30"; canvas Profile board): opened from the Home avatar. A peach card with
// name, @username, Edit and four numbers (days with BOBO, yj 5 Dec 2026, then check-ins, memories,
// friends); the BOBO card with its level bar; this week's mood faces; the friend code (text only: no link or QR,
// C44) with Copy and New code; Settings (also the gear in the top bar). Data: GET /api/profile.
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { MOODS } from "../pet.js";
import { assets } from "../assets.js";
import { petImage } from "./pet_figure.js";
import { confirmDialog } from "./settings.js";

const t = copy.profile;
const moodWord = (id) => MOODS.find((m) => m.id === id)?.label ?? id;
const moodEmote = (id) => MOODS.find((m) => m.id === id)?.emote ?? 18;

export function renderProfile(ctx) {
  const { api, toast } = ctx;
  const root = el("div", { class: "profile" });
  let data = null;

  async function load() {
    root.replaceChildren(el("p", { class: "status", role: "status" }, copy.errors.loading));
    try {
      data = await api.profile();
      draw();
    } catch (err) {
      root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, err?.status ? err.message : copy.errors.connect),
        el("button", { class: "btn primary", type: "button", onclick: load }, copy.app.tryAgain),
      ]));
    }
  }

  function draw() {
    const d = data;
    const pet = d.pet;
    const toNext = pet?.to_next;
    root.replaceChildren(...[
      pet
        ? el("section", { class: "card bobo-card me-card", "aria-label": t.boboLabel }, [
            el("div", { class: "me-top" }, [
              el("div", { class: "me-room", "aria-hidden": "true" }, [
                el("img", { class: "me-room-bg", src: assets.room.sprites.f_base.src, alt: "", draggable: "false" }),
                petImage({ emote: 18, name: pet.name, colour: pet.colour, size: "small", still: true }),
              ]),
              el("div", { class: "bobo-card-text" }, [
                el("div", { class: "me-name" }, [
                  el("p", { class: "h" }, d.name),
                  el("span", { class: "lv-pill" }, t.lvPill(pet.level)),
                  el("button", { class: "btn chip me-edit", type: "button", "aria-label": t.editTitle, onclick: openEdit }, t.edit),
                ]),
                el("div", { class: "level-bar me-bar", role: "progressbar", "aria-label": t.levelLabel, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": pet.level_pct },
                  el("span", { style: `width: ${pet.level_pct}%` })),
                el("p", { class: "hint" }, t.nextLevel(toNext, pet.level + 1)),
              ]),
            ]),
          ])
        : null,
      el("section", { class: "card week", "aria-labelledby": "week-title" }, [
        el("h3", { class: "sec", id: "week-title" }, t.thisWeek),
        el("ol", { class: "week-moods" }, d.week_moods.map((w) => el("li", {
          class: `wm${w.mood ? ` mood-${w.mood}` : " empty"}`,
          "aria-label": w.mood ? t.dayMood(dayName(w.date), moodWord(w.mood)) : t.noCheckIn(dayName(w.date)),
        }, [
          w.mood
            ? el("span", { class: `blob blob-sm blob-${w.mood}`, "aria-hidden": "true" }, petImage({ emote: moodEmote(w.mood), name: pet?.name, colour: pet?.colour, size: "small", still: true }))
            : el("i", { class: "blob-empty blob-sm", "aria-hidden": "true" }),
          el("span", { class: "hint", "aria-hidden": "true" }, dayLetter(w.date)),
        ]))),
      ]),
      el("section", { class: "card code", "aria-labelledby": "code-title" }, [
        el("h3", { class: "sec", id: "code-title" }, t.codeTitle),
        el("div", { class: "row" }, [
          el("code", { class: "friend-code" }, d.friend_code),
          el("button", { class: "btn chip", type: "button", onclick: copyCode }, t.copy),
        ]),
        el("p", { class: "hint" }, t.codeHint),
        el("div", { class: "code-new" }, [
          el("button", { class: "btn btn-g", type: "button", "aria-describedby": "code-new-note", onclick: newCode }, t.newCode),
          el("span", { class: "hint", id: "code-new-note" }, t.newCodeNote),
        ]),
      ]),
      el("section", { class: "card handbook-card", "aria-labelledby": "handbook-title" }, [
        el("h3", { class: "sec", id: "handbook-title" }, copy.handbook.cardTitle),
        el("p", { class: "hint" }, copy.handbook.cardHint),
        el("ul", { class: "handbook-links" }, copy.handbook.links.map((l) =>
          el("li", {}, el("a", { href: `/profile/handbook?s=${l.id}` }, [l.label, el("span", { "aria-hidden": "true" }, "›")])))),
      ]),
    ].filter(Boolean));
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(data.friend_code);
      toast(t.copied);
    } catch {
      toast(t.copyFailed);
    }
  }

  // Asks first, so the code never changes by accident (yj, 5 Dec 2026). An error shows inside the dialog.
  function newCode() {
    confirmDialog({
      title: t.newCodeTitle,
      body: el("p", { id: "confirm-body" }, t.newCodeAsk(data.friend_code)),
      yes: t.newCodeYes,
      no: t.newCodeNo,
      onYes: async () => {
        const r = await api.newFriendCode();
        data = { ...data, friend_code: r.friend_code };
        draw();
        toast(t.newCodeDone);
      },
    });
  }

  function openEdit() {
    const error = el("p", { class: "form-error", role: "alert", hidden: true });
    const name = el("input", { id: "profile-name", name: "name", value: data.name, maxlength: 20, autocomplete: "nickname" });
    const letter = el("input", { id: "profile-letter", name: "avatar_letter", value: data.avatar_letter, maxlength: 1, autocapitalize: "characters", "aria-describedby": "profile-letter-hint" });
    const save = el("button", { class: "btn primary", type: "submit" }, t.save);
    const cancel = el("button", { class: "btn", type: "button" }, t.cancel);
    const form = el("form", { class: "form", method: "dialog", novalidate: true }, [
      el("h2", { id: "edit-title" }, t.editTitle),
      el("div", { class: "field" }, [el("label", { for: "profile-name" }, t.nameLabel), name]),
      el("div", { class: "field" }, [el("label", { for: "profile-letter" }, t.letterLabel), letter, el("p", { class: "hint", id: "profile-letter-hint" }, t.letterHint)]),
      error,
      el("div", { class: "actions" }, [cancel, save]),
    ]);
    const d = el("dialog", { class: "sheet", "aria-labelledby": "edit-title" }, form);
    cancel.addEventListener("click", () => d.close());
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      save.disabled = true;
      error.hidden = true;
      try {
        const r = await api.patchProfile({ name: name.value.trim(), avatar_letter: letter.value.trim().toUpperCase() });
        data = { ...data, ...r };
        d.close();
        draw();
      } catch (err) {
        error.textContent = err?.status ? err.message : copy.errors.connect;
        error.hidden = false;
        save.disabled = false;
      }
    });
    d.addEventListener("close", () => d.remove());
    document.body.append(d);
    d.showModal();
    name.focus();
  }

  load();
  return root;
}

// "2026-11" → "Nov 2026"; a weekday from "YYYY-MM-DD" (read as a calendar day, not a moment).
function joinedText(ym) {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(Date.UTC(y, m - 1, 1));
}
const asDay = (date) => new Date(`${date}T12:00:00Z`);
const dayName = (date) => new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(asDay(date));
const dayLetter = (date) => dayName(date).charAt(0);
