// S18 Care Circle, S19 hard-day share sheet, S20 friend nudges (prompt 4-D; PRD F07; App Flow S18–S20,
// Journeys 5 and 8). Friends are added by exact username or friend code (no invite links or QR; UI · C44). A friend's card shows only
// friend_cards_full: pet name, colour, look, vibe weather and last check-in. Unstyled: the design teammate owns it.
import { loadStatus } from "./load_status.js";
import { assets } from "../assets.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { lastCheckInText, nudgeLine, sendLabel, vibeOf } from "../friends_rules.js";
import { gardenFx } from "./garden.js";
import { petImage } from "./pet_figure.js";

const errorText = (err) => (err?.status ? err.message : copy.errors.connect);
// "BOBO-7K2Q", "BOBO 7K2Q" or "bobo7k2q": a missing dash sent it to username search, "not found" (QA 7 Dec).
const FRIEND_CODE = /^bobo[-\s]*[a-z0-9]{4}$/i;
const lookEmote = (status) => (status === "fainted" ? 4 : status ? 18 : 3); // the friend's pet look, never its HP

// Pixel heart from the V8 boards, drawn in currentColor.
const pixelHeart = () => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", assets.heart.viewBox);
  svg.setAttribute("class", "px-heart");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", assets.heart.path);
  svg.append(path);
  return svg;
};

/** The island strip: friends' BOBOs (existing sprites) on Cindy's island art, with name and mood-weather tags. */
function islandStrip(friends) {
  const pages = [];
  for (let i = 0; i < Math.max(friends.length, 1); i += 2) pages.push(friends.slice(i, i + 2));
  const t = copy.careCircle;
  const note = el("div", { class: "card island-note", id: "island-note", hidden: true }, [
    el("p", { class: "island-note-title" }, t.emptyTitle),
    el("p", { class: "hint" }, t.emptyText),
  ]);
  const empties = [];
  const toggle = () => {
    note.hidden = !note.hidden;
    for (const b of empties) b.setAttribute("aria-expanded", String(!note.hidden));
  };
  const cards = pages.map((pair, p) => {
    const section = assets.island[p % assets.island.length];
    const slots = section.slots.map((s, k) => {
      const f = pair[k];
      const box = { style: `left:${s.x}%;top:${s.y}%` };
      if (!f) {
        const b = el("button", { class: "island-empty", type: "button", "aria-expanded": "false", "aria-controls": "island-note", onclick: toggle, ...box },
          [el("span", { class: "island-plus", "aria-hidden": "true" }, t.plus), t.emptyGarden]);
        empties.push(b);
        return b;
      }
      const vibe = vibeOf(f.vibe);
      // Tap a BOBO on the island to visit their garden (canvas Friends board; yj, 7 Dec 2026).
      return el("a", { class: "island-friend", href: `/friends/${encodeURIComponent(f.username)}`, "aria-label": t.visitGardenLabel(f.username), ...box }, [
        petImage({ emote: lookEmote(f.pet_status), name: f.pet_name ?? undefined, colour: f.colour ?? undefined, size: "small" }),
        el("span", { class: "island-name" }, copy.careCircle.at(f.username)),
        el("span", { class: "island-vibe" }, [el("span", { "aria-hidden": "true" }, vibe.icon), ` ${vibe.word}`]),
      ]);
    });
    return el("div", { class: "island-card" }, [
      el("img", { class: "island-art", src: section.src, alt: "", draggable: "false" }),
      // Waterfall shimmer, seen only through the section's water mask (ASSET_SPEC_V8 16).
      el("span", { class: "island-water", "aria-hidden": "true", style: `--wf-mask:url(${section.wfMask})` }),
      ...gardenFx(assets.islandFx),
      ...slots,
    ]);
  });
  return el("div", { class: "island" }, [
    el("div", { class: "island-strip", role: "region", "aria-label": pages.length > 1 ? copy.careCircle.islandSwipe : copy.careCircle.island, tabindex: "0" }, cards),
    pages.length > 1 ? el("p", { class: "island-dots", "aria-hidden": "true" }, [...pages.map(() => el("span", { class: "island-dot" })), copy.careCircle.swipe]) : null,
    note,
  ]);
}

