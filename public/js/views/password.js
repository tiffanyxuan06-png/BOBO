// Forgot password, Set a new password (from the reset email), the Google finish step, and Change password in
// Settings › Data & privacy (team decision 7 Dec 2026; TRD §9.1). Unstyled, accessible forms: a label above each
// field, its error under it, the button disabled until the form is ready. The server checks everything again;
// only the server talks to Supabase.
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { canSubmitNewPassword, isEmail, MESSAGES, signUpErrors } from "./auth_rules.js";

const p = copy.password;
const a = copy.auth;

/** A labelled input with its own error line. */
function field({ id, label, type = "text", autocomplete, hint, maxlength }) {
  const input = el("input", {
    id, name: id, type, autocomplete, maxlength, required: true, autocapitalize: "none", spellcheck: "false",
    "aria-describedby": [hint ? `${id}-hint` : null, `${id}-error`].filter(Boolean).join(" "),
  });
  const error = el("p", { class: "field-error", id: `${id}-error`, hidden: true });
  const node = el("div", { class: "field" }, [
    el("label", { for: id }, label),
    input,
    hint ? el("p", { class: "hint", id: `${id}-hint` }, hint) : null,
    error,
  ]);
  const setError = (message) => {
    error.textContent = message ?? "";
    error.hidden = !message;
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  };
  return { node, input, setError };
}

/** A tick box with its own error line. */
function check(id, label, hint) {
  const input = el("input", { type: "checkbox", name: id, id, required: true, "aria-describedby": `${id}-error` });
  const error = el("p", { class: "field-error", id: `${id}-error`, hidden: true });
  const node = el("div", { class: "field" }, [
    el("label", { class: "check" }, [input, el("span", {}, label)]),
    hint ? el("p", { class: "hint" }, hint) : null,
    error,
  ]);
  const setError = (message) => { error.textContent = message ?? ""; error.hidden = !message; };
  return { node, input, setError };
}

/**
 * Runs one submit: busy label, then either done() or an error shown under its field (by name) or for the form.
 * Network errors offer Retry, like the sign-in screen.
 */
function submitter({ button, busyLabel, formError, fields, onSend, refresh }) {
  const label = button.textContent;
  let busy = false;
  async function run() {
    busy = true;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = busyLabel;
    formError.hidden = true;
    try {
      await onSend();
    } catch (err) {
      const target = err.field && fields[err.field];
      if (target) {
        target.setError(err.message);
        target.input.focus();
      } else {
        formError.replaceChildren(err.status ? err.message : a.network);
        if (!err.status) {
          const again = el("button", { type: "button", class: "link-btn", onclick: run }, copy.errors.retry);
          formError.append(" ", again);
        }
        formError.hidden = false;
      }
    } finally {
      busy = false;
      button.removeAttribute("aria-busy");
      button.textContent = label;
      refresh();
    }
  }
  return { run, isBusy: () => busy };
}

const formErrorBox = () => el("div", { class: "form-error", role: "alert", hidden: true });

// ---------- Forgot password ----------

export function renderForgotPassword({ api }) {
  const email = field({ id: "email", label: a.email, type: "email", autocomplete: "email", maxlength: "254" });
  email.input.setAttribute("inputmode", "email");
  const formError = formErrorBox();
  const button = el("button", { class: "btn primary", type: "submit", disabled: true }, p.send);
  const sent = el("p", { class: "card", role: "status", hidden: true }, p.sent);
  const form = el("form", { class: "form", novalidate: true }, [email.node, formError, button]);

  const refresh = () => { button.disabled = s.isBusy() || !isEmail(email.input.value); };
  const s = submitter({
    button, busyLabel: p.sending, formError, fields: { email }, refresh,
    onSend: async () => {
      await api.forgotPassword(email.input.value.trim());
      form.hidden = true;
      sent.hidden = false;
      sent.focus?.();
    },
  });
  email.input.addEventListener("input", () => { email.setError(null); formError.hidden = true; refresh(); });
  email.input.addEventListener("focusout", () => email.setError(email.input.value && !isEmail(email.input.value) ? MESSAGES.email : null));
  form.addEventListener("submit", (e) => { e.preventDefault(); if (!button.disabled) s.run(); });

  return el("div", { class: "auth" }, [
    el("h2", { class: "h" }, p.forgotTitle),
    el("p", { class: "muted" }, p.forgotLine),
    form,
    sent,
    el("p", { class: "auth-switch" }, el("a", { class: "link-btn", href: "/auth?mode=signin" }, p.backToSignIn)),
  ]);
}

// ---------- Set a new password (the reset email's link) ----------

// Supabase puts the one-time token after "#" in the link. It is read once and removed from the address bar and
// history straight away; the app may draw this screen more than once, so it is kept here until used.
let resetToken = null;
function takeResetToken() {
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.get("access_token")) resetToken = hash.get("access_token");
  if (location.hash) history.replaceState(history.state, "", location.pathname);
  return resetToken;
}

