// Supabase Auth (7 Dec 2026, team decision): Supabase checks emails and passwords; every BOBO table stays in SQLite
// and the app keeps its own bobo_session cookie (TRD §9.1). Only the server talks to Supabase, with keys from the
// environment; nothing here reaches the browser. Supabase's own tokens are read for the user id and then dropped.
//
// Also (team decision 7 Dec 2026, CLAUDE.md rule 1 changed): forgot / change password and Google sign-in.
//
// SUPABASE_URL + SUPABASE_ANON_KEY turn it on. SUPABASE_SERVICE_ROLE_KEY (optional) lets "Delete everything" also
// remove the Supabase user. Without SUPABASE_URL the app uses its local argon2 sign-in (tests, offline dev).

export type SupabaseFail = "exists" | "invalid" | "weak" | "bad_email" | "confirm_email_on" | "unavailable";
export type SupabaseResult = { ok: true; id: string } | { ok: false; reason: SupabaseFail };
/** A signed-in Supabase user. The access token is used once on the server, never stored or sent to the browser. */
export type SupabaseSession = { ok: true; id: string; email: string; accessToken: string } | { ok: false; reason: SupabaseFail };

/** Written into users.password_hash for Supabase accounts (the column is NOT NULL); never a valid hash. */
export const SUPABASE_PASSWORD_MARK = "!supabase";

const timeoutMs = () => Number(process.env.SUPABASE_TIMEOUT_MS || 8000);
const baseUrl = () => (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");

export function supabaseOn(): boolean {
  return !!process.env.SUPABASE_URL && !!process.env.SUPABASE_ANON_KEY;
}

async function send(method: string, path: string, body?: unknown, accessToken?: string): Promise<{ status: number; data: any } | null> {
  try {
    const headers: Record<string, string> = { apikey: process.env.SUPABASE_ANON_KEY ?? "", "content-type": "application/json" };
    if (accessToken) headers.authorization = `Bearer ${accessToken}`;
    const res = await fetch(`${baseUrl()}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs()),
    });
    return { status: res.status, data: await res.json().catch(() => null) };
  } catch {
    return null; // network error or timeout
  }
}
const post = (path: string, body: unknown) => send("POST", path, body);
const down = (r: { status: number } | null) => !r || r.status === 429 || r.status >= 500;

const errorCode = (data: any): string => String(data?.error_code ?? data?.code ?? data?.error ?? "");

export async function supabaseSignUp(email: string, password: string): Promise<SupabaseResult> {
  const r = await post("/auth/v1/signup", { email, password });
  if (down(r)) return { ok: false, reason: "unavailable" };
  if (r!.status === 200) {
    const id = r!.data?.user?.id;
    // No session means Supabase wants the email confirmed first, so the user couldn't sign in. Turn it off.
    if (!r!.data?.access_token || typeof id !== "string") return { ok: false, reason: "confirm_email_on" };
    return { ok: true, id };
  }
  const code = errorCode(r!.data);
  if (code === "user_already_exists" || code === "email_exists") return { ok: false, reason: "exists" };
  if (code === "weak_password") return { ok: false, reason: "weak" };
  if (code === "email_address_invalid" || code === "validation_failed") return { ok: false, reason: "bad_email" };
  return { ok: false, reason: "unavailable" };
}

/** A token answer ({ access_token, user }) → a session, or invalid. */
function session(r: { status: number; data: any }): SupabaseSession {
  const u = r.data?.user;
  if (r.status === 200 && typeof u?.id === "string" && typeof r.data?.access_token === "string") {
    return { ok: true, id: u.id, email: String(u.email ?? "").toLowerCase(), accessToken: r.data.access_token };
  }
  if (errorCode(r.data) === "email_not_confirmed") return { ok: false, reason: "confirm_email_on" };
  return { ok: false, reason: "invalid" };
}

export async function supabaseSignIn(email: string, password: string): Promise<SupabaseSession> {
  const r = await post("/auth/v1/token?grant_type=password", { email, password });
  return down(r) ? { ok: false, reason: "unavailable" } : session(r!);
}

/** Forgot password: Supabase emails a link (only if that email has a Supabase user) that comes back to redirectTo. */
export async function supabaseRecover(email: string, redirectTo: string): Promise<boolean> {
  const r = await post(`/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, { email });
  return !down(r) && r!.status < 400;
}

/** The user behind an access token (the reset link's token). */
export async function supabaseUser(accessToken: string): Promise<SupabaseResult & { email?: string }> {
  const r = await send("GET", "/auth/v1/user", undefined, accessToken);
  if (down(r)) return { ok: false, reason: "unavailable" };
  if (r!.status === 200 && typeof r!.data?.id === "string") return { ok: true, id: r!.data.id, email: String(r!.data.email ?? "").toLowerCase() };
  return { ok: false, reason: "invalid" };
}

/** Sets a new password for the user of this access token. "same" = the same as the old one. */
export async function supabaseSetPassword(accessToken: string, password: string): Promise<{ ok: true } | { ok: false; reason: SupabaseFail | "same" }> {
  const r = await send("PUT", "/auth/v1/user", { password }, accessToken);
  if (down(r)) return { ok: false, reason: "unavailable" };
  if (r!.status === 200) return { ok: true };
  const code = errorCode(r!.data);
  if (code === "same_password") return { ok: false, reason: "same" };
  if (code === "weak_password") return { ok: false, reason: "weak" };
  return { ok: false, reason: "invalid" };
}

/** Google sign-in step 1: where to send the browser. PKCE: only the verifier's SHA-256 leaves the server. */
export function supabaseGoogleUrl(redirectTo: string, codeChallenge: string): string {
  const q = new URLSearchParams({ provider: "google", redirect_to: redirectTo, code_challenge: codeChallenge, code_challenge_method: "s256" });
  return `${baseUrl()}/auth/v1/authorize?${q}`;
}

/** Google sign-in step 2: the code Supabase sent back + our verifier → the Supabase user. */
export async function supabaseExchangeCode(code: string, codeVerifier: string): Promise<SupabaseSession> {
  const r = await post("/auth/v1/token?grant_type=pkce", { auth_code: code, code_verifier: codeVerifier });
  if (down(r)) return { ok: false, reason: "unavailable" };
  // Supabase's reason code only (e.g. flow_state_not_found), never user data, so a failed Google sign-in can be fixed.
  if (r!.status !== 200) console.error("google sign-in failed: supabase", r!.status, errorCode(r!.data) || "no code");
  return session(r!);
}

/** Removes the Supabase user (PDPA "Delete everything"). False when there is no service key or Supabase fails. */
export async function supabaseDeleteUser(id: string): Promise<boolean> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseOn() || !key) return false;
  try {
    const res = await fetch(`${baseUrl()}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { apikey: key, authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(timeoutMs()),
    });
    return res.ok;
  } catch {
    return false;
  }
}
