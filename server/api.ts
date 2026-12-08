import {
  actOnDetected, bodyRange, disconnectDevices, exportData, getDevices, listDetected, patchDevices, patchProfile, profileView, recap, watchState,
} from "./uiux";
import { addCustomReminder, customReminderList, deleteCustomReminder, reminderSettings, respondToCustom } from "./reminders";
import { undoLog } from "./care";
import { dayAgenda } from "./agenda";
import { friendGarden, regenerateFriendCode, removeFriend, updateFriendSettings } from "./friends";
import { memorialGarden, setFeatured } from "./memorial";
import { db, writeTx } from "./db";
import {
  clearSessionCookie,
  createSessionCookie,
  destroySession,
  getSessionUser,
  requireDemo,
  requireTeamAdmin,
  requireUser,
  type PublicUser,
  appOrigin,
  destroyAllSessions,
  destroyOtherSessions,
  readCookie,
  shortCookie,
} from "./auth";
import { endRest, nameOrCreatePet, petView, startRest } from "./hp";
import { getMemorial, listMemorials, revivePet, sendFlowers, welcomeNewPet } from "./memorial";
import { acceptFriend, declineFriend, friendsView, markNudgeRead, pollNudges, requestFriend, searchUser, sendNudge, syncRev, friendMessages, sendFriendMessage } from "./friends";
import { completeQuest, createLog, createMood, LOG_TYPES, MOODS, skipQuest, unskipQuest } from "./care";
import { buildMe, dismissDailyPrompt, updateSettings } from "./me";
import { buildReport, SPANS, type ReportRange } from "./report";
import { demoFastForward, demoStress, ensureDemoFresh, loadDemoWeek, resetDemo } from "./demo";
import { resumeFromSafety, runAsk, runChat, TEXT_MAX, warmup } from "./chat";
import { createMemory, deleteMemory, getMemory, searchMemories, updateMemory } from "./memories";
import { isReminderType, LATER_MINUTES, respondToReminder, TIMES_MAX, updateReminder, type Reply } from "./reminders";
import { answerStressCheck, bodyDay, STRESS_ANSWERS, type StressAnswer } from "./body";
import { budgetView, resetBudget } from "./budget";
import { buildReplay, saveHidden } from "./replay";
import { DELETE_SCOPES, deleteData, startSafety, type DeleteScope } from "./privacy";
import { createWatchToken, syncWatch } from "./watch_sync";
import { isRealDay } from "./clock";
import {
  SUPABASE_PASSWORD_MARK, supabaseDeleteUser, supabaseExchangeCode, supabaseGoogleUrl, supabaseOn, supabaseRecover,
  supabaseSetPassword, supabaseSignIn, supabaseSignUp, supabaseUser,
} from "./supabase";

