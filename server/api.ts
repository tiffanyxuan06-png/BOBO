import { db } from "./db";
import {
  clearSessionCookie,
  createSessionCookie,
  destroySession,
  getSessionUser,
  type PublicUser,
} from "./auth";

const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;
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

async function signUp(req: Request): Promise<Response> {
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");

  const username = String(body.username ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (!USERNAME_RE.test(username)) {
    return fail(400, "Username must be 3–20 letters, numbers or underscores.", "username");
  }
  if (email.length > 254 || !EMAIL_RE.test(email)) {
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

  if (db.query("SELECT 1 FROM users WHERE username = ?").get(username)) {
    return fail(409, "That username is already taken.", "username");
  }
  if (db.query("SELECT 1 FROM users WHERE email = ?").get(email)) {
    return fail(409, "An account with that email already exists.", "email");
  }

  const passwordHash = await Bun.password.hash(password);
  const now = new Date().toISOString();
  let user: PublicUser | null;
  try {
    user = db
      .query<PublicUser, [string, string, string, string, string, string]>(
        `INSERT INTO users (username, email, password_hash, age_confirmed_at, pdpa_consent_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?)
         RETURNING id, username, email`,
      )
      .get(username, email, passwordHash, now, now, now);
  } catch {
    // Lost a race with another sign-up for the same username or email.
    return fail(409, "That username or email is already registered.");
  }
  if (!user) return fail(500, "Couldn't create your account. Please try again.");

  return json({ user }, 201, { "Set-Cookie": createSessionCookie(req, user.id) });
}

async function signIn(req: Request): Promise<Response> {
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid request.");

  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");
  if (!username || !password) return fail(400, "Enter your username and password.");

  const row = db
    .query<PublicUser & { password_hash: string }, [string]>(
      "SELECT id, username, email, password_hash FROM users WHERE username = ?",
    )
    .get(username);

  const valid = await Bun.password.verify(password, row?.password_hash ?? (await getDummyHash()));
  if (!row || !valid) return fail(401, "Incorrect username or password.");

  const user: PublicUser = { id: row.id, username: row.username, email: row.email };
  return json({ user }, 200, { "Set-Cookie": createSessionCookie(req, user.id) });
}

async function signOut(req: Request): Promise<Response> {
  if (!(await readJson(req))) return fail(400, "Invalid request.");
  destroySession(req);
  return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie(req) });
}

export async function handleApi(req: Request, url: URL): Promise<Response> {
  switch (`${req.method} ${url.pathname}`) {
    case "GET /api/health":
      return json({ ok: true, time: new Date().toISOString() });
    case "GET /api/me":
      // 200 with user: null when signed out, so the app can check without a console error.
      return json({ user: getSessionUser(req) });
    case "POST /api/signup":
      return signUp(req);
    case "POST /api/signin":
      return signIn(req);
    case "POST /api/signout":
      return signOut(req);
    default:
      return fail(404, "Not found.");
  }
}
