// Sound effects (Settings › Sound effects): which sound a tap makes, if any. No DOM state here beyond closest().
import { config } from "./config.js";

/** "confirm" | "tap" | "toggle" | "flower" | null for the element that was tapped. Disabled controls never sound. */
export function sfxFor(target) {
  const node = target?.closest ? target : target?.parentElement;
  if (!node?.closest || node.closest(config.sfx.quiet)) return null;
  for (const [kind, selector] of config.sfx.kinds) {
    const hit = node.closest(selector);
    if (hit) return hit.disabled || hit.getAttribute?.("aria-disabled") === "true" ? null : kind;
  }
  return null;
}

/** Sounds play only when Sound effects is on and never in safety mode (PRD D21: calm in the safety moment). */
export const sfxShouldPlay = ({ on, safety }) => !!on && !safety;

/** The stork opening's wings, drop and sparkle: silent when its Sound chip is off or Settings › Sound effects is off. */
export const storkSfxMuted = ({ chipOn, sfxOn }) => !chipOn || !sfxOn;