export function renderResetPassword({ api, afterSignIn }) {
  const token = takeResetToken();
  const askAgain = el("a", { class: "btn", href: "/forgot-password" }, p.askAgain);
  if (!token) {
    return el("div", { class: "auth" }, [
      el("h2", { class: "h" }, p.resetTitle),
      el("p", { role: "alert" }, p.linkMissing),
      askAgain,
    ]);
  }

  const password = field({ id: "password", label: p.newPassword, type: "password", autocomplete: "new-password", hint: a.passwordHint, maxlength: "128" });
  const formError = formErrorBox();
  const button = el("button", { class: "btn primary", type: "submit", disabled: true }, p.save);
  const form = el("form", { class: "form", novalidate: true }, [password.node, formError, button]);
  const refresh = () => { button.disabled = s.isBusy() || !canSubmitNewPassword(password.input.value); };
  const s = submitter({
    button, busyLabel: p.saving, formError, fields: { password }, refresh,
    onSend: async () => {
      await api.resetPassword(token, password.input.value);
      resetToken = null;
      await afterSignIn();
    },
  });
  password.input.addEventListener("input", () => { password.setError(null); formError.hidden = true; refresh(); });
  password.input.addEventListener("focusout", () => password.setError(signUpErrors({ password: password.input.value }).password));
  form.addEventListener("submit", (e) => { e.preventDefault(); if (!button.disabled) s.run(); });

  return el("div", { class: "auth" }, [
    el("h2", { class: "h" }, p.resetTitle),
    el("p", { class: "muted" }, p.resetLine),
    form,
    el("p", { class: "auth-switch" }, askAgain),
  ]);
}

// ---------- Google: finish sign-up ----------

export function renderGoogleFinish({ api, afterSignIn }) {
  const username = field({ id: "username", label: a.username, autocomplete: "username", hint: a.usernameHint, maxlength: "20" });
  const isAdult = check("isAdult", a.isAdult, a.under18);
  const pdpaConsent = check("pdpaConsent", a.pdpa);
  const formError = formErrorBox();
  const button = el("button", { class: "btn primary", type: "submit", disabled: true }, p.finish);
  const form = el("form", { class: "form", novalidate: true }, [
    username.node, el("div", { class: "card auth-checks" }, [isAdult.node, pdpaConsent.node]), formError, button,
  ]);
  const values = () => ({ username: username.input.value, isAdult: isAdult.input.checked, pdpaConsent: pdpaConsent.input.checked });
  const refresh = () => {
    const v = values();
    button.disabled = s.isBusy() || !v.username.trim() || !!signUpErrors(v).username || !v.isAdult || !v.pdpaConsent;
  };
  const s = submitter({
    button, busyLabel: p.finishing, formError, fields: { username, isAdult, pdpaConsent }, refresh,
    onSend: async () => {
      await api.googleFinish(values());
      await afterSignIn();
    },
  });
  form.addEventListener("input", (e) => {
    ({ username, isAdult, pdpaConsent })[e.target.name]?.setError(null);
    formError.hidden = true;
    refresh();
  });
  username.input.addEventListener("focusout", () => username.setError(signUpErrors(values()).username));
  form.addEventListener("submit", (e) => { e.preventDefault(); if (!button.disabled) s.run(); });

  return el("div", { class: "auth" }, [
    el("h2", { class: "h" }, p.finishTitle),
    el("p", { class: "muted" }, p.finishLine),
    form,
  ]);
}

// ---------- Change password (Settings › Data & privacy) ----------

export function changePasswordCard({ api, toast, isDemo }) {
  const current = field({ id: "current-password", label: p.current, type: "password", autocomplete: "current-password", maxlength: "128" });
  const next = field({ id: "new-password", label: p.newPassword, type: "password", autocomplete: "new-password", hint: a.passwordHint, maxlength: "128" });
  const formError = formErrorBox();
  const button = el("button", { class: "btn", type: "submit", disabled: true, "aria-describedby": isDemo ? "password-demo-locked" : null }, p.change);
  const form = el("form", { class: "form", novalidate: true }, [current.node, next.node, formError, button]);
  const refresh = () => { button.disabled = isDemo || s.isBusy() || !current.input.value || !canSubmitNewPassword(next.input.value); };
  const s = submitter({
    button, busyLabel: p.changing, formError, refresh,
    fields: { currentPassword: current, newPassword: next },
    onSend: async () => {
      await api.changePassword(current.input.value, next.input.value);
      form.reset();
      toast(p.changed);
    },
  });
  form.addEventListener("input", (e) => {
    (e.target === current.input ? current : next).setError(null);
    formError.hidden = true;
    refresh();
  });
  next.input.addEventListener("focusout", () => next.setError(signUpErrors({ password: next.input.value }).password));
  form.addEventListener("submit", (e) => { e.preventDefault(); if (!button.disabled) s.run(); });
  if (isDemo) for (const i of form.querySelectorAll("input")) i.disabled = true;

  return el("section", { class: "set-card", "aria-label": p.changeTitle }, [
    el("h2", { class: "set-head" }, p.changeTitle),
    el("p", { class: "hint" }, p.changeHint),
    form,
    isDemo ? el("p", { class: "hint", id: "password-demo-locked" }, p.demoLocked) : null,
  ]);
}
