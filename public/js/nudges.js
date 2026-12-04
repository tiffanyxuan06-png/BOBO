// Nudge polling between accounts (prompt 4-D; TRD §8): GET /api/nudges?since=<cursor> every 2 s while the tab
// is visible, every 30 s when hidden. The server's `now` is the next cursor (each user's own clock, so a demo
// account's fast-forward works). A failed poll keeps the same cursor and tries again. No DOM: timers and the
// visibility check are passed in, so `bun test` can drive it. If Santai offers realtime, it can call onNudges too.
import { POLL_MS } from "./friends_rules.js";

export function createNudgePoller({
  api,
  onNudges,
  onChange = () => {}, // dual device (4 Dec): the account's data changed (maybe on the other device)
  visible = () => globalThis.document?.visibilityState !== "hidden",
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
}) {
  let cursor = null;
  let rev = null;
  let timer = null;
  let stopped = false;

  async function tick() {
    if (stopped) return;
    try {
      const r = await api.nudges(cursor);
      if (stopped) return;
      cursor = r.now;
      if (r.nudges.length) onNudges(r.nudges);
      if (r.rev && r.rev !== rev) {
        if (rev !== null) onChange();
        rev = r.rev;
      }
    } catch {
      /* offline or a hiccup: same cursor next time */
    }
    if (!stopped) timer = setTimer(tick, visible() ? POLL_MS.visible : POLL_MS.hidden);
  }

  return {
    tick,
    start() {
      stopped = false;
      tick();
    },
    stop() {
      stopped = true;
      if (timer) clearTimer(timer);
      timer = null;
    },
  };
}
