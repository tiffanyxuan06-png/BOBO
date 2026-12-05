// S8 Chat (App Flow Journey 4, §3 "Chat", §4 states; PRD F04, F12; TRD §6.2, §6.5). No streaming: typing
// dots until the checked reply arrives. Unstyled on purpose (the design teammate owns the look).
//
// - The header line is CHAT_DISCLOSURE (F12; yj changed it to a warmer line on 4 Dec 2026; Welcome and Settings keep the AI notice).
// - BOBO's face follows the reply's emote tag for ~1.5 s, then the comfort face (chat_rules.replyFrames).
// - Safety mode (care) → the chat stays open with a help card above the box, and Need help is highlighted.
// - AI asleep ("waking") → the typing bubble says so and the same text is sent again until it answers.
// - Backup replies carry the "backup reply" label and Retry. Message text stays in the box if sending fails.
// - A silent warm-up call when the screen opens; a gentle break suggestion after 30 minutes of chat.
// - 3-C: a "Save this?" reply shows the S9 card (Save / Edit / Not now); nothing is saved without a tap.
// - 3-C: /chat?mode=ask is Ask BOBO (App Flow S11 → S8): it answers only from saved memories.
import { config } from "../config.js";
import { assets } from "../assets.js";
import { copy } from "../copy.js";
import { el, pxIcon } from "../dom.js";
import { breakDue, sendFailure, TEXT_LIMIT, uiFor, WAKE_TRIES, WAKE_WAIT_MS } from "../chat_rules.js";
import { emoteFor, frameAt } from "../pet.js";
import { crisisList } from "./crisis.js";
import { saveMemoryCard } from "./memories.js";
import { petImage, setEmote } from "./pet_figure.js";

// The conversation lives while the app is open (per signed-in user), so switching tabs keeps it.
// Ask BOBO keeps its own list, so the two modes never mix.
const fresh = (userId) => ({ userId, items: [], times: [], breakShown: false });
const convos = { chat: fresh(null), ask: fresh(null) };

/** After "Delete chat history" (Me): the conversation on screen goes too, not just the server rows (7-A review). */
export function resetChat() {
  convos.chat = fresh(null);
  convos.ask = fresh(null);
}

/** Memories' Ask BOBO button hands the search box's words to Ask BOBO: they wait in the input until Send (yj, 4 Dec 2026). */
export function askBoboWith(text, userId) {
  if (convos.ask.userId !== userId) convos.ask = fresh(userId);
  convos.ask.draft = text;
}