// Usernames are saved in lowercase (PRD rule [a-z0-9_]); input is lowercased before this check.
const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
// Reserved for the seeded demo accounts (seed/demo.ts DEMO_SLOTS).
const DEMO_USERNAMES = new Set(["aina", "jason", "stage_aina", "stage_jason"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function fail(status: number, error: string, field?: string): Response {
  return json(field ? { error, field } : { error }, status);
}

async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  if (!req.headers.get("content-type")?.includes("application/json")) return null;
  try {
    const body = await req.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

// Sign-in verifies against this when the username doesn't exist, so the response time
// doesn't reveal which usernames are registered.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= Bun.password.hash("bobo-not-a-real-password"));

// New accounts per IP per hour (7-A security review): throwaway accounts can't drain the AI budget, and the slow
// argon2 hash can't be used to tie up the server. One server process, so memory is enough for the hackathon.
const signupsByIp = new Map<string, number[]>();
function signupLimited(ip: string): boolean {
  const limit = Number(process.env.SIGNUP_PER_IP_PER_HOUR || 5);
  const now = Date.now();
  const times = (signupsByIp.get(ip) ?? []).filter((t) => now - t < 3600_000);
  const over = times.length >= limit;
  if (!over) times.push(now);
  signupsByIp.set(ip, times);
  if (signupsByIp.size > 10_000) for (const [k, v] of signupsByIp) if (!v.some((t) => now - t < 3600_000)) signupsByIp.delete(k);
  return over;
}

/**
 * Transaction rule 6: users + profiles (+ the Supabase link) in one transaction, so there is never a user without a
 * profile. No pet yet: it is created on S2 (B5). Ticking 18+ and PDPA was checked by the caller.
 */
function insertAccount(username: string, email: string, passwordHash: string, supabaseId: string | null): PublicUser | null {
  const now = new Date().toISOString();
  return writeTx(() => {
    const row = db
      .query<PublicUser, [string, string, string, string, string, string]>(
        `INSERT INTO users (username, email, password_hash, age_confirmed_at, pdpa_consent_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?)
         RETURNING id, username, email`,
      )
      .get(username, email, passwordHash, now, now, now);
    if (row) db.query("INSERT INTO profiles (id) VALUES (?)").run(row.id);
    if (row && supabaseId) db.query("INSERT INTO supabase_users (user_id, supabase_id, created_at) VALUES (?, ?, ?)").run(row.id, supabaseId, now);
    return row;
  });
}

async function signUp(req: Request, ip: string): Promise<Response> {
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");

  const username = String(body.username ?? "").trim().toLowerCase();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (!USERNAME_RE.test(username)) {
    return fail(400, "Use 3–20 letters, numbers or _ (no spaces or symbols).", "username");
  }
  // Demo accounts are made only by seed/demo.ts; nobody can register one first and keep a session in it.
  if (email.length > 254 || !EMAIL_RE.test(email) || email.endsWith("@demo.invalid")) {
    return fail(400, "Enter a valid email address.", "email");
  }
  if (password.length < PASSWORD_MIN) {
    return fail(400, `Password must be at least ${PASSWORD_MIN} characters.`, "password");
  }
  if (password.length > PASSWORD_MAX) {
    return fail(400, `Password must be ${PASSWORD_MAX} characters or fewer.`, "password");
  }
  if (body.isAdult !== true) {
    return fail(400, "Please confirm you are 18 or older.", "isAdult");
  }
  if (body.pdpaConsent !== true) {
    return fail(400, "Please agree to how BOBO uses your data.", "pdpaConsent");
  }

  if (DEMO_USERNAMES.has(username) || db.query("SELECT 1 FROM users WHERE username = ?").get(username)) {
    return fail(409, "That username is taken. Try another.", "username");
  }
  if (db.query("SELECT 1 FROM users WHERE email = ?").get(email)) {
    return fail(409, "This email already has an account. Sign in instead?", "email");
  }

  if (signupLimited(ip)) return fail(429, "Too many new accounts from here. Please try again later.");

  // Supabase on (TRD §9.1): Supabase keeps the password; SQLite keeps the account, linked by the Supabase user id.
  let supabaseId: string | null = null;
  if (supabaseOn()) {
    const s = await supabaseSignUp(email, password);
    if (!s.ok) {
      if (s.reason === "exists") return fail(409, "This email already has an account. Sign in instead?", "email");
      if (s.reason === "weak") return fail(400, "Please choose a stronger password.", "password");
      if (s.reason === "bad_email") return fail(400, "Enter a valid email address.", "email");
      if (s.reason === "unavailable") return fail(503, BUSY);
      console.error("signup failed: supabase", s.reason); // a reason code only, never user data
      return fail(500, "Couldn't create your account. Please try again.");
    }
    supabaseId = s.id;
  }
  const passwordHash = supabaseId ? SUPABASE_PASSWORD_MARK : await Bun.password.hash(password);
  let user: PublicUser | null;
  try {
    user = insertAccount(username, email, passwordHash, supabaseId);
  } catch (err) {
    if (supabaseId) void supabaseDeleteUser(supabaseId); // don't leave a Supabase user with no BOBO account
    if (String((err as { code?: unknown }).code ?? "").startsWith("SQLITE_CONSTRAINT_UNIQUE")) {
      // Lost a race with another sign-up for the same username or email.
      return fail(409, "That username or email is already registered.");
    }
    console.error("signup failed:", (err as { code?: unknown }).code ?? "unknown error"); // code only, never user data
    return fail(500, "Couldn't create your account. Please try again.");
  }
  if (!user) return fail(500, "Couldn't create your account. Please try again.");

  return json({ user }, 201, { "Set-Cookie": createSessionCookie(req, user.id) });
}

// ---------- Sign-in rate limit (TRD §9.1, §12): 5 failed tries / 10 min → 429 ----------
// Per username in profiles.failed_signins / locked_until; per IP in server memory (enough for
// the hackathon: one server process, resets on redeploy).

const MAX_FAILED = 5;
const LOCK_MS = 10 * 60 * 1000;
const TOO_MANY = "Too many tries. Please wait 10 minutes.";
const BUSY = "Sign-in is busy right now. Please try again in a minute.";
const failedByIp = new Map<string, { count: number; since: number }>();

function ipLocked(ip: string, now: number): boolean {
  const entry = failedByIp.get(ip);
  return !!entry && now - entry.since < LOCK_MS && entry.count >= MAX_FAILED;
}

function recordIpFailure(ip: string, now: number): void {
  const entry = failedByIp.get(ip);
  if (!entry || now - entry.since >= LOCK_MS) failedByIp.set(ip, { count: 1, since: now });
  else entry.count++;
  if (failedByIp.size > 10_000) {
    for (const [key, e] of failedByIp) if (now - e.since >= LOCK_MS) failedByIp.delete(key);
    // Still too big (e.g. many spoofed IPs): drop the oldest, so memory stays bounded.
    for (const key of failedByIp.keys()) {
      if (failedByIp.size <= 10_000) break;
      failedByIp.delete(key);
    }
  }
}

function undoIpFailure(ip: string): void {
  const entry = failedByIp.get(ip);
  if (entry) entry.count = Math.max(0, entry.count - 1);
}

// One UPDATE, so two wrong tries at the same moment can't both slip under the limit.
// SET expressions read the old row, so the 5th failure sets the lock and resets the counter.
function recordUserFailure(userId: number, now: number): void {
  db.query(
    `UPDATE profiles
        SET locked_until   = CASE WHEN failed_signins + 1 >= ? THEN ? ELSE locked_until END,
            failed_signins = CASE WHEN failed_signins + 1 >= ? THEN 0 ELSE failed_signins + 1 END
      WHERE id = ?`,
  ).run(MAX_FAILED, new Date(now + LOCK_MS).toISOString(), MAX_FAILED, userId);
}

async function signIn(req: Request, ip: string): Promise<Response> {
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");

  const username = String(body.username ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!username || !password) return fail(400, "Enter your username and password.");

  const now = Date.now();
  const row = db
    .query<PublicUser & { password_hash: string; locked_until: string | null; supabase_id: string | null }, [string]>(
      `SELECT u.id, u.username, u.email, u.password_hash, p.locked_until, s.supabase_id
         FROM users u LEFT JOIN profiles p ON p.id = u.id LEFT JOIN supabase_users s ON s.user_id = u.id
        WHERE u.username = ?`,
    )
    .get(username);

  if (ipLocked(ip, now) || (row?.locked_until && Date.parse(row.locked_until) > now)) {
    return fail(429, TOO_MANY);
  }

  // Count this try as failed BEFORE the slow password check, so guesses sent in parallel can't
  // all pass the lock check while the first ones are still being verified. A success undoes it.
  recordIpFailure(ip, now);
  if (row) recordUserFailure(row.id, now);

  let valid: boolean;
  if (row?.supabase_id) {
    // A Supabase account: Supabase checks the password for the email behind this username (TRD §9.1).
    const s = supabaseOn() ? await supabaseSignIn(row.email, password) : ({ ok: false, reason: "unavailable" } as const);
    if (!s.ok && s.reason === "unavailable") {
      // Not the user's fault: don't count it as a wrong try.
      undoIpFailure(ip);
      db.query("UPDATE profiles SET failed_signins = MAX(0, failed_signins - 1) WHERE id = ?").run(row.id);
      return fail(503, BUSY);
    }
    valid = s.ok && s.id === row.supabase_id;
  } else {
    // Accounts from before Supabase (and the demo stage copies) keep the local argon2 check.
    const hash = row?.password_hash?.startsWith("$") ? row.password_hash : await getDummyHash();
    valid = (await Bun.password.verify(password, hash)) && !!row?.password_hash?.startsWith("$");
  }
  if (!row || !valid) return fail(401, "Incorrect username or password.");

  undoIpFailure(ip);
  db.query("UPDATE profiles SET failed_signins = 0, locked_until = NULL WHERE id = ?").run(row.id);
  const user: PublicUser = { id: row.id, username: row.username, email: row.email };
  return json({ user }, 200, { "Set-Cookie": createSessionCookie(req, user.id) });
}

// ---------- Forgot / change password and Google sign-in (team decision 7 Dec 2026; TRD §9.1) ----------
// Supabase does the password and Google work; BOBO keeps its own session. Supabase tokens are used once here
// and never stored, logged or returned.

const LINK_EXPIRED = "This reset link has expired or was already used. Ask for a new one.";
const SAME_PASSWORD = "Choose a password that's different from your current one.";
const WEAK_PASSWORD = "Please choose a stronger password.";

/** The account linked to a Supabase user id, or null. */
const linkedUser = (supabaseId: string) =>
  db.query<PublicUser, [string]>(
    `SELECT u.id, u.username, u.email FROM supabase_users l JOIN users u ON u.id = l.user_id WHERE l.supabase_id = ?`,
  ).get(supabaseId);

/** A new password from the request, or the error to send (same length rules as sign-up). */
function newPasswordError(password: string, field: string): Response | null {
  if (password.length < PASSWORD_MIN) return fail(400, `Password must be at least ${PASSWORD_MIN} characters.`, field);
  if (password.length > PASSWORD_MAX) return fail(400, `Password must be ${PASSWORD_MAX} characters or fewer.`, field);
  return null;
}

// Reset emails per IP per hour: Supabase's free email allowance is small, and nobody should spam an inbox.
const forgotByIp = new Map<string, number[]>();
function forgotLimited(ip: string): boolean {
  const limit = Number(process.env.FORGOT_PER_IP_PER_HOUR || 5);
  const now = Date.now();
  const times = (forgotByIp.get(ip) ?? []).filter((t) => now - t < 3600_000);
  const over = times.length >= limit;
  if (!over) times.push(now);
  forgotByIp.set(ip, times);
  if (forgotByIp.size > 10_000) for (const [k, v] of forgotByIp) if (!v.some((t) => now - t < 3600_000)) forgotByIp.delete(k);
  return over;
}

// POST /api/password/forgot { email }: always the same answer, so it never shows whether an email has an account.
async function forgotPassword(req: Request, ip: string): Promise<Response> {
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const email = String(body.email ?? "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) return fail(400, "Enter a valid email address.", "email");
  if (!supabaseOn()) return fail(503, BUSY);
  if (forgotLimited(ip)) return fail(429, "Too many reset emails from here. Please try again later.");
  if (!(await supabaseRecover(email, `${appOrigin(req)}/reset-password`))) return fail(503, BUSY);
  return json({ ok: true });
}

// POST /api/password/reset { access_token, password }: the token comes from the reset email's link.
async function resetPassword(req: Request): Promise<Response> {
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const token = typeof body.access_token === "string" ? body.access_token : "";
  const password = String(body.password ?? "");
  const bad = newPasswordError(password, "password");
  if (bad) return bad;
  if (!token || token.length > 4096) return fail(400, LINK_EXPIRED);
  if (!supabaseOn()) return fail(503, BUSY);

  const who = await supabaseUser(token);
  if (!who.ok) return who.reason === "unavailable" ? fail(503, BUSY) : fail(400, LINK_EXPIRED);
  const user = linkedUser(who.id);
  if (!user) return fail(400, LINK_EXPIRED);
  const set = await supabaseSetPassword(token, password);
  if (!set.ok) {
    if (set.reason === "same") return fail(400, SAME_PASSWORD, "password");
    if (set.reason === "weak") return fail(400, WEAK_PASSWORD, "password");
    return set.reason === "unavailable" ? fail(503, BUSY) : fail(400, LINK_EXPIRED);
  }
  // A reset means the old password may be known to someone else: end every session, start a fresh one here.
  db.query("UPDATE profiles SET failed_signins = 0, locked_until = NULL WHERE id = ?").run(user.id);
  destroyAllSessions(user.id);
  return json({ user }, 200, { "Set-Cookie": createSessionCookie(req, user.id) });
}

// POST /api/password/change { currentPassword, newPassword } (Settings › Data & privacy). Wrong current
// passwords count toward the same 5 tries / 10 min lock as sign-in.
async function changePassword(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const current = String(body.currentPassword ?? "");
  const next = String(body.newPassword ?? "");
  if (!current) return fail(400, "Enter your current password.", "currentPassword");
  const bad = newPasswordError(next, "newPassword");
  if (bad) return bad;

  const row = db.query<{ password_hash: string; is_demo: number; locked_until: string | null; supabase_id: string | null }, [number]>(
    `SELECT u.password_hash, p.is_demo, p.locked_until, l.supabase_id
       FROM users u JOIN profiles p ON p.id = u.id LEFT JOIN supabase_users l ON l.user_id = u.id
      WHERE u.id = ?`,
  ).get(user.id);
  if (!row) return fail(404, "Account not found.");
  if (row.is_demo === 1) return fail(403, "Demo accounts can't change their password.");
  const now = Date.now();
  if (row.locked_until && Date.parse(row.locked_until) > now) return fail(429, TOO_MANY);

  const wrong = () => {
    recordUserFailure(user.id, now);
    return fail(401, "That isn't your current password.", "currentPassword");
  };
  if (row.supabase_id) {
    const s = await supabaseSignIn(user.email, current);
    if (!s.ok && s.reason === "unavailable") return fail(503, BUSY);
    if (!s.ok || s.id !== row.supabase_id) return wrong();
    const set = await supabaseSetPassword(s.accessToken, next);
    if (!set.ok) {
      if (set.reason === "same") return fail(400, SAME_PASSWORD, "newPassword");
      if (set.reason === "weak") return fail(400, WEAK_PASSWORD, "newPassword");
      return fail(503, BUSY);
    }
  } else {
    // Accounts from before Supabase keep their argon2 password here.
    if (!row.password_hash.startsWith("$") || !(await Bun.password.verify(current, row.password_hash))) return wrong();
    db.query("UPDATE users SET password_hash = ? WHERE id = ?").run(await Bun.password.hash(next), user.id);
  }
  db.query("UPDATE profiles SET failed_signins = 0, locked_until = NULL WHERE id = ?").run(user.id);
  destroyOtherSessions(req, user.id);
  return json({ ok: true });
}

// Google sign-in (PKCE). The verifier stays in an HttpOnly cookie on this browser; only its SHA-256 goes to
// Supabase, so a code is useless without the browser that started the sign-in.
const OAUTH_COOKIE = "bobo_oauth";
const PENDING_COOKIE = "bobo_google_pending";
const OAUTH_SECONDS = 10 * 60;
const PENDING_SECONDS = 15 * 60;
// A first-time Google user still picks a username and ticks 18+ / PDPA. Kept in server memory for 15 minutes
// (one server process, like the rate limits); a redeploy just means pressing "Continue with Google" again.
const googlePending = new Map<string, { supabaseId: string; email: string; expires: number }>();
const randomToken = () => Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");

function redirect(to: string, cookies: string[] = []): Response {
  const headers = new Headers({ Location: to, "Cache-Control": "no-store" });
  for (const c of cookies) headers.append("Set-Cookie", c);
  return new Response(null, { status: 302, headers });
}

// GET /api/auth/google → Supabase → Google.
function googleStart(req: Request): Response {
  if (!supabaseOn()) return redirect("/auth?mode=signin&google=failed");
  const verifier = randomToken();
  const challenge = new Bun.CryptoHasher("sha256").update(verifier).digest("base64url");
  return redirect(supabaseGoogleUrl(`${appOrigin(req)}/api/auth/callback`, challenge), [shortCookie(req, OAUTH_COOKIE, verifier, OAUTH_SECONDS)]);
}

// GET /api/auth/callback?code=… (Google → Supabase → here).
async function googleCallback(req: Request, url: URL): Promise<Response> {
  const clearVerifier = shortCookie(req, OAUTH_COOKIE, "", 0);
  const failed = (reason = "failed") => redirect(`/auth?mode=signin&google=${reason}`, [clearVerifier]);
  const code = url.searchParams.get("code") ?? "";
  const verifier = readCookie(req, OAUTH_COOKIE) ?? "";
  if (!supabaseOn() || !code || code.length > 2048 || !verifier) {
    // Which step was missing (no user data): no code usually means Supabase or Google said no (?error=…);
    // no verifier means the sign-in started in another browser or on another address (e.g. 127.0.0.1 vs localhost).
    const why = !supabaseOn() ? "supabase off" : !code ? `no code (${url.searchParams.get("error_code") ?? url.searchParams.get("error") ?? "none"})` : !verifier ? "no verifier cookie" : "code too long";
    // Supabase's own short description of the failure, with anything token-like (long runs of characters) hidden.
    const said = (url.searchParams.get("error_description") ?? "").replace(/[\w./+=-]{24,}/g, "[hidden]").slice(0, 120);
    console.error("google sign-in failed:", why.slice(0, 80), said);
    return failed();
  }

  const s = await supabaseExchangeCode(code, verifier);
  if (!s.ok || !s.email) {
    if (!s.ok && s.reason !== "invalid") console.error("google sign-in failed: supabase", s.reason); // a code only
    return failed();
  }
  const user = linkedUser(s.id);
  if (user) return redirect("/", [clearVerifier, createSessionCookie(req, user.id)]);
  // An account made before Supabase (or a demo seed address) owns this email: never take it over by email alone.
  if (db.query("SELECT 1 FROM users WHERE email = ?").get(s.email)) return failed("email_taken");

  const now = Date.now();
  for (const [k, v] of googlePending) if (v.expires < now) googlePending.delete(k);
  const token = randomToken();
  googlePending.set(token, { supabaseId: s.id, email: s.email, expires: now + PENDING_SECONDS * 1000 });
  return redirect("/google-finish", [clearVerifier, shortCookie(req, PENDING_COOKIE, token, PENDING_SECONDS)]);
}

// POST /api/auth/google/finish { username, isAdult, pdpaConsent }: makes the BOBO account for a new Google user.
async function googleFinish(req: Request): Promise<Response> {
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const token = readCookie(req, PENDING_COOKIE) ?? "";
  const pending = googlePending.get(token);
  if (!pending || pending.expires < Date.now()) return fail(400, "Your Google sign-in timed out. Please press Continue with Google again.");

  const username = String(body.username ?? "").trim().toLowerCase();
  if (!USERNAME_RE.test(username)) return fail(400, "Use 3–20 letters, numbers or _ (no spaces or symbols).", "username");
  if (body.isAdult !== true) return fail(400, "Please confirm you are 18 or older.", "isAdult");
  if (body.pdpaConsent !== true) return fail(400, "Please agree to how BOBO uses your data.", "pdpaConsent");
  if (DEMO_USERNAMES.has(username) || db.query("SELECT 1 FROM users WHERE username = ?").get(username)) {
    return fail(409, "That username is taken. Try another.", "username");
  }

  let user: PublicUser | null;
  try {
    user = insertAccount(username, pending.email, SUPABASE_PASSWORD_MARK, pending.supabaseId);
  } catch (err) {
    if (String((err as { code?: unknown }).code ?? "").startsWith("SQLITE_CONSTRAINT_UNIQUE")) {
      return fail(409, "That username or email is already registered.");
    }
    console.error("google finish failed:", (err as { code?: unknown }).code ?? "unknown error");
    return fail(500, "Couldn't create your account. Please try again.");
  }
  if (!user) return fail(500, "Couldn't create your account. Please try again.");
  googlePending.delete(token);
  const headers = new Headers({ "Cache-Control": "no-store" });
  headers.append("Set-Cookie", shortCookie(req, PENDING_COOKIE, "", 0));
  headers.append("Set-Cookie", createSessionCookie(req, user.id));
  return Response.json({ user }, { status: 201, headers });
}

async function signOut(req: Request): Promise<Response> {
  if (!(await readJson(req))) return fail(400, "Invalid request.");
  destroySession(req);
  return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie(req) });
}

// The app routes on these: no pet → S2, otherwise Home (App Flow §4). Signed out → user: null.
// Signed in: settles the pet and returns settings, pet, warnings, growth, colours, quests, stress (TRD §10).
// demoRefreshed: this request ran the lazy nightly demo reset → the app shows "Demo data was refreshed".
function me(req: Request, demoRefreshed = false): Response {
  const user = getSessionUser(req);
  if (!user) return json({ user: null });
  const view = buildMe(user);
  if (!view) return json({ user: null });
  return json(demoRefreshed ? { ...view, demo_refreshed: true } : view);
}

// ---------- Demo (prompt 2-D; TRD §7, PRD F15) ----------
// Every route here except load-week runs only after requireDemo (is_demo checked on the server).

async function demoRoute(req: Request, user: PublicUser, action: string): Promise<Response> {
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  switch (action) {
    case "reset":
      resetDemo(user.id);
      break;
    case "stress": {
      const v = body.value;
      if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 100) return fail(400, "Choose a stress score from 0 to 100.", "value");
      demoStress(user.id, v);
      break;
    }
    case "fast-forward": {
      // { days: 1–7 } or { hours: 1–23 } or { to: "quiet_end" } (Skip to morning: past quiet hours, where HP loss waits).
      const whole = (v: unknown, max: number) => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= max;
      if (body.to !== undefined) {
        if (body.to !== "quiet_end") return fail(400, "Unknown jump.", "to");
        demoFastForward(user.id, "quiet_end");
      } else if (body.hours !== undefined) {
        if (!whole(body.hours, 23)) return fail(400, "Choose 1 to 23 hours.", "hours");
        demoFastForward(user.id, (body.hours as number) * 3600_000);
      } else {
        if (!whole(body.days, 7)) return fail(400, "Choose 1 to 7 days.", "days");
        demoFastForward(user.id, (body.days as number) * 86400_000);
      }
      break;
    }
    default:
      return fail(404, "Not found.");
  }
  const view = buildMe(user); // settles the pet with the new clock / reading
  return view ? json(view) : fail(404, "Account not found.");
}

// Lazy nightly demo reset (TRD §7): the first request from a demo account after real MYT midnight.
// A cheap primary-key lookup for everyone; real accounts stop at is_demo = 0. If the reset fails (e.g. the
// seed file is missing after a deploy), the app keeps serving yesterday's demo data instead of failing every
// request; the next request tries again. Only the error code is logged, never user data.
function lazyDemoReset(req: Request): boolean {
  const user = getSessionUser(req);
  if (!user) return false;
  try {
    return ensureDemoFresh(user.id);
  } catch (err) {
    console.error("demo reset failed:", (err as { code?: unknown }).code ?? (err as Error)?.name ?? "unknown error");
    return false;
  }
}

// The /api/demo/* family. "Load demo week" is for real accounts too, so it is the one path outside the
// demo guard; every other path needs a demo account (401 signed out, 403 real: the server check, not hidden UI).
async function demoFamily(req: Request, url: URL): Promise<Response> {
  if (url.pathname === "/api/demo/load-week") return req.method === "POST" ? loadWeek(req) : fail(404, "Not found.");
  const user = requireDemo(req);
  if (user instanceof Response) return user;
  const action = /^\/api\/demo\/(reset|stress|fast-forward)$/.exec(url.pathname)?.[1];
  if (!action || req.method !== "POST") return fail(404, "Not found.");
  return demoRoute(req, user, action);
}

// ---------- Chat (prompt 3-A; TRD §6.2–§6.6) ----------

// POST /api/chat { text, last_try? }: 1–1,000 characters. last_try: a backup reply instead of "waking". Rate limit → 429 with the fixed "slow down" reply.
async function postChat(req: Request, ip: string): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return fail(400, "Type a message first.", "text");
  if ([...text].length > TEXT_MAX) return fail(400, `Keep messages under ${TEXT_MAX} characters.`, "text");
  const r = await runChat(user, text, ip, body.last_try === true);
  return r.status === 200 ? json(r.body) : fail(r.status, r.error);
}

