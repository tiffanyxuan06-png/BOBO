// S14 Me / Settings (prompt 5-A; App Flow S14, Journey 10, decision 4; PRD §9 S14 row). Unstyled on purpose.
// Each row opens its own page; the delete controls open confirm popups. Demo accounts can't delete everything.
import { el } from "../dom.js";
import { DELETE_EVERYTHING, DELETE_PART } from "../safety_rules.js";
import { resetChat } from "./chat.js";

function confirmDialog({ title, body, yes, no = "No", onYes, everything = false }) {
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
      error.textContent = err?.status ? err.message : "Couldn't connect. Try again.";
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
    ? [el("span", { class: "dot inline-dot", "aria-hidden": "true" }), el("span", { class: "visually-hidden" }, ", new colour")]
    : null;

  const deletePart = (scope) => {
    const d = DELETE_PART[scope];
    return el("li", {}, el("button", {
      class: "btn danger", type: "button",
      onclick: () => confirmDialog({
        title: d.label, body: el("p", { id: "confirm-body" }, d.question), yes: "Yes, delete",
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
        el("button", { class: "btn danger", type: "button", disabled: true, "aria-describedby": "demo-locked" }, "Delete everything"),
        el("p", { class: "hint", id: "demo-locked" }, DELETE_EVERYTHING.demoLocked),
      ])
    : el("li", {}, el("button", {
        class: "btn danger", type: "button",
        onclick: () => confirmDialog({
          title: "Delete everything",
          body: el("div", { id: "confirm-body" }, [
            el("p", {}, DELETE_EVERYTHING.question),
            el("p", {}, DELETE_EVERYTHING.goes),
            el("ul", { class: "plain-list" }, DELETE_EVERYTHING.items.map((i) => el("li", {}, i))),
          ]),
          yes: DELETE_EVERYTHING.yes,
          no: DELETE_EVERYTHING.no,
          everything: true,
          onYes: async () => {
            await api.deleteData("all");
            signedOut(); // the account is gone: back to S1 (App Flow Journey 10 step 2)
          },
        }),
      }, "Delete everything"));

  return el("div", { class: "me" }, [
    el("section", { class: "account", "aria-label": "Your account" }, [
      el("span", { class: "avatar", "aria-hidden": "true" }, user.username.charAt(0)),
      el("p", {}, ["Signed in as ", el("strong", {}, `@${user.username}`), el("br"), el("span", { class: "muted" }, user.email)]),
    ]),
    el("nav", { class: "section", "aria-label": "Settings" }, [
      el("h3", {}, "Settings"),
      el("ul", { class: "list" }, [
        row("/preferences", "Reminders, quiet hours, memory mode, music, sound and motion"),
        row("/me/colours", "Colours & accessories", colourDot),
        row("/me/rest-mode", "Rest mode"),
        row("/me/care-circle", "Care Circle"),
        row("/tutorial", "Onboarding tutorial"),
        row("/me/about", "About BOBO"),
        isDemo ? row("/me/demo", "Demo Controls") : null,
      ]),
    ]),
    el("section", { class: "section", "aria-labelledby": "data-title" }, [
      el("h3", { id: "data-title" }, "Your data"),
      el("ul", { class: "plain-list delete-list" }, [deletePart("chats"), deletePart("memories"), everything]),
    ]),
    ...signOutBlock(),
  ]);
}
