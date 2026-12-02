// S14 Me / Settings (prompt 5-A; App Flow S14, Journey 10, decision 4; PRD §9 S14 row). Unstyled on purpose.
// Each row opens its own page; the delete controls open confirm popups. Demo accounts can't delete everything.
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { resetChat } from "./chat.js";

function confirmDialog({ title, body, yes, no = copy.me.no, onYes, everything = false }) {
  const error = el("p", { class: "form-error", role: "alert", hidden: true });
  const noBtn = el("button", { class: `btn${everything ? " primary btn-large" : ""}`, type: "button" }, no);
  const yesBtn = el("button", { class: "btn danger", type: "button" }, yes);
  const d = el("dialog", { class: "sheet", role: "alertdialog", "aria-labelledby": "confirm-title", "aria-describedby": "confirm-body" }, [
    el("h2", { id: "confirm-title" }, title),
    body,
    error,
    // "No" first, bigger and focused by default (decision 4).
    el("div", { class: "actions" }, [noBtn, yesBtn]),
  ]);
  noBtn.addEventListener("click", () => d.close());
  yesBtn.addEventListener("click", async () => {
    yesBtn.disabled = noBtn.disabled = true;
    yesBtn.setAttribute("aria-busy", "true");
    error.hidden = true;
    try {
      await onYes();
      d.close();
    } catch (err) {
      error.textContent = err?.status ? err.message : copy.errors.connect;
      error.hidden = false;
      yesBtn.disabled = noBtn.disabled = false;
      yesBtn.removeAttribute("aria-busy");
    }
  });
  d.addEventListener("close", () => d.remove());
  document.body.append(d);
  d.showModal();
  noBtn.focus();
  return d;
}

export function renderMe(ctx) {
  const { state, store, api, toast, signOutBlock, signedOut } = ctx;
  const { user } = state;
  const isDemo = !!state.is_demo;

  const row = (href, label, extra) => el("li", {}, el("a", { href }, [label, extra ?? null]));
  const colourDot = store.state.colourDot
    ? [el("span", { class: "dot inline-dot", "aria-hidden": "true" }), el("span", { class: "visually-hidden" }, copy.app.newColour)]
    : null;

  const deletePart = (scope) => {
    const d = copy.me.deletePart[scope];
    return el("li", {}, el("button", {
      class: "btn danger", type: "button",
      onclick: () => confirmDialog({
        title: d.label, body: el("p", { id: "confirm-body" }, d.question), yes: copy.me.yes,
        onYes: async () => {
          await api.deleteData(scope);
          if (scope === "chats") resetChat(); // the chat on screen goes too
          toast(d.done);
        },
      }),
    }, d.label));
  };

  const everything = isDemo
    ? el("li", {}, [
        el("button", { class: "btn danger", type: "button", disabled: true, "aria-describedby": "demo-locked" }, copy.me.deleteAll),
        el("p", { class: "hint", id: "demo-locked" }, copy.me.deleteEverything.demoLocked),
      ])
    : el("li", {}, el("button", {
        class: "btn danger", type: "button",
        onclick: () => confirmDialog({
          title: copy.me.deleteAll,
          body: el("div", { id: "confirm-body" }, [
            el("p", {}, copy.me.deleteEverything.question),
            el("p", {}, copy.me.deleteEverything.goes),
            el("ul", { class: "plain-list" }, copy.me.deleteEverything.items.map((i) => el("li", {}, i))),
          ]),
          yes: copy.me.deleteEverything.yes,
          no: copy.me.deleteEverything.no,
          everything: true,
          onYes: async () => {
            await api.deleteData("all");
            signedOut(); // the account is gone: back to S1 (App Flow Journey 10 step 2)
          },
        }),
      }, copy.me.deleteAll));

  return el("div", { class: "me" }, [
    el("section", { class: "account", "aria-label": copy.me.account }, [
      el("span", { class: "avatar", "aria-hidden": "true" }, user.username.charAt(0)),
      el("p", {}, [copy.me.signedInAs, el("strong", {}, copy.careCircle.at(user.username)), el("br"), el("span", { class: "muted" }, user.email)]),
    ]),
    el("nav", { class: "section", "aria-label": copy.me.settings }, [
      el("h3", {}, copy.me.settings),
      el("ul", { class: "list" }, [
        row("/preferences", copy.me.preferences),
        row("/me/colours", copy.me.colours, colourDot),
        row("/me/rest-mode", copy.me.restMode),
        row("/me/care-circle", copy.me.careCircle),
        row("/tutorial", copy.me.tutorial),
        row("/me/about", copy.me.about),
        isDemo ? row("/me/demo", copy.me.demo) : null,
      ]),
    ]),
    el("section", { class: "section", "aria-labelledby": "data-title" }, [
      el("h3", { id: "data-title" }, copy.me.data),
      el("ul", { class: "plain-list delete-list" }, [deletePart("chats"), deletePart("memories"), everything]),
    ]),
    ...signOutBlock(),
  ]);
}