export function renderChat(ctx) {
  const { api, store, state, onLeave } = ctx;
  const askMode = new URLSearchParams(location.search).get("mode") === "ask";
  const modeKey = askMode ? "ask" : "chat";
  if (convos[modeKey].userId !== state.user?.id) convos[modeKey] = fresh(state.user?.id ?? null);
  const convo = convos[modeKey];

  const helpBtn = document.getElementById("help-btn");
  const model = () => store.state.model;
  const stateFace = () => {
    const m = model();
    return m?.pet ? emoteFor({ status: m.pet.status, hp: m.pet.hp, stressLevel: m.stress_level, safety: m.safety }) ?? 18 : 18;
  };

  // ---------- header: BOBO's face + the AI disclosure ----------
  const petName = () => model()?.pet?.name ?? copy.app.name;
  const face = petImage({ emote: stateFace(), name: petName(), colour: model()?.pet?.colour, size: "small" });
  const nameLine = el("p", { class: "chat-name" }, petName());
  const disclosureLine = el("p", { class: "chat-disclosure" }, copy.chat.disclosure(petName()));
  const header = el("header", { class: "chat-header" }, [
    face,
    el("div", {}, [nameLine, disclosureLine, el("p", { class: "chat-ai-note" }, copy.chat.aiNote)]),
  ]);

  // While a reply's frames play, faceTimer is set; afterwards BOBO goes back to its own state face.
  let faceTimer = null;
  function playFace(frames) {
    clearTimeout(faceTimer);
    faceTimer = null;
    const started = Date.now();
    const step = () => {
      const e = frameAt(frames, Date.now() - started);
      setEmote(face, e ?? stateFace(), petName());
      faceTimer = e == null ? null : setTimeout(step, config.faceTickMs);
    };
    step();
  }

  // ---------- the message list ----------
  const log = el("ol", { class: "chat-log", "aria-live": "polite", "aria-label": copy.chat.messages });
  const typingText = el("span", { class: "visually-hidden" });
  let waking = false;
  const setWaking = (on) => {
    waking = on;
    typingText.className = on ? "" : "visually-hidden";
    typingText.textContent = on ? copy.chat.waking : copy.chat.typing(petName());
    if (on) scrollDown();
  };
  const typing = el("li", { class: "msg bobo typing", role: "status", hidden: true }, [
    el("span", { class: "typing-dots", "aria-hidden": "true" }, copy.chat.dots),
    typingText,
  ]);

  function bubble(item) {
    // S9: the Save memory card. Its element is kept, so an edit in progress survives a redraw.
    if (item.who === "card") {
      item.node ??= el("li", { class: "msg card" }, saveMemoryCard({
        api,
        suggestion: item.suggestion,
        // Not now: the card goes away for good; no request is made, so nothing is stored.
        onDone: (how) => { if (how === "not_now") { item.gone = true; item.node?.remove(); } },
      }));
      return item.node;
    }
    const li = el("li", { class: `msg ${item.who}`, "data-kind": item.kind ?? null }, [el("p", { class: "msg-text" }, item.text)]);
    if (item.label) li.append(el("span", { class: "msg-label" }, item.label));
    // Auto memory mode (UI · C38): the server saved this message; a link opens it in Memories.
    if (item.saved) li.append(el("a", { class: "msg-saved", href: `/memories/${encodeURIComponent(item.saved.id)}` }, copy.chat.memorySaved));
    if (item.retry) {
      li.append(el("button", { class: "btn msg-retry", type: "button", onclick: () => retry(item) }, copy.chat.tryAgain));
    }
    return li;
  }

  function quickReplies() {
    return el("li", { class: "quick-replies" }, [
      el("p", { class: "visually-hidden" }, copy.chat.quickRepliesLabel),
      ...copy.chat.quickReplies.map((q) => el("button", { class: "btn chip", type: "button", onclick: () => send(q) }, q)),
    ]);
  }

  function drawLog() {
    const items = convo.items.filter((item) => !item.gone);
    const children = items.length
      ? items.map(bubble)
      : askMode
        ? [bubble({ who: "bobo", text: copy.chat.ask.greeting })]
        : [bubble({ who: "bobo", text: copy.chat.greeting }), quickReplies()]; // empty state (App Flow §4)
    // Canvas Chat board (yj, 4 Dec 2026): a "Today" divider above the talk (the chat on screen is this visit's only).
    log.replaceChildren(el("li", { class: "chat-day", "aria-hidden": "true" }, copy.chat.today), ...children, typing);
    scrollDown();
  }
  const scrollDown = () => requestAnimationFrame(() => {
    const view = document.getElementById("view");
    if (view) view.scrollTop = view.scrollHeight;
  });

  // ---------- care card: help lines while BOBO comforts; the chat is never locked ----------
  const careArea = el("div", { class: "care-area", "aria-live": "polite" });
  let careCard = null;
  let careEnded = false; // the store's copy of `safety` is stale until it reloads
  function showCare(size) {
    helpBtn?.toggleAttribute("data-highlight", true);
    if (!careCard) {
      const status = el("p", { class: "field-error", role: "alert", hidden: true });
      const leave = el("button", { class: "btn", type: "button" }, copy.safety.leave);
      leave.addEventListener("click", async () => {
        leave.disabled = true;
        try {
          await api.safetyResume();
        } catch (err) {
          leave.disabled = false;
          status.textContent = sendFailure(err).message;
          status.hidden = false;
          return;
        }
        delete document.documentElement.dataset.safety;
        document.dispatchEvent(new CustomEvent("bobo:safety", { detail: { on: false } }));
        store.load({ userId: state.user?.id });
        input.focus();
      });
      careCard = el("details", { class: "care-card" }, [
        el("summary", {}, copy.chat.careTitle),
        crisisList(copy.safety.answers[1]), // 999 first
        el("div", { class: "actions" }, leave),
        status,
      ]);
      careArea.replaceChildren(careCard);
      document.documentElement.dataset.safety = "true"; // music off (PRD §12 step 1)
      document.dispatchEvent(new CustomEvent("bobo:safety", { detail: { on: true } }));
    }
    if (size === "full") careCard.open = true;
  }
  const onSafety = (e) => {
    if (e.detail.on) return;
    careEnded = true;
    careCard = null;
    careArea.replaceChildren();
    helpBtn?.removeAttribute("data-highlight");
  };
  document.addEventListener("bobo:safety", onSafety);

  // ---------- composer ----------
  const input = el("textarea", {
    id: "chat-input", name: "text", rows: 1, maxlength: TEXT_LIMIT, autocomplete: "off", placeholder: copy.chat.inputLabel,
    "aria-describedby": "chat-error",
  });
  // Canvas Chat board (yj, 4 Dec 2026): a round send button with an arrow; the word stays for screen readers.
  const sendBtn = el("button", { class: "btn primary chat-send", type: "submit" }, [pxIcon(assets.icons.viewBox, assets.icons.send), el("span", { class: "visually-hidden" }, copy.chat.send)]);
  const error = el("p", { class: "field-error", id: "chat-error", role: "alert", hidden: true });
  const form = el("form", { class: "chat-composer", novalidate: true }, [
    el("label", { for: "chat-input", class: "visually-hidden" }, copy.chat.inputLabel),
    input,
    sendBtn,
    error,
  ]);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    send(input.value);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      send(input.value);
    }
  });

  let busy = false;
  let left = false;
  const setBusy = (b) => {
    busy = b;
    sendBtn.disabled = b;
    sendBtn.toggleAttribute("aria-busy", b);
    typing.hidden = !b;
    if (b) scrollDown();
    else setWaking(false);
  };

  async function send(raw, { isRetry = false } = {}) {
    const text = String(raw ?? "").trim();
    if (!text || busy) return;
    error.hidden = true;
    const mine = { who: "user", text };
    if (!isRetry) {
      convo.items.push(mine);
      input.value = "";
    }
    drawLog();
    setBusy(true);
    try {
      let r = await (askMode ? api.ask(text) : api.chat(text));
      for (let i = 2; r.kind === "waking"; i++) {
        setWaking(true);
        await new Promise((done) => setTimeout(done, WAKE_WAIT_MS));
        if (left) {
          // Left while BOBO was asleep: nothing was saved, so keep the text for next time.
          convo.items = convo.items.filter((item) => item !== mine);
          if (!isRetry) convo.draft = text;
          return;
        }
        r = await api.chat(text, i >= WAKE_TRIES);
      }
      const ui = uiFor(r);
      convo.items.push({ who: "bobo", text: ui.text, kind: ui.kind, label: ui.label, retry: ui.retry, sentText: text, saved: r.memory_saved ?? null });
      if (r.memory_suggestion) convo.items.push({ who: "card", suggestion: r.memory_suggestion });
      convo.times.push(Date.now());
      if (!left) helpBtn?.toggleAttribute("data-highlight", ui.highlightHelp || !!careCard);
      playFace(ui.frames);
      if (!convo.breakShown && breakDue(convo.times, Date.now())) {
        convo.breakShown = true;
        convo.items.push({ who: "bobo", text: copy.chat.breakText, kind: "break" });
      }
      setBusy(false);
      drawLog();
      if (ui.card && !left) {
        showCare(ui.card); // the server already turned safety mode on
        scrollDown();
      }
      store.load({ userId: state.user?.id }); // HP (+5 once a day) and BOBO's state, from the server
    } catch (err) {
      // The message wasn't answered: take it back off the list and put the text back in the box.
      if (!isRetry) {
        convo.items = convo.items.filter((item) => item !== mine);
        if (left) convo.draft = text;
        input.value = text;
      }
      const f = sendFailure(err);
      error.textContent = f.message;
      error.hidden = false;
      setBusy(false);
      drawLog();
      input.focus();
    }
  }

  // Retry (on a backup reply): "Sends the last message again" (App Flow §3).
  function retry(item) {
    item.retry = false;
    send(item.sentText, { isRetry: true });
  }

  // Silent warm-up so the first reply is faster (TRD §6.6). Throttled and skipped server-side when AI is off.
  api.chatWarmup().catch(() => {});
  if (!model()) store.load({ userId: state.user?.id });
  // Opened directly, the pet arrives after the first draw: its own name and colour replace the fallback.
  function drawPet() {
    nameLine.textContent = petName();
    disclosureLine.textContent = copy.chat.disclosure(petName());
    setWaking(waking);
    if (model()?.pet) face.dataset.colour = model().pet.colour;
    if (!faceTimer) setEmote(face, stateFace(), petName());
  }
  drawPet();
  const unsubscribe = store.subscribe(() => {
    if (!model()?.safety) careEnded = false;
    else if (!careCard && !careEnded) showCare("small");
    drawPet();
  });
  onLeave(() => {
    left = true;
    document.removeEventListener("bobo:safety", onSafety);
    clearTimeout(faceTimer);
    unsubscribe();
    helpBtn?.removeAttribute("data-highlight");
  });

  if (convo.draft) {
    input.value = convo.draft;
    convo.draft = null;
  }
  if (model()?.safety) showCare("small");
  drawLog();
  queueMicrotask(() => input.focus({ preventScroll: true }));
  // Ask BOBO mode says what it does, and leads back to normal chat.
  const askBanner = askMode
    ? el("p", { class: "banner ask-banner" }, [copy.chat.ask.banner, " ", el("a", { href: "/chat" }, copy.chat.back)])
    : null;
  return el("div", { class: "chat" }, [header, askBanner, log, careArea, form]);
}
