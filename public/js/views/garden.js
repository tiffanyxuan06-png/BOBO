// S29 Friend's garden (UI · C43; App Flow §1 "S29"): an accepted friend's BOBO and mood weather (only if they
// shared it), Send a hug, Want to talk? (Cheer up dropped 4 Dec: same two actions as the friends list), and their Memorial. Never their stress, heart rate, sleep,
// chats or memories (PDPA, CLAUDE.md rule 5). Data: GET /api/friends/:username/garden.
// Scene (canvas Friends board, yj 7 Dec 2026): their BOBO on their cottage lawn, a butterfly and falling petals; a hug
// brings your BOBO in, a heart flies over and their BOBO hops.
import { assets } from "../assets.js";
import { copy } from "../copy.js";
import { el, pxIcon } from "../dom.js";
import { lastCheckInText, vibeOf } from "../friends_rules.js";
import { petImage, setEmote } from "./pet_figure.js";
import { switchRow } from "./settings.js";

const t = copy.garden;
const lookEmote = (status) => (status === "fainted" ? 4 : status ? 18 : 3);
const LOVED = 15; // "loving, arms out for a hug" (pet.js EMOTES)
const HUG_MS = 2600;
const at = (p) => `left:${p.x}%;top:${p.y}%`;

/** Butterfly and falling petals for a garden card (island or friend's garden). Decoration only, hidden from screen readers. */
export function gardenFx(fx) {
  return [
    el("span", { class: "gd-fly", "aria-hidden": "true", style: at(fx.butterfly) },
      el("span", { class: "mg-bfly", style: `background-image:url(${assets.fx.butterfly})` })),
    ...fx.petals.map((p) => el("span", { class: "gd-fall", "aria-hidden": "true", style: `${at(p)};animation-delay:${p.delay}s` },
      el("img", { class: "gd-petal", src: assets.fx.petal, alt: "" }))),
  ];
}

// The same friend always gets the same cottage.
export const gardenFor = (username) => {
  const srcs = assets.friendGarden.srcs;
  let h = 0;
  for (const ch of username) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return srcs[h % srcs.length];
};

// The garden art is soft at phone size: a light sharpen keeps its pixel edges clear (yj, 7 Dec 2026).
function sharpenFilter() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "gd-defs");
  svg.setAttribute("aria-hidden", "true");
  const filter = document.createElementNS(ns, "filter");
  filter.setAttribute("id", "gd-sharpen");
  filter.setAttribute("color-interpolation-filters", "sRGB");
  const m = document.createElementNS(ns, "feConvolveMatrix");
  m.setAttribute("order", "3");
  m.setAttribute("kernelMatrix", "0 -1 0 -1 5 -1 0 -1 0");
  m.setAttribute("preserveAlpha", "true");
  filter.append(m);
  svg.append(filter);
  return svg;
}

