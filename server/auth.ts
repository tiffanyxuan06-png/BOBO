import { db } from "./db";

const COOKIE_NAME = "bobo_session";
const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

export type PublicUser = { id: number; username: string; email: string };

// Only a hash of the session token is stored, so a leaked database can't be used to sign in.
function hashToken(token: string): string {
  return new Bun.CryptoHasher("sha256").update(token).digest("hex");
}

function readCookie(req: Request, name: string): string | null {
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

export function destroySession(req: Request): void {
  const token = readCookie(req, COOKIE_NAME);
  if (token) db.query("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
}
