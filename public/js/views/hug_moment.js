// The hug moment (yj, 7 Dec 2026): when a friend's hug arrives, your BOBO and theirs walk in from each side, hug and
// sway while hearts float up, on the phone (over any screen) and on the watch (its plain cream screen) at the same time.
// app.js fires "bobo:hug" from the nudge poller; this file draws the pair. CSS: uiux.css "Hug moment" (hm-*).
import { assets } from "../assets.js";
import { copy } from "../copy.js";
import { el, pxIcon } from "../dom.js";
import { gardenFor } from "./garden.js";
import { petImage } from "./pet_figure.js";

export const HUG_MOMENT_MS = 5200;
const t = () => copy.hugMoment;
const WALK = { you: 3, friend: 14 }; // curious, waving (pet.js EMOTES)
const LOVED = 15; // loving, arms out for a hug

/** Your BOBO and your friend's, walking in and hugging. friend: { name, colour } or null until it loads. */
export function hugPair(mine, from) {
  const bobo = (side, emote, pet) => el("span", { class: `hm-bobo hm-${side}` }, [
    el("span", { class: "hm-walk" }, petImage({ emote, name: pet?.name, colour: pet?.colour ?? undefined, size: "small", still: true })),
    el("span", { class: "hm-loved" }, petImage({ emote: LOVED, name: pet?.name, colour: pet?.colour ?? undefined, size: "small", still: true })),
  ]);
  return el("div", { class: "hm-pair", "aria-hidden": "true" }, [
    el("span", { class: "hm-glow" }),
    bobo("you", WALK.you, mine),
    bobo("friend", WALK.friend, null),
    el("span", { class: "hm-hearts" }, [0, 1, 2, 3].map(() => pxIcon(assets.heart.viewBox, assets.heart.path, "px-heart"))),
  ]);
}

/** Paint the friend's BOBO in their colour once friend_cards_full answers (GET /api/friends/:username/garden). */
export function colourFriend(pair, api, from) {
  api.friendGarden(from).then((g) => {
    if (!g?.pet) return;
    for (const p of pair.querySelectorAll(".hm-friend .pet")) p.dataset.colour = g.pet.colour ?? p.dataset.colour;
  }).catch(() => {});
}

/** Phone: a card over the current screen with the friend's garden behind the two BOBOs. Tap or Escape closes it. */
export function showPhoneHug({ api, store, from }) {
  document.querySelector(".hm-phone")?.remove();
  const pair = hugPair(store.state.model?.pet, from);
  const box = el("div", { class: "hm-phone", role: "status" }, [
    el("div", { class: "hm-card" }, [
      el("div", { class: "hm-scene" }, [el("img", { class: "hm-bg", src: gardenFor(from), alt: "", draggable: "false" }), pair]),
      el("p", { class: "hm-line" }, [t().line(from), " ", pxIcon(assets.heart.viewBox, assets.heart.path, "px-heart")]),
      el("p", { class: "hm-sub" }, t().sub),
      el("button", { class: "btn hm-close", type: "button" }, t().close),
    ]),
  ]);
  const close = () => { box.remove(); document.removeEventListener("keydown", esc); clearTimeout(timer); };
  const esc = (e) => { if (e.key === "Escape") close(); };
  box.addEventListener("click", close);
  document.addEventListener("keydown", esc);
  const timer = setTimeout(close, HUG_MOMENT_MS);
  (document.querySelector(".phone") ?? document.body).append(box); // inside the phone, not over the whole desktop stage
  colourFriend(pair, api, from);
}
