// Home store: optimistic UI, then reconcile with the server (TRD §11, NFR01).
//
// A tap updates the screen at once (BOBO's face + growth), then the server reply replaces the guess:
// after every write we reload GET /api/me, which returns the settled pet, so HP, growth and quests on
// screen always end up equal to the server's. HP is NOT guessed, because the 3-hour limit means the
// server may give 0 HP (App Flow §4: "Same care action within 3 h → no extra HP, no message").
//
// Offline logs are queued and sent later (App Flow decision 3). Each keeps its client_time (HP rules use
// when the user logged it) and client_id (a resent log is a no-op on the server).
//
// No DOM: storage, clock, online check and id maker are passed in, so `bun test` can drive it.
import { normalizeMe, questLog } from "./home_rules.js";
import { celebrateReaction, feelWith, logReaction, POINTS, tapReaction, unlockReaction } from "./pet.js";

const QUEUE_KEY = "bobo.queue.v1";
const CACHE_KEY = "bobo.home.v1";
const QUEUE_MAX_AGE_MS = 72 * 3_600_000; // the server ignores client_time older than 72 h (TRD §10)
// Only these mean "the server refused this log for good"; 401 / 429 / 5xx are temporary, so the log is kept.
const REFUSED = new Set([400, 409, 422]);

