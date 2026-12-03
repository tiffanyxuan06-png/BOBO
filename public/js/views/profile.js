// S30 Profile (UI · C46; App Flow §1 "S30"): opened from the Home avatar. Name, @username, Edit; check-ins,
// memories, friends (no streak, CLAUDE.md rule 1); the BOBO card; this week's moods; the friend code
// (text only: no link or QR, C44) with Copy and New code; the gear to Settings. Data: GET /api/profile.
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { MOODS } from "../pet.js";

const t = copy.profile;
const moodWord = (id) => MOODS.find((m) => m.id === id)?.label ?? id;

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
    const stat = (n, label) => el("li", { class: "stat" }, [el("b", {}, String(n)), el("span", {}, label(n))]);
    const pet = d.pet;
    const toNext = pet?.to_next;
    root.replaceChildren(...[
      el("section", { class: "profile-head card" }, [
        el("span", { class: "avatar big", "aria-hidden": "true" }, d.avatar_letter),
        el("div", { class: "who" }, [
          el("h2", { class: "h" }, d.name),
          el("p", { class: "muted" }, t.handle(d.username, joinedText(d.joined))),
        ]),
        el("button", { class: "btn btn-s", type: "button", onclick: openEdit }, t.edit),
      ]),
      el("ul", { class: "stats", "aria-label": t.statsLabel }, [stat(d.stats.checkins, t.checkins), stat(d.stats.memories, t.memories), stat(d.stats.friends, t.friends)]),
      pet
        ? el("section", { class: "card bobo-card", "aria-label": t.boboLabel }, [
            el("b", {}, t.petLine(pet.name, pet.level)),
            el("p", { class: "muted" }, t.petSub(toNext, pet.revives_left)),
          ])
        : null,
      el("section", { class: "card week", "aria-labelledby": "week-title" }, [
        el("h3", { class: "sec", id: "week-title" }, t.thisWeek),
        el("ol", { class: "week-moods" }, d.week_moods.map((w) => el("li", {
          class: `wm${w.mood ? ` mood-${w.mood}` : " empty"}`,
          "aria-label": w.mood ? t.dayMood(dayName(w.date), moodWord(w.mood)) : t.noCheckIn(dayName(w.date)),
        }, [el("span", { "aria-hidden": "true" }, dayLetter(w.date)), el("i", { "aria-hidden": "true" }, w.mood ? t.moodIcon[w.mood] ?? "" : "")]))),
      ]),
      el("section", { class: "card code", "aria-labelledby": "code-title" }, [
        el("h3", { class: "sec", id: "code-title" }, t.codeTitle),
        el("div", { class: "row" }, [
          el("code", { class: "friend-code" }, d.friend_code),
          el("button", { class: "btn btn-s", type: "button", onclick: copyCode }, t.copy),
        ]),
        el("p", { class: "hint" }, t.codeHint),
        el("button", { class: "btn btn-g", type: "button", onclick: newCode }, t.newCode),
      ]),
      el("a", { class: "btn btn-s settings-link", href: "/settings" }, [el("span", { "aria-hidden": "true" }, t.gear), t.settings]),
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

  async function newCode() {
    try {
      const r = await api.newFriendCode();
      data = { ...data, friend_code: r.friend_code };
      draw();
      toast(t.newCodeDone);
    } catch (err) {
      toast(err?.status ? err.message : copy.errors.connect);
    }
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