// ---------- S18 ----------
export function renderCareCircle({ api, store, toast, state }) {
  const root = el("div", { class: "care-circle" });
  const result = el("div", { class: "search-result", "aria-live": "polite" });
  const input = el("input", { id: "friend-search", name: "username", autocomplete: "off", autocapitalize: "none", spellcheck: "false", maxlength: 20, "aria-describedby": "friend-search-error" });
  const searchError = el("p", { class: "field-error", id: "friend-search-error", hidden: true });
  const list = el("div", { class: "friends", "aria-live": "polite" });

  // One action at a time: a reload redraws the list with fresh, enabled buttons, so a double tap could send twice (QA 5 Dec).
  let busy = false;
  async function act(button, fn, okText) {
    if (busy) return;
    busy = true;
    button.disabled = true;
    try {
      await fn();
      if (okText) toast?.(okText);
      await load();
    } catch (err) {
      toast?.(errorText(err));
      button.disabled = false;
    } finally {
      busy = false;
    }
  }

  async function search(e) {
    e.preventDefault();
    searchError.hidden = true;
    result.replaceChildren();
    const username = input.value.trim();
    if (!username) return;
    // A friend code (BOBO-7K2Q; usernames can't hold "-") sends the request straight away (UI · C44).
    if (FRIEND_CODE.test(username)) {
      try {
        await api.friendByCode(username);
        toast?.(copy.careCircle.requested);
        input.value = "";
        await load();
      } catch (err) {
        searchError.textContent = errorText(err);
        searchError.hidden = false;
        input.setAttribute("aria-invalid", "true");
      }
      return;
    }
    try {
      const { user } = await api.searchUser(username);
      const action = user.relation === "none"
        ? el("button", { class: "btn primary", type: "button", onclick: (ev) => act(ev.currentTarget, () => api.friendRequest(user.username), copy.careCircle.requested) }, copy.careCircle.add)
        : el("p", { class: "muted" }, copy.careCircle.relation[user.relation]);
      result.replaceChildren(el("div", { class: "friend-card" }, [
        user.pet ? petImage({ emote: 18, name: user.pet.name, colour: user.pet.colour, size: "small" }) : null,
        el("p", {}, [el("strong", {}, copy.careCircle.at(user.username)), user.pet ? copy.careCircle.petName(user.pet.name) : ""]),
        action,
      ]));
    } catch (err) {
      searchError.textContent = errorText(err);
      searchError.hidden = false;
      input.setAttribute("aria-invalid", "true");
    }
  }
  input.addEventListener("input", () => input.removeAttribute("aria-invalid"));

  function friendCard(f) {
    const vibe = vibeOf(f.vibe);
    const offset = store.state.model?.clock_offset_ms ?? 0;
    // Canvas Friends board: Send a hug and Want to talk? side by side. The friend's Memorial is on their garden page.
    return el("li", { class: "friend-card" }, [
      petImage({ emote: lookEmote(f.pet_status), name: f.pet_name ?? undefined, colour: f.colour ?? undefined, size: "small" }),
      el("div", { class: "friend-info" }, [
        el("p", { class: "friend-name" }, [
          el("a", { href: `/friends/${encodeURIComponent(f.username)}`, "aria-label": copy.careCircle.visitGardenLabel(f.username) }, [el("strong", {}, copy.careCircle.at(f.username)), el("span", { class: "friend-visit" }, copy.careCircle.visitGarden)]), // name on one line, "Visit garden" under it (4 Dec)
        ]),
        el("p", { class: "muted" }, lastCheckInText(f.last_check_in, Date.now() + offset)),
      ]),
      // Canvas Friends board (yj, 4 Dec 2026): the mood weather sits in a chip on the right.
      el("span", { class: "vibe-chip" }, [el("span", { "aria-hidden": "true" }, `${vibe.icon} `), vibe.word]),
      el("div", { class: "actions friend-actions" }, [
        el("button", { class: "btn hug-btn", type: "button", onclick: (e) => act(e.currentTarget, () => api.sendNudge(f.username, "hug"), copy.careCircle.hugSent) }, [pixelHeart(), copy.careCircle.hug]),
        // Friend chat (4 Dec): "Want to talk?" now opens a real chat with this friend; the dot counts their unread messages.
        el("a", { class: "btn chat-link", href: `/friends/${encodeURIComponent(f.username)}/chat`, "aria-label": copy.friendChat.openLabel(f.username, f.unread) }, [
          el("span", { "aria-hidden": "true" }, copy.careCircle.talkIcon), copy.friendChat.open,
          f.unread ? el("span", { class: "count", "aria-hidden": "true" }, String(f.unread)) : null,
        ]),
      ]),
    ]);
  }

  async function load() {
    list.setAttribute("aria-busy", "true");
    try {
      // The waiting letter and the account's clock come from the store, which is empty on a direct load.
      const [v] = await Promise.all([api.friends(), store.state.model ? null : store.load({ userId: state.user?.id })]);
      const incoming = v.incoming.map((r) => el("li", { class: "friend-card" }, [
        el("p", {}, [el("strong", {}, copy.careCircle.at(r.username)), copy.careCircle.wantsToJoin]),
        el("div", { class: "actions friend-actions" }, [
          el("button", { class: "btn primary", type: "button", onclick: (e) => act(e.currentTarget, () => api.friendAccept(r.id), copy.careCircle.added) }, copy.careCircle.accept),
          el("button", { class: "btn", type: "button", onclick: (e) => act(e.currentTarget, () => api.friendDecline(r.id)) }, copy.careCircle.decline),
        ]),
      ]));
      if (!store.state.model) return root.replaceChildren(loadStatus({ store, state }, draw));
    const nudges = store.state.model.nudges;
      list.replaceChildren(...[
        // V8 letter: the newest waiting nudge opens S20 (existing inbox). Shows only the nudge line.
        nudges.length ? el("a", { class: "cc-letter", href: "/friends/nudge" }, [
          el("span", { class: "cc-letter-icon", "aria-hidden": "true" }),
          el("span", { class: "cc-letter-text" }, [el("strong", {}, nudgeLine(nudges[0])), el("span", {}, copy.careCircle.letterHint)]),
          el("span", { class: "cc-letter-mark", "aria-hidden": "true" }, copy.careCircle.letterMark),
        ]) : null,
        incoming.length ? el("section", { "aria-labelledby": "req-h" }, [el("h2", { id: "req-h" }, copy.careCircle.requests), el("ul", { class: "list-plain" }, incoming)]) : null,
        v.friends.length ? islandStrip(v.friends) : null,
        el("p", { class: "cc-note" }, copy.careCircle.privacy),
        el("section", { "aria-labelledby": "friends-h" }, [
          el("div", { class: "cc-head" }, [el("h2", { id: "friends-h" }, copy.careCircle.circle), el("span", { class: "muted" }, copy.careCircle.circleCount(v.friends.length, v.max))]),
          v.friends.length ? el("ul", { class: "list-plain" }, v.friends.map(friendCard)) : el("p", { class: "empty" }, copy.careCircle.empty),
        ]),
        v.outgoing.length ? el("p", { class: "muted" }, copy.careCircle.waiting(v.outgoing.map((o) => copy.careCircle.at(o.username)))) : null,
        v.friends.length < v.max ? el("p", { class: "cc-row cc-invite" }, copy.careCircle.openSpots(v.max - v.friends.length)) : null, // a hint only: "+ Add" is in the top bar (yj, 5 Dec 2026)
        el("a", { class: "cc-row cc-memorial", href: "/memorial" }, [el("b", {}, copy.careCircle.ownMemorial), el("span", { class: "cc-arrow", "aria-hidden": "true" }, copy.careCircle.rowArrow)]),
      ].filter(Boolean));
    } catch {
      list.replaceChildren(el("div", { class: "status", role: "alert" }, [el("p", {}, copy.careCircle.error), el("button", { class: "btn", type: "button", onclick: load }, copy.errors.retry)]));
    } finally {
      list.removeAttribute("aria-busy");
    }
  }

  list.replaceChildren(el("p", { class: "status", role: "status" }, copy.careCircle.loading));
  load();
  // The "+" in the top bar (and the open-spots row) opens Add a friend with /friends?add=1; otherwise it stays folded.
  const adding = new URLSearchParams(location.search).get("add") === "1";
  if (adding) queueMicrotask(() => input.focus());
  root.append(
    el("form", { class: "form friend-search", novalidate: true, onsubmit: search, hidden: !adding }, [
      el("div", { class: "field" }, [el("label", { for: "friend-search" }, copy.careCircle.searchLabel), input, searchError]),
      el("button", { class: "btn", type: "submit" }, copy.careCircle.search),
    ]),
    result,
    list,
  );
  return root;
}

