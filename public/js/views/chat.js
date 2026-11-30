// S8 Chat (App Flow Journey 4, §3 "Chat", §4 states; PRD F04, F12; TRD §6.2, §6.5). No streaming: typing
// dots until the checked reply arrives. Unstyled on purpose (the design teammate owns the look).
//
// - The header always says BOBO is an AI, not a therapist (F12).
// - BOBO's face follows the reply's emote tag for ~1.5 s, then the comfort face (chat_rules.replyFrames).
// - Safety mode → the crisis card (2-C) opens; safety fallback → Need help is highlighted.
// - Backup replies carry the "backup reply" label and Retry. Message text stays in the box if sending fails.
// - A silent warm-up call when the screen opens; a gentle break suggestion after 30 minutes of chat.
import { el } from "../dom.js";
import { BREAK_TEXT, breakDue, CHAT_DISCLOSURE, GREETING, QUICK_REPLIES, sendFailure, TEXT_LIMIT, uiFor } from "../chat_rules.js";
import { emoteFor, frameAt } from "../pet.js";
import { openCrisisCard } from "./crisis.js";
import { petImage, setEmote } from "./pet_figure.js";

// The conversation lives while the app is open (per signed-in user), so switching tabs keeps it.
let convo = { userId: null, items: [], times: [], breakShown: false };

export function renderChat(ctx) {
  const { api, store, state, onLeave } = ctx;
  if (convo.userId !== state.user?.id) convo = { userId: state.user?.id ?? null, items: [], times: [], breakShown: false };

  const helpBtn = document.getElementById("help-btn");
  const model = () => store.state.model;
  const stateFace = () => {
    const m = model();
    return m?.pet ? emoteFor({ status: m.pet.status, hp: m.pet.hp, stressLevel: m.stress_level, safety: m.safety }) ?? 18 : 18;
  };

  // ---------- header: BOBO's face + the AI disclosure ----------
  const face = petImage({ emote: stateFace(), name: model()?.pet?.name ?? "BOBO", colour: model()?.pet?.colour, size: "small" });
  const header = el("header", { class: "chat-header" }, [
    face,
    el("div", {}, [el("p", { class: "chat-name" }, model()?.pet?.name ?? "BOBO"), el("p", { class: "chat-disclosure" }, CHAT_DISCLOSURE)]),
  ]);

  // While a reply's frames play, faceTimer is set; afterwards BOBO goes back to its own state face.
  let faceTimer = null;
  function playFace(frames) {
    clearTimeout(faceTimer);
    faceTimer = null;
    const started = Date.now();
    const step = () => {
      const e = frameAt(frames, Date.now() - started);
      setEmote(face, e ?? stateFace(), model()?.pet?.name);
      faceTimer = e == null ? null : setTimeout(step, 250);
    };
    step();
  }

  // ---------- the message list ----------
  const log = el("ol", { class: "chat-log", "aria-live": "polite", "aria-label": "Messages" });
  const typing = el("li", { class: "msg bobo typing", role: "status", hidden: true }, [
    el("span", { class: "typing-dots", "aria-hidden": "true" }, "• • •"),
    el("span", { class: "visually-hidden" }, "BOBO is typing…"),
  ]);

  function bubble(item) {
    const li = el("li", { class: `msg ${item.who}`, "data-kind": item.kind ?? null }, [el("p", { class: "msg-text" }, item.text)]);
    if (item.label) li.append(el("span", { class: "msg-label" }, item.label));
    if (item.retry) {
      li.append(el("button", { class: "btn msg-retry", type: "button", onclick: () => retry(item) }, "Retry"));
    }
    return li;
  }

  function quickReplies() {
    return el("li", { class: "quick-replies" }, [
      el("p", { class: "visually-hidden" }, "Quick replies"),
      ...QUICK_REPLIES.map((q) => el("button", { class: "btn chip", type: "button", onclick: () => send(q) }, q)),
    ]);
  }

  function drawLog() {
    const children = convo.items.length
      ? convo.items.map(bubble)
      : [bubble({ who: "bobo", text: GREETING }), quickReplies()]; // empty state (App Flow §4)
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
  const sendBtn = el("button", { class: "btn primary", type: "submit" }, "Send");
  const error = el("p", { class: "field-error", id: "chat-error", role: "alert", hidden: true });
  const form = el("form", { class: "chat-composer", novalidate: true }, [
    el("label", { for: "chat-input", class: "visually-hidden" }, "Message BOBO"),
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
      const r = await api.chat(text);
      const ui = uiFor(r);
      convo.items.push({ who: "bobo", text: ui.text, kind: ui.kind, label: ui.label, retry: ui.retry, sentText: text });
      convo.times.push(Date.now());
      helpBtn?.toggleAttribute("data-highlight", ui.highlightHelp);
      playFace(ui.frames);
      if (!convo.breakShown && breakDue(convo.times, Date.now())) {
        convo.breakShown = true;
        convo.items.push({ who: "bobo", text: BREAK_TEXT, kind: "break" });
      }
      setBusy(false);
      drawLog();
      if (ui.crisis) openCrisisCard(helpBtn); // Phase 5 completes S10 safety mode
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
  const unsubscribe = store.subscribe(() => {
    if (!faceTimer) setEmote(face, stateFace(), model()?.pet?.name);
  });
  onLeave(() => {
    clearTimeout(faceTimer);
    unsubscribe();
    helpBtn?.removeAttribute("data-highlight");
  });

  drawLog();
  queueMicrotask(() => input.focus({ preventScroll: true }));
  return el("div", { class: "chat" }, [header, log, form]);
}
