// S8 Chat (App Flow Journey 4, §3 "Chat", §4 states; PRD F04, F12; TRD §6.2, §6.5). No streaming: typing
// dots until the checked reply arrives. Unstyled on purpose (the design teammate owns the look).
//
// - The header always says BOBO is an AI, not a therapist (F12).
// - BOBO's face follows the reply's emote tag for ~1.5 s, then the comfort face (chat_rules.replyFrames).
// - Safety mode → the crisis card (2-C) opens; safety fallback → Need help is highlighted.
// - Backup replies carry the "backup reply" label and Retry. Message text stays in the box if sending fails.
// - A silent warm-up call when the screen opens; a gentle break suggestion after 30 minutes of chat.
// - 3-C: a "Save this?" reply shows the S9 card (Save / Edit / Not now); nothing is saved without a tap.
// - 3-C: /chat?mode=ask is Ask BOBO (App Flow S11 → S8): it answers only from saved memories.
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { breakDue, sendFailure, TEXT_LIMIT, uiFor } from "../chat_rules.js";
import { emoteFor, frameAt } from "../pet.js";
import { openCrisisCard } from "./crisis.js";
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
  const header = el("header", { class: "chat-header" }, [
    face,
    el("div", {}, [nameLine, el("p", { class: "chat-disclosure" }, copy.chat.disclosure)]),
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
    if (item.retry) {
      li.append(el("button", { class: "btn msg-retry", type: "button", onclick: () => retry(item) }, copy.errors.retry));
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
    log.replaceChildren(...children, typing);
    scrollDown();
  }
  const scrollDown = () => requestAnimationFrame(() => {
    const view = document.getElementById("view");
    if (view) view.scrollTop = view.scrollHeight;
  });

  // ---------- composer ----------
  const input = el("textarea", {
    id: "chat-input", name: "text", rows: 2, maxlength: TEXT_LIMIT, autocomplete: "off",
    "aria-describedby": "chat-error",
  });
  const sendBtn = el("button", { class: "btn primary", type: "submit" }, copy.chat.send);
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
  const setBusy = (b) => {
    busy = b;
    sendBtn.disabled = b;
    sendBtn.toggleAttribute("aria-busy", b);
    typing.hidden = !b;
    if (b) scrollDown();
  };

  async function send(raw, { isRetry = false } = {}) {
    const text = String(raw ?? "").trim();
    if (!text || busy) return;
    error.hidden = true;
    if (!isRetry) {
      convo.items.push({ who: "user", text });
      input.value = "";
    }
    drawLog();
    setBusy(true);
    try {
      const r = await (askMode ? api.ask(text) : api.chat(text));
      const ui = uiFor(r);
      convo.items.push({ who: "bobo", text: ui.text, kind: ui.kind, label: ui.label, retry: ui.retry, sentText: text });
      if (r.memory_suggestion) convo.items.push({ who: "card", suggestion: r.memory_suggestion });
      convo.times.push(Date.now());
      helpBtn?.toggleAttribute("data-highlight", ui.highlightHelp);
      playFace(ui.frames);
      if (!convo.breakShown && breakDue(convo.times, Date.now())) {
        convo.breakShown = true;
        convo.items.push({ who: "bobo", text: copy.chat.breakText, kind: "break" });
      }
      setBusy(false);
      drawLog();
      if (ui.crisis) openCrisisCard(helpBtn, { fromChat: true }); // S10: the server already turned safety mode on
      store.load({ userId: state.user?.id }); // HP (+5 once a day) and BOBO's state, from the server
    } catch (err) {
      // The message wasn't answered: take it back off the list and put the text back in the box.
      if (!isRetry) {
        convo.items.pop();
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
    typingText.textContent = copy.chat.typing(petName());
    if (model()?.pet) face.dataset.colour = model().pet.colour;
    if (!faceTimer) setEmote(face, stateFace(), petName());
  }
  drawPet();
  const unsubscribe = store.subscribe(drawPet);
  onLeave(() => {
    clearTimeout(faceTimer);
    unsubscribe();
    helpBtn?.removeAttribute("data-highlight");
  });

  drawLog();
  queueMicrotask(() => input.focus({ preventScroll: true }));
  // Ask BOBO mode says what it does, and leads back to normal chat.
  const askBanner = askMode
    ? el("p", { class: "banner ask-banner" }, [copy.chat.ask.banner, " ", el("a", { href: "/chat" }, copy.chat.back)])
    : null;
  return el("div", { class: "chat" }, [header, askBanner, log, form]);
}
