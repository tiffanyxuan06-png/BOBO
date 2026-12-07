// Friend chat (4 Dec 2026, Tiffany): text between two friends in the Care Circle, at /friends/:username/chat.
// Only the two of them can read it; BOBO's AI never does. It looks like BOBO chat (same bubbles and composer).
// A message with a crisis keyword is still sent, and Need help opens for the sender (server: safety: true).
// New messages from the friend arrive through the 2 s poll (bobo:sync when the sync rev changes).
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { openCrisisCard } from "./crisis.js";

export const FRIEND_TEXT_MAX = 500; // server/friends.ts FRIEND_TEXT_MAX

export function renderFriendChat({ api, toast, onLeave }, { username }) {
  const t = copy.friendChat;
  const log = el("ol", { class: "chat-log", "aria-live": "polite", "aria-label": t.messages(username) });
  const box = el("textarea", { id: "friend-chat-text", rows: 1, maxlength: FRIEND_TEXT_MAX, placeholder: t.placeholder(username), "aria-label": t.placeholder(username) });
  const send = el("button", { class: "btn primary", type: "submit" }, t.send);
  const root = el("div", { class: "chat friend-chat" }, [
    el("p", { class: "chat-disclosure" }, t.privacy(username)),
    log,
    el("form", {
      class: "chat-composer", novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        const text = box.value.trim();
        if (!text) return;
        send.disabled = true;
        try {
          const r = await api.sendFriendMessage(username, text);
          box.value = "";
          await load();
          if (r.safety) openCrisisCard(send); // the same Need help as BOBO chat; the message was still sent
        } catch (err) {
          toast?.(err?.message ?? copy.errors.connect);
        } finally {
          send.disabled = false;
          box.focus();
        }
      },
    }, [box, send]),
  ]);
  // Enter sends, Shift+Enter is a new line, like BOBO chat (QA 7 Dec: Enter only made a new line).
  box.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (!send.disabled) box.form.requestSubmit();
    }
  });

  // Scroll the page to the very end, like BOBO chat: scrollIntoView({ block: "end" }) put the newest message under the
  // message box, so it looked as if the chat didn't move down (5 Dec).
  const scrollDown = () => requestAnimationFrame(() => {
    const view = document.getElementById("view");
    if (view) view.scrollTop = view.scrollHeight;
  });
  let shown = null; // ids already drawn; null until the first load, so an empty chat still shows its empty line
  async function load() {
    try {
      const { messages } = await api.friendMessages(username);
      const key = messages.map((m) => m.id).join(",");
      if (key === shown) return; // nothing new: keep the scroll and focus as they are
      shown = key;
      log.replaceChildren(...(messages.length
        ? messages.map((m) => el("li", { class: `msg ${m.mine ? "user" : "bobo"}` }, el("p", { class: "msg-text" }, m.text)))
        : [el("li", { class: "empty" }, t.empty(username))]));
      scrollDown();
    } catch (err) {
      log.replaceChildren(el("li", { class: "status", role: "alert" }, err?.message ?? copy.errors.connect));
    }
  }
  document.addEventListener("bobo:sync", load);
  onLeave?.(() => document.removeEventListener("bobo:sync", load));
  load();
  return root;
}
