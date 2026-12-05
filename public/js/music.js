// Background music (prompt 5-A; PRD F15 "Background music", D21; TRD §11 "Audio").
// One soft loop at about 30% volume. It starts only after the first tap, pauses when the tab is hidden, and
// stops in safety mode (S10). The sad track (assets.musicRest) loops instead while the memorial garden is open
// and while BOBO rests after a death, until a new BOBO starts (safety_rules.musicTrack); flowers change nothing.
// The 🔊 toggle in the top bar turns music on / off and saves music_on for signed-in users.
import { assets } from "./assets.js";
import { config } from "./config.js";
import { copy } from "./copy.js";
import { musicShouldPlay, musicTrack, petRests } from "./safety_rules.js";

const loop = (id) => {
  const a = new Audio();
  a.id = id;
  a.loop = true;
  a.volume = config.musicVolume;
  a.preload = "none";
  return a;
};

export function mountMusic({ api, store, state, button }) {
  const audio = loop("bobo-music");
  const ready = !assets.music.placeholder; // no track chosen yet: request nothing
  if (ready) audio.src = assets.music.src;
  const rest = loop("bobo-music-rest"); // the sad track: requested only the first time it is needed
  const s = { tapped: false, on: true, hidden: document.hidden, safety: false, rests: false, garden: false, stork: false, muted: false };
  let track = "main";

  function apply() {
    const next = musicTrack(s);
    if (next === "rest" && track !== "rest" && rest.src) rest.currentTime = 0; // each visit starts from the top
    track = next;
    const play = ready && musicShouldPlay(s);
    if (play && track === "rest") {
      audio.pause();
      if (!rest.src) rest.src = assets.musicRest.src;
      rest.play().catch(() => {}); // blocked: stay quiet
    } else if (play) {
      rest.pause();
      audio.play().catch(() => {});
    } else {
      audio.pause();
      rest.pause();
    }
    button.setAttribute("aria-pressed", String(s.on));
    button.setAttribute("aria-label", s.on ? copy.app.musicOn : copy.app.musicOff);
    button.textContent = s.on ? copy.app.musicOnIcon : copy.app.musicOffIcon;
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
  document.addEventListener("bobo:mute", (e) => {
    s.muted = !!e.detail?.on;
    apply();
  });
  document.addEventListener("bobo:safety", (e) => {
    s.safety = !!e.detail?.on;
    apply();
  });
  // app.js says which screen is showing: the memorial garden (S22) plays the sad track.
  document.addEventListener("bobo:screen", (e) => {
    const garden = e.detail?.view === "memorial";
    const stork = e.detail?.view === "stork"; // a new BOBO is arriving: the usual loop, not the sad one
    if (garden !== s.garden || stork !== s.stork) {
      s.garden = garden;
      s.stork = stork;
      apply();
    }
  });
  // Follow the saved setting when the account loads or changes it elsewhere (S3 / Me), and whether BOBO rests
  // after a death (the account says so: no pet, last pet dead) until Start a new BOBO.
  store.subscribe((st) => {
    const saved = st.model?.settings?.music_on;
    const rests = petRests(st.model);
    if ((saved != null && saved !== s.on) || rests !== s.rests) {
      if (saved != null) s.on = saved;
      s.rests = rests;
      apply();
    }
  });

  button.addEventListener("click", () => {
    s.on = !s.on;
    apply();
    if (state.user) api.settings({ music_on: s.on }).then(() => store.load({ userId: state.user?.id })).catch(() => {});
  });

  apply();
  return { audio, rest, state: s };
}
