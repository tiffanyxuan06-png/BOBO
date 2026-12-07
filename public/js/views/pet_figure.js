// BOBO's picture: one emote PNG (pixelated), a stress ring behind it, the unlocked colour as a hue shift.
// Looks only through classes and data attributes; app.css + tokens.css decide how they appear.
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { DEFAULT_COLOUR, emoteAlt, emoteSrc } from "../pet.js";

/**
 * emote  emote number (pet.js EMOTES)
 * ring   stress level for the coloured ring, or null for no ring
 * colour "ginger" or a tint id (hue-rotate from tokens.css)
 * still  true = never animates (safety mode, crisis card)
 */
export function petImage({ emote, name = copy.app.name, colour = DEFAULT_COLOUR, ring = null, still = false, size = "large" }) {
  const img = el("img", {
    class: `pet-img${still ? " still" : ""}`,
    src: emoteSrc(emote),
    alt: emoteAlt(emote, name),
    width: size === "small" ? config.petSize.small : config.petSize.large,
    height: size === "small" ? config.petSize.small : config.petSize.large,
    // No decoding:"async": Home rebuilds this img on every update, and async decode left BOBO blank for a frame (QA 7 Dec).
  });
  return el("span", { class: `pet pet-${size}`, "data-ring": ring, "data-colour": colour }, img);
}

/** Swap the emote on an existing picture without rebuilding it (keeps focus and animation state). */
export function setEmote(container, emote, name) {
  const img = container?.querySelector(".pet-img");
  if (!img || emote == null) return;
  const src = emoteSrc(emote);
  if (img.getAttribute("src") !== src) img.setAttribute("src", src);
  img.setAttribute("alt", emoteAlt(emote, name)); // the name can arrive after the picture
}
