// S18 Care Circle, S19 hard-day share sheet, S20 friend nudges (prompt 4-D; PRD F07; App Flow S18–S20,
// Journeys 5 and 8). Friends are added only by exact username (no invite links or QR). A friend's card shows only
// friend_cards_full: pet name, colour, look, vibe weather and last check-in. Unstyled: the design teammate owns it.
import { el } from "../dom.js";
import { FRIEND_TEXT, HARD_DAY, lastCheckInText, nudgeLine, sendLabel, vibeOf } from "../friends_rules.js";
import { petImage } from "./pet_figure.js";

const errorText = (err) => (err?.status ? err.message : "Couldn't connect. Try again.");
const lookEmote = (status) => (status === "fainted" ? 4 : status ? 18 : 3); // the friend's pet look, never its HP

// ---------- S18 ----------
export function renderCareCircle({ api, store, toast }) {
  const root = el("div", { class: "care-circle" });
  const result = el("div", { class: "search-result", "aria-live": "polite" });
  const input = el("input", { id: "friend-search", name: "username", autocomplete: "off", autocapitalize: "none", spellcheck: "false", maxlength: 20, "aria-describedby": "friend-search-error" });
  const searchError = el("p", { class: "field-error", id: "friend-search-error", hidden: true });
  const list = el("div", { class: "friends", "aria-live": "polite" });

  async function act(button, fn, okText) {
    button.disabled = true;
    try {
      await fn();
      if (okText) toast?.(okText);
      await load();
    } catch (err) {
      toast?.(errorText(err));
      button.disabled = false;
    }
  }

  async function search(e) {
    e.preventDefault();
    searchError.hidden = true;
    result.replaceChildren();
    const username = input.value.trim();
    if (!username) return;
    try {
      const { user } = await api.searchUser(username);
      const action = user.relation === "none"
        ? el("button", { class: "btn primary", type: "button", onclick: (ev) => act(ev.currentTarget, () => api.friendRequest(user.username), FRIEND_TEXT.requested) }, "Add friend")
        : el("p", { class: "muted" }, { friend: "Already in your Care Circle", requested: "Request sent", asked_you: "They asked you: accept below" }[user.relation]);
      result.replaceChildren(el("div", { class: "friend-card" }, [
        user.pet ? petImage({ emote: 18, name: user.pet.name, colour: user.pet.colour, size: "small" }) : null,
        el("p", {}, [el("strong", {}, `@${user.username}`), user.pet ? ` · ${user.pet.name}` : ""]),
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
    return el("li", { class: "friend-card" }, [
      petImage({ emote: lookEmote(f.pet_status), name: f.pet_name ?? "BOBO", colour: f.colour ?? "ginger", size: "small" }),
      el("div", { class: "friend-info" }, [
        el("p", {}, [el("strong", {}, `@${f.username}`), f.pet_name ? ` · ${f.pet_name}` : ""]),
        el("p", { class: "muted" }, [el("span", { "aria-hidden": "true" }, `${vibe.icon} `), vibe.word, " · ", lastCheckInText(f.last_check_in, Date.now() + offset)]),
      ]),
      el("div", { class: "actions friend-actions" }, [
        el("button", { class: "btn", type: "button", onclick: (e) => act(e.currentTarget, () => api.sendNudge(f.username, "hug"), FRIEND_TEXT.hugSent) }, "🤗 Hug"),
        el("button", { class: "btn", type: "button", onclick: (e) => act(e.currentTarget, () => api.sendNudge(f.username, "talk"), FRIEND_TEXT.talkSent) }, "💬 Want to talk?"),
        el("a", { class: "btn", href: `/memorial?user=${encodeURIComponent(f.username)}` }, "Memorial ›"),
      ]),
    ]);
  }

  async function load() {
    list.setAttribute("aria-busy", "true");
    try {
      const v = await api.friends();
      const incoming = v.incoming.map((r) => el("li", { class: "friend-card" }, [
        el("p", {}, [el("strong", {}, `@${r.username}`), " wants to join your Care Circle"]),
        el("div", { class: "actions friend-actions" }, [
          el("button", { class: "btn primary", type: "button", onclick: (e) => act(e.currentTarget, () => api.friendAccept(r.id), "Added to your Care Circle") }, "Accept"),
          el("button", { class: "btn", type: "button", onclick: (e) => act(e.currentTarget, () => api.friendDecline(r.id)) }, "Decline"),
        ]),
      ]));
      list.replaceChildren(...[
        incoming.length ? el("section", { "aria-labelledby": "req-h" }, [el("h2", { id: "req-h" }, "Requests"), el("ul", { class: "list-plain" }, incoming)]) : null,
        el("section", { "aria-labelledby": "friends-h" }, [
          el("h2", { id: "friends-h" }, `Friends (${v.friends.length} of ${v.max})`),
          v.friends.length ? el("ul", { class: "list-plain" }, v.friends.map(friendCard)) : el("p", { class: "empty" }, FRIEND_TEXT.empty),
        ]),
        v.outgoing.length ? el("p", { class: "muted" }, `Waiting for: ${v.outgoing.map((o) => `@${o.username}`).join(", ")}`) : null,
      ].filter(Boolean));
    } catch {
      list.replaceChildren(el("div", { class: "status", role: "alert" }, [el("p", {}, FRIEND_TEXT.error), el("button", { class: "btn", type: "button", onclick: load }, "Retry")]));
    } finally {
      list.removeAttribute("aria-busy");
    }
  }

  list.replaceChildren(el("p", { class: "status", role: "status" }, FRIEND_TEXT.loading));
  load();
  root.append(
    el("form", { class: "form friend-search", novalidate: true, onsubmit: search }, [
      el("div", { class: "field" }, [el("label", { for: "friend-search" }, FRIEND_TEXT.searchLabel), input, searchError]),
      el("button", { class: "btn", type: "submit" }, "Search"),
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
    const nudges = store.state.model?.nudges ?? [];
    if (!nudges.length) return root.replaceChildren(el("p", { class: "empty" }, FRIEND_TEXT.noNudges), el("a", { class: "btn", href: "/me/care-circle" }, "Care Circle"));
    root.replaceChildren(el("ul", { class: "list-plain" }, nudges.map((n) => {
      const done = async (button, hug) => {
        button.disabled = true;
        try {
          if (hug) await api.sendNudge(n.from, "hug");
          await api.readNudge(n.id);
          if (hug) toast?.(FRIEND_TEXT.hugSent);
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
          el("button", { class: "btn primary", type: "button", onclick: (e) => done(e.currentTarget, true) }, "Send hug"),
          el("button", { class: "btn", type: "button", onclick: (e) => done(e.currentTarget, false) }, "OK"),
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
    return el("label", { class: "check", for: `hd-${f.username}` }, [box, el("span", {}, `@${f.username}${f.pet_name ? ` · ${f.pet_name}` : ""}`)]);
  });
  const notNow = el("button", { class: "btn", type: "button" }, HARD_DAY.notNow);
  const dialog = el("dialog", { class: "sheet hard-day", "aria-labelledby": "hard-day-q" }, [
    el("h2", { id: "hard-day-q" }, HARD_DAY.question),
    friends.length ? el("fieldset", { class: "friend-picks" }, [el("legend", { class: "visually-hidden" }, "Friends"), ...boxes]) : el("p", { class: "muted" }, HARD_DAY.noFriends),
    el("div", { class: "actions" }, [friends.length ? send : null, notNow].filter(Boolean)),
    error,
  ]);
  notNow.addEventListener("click", () => dialog.close()); // Not now: nothing is sent
  send.addEventListener("click", async () => {
    send.disabled = true;
    try {
      await api.hardDay([...ticked]); // ONLY the friends the user ticked (TRD §8)
      toast?.(HARD_DAY.sent);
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