// ---------- Memories and Ask BOBO (prompt 3-C; PRD F08) ----------

// POST /api/ask { text }: answers only from saved memories, "I don't remember" if none (TRD §6.2).
async function postAsk(req: Request, ip: string): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return fail(400, "Type a question first.", "text");
  if ([...text].length > TEXT_MAX) return fail(400, `Keep messages under ${TEXT_MAX} characters.`, "text");
  const r = await runAsk(user, text, ip);
  return r.status === 200 ? json(r.body) : fail(r.status, r.error);
}

// GET /api/memories and /api/memories/search?q=&mood=&week= (own memories only, newest first).
function listMemories(req: Request, url: URL): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const p = url.searchParams;
  const r = searchMemories(user.id, { q: p.get("q"), mood: p.get("mood"), week: p.get("week") });
  return r.ok ? json({ memories: r.memories }) : fail(r.status, r.error, r.field);
}

// POST /api/memories: S9 Save (after the user's tap), or a manual save.
async function postMemory(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const r = createMemory(user.id, body);
  return r.ok ? json({ memory: r.memory }, 201) : fail(r.status, r.error, r.field);
}

// GET / PATCH / DELETE /api/memories/:id: own memory only; anyone else's id → 404.
async function memoryById(req: Request, id: number): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  if (req.method === "GET") {
    const memory = getMemory(user.id, id);
    return memory ? json({ memory }) : fail(404, "Memory not found.");
  }
  if (req.method === "PATCH") {
    const body = await readJson(req);
    if (!body) return fail(400, "Invalid request.");
    const r = updateMemory(user.id, id, body);
    return r.ok ? json({ memory: r.memory }) : fail(r.status, r.error, r.field);
  }
  if (req.method === "DELETE") {
    // Every state-changing route requires application/json (it protects the SameSite=None cookie).
    if (!(await readJson(req))) return fail(400, "Invalid request.");
    return deleteMemory(user.id, id) ? json({ ok: true }) : fail(404, "Memory not found.");
  }
  return fail(404, "Not found.");
}