// ---------- S20: what friends sent (talk / hard day) ----------
export function renderNudgeInbox({ api, store, toast, state }) {
  const root = el("div", { class: "nudge-inbox" });
  function draw() {
    if (!store.state.model) return root.replaceChildren(loadStatus({ store, state }, draw));
    const nudges = store.state.model.nudges;
    if (!nudges.length) return root.replaceChildren(el("p", { class: "empty" }, copy.careCircle.noNudges), el("a", { class: "btn", href: "/friends" }, copy.careCircle.back));
    root.replaceChildren(el("ul", { class: "list-plain" }, nudges.map((n) => {
      const done = async (button, hug) => {
        button.disabled = true;
        try {
          if (hug) await api.sendNudge(n.from, "hug");
          await api.readNudge(n.id);
          if (hug) toast?.(copy.careCircle.hugSent);
          await store.load({ userId: state.user?.id });
          draw();
        } catch (err) {
          toast?.(errorText(err));
          button.disabled = false;
        }
      };
      return el("li", { class: "friend-card" }, [
        el("p", {}, nudgeLine(n)),
        el("div", { class: "actions friend-actions" }, [
          el("button", { class: "btn primary", type: "button", onclick: (e) => done(e.currentTarget, true) }, copy.careCircle.sendHug),
          el("button", { class: "btn", type: "button", onclick: (e) => done(e.currentTarget, false) }, copy.careCircle.ok),
        ]),
      ]);
    })));
  }
  if (!store.state.model) store.load({ userId: state.user?.id }).then(draw);
  draw();
  return root;
}

