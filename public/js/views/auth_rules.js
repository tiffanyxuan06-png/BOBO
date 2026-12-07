// S26 Sign up / Sign in rules, with no DOM so they can be tested with `bun test`.
// They mirror the server's checks in server/api.ts; the server stays the real gatekeeper.
// Wording comes from App Flow v1, Journey 1, step 4.

const USERNAME_RE = /^[a-z0-9_]{3,20}$/; // checked after lowercasing: the server saves usernames in lowercase
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN = 8;

export const MESSAGES = {
  usernameFormat: "Use 3–20 letters, numbers or _ (no spaces or symbols).",
  usernameTaken: "That username is taken. Try another.",
  email: "Enter a valid email address.",
  emailTaken: "This email already has an account. Sign in instead?",
  passwordShort: `Use at least ${PASSWORD_MIN} characters.`,
  under18: "BOBO is for people aged 18 and over.",
  incomplete: "Fill in every field and tick both boxes to create your account.",
  fixFields: "Check the fields above to create your account.",
  signInIncomplete: "Enter your username and password to sign in.",
  network: "Couldn't connect. Try again.",
};

/** Field errors for what has been typed so far. Empty fields get none: the disabled button covers them. */
export function signUpErrors(v) {
  const errors = {};
  if (v.username && !USERNAME_RE.test(v.username.trim().toLowerCase())) errors.username = MESSAGES.usernameFormat;
  if (v.email && !EMAIL_RE.test(v.email.trim())) errors.email = MESSAGES.email;
  if (v.password && v.password.length < PASSWORD_MIN) errors.password = MESSAGES.passwordShort;
  return errors;
}

/** Create account is enabled only when every field is valid and both boxes are ticked. */
export function canSubmitSignUp(v) {
  return (
    !!v.username.trim() &&
    !!v.email.trim() &&
    !!v.password &&
    v.isAdult === true &&
    v.pdpaConsent === true &&
    Object.keys(signUpErrors(v)).length === 0
  );
}

/** Every field has something in it and both boxes are ticked (the values may still be wrong). */
export const signUpFilled = (v) => !!(v.username.trim() && v.email.trim() && v.password && v.isAdult === true && v.pdpaConsent === true);

/** A plausible email (the server checks again). */
export const isEmail = (v) => EMAIL_RE.test(String(v ?? "").trim());

/** A new password long enough to send (forgot / change password). */
export const canSubmitNewPassword = (pw) => String(pw ?? "").length >= PASSWORD_MIN;

export function canSubmitSignIn(v) {
  return !!v.username.trim() && !!v.password;
}