// POST /api/chat/warmup: when the user opens Home or Chat. Throttled for everyone together; skipped when AI is off.
async function postWarmup(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  if (!(await readJson(req))) return fail(400, "Invalid request.");
  return json({ started: warmup() });
}

// POST /api/safety/resume: "I'm okay to continue" (PRD §12 step 5). Only the user leaves safety mode.
async function postSafetyResume(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  if (!(await readJson(req))) return fail(400, "Invalid request.");
  resumeFromSafety(user.id);
  return json({ ok: true, safety_mode: false });
}

// POST /api/safety/start: Need help → S10 also freezes HP (72 h shield) on the server. No AI call (5-A).
async function postSafetyStart(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  if (!(await readJson(req))) return fail(400, "Invalid request.");
  return startSafety(user.id) ? json({ ok: true, safety_mode: true }) : fail(404, "Account not found.");
}

// DELETE /api/data?scope=chats|memories|all (5-A; App Flow Journey 10). A JSON body is required like every
// state change. "all" deletes the account and signs out; demo accounts can't (they reset every night).
async function deleteMyData(req: Request, url: URL): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  if (!(await readJson(req))) return fail(400, "Invalid request.");
  const scope = url.searchParams.get("scope") as DeleteScope;
  if (!DELETE_SCOPES.includes(scope)) return fail(400, "Choose chats, memories or everything.", "scope");
  const link = scope === "all"
    ? db.query<{ supabase_id: string }, [number]>("SELECT supabase_id FROM supabase_users WHERE user_id = ?").get(user.id)
    : null;
  const r = deleteData(user.id, scope);
  if (!r.ok) return r.reason === "demo" ? fail(403, "Demo accounts reset every night.") : fail(404, "Account not found.");
  if (scope !== "all") return json({ ok: true, deleted: scope });
  // PDPA: the Supabase user (email + password) goes too. Logged as a code only if it couldn't be removed.
  if (link && !(await supabaseDeleteUser(link.supabase_id))) console.error("delete-all: supabase user not removed");
  return json({ ok: true, deleted: "all" }, 200, { "Set-Cookie": clearSessionCookie(req) });
}

