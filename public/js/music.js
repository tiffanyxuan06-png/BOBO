// Background music (prompt 5-A; PRD F15 "Background music", D21; TRD §11 "Audio").
// One soft loop at about 30% volume. It starts only after the first tap, pauses when the tab is hidden, and
// stops in safety mode (S10). The 🔊 toggle in the top bar turns it on / off and saves music_on for signed-in
// users. The design teammate chooses the track (public/audio/bobo-loop.mp3) and the control's look; until the
// file exists, play() fails quietly and nothing else changes.
import { musicShouldPlay } from "./safety_rules.js";

export function mountMusic({ api, store, state, button }) {
  const audio = new Audio("/audio/bobo-loop.mp3");
  audio.id = "bobo-music";
  audio.loop = true;
  audio.volume = 0.3;
  audio.preload = "none";
  const s = { tapped: false, on: true, hidden: document.hidden, safety: false };

  function apply() {
    if (musicShouldPlay(s)) audio.play().catch(() => {}); // blocked or no file yet: stay quiet
    else audio.pause();
    button.setAttribute("aria-pressed", String(s.on));
    button.setAttribute("aria-label", s.on ? "Music on" : "Music off");
    button.textContent = s.on ? "🔊" : "🔈";
  }

  // "starts after the first tap" (browsers block sound before a user gesture anyway).
  const firstTap = () => {
    s.tapped = true;
    apply();
    window.removeEventListener("pointerdown", firstTap, true);
    window.removeEventListener("keydown", firstTap, true);
  };
  window.addEventListener("pointerdown", firstTap, true);
  window.addEventListener("keydown", firstTap, true);

  document.addEventListener("visibilitychange", () => {
    s.hidden = document.hidden;
    apply();
  });
  document.addEventListener("bobo:safety", (e) => {
    s.safety = !!e.detail?.on;
    apply();
  });
  // Follow the saved setting when the account loads or changes it elsewhere (S3 / Me).
  store.subscribe((st) => {
    const saved = st.model?.settings?.music_on;
    if (saved != null && saved !== s.on) {
      s.on = saved;
      apply();
    }
  });

  button.addEventListener("click", () => {
    s.on = !s.on;
    apply();
    if (state.user) api.settings({ music_on: s.on }).then(() => store.load({ userId: state.user?.id })).catch(() => {});
  });

  apply();
  return { audio, state: s };
}
