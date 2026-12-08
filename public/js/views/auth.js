// S26 Sign up / Sign in (App Flow Journey 1 step 4, §3 Onboarding).
// Labels above fields, each error under its own field, the main button disabled until the form
// is valid. The rules and wording live in auth_rules.js (tested); the server checks everything again.
// Canvas Onboard4 board (yj, 4 Dec 2026): sign-up is drawn as the tutorial's step 4 (progress bar full, "Save your
// BOBO"), with the two agreements in one card, a back arrow to step 3 and "Already have one? Sign in" under the
// button. Sign-in has its own title and "New here? Meet your BOBO".
import { assets } from "../assets.js";
import { copy } from "../copy.js";
import { el, pxIcon } from "../dom.js";
import { STEPS } from "../tutorial_rules.js";
import { canSubmitSignIn, canSubmitSignUp, signUpErrors, signUpFilled } from "./auth_rules.js";
import { progressBar } from "./tutorial.js";

const SIGN_UP_FORM = `
  <form class="form" novalidate>
    <div class="field">
      <label for="username">${copy.auth.username}</label>
      <input id="username" name="username" autocomplete="username" autocapitalize="none"
             spellcheck="false" maxlength="20" aria-describedby="username-hint username-error" required />
      <p class="hint" id="username-hint">${copy.auth.usernameHint}</p>
      <p class="field-error" id="username-error" hidden></p>
    </div>
    <div class="field">
      <label for="email">${copy.auth.email}</label>
      <input id="email" name="email" type="email" inputmode="email" autocomplete="email"
             autocapitalize="none" spellcheck="false" maxlength="254" aria-describedby="email-error" required />
      <p class="field-error" id="email-error" hidden></p>
    </div>
    <div class="field">
      <label for="password">${copy.auth.password}</label>
      <input id="password" name="password" type="password" autocomplete="new-password"
             maxlength="128" aria-describedby="password-hint password-error" required />
      <p class="hint" id="password-hint">${copy.auth.passwordHint}</p>
      <p class="field-error" id="password-error" hidden></p>
    </div>
    <div class="card auth-checks">
      <div class="field">
        <label class="check">
          <input type="checkbox" name="isAdult" aria-describedby="isAdult-hint isAdult-error" required />
          <span>${copy.auth.isAdult}</span>
        </label>
        <p class="hint" id="isAdult-hint">${copy.auth.under18}</p>
        <p class="field-error" id="isAdult-error" hidden></p>
      </div>
      <div class="field">
        <label class="check">
          <input type="checkbox" name="pdpaConsent" aria-describedby="pdpaConsent-error" required />
          <span>${copy.auth.pdpa}</span>
        </label>
        <p class="field-error" id="pdpaConsent-error" hidden></p>
      </div>
    </div>
    <div class="form-error" role="alert" hidden></div>
    <p class="hint" id="submit-hint">${copy.auth.incomplete}</p>
    <div class="actions tut-actions">
      <a class="btn tut-back" href="/tutorial?step=checkin" aria-label="${copy.tutorial.backStep}"><span aria-hidden="true">${copy.tutorial.backIcon}</span></a>
      <button class="btn primary" type="submit" aria-describedby="submit-hint" disabled>${copy.auth.create}</button>
    </div>
  </form>
  <p class="auth-switch">${copy.auth.haveOne} <a class="link-btn" href="/auth?mode=signin">${copy.auth.signIn}</a></p>
`;

const SIGN_IN_FORM = `
  <form class="form" novalidate>
    <div class="field">
      <label for="username">${copy.auth.username}</label>
      <input id="username" name="username" autocomplete="username" autocapitalize="none"
             spellcheck="false" maxlength="20" aria-describedby="username-error" required />
      <p class="field-error" id="username-error" hidden></p>
    </div>
    <div class="field">
      <div class="label-row">
        <label for="password">${copy.auth.password}</label>
        <a class="link-btn" href="/forgot-password">${copy.auth.forgot}</a>
      </div>
      <input id="password" name="password" type="password" autocomplete="current-password"
             maxlength="128" aria-describedby="password-error" required />
      <p class="field-error" id="password-error" hidden></p>
    </div>
    <div class="form-error" role="alert" hidden></div>
    <p class="hint" id="submit-hint">${copy.auth.signInIncomplete}</p>
    <button class="btn primary" type="submit" aria-describedby="submit-hint" disabled>${copy.auth.signIn}</button>
  </form>
  <p class="auth-switch">${copy.auth.newHere} <a class="link-btn" href="/tutorial">${copy.welcome.start}</a></p>
`;

// Google first, so it is seen without scrolling on both screens (UI fix, 8 Dec 2026). A full-page link (_top):
// Google refuses to sign in inside a frame.
const GOOGLE_START = `
  <a class="btn auth-google" href="/api/auth/google" target="_top">${copy.auth.google}</a>
  <a class="btn auth-google" href="/demo-login">${copy.auth.demo}</a>
  <p class="auth-or"><span>${copy.auth.or}</span></p>
`;

function read(form, isSignUp) {
  const data = new FormData(form);
  const base = { username: String(data.get("username") ?? ""), password: String(data.get("password") ?? "") };
  if (!isSignUp) return base;
  return { ...base, email: String(data.get("email") ?? ""), isAdult: data.has("isAdult"), pdpaConsent: data.has("pdpaConsent") };
}