// /api/admin/* (team only, checked by requireTeamAdmin before this runs): the AI budget (TRD §6.6).
async function adminRoute(req: Request, url: URL): Promise<Response> {
  const key = `${req.method} ${url.pathname}`;
  if (key === "GET /api/admin/ai-budget") return json(budgetView());
  if (key === "POST /api/admin/ai-budget/reset") {
    const body = await readJson(req);
    if (!body) return fail(400, "Invalid request.");
    const spend = body.est_spend_usd;
    const kill = budgetView().kill_at_usd;
    // The real amount spent, read from the RunPod console first; below the kill line, or AI would switch off at once.
    if (typeof spend !== "number" || !Number.isFinite(spend) || spend < 0 || spend >= kill) {
      return fail(400, `Enter the real amount spent from RunPod (0 to under US$${kill}).`, "est_spend_usd");
    }
    return json(resetBudget(spend));
  }
  return fail(404, "Not found.");
}

// ---------- Life Replay (prompt 4-E; PRD F11) ----------

// GET /api/replay?week=YYYY-MM-DD (default: the last 7 days ending today). The caller's own data only.
function getReplay(req: Request, url: URL): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const week = url.searchParams.get("week") ?? undefined;
  const r = buildReplay(user.id, week);
  return r ? json(r) : fail(400, "Choose a week that has started (a date like 2026-11-25).", "week");
}

// PATCH /api/replay/hidden { week, hidden: [...] }: the eye toggles, saved per week.
async function patchReplayHidden(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const r = saveHidden(user.id, body.week ?? undefined, body.hidden);
  return r.ok ? json({ hidden: r.hidden }) : fail(400, r.error, r.field);
}

// GET /api/app-info: the public app link for card footers (APP_PUBLIC_URL; placeholder until it exists).
const appInfo = () => json({ app_url: process.env.APP_PUBLIC_URL || null });

// "Load demo week" (PRD F01): any signed-in account with no watch data yet; the data is labelled demo.
async function loadWeek(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  if (!(await readJson(req))) return fail(400, "Invalid request.");
  const r = loadDemoWeek(user.id);
  if (!r.ok) return r.reason === "not_empty" ? fail(409, "Watch data is already here.") : fail(404, "Account not found.");
  const view = buildMe(user);
  return view ? json(view, 201) : fail(404, "Account not found.");
}

// ---------- Care actions (prompt 2-B) ----------

const CLIENT_ID_RE = /^[A-Za-z0-9-]{1,64}$/;

// POST /api/logs { type, value?, client_time, client_id } (TRD §10).
async function postLog(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  if (!(LOG_TYPES as readonly string[]).includes(body.type as string)) return fail(400, "Choose what to log.", "type");
  if (typeof body.client_id !== "string" || !CLIENT_ID_RE.test(body.client_id)) return fail(400, "Invalid request.", "client_id");
  if (body.value != null && (typeof body.value !== "string" || [...body.value].length > 100)) {
    return fail(400, "Keep it under 100 characters.", "value");
  }
  const r = createLog(user.id, {
    type: body.type as string,
    value: typeof body.value === "string" && body.value.trim() ? body.value.trim() : null,
    client_time: body.client_time,
    client_id: body.client_id,
  });
  if (!r) return fail(404, "Account not found.");
  return json(r, r.duplicate ? 200 : 201);
}

// POST /api/moods { mood, intensity, note?, tags? } (PRD F08).
async function postMood(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  if (!(MOODS as readonly string[]).includes(body.mood as string)) return fail(400, "Choose a mood.", "mood");
  if (!Number.isInteger(body.intensity) || (body.intensity as number) < 1 || (body.intensity as number) > 5) {
    return fail(400, "Choose 1 to 5.", "intensity");
  }
  if (body.note != null && (typeof body.note !== "string" || [...body.note].length > 500)) {
    return fail(400, "Keep the note under 500 characters.", "note");
  }
  const tags = body.tags ?? [];
  if (!Array.isArray(tags) || tags.length > 10 || !tags.every((x) => typeof x === "string" && x.length >= 1 && x.length <= 30)) {
    return fail(400, "Up to 10 short tags.", "tags");
  }
  if (body.share_weather != null && typeof body.share_weather !== "boolean") return fail(400, "Choose on or off.", "share_weather");
  const r = createMood(user.id, {
    share_weather: body.share_weather !== false,
    mood: body.mood as string,
    intensity: body.intensity as number,
    note: typeof body.note === "string" && body.note.trim() ? body.note.trim() : null,
    tags: tags as string[],
  });
  return r ? json(r, 201) : fail(404, "Account not found.");
}

