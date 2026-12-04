// Sound effects (Settings › Sound effects, saved as sfx_on on the account): a soft sound for main buttons, light
// taps (tabs, chips, mood tiles), switches and Send a flower. Back / close and pop-up opens stay silent. Off in safety mode.
// The stork opening plays its own sounds (stork_opening.js).
import { assets } from "./assets.js";
import { config } from "./config.js";
import { sfxFor, sfxShouldPlay } from "./sfx_rules.js";

export function mountSfx({ store }) {
  const s = { on: true, safety: false };
  const sounds = {};
  let last = 0;
  const sound = (kind) => {
    if (!sounds[kind]) {
      sounds[kind] = new Audio(assets.sfx[kind]);
      sounds[kind].volume = config.sfx.volume;
    }
    return sounds[kind];
  };

  // Follow the saved setting (Settings › Sound effects, or the account loading).
  store.subscribe((st) => {
    const saved = st.model?.settings?.sfx_on;
    if (saved != null) s.on = saved;
  });
  document.addEventListener("bobo:safety", (e) => { s.safety = !!e.detail?.on; });

  document.addEventListener("click", (e) => {
    const kind = sfxFor(e.target);
    if (!kind || !sfxShouldPlay(s)) return;
    const now = Date.now();
    if (now - last < config.sfx.gapMs) return;
    last = now;
    const a = sound(kind);
    a.currentTime = 0;
    a.play().catch(() => {}); // blocked or no audio device: stay quiet
  }, true);
}