// ---------- S19: hard-day share (only after a low check-in or "stressed"; nothing is sent without a tick) ----------
let sheetOpen = false;
export async function openHardDaySheet({ api, toast }) {
  if (sheetOpen) return;
  sheetOpen = true;
  let friends = [];
  try {
    friends = (await api.friends()).friends;
  } catch {
    friends = [];
  }
  const ticked = new Set();
  const send = el("button", { class: "btn primary", type: "button", disabled: true }, sendLabel(0));
  const error = el("p", { class: "form-error", role: "alert", hidden: true });
  const boxes = friends.map((f) => {
    const box = el("input", { type: "checkbox", id: `hd-${f.username}`, value: f.username });
    box.addEventListener("change", () => {
      if (box.checked) ticked.add(f.username);
      else ticked.delete(f.username);
      send.disabled = ticked.size === 0;
      send.textContent = sendLabel(ticked.size);
    });
    return el("label", { class: "check", for: `hd-${f.username}` }, [box, el("span", {}, copy.hardDay.friend(f.username, f.pet_name))]);
  });
  const notNow = el("button", { class: "btn", type: "button" }, copy.hardDay.notNow);
  const dialog = el("dialog", { class: "sheet hard-day", "aria-labelledby": "hard-day-q" }, [
    el("h2", { id: "hard-day-q" }, copy.hardDay.question),
    friends.length ? el("fieldset", { class: "friend-picks" }, [el("legend", { class: "visually-hidden" }, copy.hardDay.friends), ...boxes]) : el("p", { class: "muted" }, copy.hardDay.noFriends),
    el("div", { class: "actions" }, [friends.length ? send : null, notNow].filter(Boolean)),
    error,
  ]);
  notNow.addEventListener("click", () => dialog.close()); // Not now: nothing is sent
  send.addEventListener("click", async () => {
    send.disabled = true;
    try {
      await api.hardDay([...ticked]); // ONLY the friends the user ticked (TRD §8)
      toast?.(copy.hardDay.sent);
      dialog.close();
    } catch (err) {
      error.textContent = errorText(err);
      error.hidden = false;
      send.disabled = false;
    }
  });
  dialog.addEventListener("close", () => { dialog.remove(); sheetOpen = false; });
  document.body.append(dialog);
  dialog.showModal();
  (dialog.querySelector("input[type=checkbox]") ?? notNow).focus();
}