// ---------- Reminders (prompt 4-A; TRD §5.7, §10) ----------

const REPLIES = new Set(["done", "not_yet", "later", "chat"]);

// POST /api/reminders/:type/respond { reply: done | not_yet | later | chat, minutes? (later: 15 / 30 / 60) }
async function reminderRespond(req: Request, type: string): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  if (!isReminderType(type)) return fail(404, "Reminder not found.");
  if (!REPLIES.has(body.reply as string)) return fail(400, "Choose a reply.", "reply");
  if (body.reply === "later" && body.minutes !== undefined && !(LATER_MINUTES as readonly unknown[]).includes(body.minutes)) {
    return fail(400, "Choose 15, 30 or 60 minutes.", "minutes");
  }
  const r = respondToReminder(user.id, type, body.reply as Reply, body.minutes as number | undefined);
  if (r.status !== 200) return fail(r.status, r.error);
  const { status, ...rest } = r;
  return json(rest);
}

// PATCH /api/reminders/:type { enabled?, times? }
async function reminderPatch(req: Request, type: string): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  if (!isReminderType(type)) return fail(404, "Reminder not found.");
  const r = updateReminder(user.id, type, body);
  if (r.status !== 200) return fail(r.status, r.error, "field" in r ? r.field : undefined);
  return json({ reminder: r.reminder });
}

// ---------- Body tab and the 1-tap stress check (prompt 4-B; TRD §5.6, §10) ----------

// GET /api/body?date=YYYY-MM-DD (default: the user's today). Own data only.
function getBody(req: Request, url: URL): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const r = bodyDay(user.id, url.searchParams.get("date"));
  if (r.status === 400) return fail(400, "Choose a day.", "date");
  if (r.status === 404) return fail(404, "Account not found.");
  return json(r.body);
}

// GET /api/report?range=week|month&date=YYYY-MM-DD: the 7 or 30 days ending on that day (default: this week),
// own data only, never chat text.
function getReport(req: Request, url: URL): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const range = url.searchParams.get("range") ?? "week";
  if (!Object.hasOwn(SPANS, range)) return fail(400, "Choose week or month.", "range");
  const date = url.searchParams.get("date");
  if (date != null && !isRealDay(date)) return fail(400, "Choose a day.", "date");
  const r = buildReport(user.id, range as ReportRange, date);
  return r ? json(r) : fail(404, "Account not found.");
}

// POST /api/stress-check { answer: calm | busy | stressed | not_now }
async function postStressCheck(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  if (!(STRESS_ANSWERS as readonly string[]).includes(body.answer as string)) return fail(400, "Choose an answer.", "answer");
  const r = answerStressCheck(user.id, body.answer as StressAnswer);
  return r ? json(r) : fail(404, "Account not found.");
}

// ---------- Faint, revive, Welcome a new BOBO, Memorial, flowers (prompt 4-C; TRD §5.3, §10) ----------

async function postRevive(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  if (!(await readJson(req))) return fail(400, "Invalid request.");
  const r = revivePet(user.id);
  return r.status === 200 ? json({ pet: r.pet }) : fail(r.status, r.error);
}

// POST /api/pet/new { name?, colour? }: "Welcome a new BOBO" (S22 → S2).
async function postNewPet(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const name = petNameFrom(body);
  if (name instanceof Response) return name;
  if (body.colour != null && typeof body.colour !== "string") return fail(400, "Choose a colour.", "colour");
  const r = welcomeNewPet(user.id, name, (body.colour as string | undefined) ?? null);
  if (!r) return fail(404, "Account not found.");
  return r.status === 201 ? json({ pet: r.pet }, 201) : fail(r.status, r.error, "field" in r ? r.field : undefined);
}

// GET /api/memorials?user= (own by default; an accepted friend's without the cause)
function getMemorials(req: Request, url: URL): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const r = listMemorials(user.id, url.searchParams.get("user"));
  return r ? json(r) : fail(404, "Memorial not found.");
}

async function memorialById(req: Request, id: number, flowers: boolean): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  if (flowers) {
    if (req.method !== "POST") return fail(404, "Not found.");
    if (!(await readJson(req))) return fail(400, "Invalid request.");
    const r = sendFlowers(user.id, id);
    if (!r) return fail(404, "Memorial not found.");
    if (r.status === 429) return fail(429, r.error);
    const { status, ...rest } = r;
    return json(rest, status);
  }
  if (req.method !== "GET") return fail(404, "Not found.");
  const r = getMemorial(user.id, id);
  return r ? json(r) : fail(404, "Memorial not found.");
}

// ---------- Care Circle (prompt 4-D; TRD §8, §10, §12) ----------

type Out = { status: number; error?: string; field?: string; [k: string]: unknown };
function reply(r: Out): Response {
  if (r.error) return fail(r.status as 400, r.error, r.field);
  const { status, error, field, ...rest } = r;
  return json(rest, status);
}

function getSearch(req: Request, url: URL): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  return reply(searchUser(user.id, url.searchParams.get("username")));
}

function getFriends(req: Request): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  return json(friendsView(user.id));
}

async function friendAction(req: Request, action: "request" | "accept" | "decline"): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  if (action === "request") return reply(body.code !== undefined ? requestFriend(user.id, undefined, body.code) : requestFriend(user.id, body.username));
  return reply(action === "accept" ? acceptFriend(user.id, body.id) : declineFriend(user.id, body.id));
}

async function postNudge(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  return reply(sendNudge(user.id, body));
}

function getNudges(req: Request, url: URL): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const r = pollNudges(user.id, url.searchParams.get("since"));
  return reply("error" in r && r.error ? r : { ...r, rev: syncRev(user.id) }); // rev: dual-device sync (TRD §8)
}

async function readNudge(req: Request, id: number): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  if (!(await readJson(req))) return fail(400, "Invalid request.");
  return reply(markNudgeRead(user.id, id));
}

// POST /api/quests/:id/complete · /skip · /unskip (TRD §5.5; unskip = Undo on the Skip toast). The quest must be the user's own.
async function questAction(req: Request, id: number, action: "complete" | "skip" | "unskip"): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  if (!(await readJson(req))) return fail(400, "Invalid request.");
  const r = action === "complete" ? completeQuest(user.id, id) : action === "skip" ? skipQuest(user.id, id) : unskipQuest(user.id, id);
  if (!r || r.status === 404) return fail(404, "Quest not found.");
  if (r.status === 409) return fail(409, "hint" in r ? r.hint : "This quest is already done.");
  const { status, ...rest } = r;
  return json(rest);
}

async function patchSettings(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const r = updateSettings(user.id, body);
  if (!r) return fail(404, "Account not found.");
  if (r.status !== 200) return fail(r.status, r.error, r.field);
  return json({ settings: r.settings, pet: r.pet });
}

async function dismissPrompt(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  if (!(await readJson(req))) return fail(400, "Invalid request.");
  return dismissDailyPrompt(user.id) ? json({ ok: true }) : fail(404, "Account not found.");
}

// Demo Login (F15, D17): only the two judge accounts, no password. The stage copies
// (stage_aina / stage_jason) sign in with their passwords through /api/signin.
const DEMO_LOGIN_SLOTS = new Set(["aina", "jason"]);