// crypto.randomUUID exists only on HTTPS / localhost; testing on a phone over LAN http needs the fallback.
function makeId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function createStore({
  api,
  storage = globalThis.localStorage,
  now = () => Date.now(),
  online = () => globalThis.navigator?.onLine !== false,
  newId = makeId,
  random = Math.random,
} = {}) {
  const state = {
    model: null, // normalizeMe(...)
    loading: false,
    error: null, // message when the first load failed and there's nothing cached
    offline: false,
    reaction: null, // { frames, startedAt, bounce }
    colourDot: false, // silent colour unlock → dot on Me (App Flow §7 "where hidden items show")
  };
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => fn(state));

  function react(frames, { bounce = false } = {}) {
    state.reaction = { frames, startedAt: now(), bounce };
  }

  // ---------- storage helpers (every read/write can fail in private mode) ----------
  const read = (key, fallback) => {
    try {
      const raw = storage?.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      storage?.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or blocked: the queue just lives in memory for this tab */
    }
  };
  let memoryQueue = read(QUEUE_KEY, []);
  const queue = () => memoryQueue;
  const saveQueue = (q) => {
    memoryQueue = q;
    write(QUEUE_KEY, q);
  };

  // ---------- reconcile ----------
  function apply(me) {
    const next = normalizeMe(me);
    const before = state.model;
    if (before && next.colours.unlocked.length > before.colours.unlocked.length) {
      state.colourDot = true; // silent: no sound (D21); BOBO shows 16 party
      react(unlockReaction());
    }
    state.model = next;
    state.error = null;
    state.offline = false;
    // "Last saved view" for offline (App Flow §4). Only what Home shows: no notes, moods or chat.
    if (next.user) write(CACHE_KEY, { userId: next.user.id, me });
  }

  async function load({ userId } = {}) {
    state.loading = !state.model;
    emit();
    try {
      apply(await api.me());
      await flush();
    } catch (err) {
      if (!err?.status) {
        // Network: show the last saved view with the offline banner, if we have one for this user.
        const cached = read(CACHE_KEY, null);
        if (!state.model && cached?.me && cached.userId === userId) state.model = normalizeMe(cached.me);
        state.offline = true;
        if (!state.model) state.error = err?.message ?? "offline";
      } else {
        state.error = err.message;
      }
    } finally {
      state.loading = false;
      emit();
    }
  }

  // ---------- writes ----------

  function bumpGrowth(points) {
    if (state.model) state.model = { ...state.model, growth_points: state.model.growth_points + points };
  }

  function questDoneFor(type) {
    return state.model?.quests.some((q) => q.status === "open" && questLog(q) === type);
  }

  /** S6: log a care action. The face changes at once; the server reply then sets HP, growth and quests. */
  // ago: minutes before now (S6 "When"; the server accepts up to 72 h back). Returns the log id for Undo.
  async function log(type, value, ago = 0) {
    const entry = { type, value, client_time: new Date(now() - ago * 60_000).toISOString(), client_id: newId(), user_id: state.model?.user?.id };
    react(questDoneFor(type) ? [...logReaction(type), ...celebrateReaction()] : logReaction(type), { bounce: true });
    bumpGrowth(POINTS.log);
    emit();

    if (!online()) {
      saveQueue([...queue(), entry]);
      state.offline = true;
      emit();
      return { queued: true };
    }
    try {
      const r = await api.log(stripUser(entry));
      await refresh();
      return { ok: true, logId: r?.log?.id ?? null, hpGiven: r?.log?.hp_given ?? 0 };
    } catch (err) {
      if (!err?.status) {
        saveQueue([...queue(), entry]); // network dropped mid-request: keep it for later
        state.offline = true;
        emit();
        return { queued: true };
      }
      await refresh(); // server refused (e.g. 400): undo the guess by reloading the truth
      return { error: err.message };
    }
  }

  /** S6 Undo (10 s, server-checked): takes the log, its HP and growth back. */
  async function undoLog(id) {
    try {
      await api.undoLog(id);
      await refresh();
      return { ok: true };
    } catch (err) {
      return { error: err?.status ? err.message : null };
    }
  }

  /** S5: mood check-in. BOBO feels it with the user (~1.5 s), then comforts. */
  async function checkIn({ mood, intensity, note, tags, share_weather }) {
    react(feelWith(mood, intensity));
    bumpGrowth(POINTS.checkin);
    emit();
    try {
      const r = await api.mood({ mood, intensity, ...(note ? { note } : {}), ...(tags?.length ? { tags } : {}), ...(share_weather === false ? { share_weather: false } : {}) });
      await refresh();
      // 4-D: the server says when to OFFER the hard-day nudge (S19); nothing is sent until the user ticks friends.
      return { ok: true, offerHardDayNudge: !!r?.offerHardDayNudge };
    } catch (err) {
      await refresh();
      return { error: err?.status ? err.message : "Couldn't connect. Try again." };
    }
  }

  /** S4 quest Skip: no penalty. undo: the toast's Undo puts it back to open. */
  async function skipQuest(id, undo = false) {
    const prev = state.model;
    if (prev) state.model = { ...prev, quests: prev.quests.map((q) => (q.id === id ? { ...q, status: undo ? "open" : "skipped" } : q)) };
    emit();
    try {
      await (undo ? api.unskipQuest(id) : api.skipQuest(id));
      await refresh();
      return { ok: true };
    } catch (err) {
      state.model = prev;
      emit();
      return { error: err?.status ? err.message : "Couldn't connect. Try again." };
    }
  }

  /**
   * S7 / S15 reminder reply (prompt 4-A). The reminder leaves the phone AND the watch at once (one store),
   * then the server's answer (log, HP, quest) arrives through /api/me. A failure puts the reminder back.
   */
  // Your own one-time reminders (type "custom") are answered by id; the others by type.
  async function respondReminder(type, reply, minutes, id = null) {
    const prev = state.model;
    const same = (r) => (type === "custom" ? r.type === "custom" && r.id === id : r.type === type);
    if (prev) state.model = { ...prev, reminders_due: prev.reminders_due.filter((r) => !same(r)) };
    const logType = { meal: "meal", water: "water", rest: "rest", sleep_winddown: "sleep" }[type];
    if (reply === "done" && logType) react(logReaction(logType), { bounce: true });
    emit();
    try {
      const r = type === "custom" ? await api.respondCustom(id, reply, minutes) : await api.respondReminder(type, reply, minutes);
      await refresh();
      return r;
    } catch (err) {
      state.model = prev;
      emit();
      return { error: err?.status ? err.message : "Couldn't connect. Try again." };
    }
  }

  async function dismissDailyPrompt() {
    const prev = state.model;
    if (prev) state.model = { ...prev, daily_prompt: false };
    emit();
    try {
      await api.dismissDailyPrompt();
      return { ok: true };
    } catch (err) {
      state.model = prev;
      emit();
      return { error: err?.status ? err.message : "Couldn't connect. Try again." };
    }
  }

  function tap() {
    react(tapReaction(random), { bounce: true });
    emit();
  }

  async function refresh() {
    try {
      apply(await api.me());
    } catch (err) {
      if (!err?.status) state.offline = true;
    }
    emit();
  }

  /**
   * Send queued offline logs, oldest first. Stops at the first network or temporary error (401, 429, 5xx)
   * and keeps the rest; drops only logs the server refused for good (400 / 409 / 422) and logs older than 72 h.
   * One flush at a time, so the "online" event and a page load can't send the same log twice.
   */
  let flushing = null;
  function flush() {
    flushing ??= sendQueued().finally(() => (flushing = null));
    return flushing;
  }

  async function sendQueued() {
    const fresh = queue().filter((e) => now() - Date.parse(e.client_time) < QUEUE_MAX_AGE_MS);
    if (fresh.length !== queue().length) saveQueue(fresh);
    const userId = state.model?.user?.id;
    const mine = fresh.filter((e) => e.user_id === userId);
    if (!mine.length) return;
    const done = new Set();
    for (const entry of mine) {
      try {
        await api.log(stripUser(entry));
        done.add(entry.client_id);
      } catch (err) {
        if (!REFUSED.has(err?.status)) break; // offline or temporary: try again later
        done.add(entry.client_id); // refused for good: never retry forever
      }
    }
    saveQueue(queue().filter((e) => !done.has(e.client_id)));
    if (done.size) apply(await api.me());
  }

  /**
   * On sign-in / sign-out: forget the cached Home view. Queued logs stay (each is tagged with its user and
   * sent only for that user), so a log made offline before a session expired is not lost.
   */
  function clear() {
    state.model = null;
    state.reaction = null;
    state.colourDot = false;
    try {
      storage?.removeItem(CACHE_KEY);
    } catch {
      /* ignore */
    }
  }

  return {
    state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    load,
    log,
    undoLog,
    checkIn,
    skipQuest,
    respondReminder,
    dismissDailyPrompt,
    tap,
    flush,
    clear,
    queued: () => queue().length,
    /** Show a full /api/me reply at once (Demo Controls return one), without another round trip. */
    applyMe(me) {
      apply(me);
      emit();
    },
    clearColourDot() {
      state.colourDot = false;
      emit();
    },
  };
}

const stripUser = ({ user_id, ...rest }) => rest;
