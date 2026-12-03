// S29 Friend's garden (UI · C43; App Flow §1 "S29"): an accepted friend's BOBO and mood weather (only if they
// shared it), Send a hug, Cheer up, Want to talk?, and their Memorial. Never their stress, heart rate, sleep,
// chats or memories (PDPA, CLAUDE.md rule 5). Data: GET /api/friends/:username/garden.
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { lastCheckInText, vibeOf } from "../friends_rules.js";
import { petImage } from "./pet_figure.js";

const t = copy.garden;
const lookEmote = (status) => (status === "fainted" ? 4 : status ? 18 : 3);

export function renderGarden(ctx, params) {
  const { api, store, toast } = ctx;
  const username = params.username;
  const root = el("div", { class: "garden" });

  async function nudge(button, type, done) {
    button.disabled = true;
    try {
      await api.sendNudge(username, type);
      toast(done);
    } catch (err) {
      toast(err?.status ? err.message : copy.errors.connect);
    } finally {
      button.disabled = false;
    }
  }

  async function load() {
    root.replaceChildren(el("p", { class: "status", role: "status" }, copy.errors.loading));
    try {
      const g = await api.friendGarden(username);
      draw(g);
    } catch (err) {
      root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, err?.status ? err.message : copy.errors.connect),
        err?.status === 404
          ? el("a", { class: "btn", href: "/friends" }, copy.careCircle.back)
          : el("button", { class: "btn primary", type: "button", onclick: load }, copy.app.tryAgain),
      ]));
    }
  }

  function draw(g) {
    document.getElementById("page-title").textContent = t.title(g.username);
    const vibe = vibeOf(g.vibe);
    const offset = store.state.model?.clock_offset_ms ?? 0;
    root.replaceChildren(...[
      el("section", { class: "garden-scene card", "aria-label": t.sceneLabel(g.username) }, [
        g.pet
          ? petImage({ emote: lookEmote(g.pet.status), name: g.pet.name, colour: g.pet.colour ?? undefined })
          : el("p", { class: "muted" }, t.noPet),
        el("p", { class: "garden-pet" }, g.pet ? t.petOf(g.username, g.pet.name) : t.title(g.username)),
        el("span", { class: "shared-tag" }, copy.careCircle.shared),
      ]),
      el("p", { class: "garden-vibe card" }, [
        el("span", { "aria-hidden": "true" }, `${vibe.icon} `),
        el("b", {}, g.vibe ? t.today(vibe.word) : vibe.word),
        g.last_check_in ? el("span", { class: "muted" }, ` · ${lastCheckInText(g.last_check_in, Date.now() + offset).toLowerCase()}`) : null,
      ]),
      el("div", { class: "garden-actions" }, [
        el("button", { class: "btn btn-p hug-btn", type: "button", onclick: (e) => nudge(e.currentTarget, "hug", copy.careCircle.hugSent) }, t.hug),
        el("button", { class: "btn btn-s", type: "button", onclick: (e) => nudge(e.currentTarget, "cheer", t.cheerSent) }, t.cheer),
        el("button", { class: "btn btn-s", type: "button", onclick: (e) => nudge(e.currentTarget, "talk", copy.careCircle.talkSent) }, t.talk),
        g.memorials.length
          ? el("a", { class: "btn btn-s", href: `/memorial?user=${encodeURIComponent(g.username)}` }, t.memorial(g.memorials.length))
          : null,
      ]),
      el("p", { class: "hint" }, t.privacy(g.username)),
    ].filter(Boolean));
  }

  load();
  return root;
}