export function renderAuth({ api, afterSignIn }) {
  const mode = new URLSearchParams(location.search).get("mode") === "signin" ? "signin" : "signup";
  const isSignUp = mode === "signup";

  const root = document.createElement("div");
  root.className = "auth";
  const save = STEPS.find((s) => s.id === "account");
  root.innerHTML = `
    <h2 class="h">${isSignUp ? save.title : copy.auth.signInTitle}</h2>
    <p class="muted">${isSignUp ? save.text : copy.auth.signInLine}</p>
    ${GOOGLE_START}
    ${isSignUp ? SIGN_UP_FORM : SIGN_IN_FORM}
  `;
  if (isSignUp) {
    const top = document.createElement("div");
    top.className = "tutorial-top";
    top.append(progressBar(STEPS.length, STEPS.length));
    root.prepend(top);
  }

  const form = root.querySelector("form");
  // Canvas Onboard4 (yj, 4 Dec 2026): an eye button shows or hides the password. It only changes the input type.
  const pw = form.querySelector("#password");
  const eyeLabel = el("span", { class: "visually-hidden" }, copy.auth.showPassword);
  const eye = el("button", { class: "btn chip pw-eye", type: "button", "aria-pressed": "false", "aria-controls": "password" }, [pxIcon(assets.icons.viewBox, assets.icons.eye), eyeLabel]);
  eye.addEventListener("click", () => {
    const show = pw.type === "password";
    pw.type = show ? "text" : "password";
    eye.setAttribute("aria-pressed", String(show));
    eyeLabel.textContent = show ? copy.auth.hidePassword : copy.auth.showPassword;
  });
  const pwRow = el("div", { class: "pw-row" });
  pw.replaceWith(pwRow);
  pwRow.append(pw, eye);
  const formError = form.querySelector(".form-error");
  const submit = form.querySelector('button[type="submit"]');
  const submitHint = form.querySelector("#submit-hint");
  const submitLabel = submit.textContent;
  const touched = new Set(); // a field's own error shows once the person has left it
  const serverErrors = {}; // errors from the server stay until that field changes
  let busy = false;

  function setFieldError(name, message, extra) {
    const box = form.querySelector(`#${name}-error`);
    const input = form.elements[name];
    if (!box || !input) return;
    box.replaceChildren(...(message ? [message] : []), ...(extra ? [" ", extra] : []));
    box.hidden = !message;
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  // Recompute every field error and the button state from what is typed now.
  function refresh() {
    const values = read(form, isSignUp);
    const local = isSignUp ? signUpErrors(values) : {};
    const filled = isSignUp && signUpFilled(values); // all filled in: show every field's error at once (UX review, 5 Dec)
    for (const name of ["username", "email", "password", "isAdult", "pdpaConsent"]) {
      if (serverErrors[name]) continue;
      setFieldError(name, touched.has(name) || filled ? local[name] : undefined);
    }
    const ready = (isSignUp ? canSubmitSignUp(values) : canSubmitSignIn(values)) && !Object.keys(serverErrors).length;
    submit.disabled = busy || !ready;
    submitHint.hidden = ready;
    if (isSignUp) submitHint.textContent = filled ? copy.auth.fixFields : copy.auth.incomplete;
  }

  form.addEventListener("input", (event) => {
    const name = event.target.name;
    if (serverErrors[name]) delete serverErrors[name];
    formError.hidden = true;
    if (event.target.type === "checkbox") touched.add(name);
    refresh();
  });
  form.addEventListener("focusout", (event) => {
    if (event.target.name) touched.add(event.target.name);
    refresh();
  });

  function showFormError(message, retry) {
    formError.replaceChildren(message);
    if (retry) {
      const again = document.createElement("button");
      again.type = "button";
      again.className = "link-btn";
      again.textContent = copy.errors.retry;
      again.addEventListener("click", retry);
      formError.append(" ", again);
    }
    formError.hidden = false;
  }

  async function send() {
    const values = read(form, isSignUp);
    if (!(isSignUp ? canSubmitSignUp(values) : canSubmitSignIn(values))) return;

    busy = true;
    formError.hidden = true;
    submit.disabled = true;
    submit.setAttribute("aria-busy", "true");
    submit.textContent = isSignUp ? copy.auth.creating : copy.auth.signingIn;

    try {
      await (isSignUp ? api.signUp(values) : api.signIn(values));
      await afterSignIn(); // always Home, or S2 when there is no pet yet (decision 6)
      return;
    } catch (err) {
      if (!err.status) {
        // No network or no answer: keep everything typed and offer Retry (Journey 1).
        showFormError(copy.auth.network, send);
      } else if (err.field && form.elements[err.field]) {
        let message = err.message;
        let extra;
        if (err.status === 409 && err.field === "email") {
          message = copy.auth.emailTaken;
          extra = document.createElement("a");
          extra.href = "/auth?mode=signin";
          extra.className = "link-btn";
          extra.textContent = copy.auth.signIn;
        }
        serverErrors[err.field] = true;
        setFieldError(err.field, message, extra);
        form.elements[err.field].focus();
      } else {
        // Errors about the whole form, e.g. "Incorrect username or password." (never says which).
        showFormError(err.message);
      }
    } finally {
      busy = false;
      submit.removeAttribute("aria-busy");
      submit.textContent = submitLabel;
      refresh();
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    send();
  });

  // Back from Google with a problem (?google=failed | email_taken): say so above the form.
  const googleError = copy.auth.googleErrors[new URLSearchParams(location.search).get("google")];
  if (googleError) showFormError(googleError);

  refresh();
  return root;
}