async function demoLogin(req: Request): Promise<Response> {
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const slot = body.slot;
  if (typeof slot !== "string" || !DEMO_LOGIN_SLOTS.has(slot)) {
    return fail(400, "Choose Aina or Jason.", "slot");
  }
  const user = db
    .query<PublicUser, [string]>(
      `SELECT u.id, u.username, u.email
         FROM profiles p JOIN users u ON u.id = p.id
        WHERE p.demo_slot = ? AND p.is_demo = 1`,
    )
    .get(slot);
  if (!user) return fail(404, "The demo isn't ready yet. Please try again later.");
  return json({ user }, 200, { "Set-Cookie": createSessionCookie(req, user.id) });
}

// ---------- Pet (S2) and rest mode (TRD §5.2) ----------

// S2 Next: creates the first BOBO, or renames the living one. Empty → "BOBO"; 1–20 characters.
// A pet name from the request: empty → "BOBO"; 1–20 characters; no control characters. A Response on error.
function petNameFrom(body: Record<string, unknown>): string | Response {
  const name = (typeof body.name === "string" ? body.name : "").trim() || "BOBO";
  if ([...name].length > 20) return fail(400, "Keep it under 20 characters.", "name");
  if (/\p{Cc}/u.test(name)) return fail(400, "Use letters, numbers, spaces or emoji.", "name");
  return name;
}

async function petName(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const name = petNameFrom(body);
  if (name instanceof Response) return name;
  const r = nameOrCreatePet(user.id, name);
  if (!r.ok) {
    return r.reason === "pet_dead"
      ? fail(409, "A new BOBO arrives from the Memorial with \"Welcome a new BOBO\".")
      : fail(404, "Account not found.");
  }
  return json({ pet: petView(user.id) }, r.created ? 201 : 200);
}

const REST_ERRORS: Record<string, [number, string, string?]> = {
  bad_days: [400, "Choose 1, 3 or 7 days.", "days"],
  already_on: [409, "Rest mode is already on."],
  used_this_month: [409, "Rest mode can be used once a month. It will be ready again next month."],
  not_on: [409, "Rest mode isn't on right now."],
  no_profile: [404, "Account not found."],
};

// { action: "start", days: 1 | 3 | 7 } or { action: "end" }. Pauses HP and a fainted BOBO's revive countdown.
async function restMode(req: Request): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  let r;
  if (body.action === "start") r = startRest(user.id, typeof body.days === "number" ? body.days : NaN);
  else if (body.action === "end") r = endRest(user.id);
  else return fail(400, "Choose to start or end rest mode.", "action");
  if (!r.ok) {
    const [status, message, field] = REST_ERRORS[r.reason];
    return fail(status, message, field);
  }
  const rest = db.query<{ from: string; to: string }, [number]>(
    "SELECT rest_from AS \"from\", rest_to AS \"to\" FROM profiles WHERE id = ?",
  ).get(user.id);
  return json({ rest, pet: petView(user.id) });
}

// ---------- UI/UX sync routes (Phase 2, 3 Dec 2026; TRD §10 "Added 3 Dec") ----------

/** Signed-in GET whose result is a Out-style object. */
function signedGet(req: Request, fn: (userId: number) => Out | null): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const r = fn(user.id);
  return r ? reply(r) : fail(404, "Account not found.");
}

/** Signed-in state change: a JSON body is required (it protects the SameSite=None cookie). */
async function signedPost(req: Request, fn: (userId: number, body: Record<string, unknown>) => Out | null): Promise<Response> {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");
  const r = fn(user.id, body);
  return r ? reply(r) : fail(404, "Account not found.");
}

// iOS Shortcut sync (5 Dec): no cookie, the personal token in "Authorization: Bearer". At most 120 syncs per token
// per hour (one server process, so memory is enough for the hackathon, like signupLimited).
const syncsByToken = new Map<string, number[]>();
async function watchSyncRoute(req: Request): Promise<Response> {
  const token = /^Bearer\s+([A-Za-z0-9_-]{20,100})$/.exec(req.headers.get("authorization") ?? "")?.[1] ?? null;
  if (token) {
    const now = Date.now();
    const times = (syncsByToken.get(token) ?? []).filter((t) => now - t < 3600_000);
    if (times.length >= 120) return fail(429, "Too many syncs. Try again in an hour.");
    times.push(now);
    syncsByToken.set(token, times);
    if (syncsByToken.size > 10_000) syncsByToken.clear();
  }
  const body = await readJson(req);
  if (!body) return fail(400, "Send JSON with Content-Type: application/json.");
  return reply(syncWatch(token, body));
}

const REPLY3 = new Set(["done", "not_yet", "later"]);

async function customReminderRoute(req: Request, id: number, respond: boolean): Promise<Response> {
  if (respond && req.method === "POST") {
    return signedPost(req, (uid, body) => {
      if (!REPLY3.has(body.reply as string)) return { status: 400, error: "Choose a reply.", field: "reply" };
      if (body.reply === "later" && body.minutes !== undefined && !(LATER_MINUTES as readonly unknown[]).includes(body.minutes)) {
        return { status: 400, error: "Choose 15, 30 or 60 minutes.", field: "minutes" };
      }
      return respondToCustom(uid, id, body.reply as "done" | "not_yet" | "later", (body.minutes as number | undefined) ?? 30);
    });
  }
  if (!respond && req.method === "DELETE") return signedPost(req, (uid) => deleteCustomReminder(uid, id));
  return fail(404, "Not found.");
}

function getBodyAny(req: Request, url: URL): Response {
  const range = url.searchParams.get("range");
  if (!range || range === "day") return getBody(req, url);
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const r = bodyRange(user.id, range, url.searchParams.get("date"));
  return r.status === 200 ? json(r.body) : fail(r.status, r.error, "field" in r ? r.field : undefined);
}

// GET /api/agenda?date=YYYY-MM-DD: Body → Month's selected day (reminders, check-ins, memories). Own rows only.
function getAgenda(req: Request, url: URL): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const r = dayAgenda(user.id, url.searchParams.get("date"));
  return r.status === 200 ? json(r.body) : fail(r.status, r.error, "field" in r ? r.field : undefined);
}

function getRecap(req: Request, url: URL): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const r = recap(user.id, url.searchParams.get("week"));
  return r.status === 200 ? json(r.body) : fail(r.status, r.error, "field" in r ? r.field : undefined);
}

function getExport(req: Request): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const data = exportData(user.id);
  if (!data) return fail(404, "Account not found.");
  return json(data, 200, { "Content-Disposition": `attachment; filename="bobo-my-data-${data.exported_at.slice(0, 10)}.json"`, "Cache-Control": "no-store" });
}

function getGarden(req: Request, url: URL): Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const r = memorialGarden(user.id, url.searchParams.get("user"));
  return r ? json(r) : fail(404, "Memorial not found.");
}

