// Sign up / Sign in screen. Rules mirror the server's checks in server/api.ts,
// so most mistakes are caught before a request is sent.

const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 8;

const SIGN_UP_FORM = `
  <form class="form" novalidate>
    <div class="field">
      <label for="username">Username</label>
      <input id="username" name="username" autocomplete="username" autocapitalize="none"
             spellcheck="false" maxlength="20" aria-describedby="username-hint" required />
      <p class="hint" id="username-hint">3–20 letters, numbers or underscores. You'll use this to sign in.</p>
    </div>
    <div class="field">
      <label for="email">Email</label>
      <input id="email" name="email" type="email" inputmode="email" autocomplete="email"
             autocapitalize="none" spellcheck="false" maxlength="254" required />
    </div>
    <div class="field">
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="new-password"
             maxlength="128" aria-describedby="password-hint" required />
      <p class="hint" id="password-hint">At least ${PASSWORD_MIN} characters.</p>
    </div>
    <label class="check">
      <input type="checkbox" name="isAdult" required />
      <span>I am 18 or older</span>
    </label>
    <label class="check">
      <input type="checkbox" name="pdpaConsent" required />
      <span>I agree BOBO uses my data only to run BOBO (PDPA)</span>
    </label>
    <p class="form-error" role="alert" hidden></p>
    <button class="btn primary" type="submit">Create account</button>
  </form>
`;

const SIGN_IN_FORM = `
  <form class="form" novalidate>
    <div class="field">
      <label for="username">Username</label>
      <input id="username" name="username" autocomplete="username" autocapitalize="none"
             spellcheck="false" maxlength="20" required />
    </div>
    <div class="field">
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="current-password"
             maxlength="128" required />
    </div>
    <p class="form-error" role="alert" hidden></p>
    <button class="btn primary" type="submit">Sign in</button>
  </form>
`;

function readSignUp(data) {
  return {
    username: String(data.get("username") ?? "").trim(),
    email: String(data.get("email") ?? "").trim(),
    password: String(data.get("password") ?? ""),
    isAdult: data.has("isAdult"),
    pdpaConsent: data.has("pdpaConsent"),
  };
}

function checkSignUp(v) {
  if (!USERNAME_RE.test(v.username)) return { field: "username", message: "Username must be 3–20 letters, numbers or underscores." };
  if (!EMAIL_RE.test(v.email)) return { field: "email", message: "Enter a valid email address." };
  if (v.password.length < PASSWORD_MIN) return { field: "password", message: `Password must be at least ${PASSWORD_MIN} characters.` };
  if (!v.isAdult) return { field: "isAdult", message: "Please confirm you are 18 or older." };
  if (!v.pdpaConsent) return { field: "pdpaConsent", message: "Please agree to how BOBO uses your data." };
  return null;
}

function readSignIn(data) {
  return {
    username: String(data.get("username") ?? "").trim(),
    password: String(data.get("password") ?? ""),
  };
}

function checkSignIn(v) {
  if (!v.username) return { field: "username", message: "Enter your username." };
  if (!v.password) return { field: "password", message: "Enter your password." };
  return null;
}

export function renderAuth({ state, api, navigate }) {
  const mode = new URLSearchParams(location.search).get("mode") === "signin" ? "signin" : "signup";
  const isSignUp = mode === "signup";

  const root = document.createElement("div");
  root.innerHTML = `
    <div class="segmented" role="group" aria-label="Sign up or sign in">
      <button type="button" data-mode="signup" aria-pressed="${isSignUp}">Sign up</button>
      <button type="button" data-mode="signin" aria-pressed="${!isSignUp}">Sign in</button>
    </div>
    ${isSignUp ? SIGN_UP_FORM : SIGN_IN_FORM}
  `;

  for (const btn of root.querySelectorAll("[data-mode]")) {
    btn.addEventListener("click", () => {
      if (btn.dataset.mode !== mode) navigate(`/auth?mode=${btn.dataset.mode}`, { replace: true });
    });
  }

  const form = root.querySelector("form");
  const errorBox = form.querySelector(".form-error");
  const submit = form.querySelector('button[type="submit"]');
  const submitLabel = submit.textContent;

  function showError(message, field) {
    for (const input of form.querySelectorAll("[aria-invalid]")) input.removeAttribute("aria-invalid");
    errorBox.textContent = message;
    errorBox.hidden = false;
    const input = field && form.elements[field];
    if (input) {
      input.setAttribute("aria-invalid", "true");
      input.focus();
    }
  }

  form.addEventListener("input", (event) => event.target.removeAttribute("aria-invalid"));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const values = isSignUp ? readSignUp(data) : readSignIn(data);
    const problem = isSignUp ? checkSignUp(values) : checkSignIn(values);
    if (problem) return showError(problem.message, problem.field);

    errorBox.hidden = true;
    submit.disabled = true;
    submit.textContent = isSignUp ? "Creating account…" : "Signing in…";

    try {
      const { user } = await (isSignUp ? api.signUp(values) : api.signIn(values));
      state.user = user;
      // New accounts start onboarding; returning users go where they were headed.
      const next = isSignUp ? "/stork" : state.returnTo || "/home";
      state.returnTo = null;
      navigate(next, { replace: true });
    } catch (err) {
      submit.disabled = false;
      submit.textContent = submitLabel;
      showError(err.message, err.field ?? (isSignUp ? null : "password"));
    }
  });

  return root;
}
