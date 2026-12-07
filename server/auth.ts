import { db } from "./db";

const COOKIE_NAME = "bobo_session";
const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

export type PublicUser = { id: number; username: string; email: string };

// Only a hash of the session token is stored, so a leaked database can't be used to sign in.
function hashToken(token: string): string {
  return new Bun.CryptoHasher("sha256").update(token).digest("hex");
}

export function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

function isHttps(req: Request): boolean {
  return req.headers.get("x-forwarded-proto") === "https" || new URL(req.url).protocol === "https:";
}

// Over HTTPS the cookie is SameSite=None + Partitioned so sign-in also works when the app is
// shown inside the editor's preview frame. Cross-site requests still can't act as the user:
// every POST must be application/json, which browsers won't send cross-origin without CORS.
function cookieAttributes(req: Request, maxAgeSeconds: number): string {
  const base = `Path=/; HttpOnly; Max-Age=${maxAgeSeconds}`;
  return isHttps(req) ? `${base}; SameSite=None; Secure; Partitioned` : `${base}; SameSite=Lax`;
}

export function createSessionCookie(req: Request, userId: number): string {
  const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
  db.query("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").run(
    hashToken(token),
    userId,
    Date.now() + SESSION_MS,
    new Date().toISOString(),
  );
  return `${COOKIE_NAME}=${token}; ${cookieAttributes(req, SESSION_MS / 1000)}`;
}

export function clearSessionCookie(req: Request): string {
  return `${COOKIE_NAME}=; ${cookieAttributes(req, 0)}`;
}

/** A short-lived helper cookie (Google sign-in: PKCE verifier, pending sign-up). HttpOnly like the session. */
export function shortCookie(req: Request, name: string, value: string, maxAgeSeconds: number): string {
  return `${name}=${value}; ${cookieAttributes(req, maxAgeSeconds)}`;
}

/**
 * This site's own address, for links Supabase sends people back to (reset email, Google). Behind Santai's proxy
 * the forwarded host and protocol are used. Supabase only follows addresses on its Redirect URLs allow-list.
 */
export function appOrigin(req: Request): string {
  const url = new URL(req.url);
  const host = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || url.host;
  return `${isHttps(req) ? "https" : url.protocol.replace(":", "")}://${host}`;
}

/** Password reset: every session of this user ends. */
export function destroyAllSessions(userId: number): void {
  db.query("DELETE FROM sessions WHERE user_id = ?").run(userId);
}

/** Password change: every other session of this user ends; the one making the change stays. */
export function destroyOtherSessions(req: Request, userId: number): void {
  const token = readCookie(req, COOKIE_NAME) ?? "";
  db.query("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?").run(userId, hashToken(token));
}

export function getSessionUser(req: Request): PublicUser | null {
  const token = readCookie(req, COOKIE_NAME);
  if (!token) return null;

  const row = db
    .query<PublicUser & { expires_at: number }, [string]>(
      `SELECT u.id, u.username, u.email, s.expires_at
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ?`,
    )
    .get(hashToken(token));

  if (!row) return null;
  if (row.expires_at < Date.now()) {
    db.query("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
    return null;
  }
  return { id: row.id, username: row.username, email: row.email };
}

// ---------- Guards (Backend Schema §4 rules 2, 6, 7) ----------
// Each returns the signed-in user, or the error Response to send. The user id always comes
// from the session cookie, never from the request body or URL.

const denied = (status: number, error: string) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export function requireUser(req: Request): PublicUser | Response {
  return getSessionUser(req) ?? denied(401, "Please sign in again.");
}

/** Demo-only routes (`/api/demo/*`): the account must be flagged `profiles.is_demo = 1` by the seed. */
export function requireDemo(req: Request): PublicUser | Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const demo = db.query("SELECT 1 FROM profiles WHERE id = ? AND is_demo = 1").get(user.id);
  return demo ? user : denied(403, "This is only for demo accounts.");
}

/** Team-only routes (`/api/admin/*`): the profile must be in `team_admins` (B6). */
export function requireTeamAdmin(req: Request): PublicUser | Response {
  const user = requireUser(req);
  if (user instanceof Response) return user;
  const admin = db.query("SELECT 1 FROM team_admins WHERE profile_id = ?").get(user.id);
  return admin ? user : denied(403, "This is only for the BOBO team.");
}

/**
 * The client's IP for the sign-in rate limit. Behind Santai's proxy the socket address is the
 * proxy's, so the last X-Forwarded-For entry (added by that proxy) is used when present.
 */
export function clientIp(req: Request, socketIp: string | undefined): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const last = forwarded?.split(",").at(-1)?.trim();
  return last || socketIp || "unknown";
}

export function destroySession(req: Request): void {
  const token = readCookie(req, COOKIE_NAME);
  if (token) db.query("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
}