export async function handleApi(req: Request, url: URL, ip = "unknown"): Promise<Response> {
  const demoRefreshed = lazyDemoReset(req);
  // Guards for whole route families run before any route under them (Backend Schema §4 rules 6, 7).
  if (url.pathname.startsWith("/api/demo/")) return demoFamily(req, url);
  if (url.pathname.startsWith("/api/admin/")) {
    const user = requireTeamAdmin(req);
    if (user instanceof Response) return user;
    return adminRoute(req, url);
  }

  const nudgeRead = /^\/api\/nudges\/(\d{1,12})\/read$/.exec(url.pathname);
  if (nudgeRead && req.method === "POST") return readNudge(req, Number(nudgeRead[1]));
  const memorial = /^\/api\/memorials\/(\d{1,12})(\/flowers)?$/.exec(url.pathname);
  if (memorial) return memorialById(req, Number(memorial[1]), !!memorial[2]);
  const custom = /^\/api\/reminders\/custom\/(\d{1,12})(\/respond)?$/.exec(url.pathname);
  if (custom) return customReminderRoute(req, Number(custom[1]), !!custom[2]);
  const logId = /^\/api\/logs\/(\d{1,12})$/.exec(url.pathname);
  if (logId && req.method === "DELETE") return signedPost(req, (uid) => undoLog(uid, Number(logId[1])) as Out | null);
  const detected = /^\/api\/detected\/(\d{1,12})$/.exec(url.pathname);
  if (detected && req.method === "POST") return signedPost(req, (uid, body) => actOnDetected(uid, Number(detected[1]), body.action));
  // Friend chat (4 Dec): GET the messages with a friend, POST { text } to send one.
  const chat = /^\/api\/friends\/([A-Za-z0-9_]{1,20})\/messages$/.exec(url.pathname);
  if (chat && req.method === "GET") return signedGet(req, (uid) => friendMessages(uid, chat[1]));
  if (chat && req.method === "POST") return signedPost(req, (uid, body) => sendFriendMessage(uid, chat[1], body.text));
  const garden = /^\/api\/friends\/([A-Za-z0-9_]{1,20})\/garden$/.exec(url.pathname);
  if (garden && req.method === "GET") return signedGet(req, (uid) => friendGarden(uid, garden[1]));
  // Per-friend settings (yj, 7 Dec 2026): PATCH { mute_nudges?, hide_vibe? }, the user's own choice for one friend.
  const fset = /^\/api\/friends\/([A-Za-z0-9_]{1,20})\/settings$/.exec(url.pathname);
  if (fset && req.method === "PATCH") return signedPost(req, (uid, body) => updateFriendSettings(uid, fset[1], body));
  // Remove friend (7 Dec 2026): DELETE /api/friends/:username ends an accepted friendship.
  const friend = /^\/api\/friends\/([A-Za-z0-9_]{1,20})$/.exec(url.pathname);
  if (friend && req.method === "DELETE") return signedPost(req, (uid) => removeFriend(uid, friend[1]));
  const reminder = /^\/api\/reminders\/([a-z_]{1,20})(\/respond)?$/.exec(url.pathname);
  if (reminder && req.method === "POST" && reminder[2]) return reminderRespond(req, reminder[1]);
  if (reminder && req.method === "PATCH" && !reminder[2]) return reminderPatch(req, reminder[1]);
  const memory = /^\/api\/memories\/(\d{1,12})$/.exec(url.pathname);
  if (memory) return memoryById(req, Number(memory[1]));
  const quest = /^\/api\/quests\/(\d{1,12})\/(complete|skip|unskip)$/.exec(url.pathname);
  if (quest && req.method === "POST") return questAction(req, Number(quest[1]), quest[2] as "complete" | "skip" | "unskip");

  switch (`${req.method} ${url.pathname}`) {
    case "GET /api/health":
      return json({ ok: true, time: new Date().toISOString() });
    case "GET /api/me":
      return me(req, demoRefreshed);
    case "POST /api/signup":
      return signUp(req, ip);
    case "POST /api/signin":
      return signIn(req, ip);
    case "POST /api/signout":
      return signOut(req);
    case "POST /api/password/forgot":
      return forgotPassword(req, ip);
    case "POST /api/password/reset":
      return resetPassword(req);
    case "POST /api/password/change":
      return changePassword(req);
    case "GET /api/auth/google":
      return googleStart(req);
    case "GET /api/auth/callback":
      return googleCallback(req, url);
    case "POST /api/auth/google/finish":
      return googleFinish(req);
    case "POST /api/demo-login":
      return demoLogin(req);
    case "POST /api/pet/name":
      return petName(req);
    case "POST /api/rest-mode":
      return restMode(req);
    case "POST /api/logs":
      return postLog(req);
    case "POST /api/moods":
      return postMood(req);
    case "PATCH /api/settings":
      return patchSettings(req);
    case "POST /api/daily-prompt/dismiss":
      return dismissPrompt(req);
    case "POST /api/ask":
      return postAsk(req, ip);
    case "POST /api/pet/revive":
      return postRevive(req);
    case "POST /api/pet/new":
      return postNewPet(req);
    case "GET /api/memorials":
      return getMemorials(req, url);
    case "GET /api/users/search":
      return getSearch(req, url);
    case "GET /api/friends":
      return getFriends(req);
    case "POST /api/friends/request":
      return friendAction(req, "request");
    case "POST /api/friends/accept":
      return friendAction(req, "accept");
    case "POST /api/friends/decline":
      return friendAction(req, "decline");
    case "POST /api/nudges":
      return postNudge(req);
    case "GET /api/nudges":
      return getNudges(req, url);
    case "GET /api/body":
      return getBodyAny(req, url);
    case "GET /api/agenda":
      return getAgenda(req, url);
    case "GET /api/reminders":
      return signedGet(req, (uid) => ({ status: 200, reminders: reminderSettings(uid), times_max: TIMES_MAX, custom: customReminderList(uid) }));
    case "POST /api/reminders":
      return signedPost(req, (uid, body) => addCustomReminder(uid, body));
    case "GET /api/watch":
      return signedGet(req, (uid) => watchState(uid));
    case "GET /api/detected":
      return signedGet(req, (uid) => listDetected(uid));
    case "GET /api/devices":
      return signedGet(req, (uid) => ({ status: 200, ...getDevices(uid) }));
    case "PATCH /api/devices":
      return signedPost(req, (uid, body) => patchDevices(uid, body));
    case "POST /api/devices/disconnect":
      return signedPost(req, (uid) => disconnectDevices(uid));
    case "POST /api/devices/watch-token":
      return signedPost(req, (uid) => createWatchToken(uid));
    case "POST /api/watch/sync":
      return watchSyncRoute(req);
    case "GET /api/profile":
      return signedGet(req, (uid) => { const v = profileView(uid); return v ? { status: 200, ...v } : null; });
    case "PATCH /api/profile":
      return signedPost(req, (uid, body) => patchProfile(uid, body));
    case "POST /api/me/friend-code":
      return signedPost(req, (uid) => regenerateFriendCode(uid));
    case "GET /api/memorials/garden":
      return getGarden(req, url);
    case "PATCH /api/memorials/garden":
      return signedPost(req, (uid, body) => setFeatured(uid, body.featured_id));
    case "GET /api/recap":
      return getRecap(req, url);
    case "GET /api/data/export":
      return getExport(req);
    case "GET /api/report":
      return getReport(req, url);
    case "POST /api/stress-check":
      return postStressCheck(req);
    case "GET /api/memories":
    case "GET /api/memories/search":
      return listMemories(req, url);
    case "POST /api/memories":
      return postMemory(req);
    case "POST /api/chat":
      return postChat(req, ip);
    case "POST /api/chat/warmup":
      return postWarmup(req);
    case "POST /api/safety/resume":
      return postSafetyResume(req);
    case "GET /api/replay":
      return getReplay(req, url);
    case "PATCH /api/replay/hidden":
      return patchReplayHidden(req);
    case "GET /api/app-info":
      return appInfo();
    case "POST /api/safety/start":
      return postSafetyStart(req);
    case "DELETE /api/data":
      return deleteMyData(req, url);
    default:
      return fail(404, "Not found.");
  }
}
