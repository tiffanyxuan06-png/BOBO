// Front-end logic tests (prompt 1-C). The app has no DOM helper, so the screens keep their rules in
// plain modules (no DOM) that run here; the screens themselves are checked by hand in a browser.
import { describe, expect, test } from "bun:test";
import { canSubmitSignIn, canSubmitSignUp, MESSAGES, signUpErrors } from "../public/js/views/auth_rules.js";
import { findRoute, redirectFor } from "../public/js/routes.js";

const valid = {
  username: "Mei_19",
  email: "mei@example.com",
  password: "correct-horse-9",
  isAdult: true,
  pdpaConsent: true,
};

describe("S26 Create account is disabled until both ticks and valid fields", () => {
  test("enabled only when everything is valid", () => {
    expect(canSubmitSignUp(valid)).toBe(true);
  });

  test.each([
    ["18+ not ticked", { isAdult: false }],
    ["PDPA not ticked", { pdpaConsent: false }],
    ["neither ticked", { isAdult: false, pdpaConsent: false }],
    ["username empty", { username: "" }],
    ["username too short", { username: "ab" }],
    ["username with a space", { username: "mei 19" }],
    ["email empty", { email: "" }],
    ["email invalid", { email: "mei@" }],
    ["password empty", { password: "" }],
    ["password 7 characters", { password: "1234567" }],
  ])("disabled: %s", (_, change) => {
    expect(canSubmitSignUp({ ...valid, ...change })).toBe(false);
  });

  test("Sign in is disabled until username and password are filled", () => {
    expect(canSubmitSignIn({ username: "", password: "x" })).toBe(false);
    expect(canSubmitSignIn({ username: "mei_19", password: "" })).toBe(false);
    expect(canSubmitSignIn({ username: " ", password: "x" })).toBe(false);
    expect(canSubmitSignIn({ username: "mei_19", password: "x" })).toBe(true);
  });
});

describe("S26 errors show under the right field with App Flow's wording", () => {
  test("App Flow Journey 1 wording", () => {
    expect(MESSAGES.usernameTaken).toBe("That username is taken. Try another.");
    expect(MESSAGES.emailTaken).toBe("This email already has an account. Sign in instead?");
    expect(MESSAGES.passwordShort).toBe("Use at least 8 characters.");
    expect(MESSAGES.under18).toBe("BOBO is for people aged 18 and over.");
    expect(MESSAGES.network).toBe("Couldn't connect. Try again.");
  });

  test("each problem is reported on its own field", () => {
    expect(signUpErrors({ ...valid, password: "short" })).toEqual({ password: MESSAGES.passwordShort });
    expect(signUpErrors({ ...valid, username: "no spaces" })).toEqual({ username: MESSAGES.usernameFormat });
    expect(signUpErrors({ ...valid, email: "nope" })).toEqual({ email: MESSAGES.email });
  });

  test("an empty field shows no error yet (the disabled button already says it's incomplete)", () => {
    expect(signUpErrors({ ...valid, username: "", email: "", password: "" })).toEqual({});
  });

  test("uppercase is fine: the server saves usernames in lowercase", () => {
    expect(signUpErrors({ ...valid, username: "MEI_19" })).toEqual({});
  });
});

describe("route guard (App Flow §4)", () => {
  const signedOut = { user: null, has_pet: false };
  const withPet = { user: { id: 1 }, has_pet: true };
  const noPet = { user: { id: 1 }, has_pet: false };
  const go = (path: string, state: object) => redirectFor(findRoute(path)!.route, state);

  test("visiting Home signed out redirects to S1 Welcome", () => {
    expect(go("/home", signedOut)).toBe("/welcome");
    expect(go("/profile", signedOut)).toBe("/welcome");
    expect(go("/memories/1", signedOut)).toBe("/welcome");
  });

  test("signed out can open S1, S1b and S26", () => {
    for (const p of ["/welcome", "/demo-login", "/auth"]) expect(go(p, signedOut)).toBeNull();
  });

  test("signed in on S1 / S1b / S26 → Home", () => {
    for (const p of ["/welcome", "/demo-login", "/auth"]) expect(go(p, withPet)).toBe("/home");
  });

  test("signed in without a pet → S2, from anywhere", () => {
    for (const p of ["/home", "/profile", "/chat", "/welcome", "/auth"]) expect(go(p, noPet)).toBe("/stork");
    expect(go("/stork", noPet)).toBeNull();
  });

  test("signed in with a pet: private pages open", () => {
    for (const p of ["/home", "/profile", "/stork"]) expect(go(p, withPet)).toBeNull();
  });
});