export function renderGarden(ctx, params) {
  const { api, store, toast, navigate } = ctx;
  const username = params.username;
  const root = el("div", { class: "garden" });
  const cfg = assets.friendGarden;
  let scene = null;
  let friendPet = null;
  let g = null;

  function playHug() {
    if (!scene) return;
    scene.querySelectorAll(".gd-hug").forEach((n) => n.remove());
    // No small "you" BOBO in the corner (yj, 7 Dec 2026): just their BOBO, the heart and the note.
    const nodes = [
      el("span", { class: "gd-hug gd-heart", "aria-hidden": "true", style: at(cfg.heart) }, pxIcon(assets.heart.viewBox, assets.heart.path, "px-heart")),
      el("div", { class: "gd-hug gd-feedback card", role: "status" }, [
        el("p", { class: "gd-feedback-title" }, [copy.careCircle.hugSent, " ", pxIcon(assets.heart.viewBox, assets.heart.path, "px-heart")]),
        el("p", { class: "muted" }, t.hugSub(username)),
      ]),
    ].filter(Boolean);
    scene.append(...nodes);
    if (friendPet && g?.pet) {
      setEmote(friendPet, LOVED, g.pet.name);
      friendPet.classList.add("gd-hop");
    }
    setTimeout(() => {
      nodes.forEach((n) => n.remove());
      if (friendPet && g?.pet) {
        setEmote(friendPet, lookEmote(g.pet.status), g.pet.name);
        friendPet.classList.remove("gd-hop");
      }
    }, HUG_MS);
  }

  // "⋯" sheet: my own settings for this friend (PATCH /api/friends/:username/settings). Each switch saves at once.
  function openSettings(opener) {
    const status = el("p", { class: "save-status", role: "status", "aria-live": "polite" });
    const error = el("p", { class: "form-error", role: "alert", hidden: true });
    const row = (name, label, hint) => switchRow({
      name, label, hint, checked: !!g.settings?.[name],
      onChange: async (on, revert) => {
        status.textContent = "";
        error.hidden = true;
        try {
          g.settings = (await api.friendSettings(username, { [name]: on })).settings;
          status.textContent = t.saved;
        } catch (err) {
          revert();
          error.textContent = err?.status ? err.message : copy.errors.connect;
          error.hidden = false;
        }
      },
    });
    const d = el("dialog", { class: "sheet", "aria-labelledby": "fset-title" }, [
      el("div", { class: "sheet-head" }, [el("h2", { id: "fset-title" }, t.moreTitle(username))]),
      el("div", { class: "set-card" }, [
        row("mute_nudges", t.mute(username), t.muteHint),
        row("hide_vibe", t.hideVibe(username), t.hideVibeHint),
        el("button", { class: "set-row set-link gd-remove", type: "button", "aria-haspopup": "dialog", onclick: () => confirmRemove(d) }, [
          el("span", { class: "set-row-text" }, [el("b", {}, t.remove), el("small", {}, t.removeHint)]),
          el("span", { "aria-hidden": "true" }, "›"),
        ]),
      ]),
      status,
      error,
      el("button", { class: "btn", type: "button", onclick: () => d.close() }, t.close),
    ]);
    d.addEventListener("close", () => { d.remove(); opener.focus(); });
    document.body.append(d);
    d.showModal();
  }

  // Remove friend: a second, deliberate tap. "Keep friend" is first and has focus (like Delete memory).
  function confirmRemove(sheet) {
    if (document.querySelector("dialog.remove-friend")) return;
    const error = el("p", { class: "form-error", role: "alert", hidden: true });
    const keep = el("button", { class: "btn primary", type: "button", onclick: () => dialog.close() }, t.removeKeep);
    const yes = el("button", { class: "btn danger", type: "button" }, t.removeYes);
    const dialog = el("dialog", { class: "sheet remove-friend", "aria-labelledby": "remove-friend-q", "aria-describedby": "remove-friend-what" }, [
      el("h2", { id: "remove-friend-q" }, t.removeQ(username)),
      el("p", { id: "remove-friend-what" }, t.removeWhat),
      el("div", { class: "actions" }, [keep, yes]),
      error,
    ]);
    dialog.addEventListener("close", () => dialog.remove());
    yes.addEventListener("click", async () => {
      yes.disabled = true;
      yes.setAttribute("aria-busy", "true");
      try {
        await api.removeFriend(username);
        dialog.close();
        sheet.close();
        toast(t.removed(username));
        navigate("/friends", { replace: true });
      } catch (err) {
        error.textContent = err?.status ? err.message : copy.errors.connect;
        error.hidden = false;
        yes.disabled = false;
        yes.removeAttribute("aria-busy");
      }
    });
    document.body.append(dialog);
    dialog.showModal();
    keep.focus();
  }

  async function hug(button) {
    button.disabled = true;
    try {
      await api.sendNudge(username, "hug");
      playHug();
    } catch (err) {
      toast(err?.status ? err.message : copy.errors.connect);
    } finally {
      button.disabled = false;
    }
  }

  async function load() {
    root.replaceChildren(el("p", { class: "status", role: "status" }, copy.errors.loading));
    try {
      // Your own BOBO (for the hug) and unread hugs come from /api/me: load it when this page is opened directly.
      [g] = await Promise.all([api.friendGarden(username), store.state.model ? null : store.load({ userId: ctx.state?.user?.id }).catch(() => null)]);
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
    // A hug from this friend that you haven't opened yet shows as a heart by their BOBO.
    const hugged = (store.state.model?.nudges ?? []).some((n) => n.type === "hug" && n.from === g.username);
    friendPet = g.pet
      ? el("span", { class: "gd-pet", style: `${at(cfg.pet)};width:${cfg.pet.w}%` },
        petImage({ emote: lookEmote(g.pet.status), name: g.pet.name, colour: g.pet.colour ?? undefined }))
      : null;
    scene = el("section", { class: "gd-scene", "aria-label": t.sceneLabel(g.username) }, [
      sharpenFilter(),
      el("img", { class: "gd-art", src: gardenFor(g.username), alt: "", draggable: "false" }),
      ...gardenFx(cfg),
      friendPet ?? el("p", { class: "gd-empty card" }, t.noPet),
      hugged && friendPet ? el("span", { class: "gd-received", title: t.hugReceived(g.username), style: at(cfg.received) }, [
        pxIcon(assets.heart.viewBox, assets.heart.path, "px-heart"), el("span", { class: "visually-hidden" }, t.hugReceived(g.username)),
      ]) : null,
    ].filter(Boolean));
    root.replaceChildren(...[
      scene,
      el("div", { class: "gd-info card" }, [
        el("div", { class: "gd-info-row" }, [
          el("b", { class: "gd-name" }, g.pet ? t.petOf(g.username, g.pet.name) : t.title(g.username)),
          el("span", { class: "shared-tag" }, copy.careCircle.shared),
          el("button", { class: "icon-btn gd-more", type: "button", "aria-label": t.moreLabel(g.username), "aria-haspopup": "dialog", onclick: (e) => openSettings(e.currentTarget) }, t.more),
        ]),
        el("p", { class: "gd-vibe" }, [
          el("span", { "aria-hidden": "true" }, `${vibe.icon} `),
          g.vibe ? t.today(vibe.word) : vibe.word,
          g.last_check_in ? ` · ${lastCheckInText(g.last_check_in, Date.now() + offset).toLowerCase()}` : null,
        ]),
      ]),
      el("div", { class: "garden-actions gd-actions" }, [
        el("button", { class: "btn hug-btn", type: "button", onclick: (e) => hug(e.currentTarget) }, [pxIcon(assets.heart.viewBox, assets.heart.path, "px-heart"), t.hug]),
        el("a", { class: "btn btn-s", href: `/friends/${encodeURIComponent(g.username)}/chat` }, [el("span", { "aria-hidden": "true" }, copy.careCircle.talkIcon), copy.friendChat.open]), // friend chat (4 Dec)
        g.memorials.length
          ? el("a", { class: "btn btn-s gd-memorial", href: `/memorial?user=${encodeURIComponent(g.username)}`, "aria-label": t.memorial(g.memorials.length) }, t.visitMemorial)
          : null,
      ]),
      el("p", { class: "hint" }, t.privacy(g.username)),
    ].filter(Boolean));
  }

  load();
  return root;
}
