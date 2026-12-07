import { join, normalize, sep } from "node:path";
import type { Server } from "bun";
import { handleApi } from "./server/api";
import { clientIp } from "./server/auth";
import { ensureDemoAccounts } from "./seed/demo";

// A fresh deploy has no demo accounts until someone runs `bun seed/demo.ts`; make them so Demo Login works (7 Dec).
// A problem here is logged, never fatal: the app still starts.
try {
  if (ensureDemoAccounts()) console.log("Demo accounts were missing: made the missing demo accounts (Aina, Jason, stage pair, demo friends).");
} catch (err) {
  console.warn("Demo accounts not created:", (err as Error).message);
}

const publicDir = join(import.meta.dir, "public");
// BOBO's emote PNGs live in assets/emotes/ (the team's art folder); only that folder is served.
const emoteDir = join(import.meta.dir, "assets", "emotes");
const indexFile = join(publicDir, "index.html");
const noCache = { "Cache-Control": "no-cache" };

async function serveAsset(pathname: string): Promise<Response> {
  const isEmote = pathname.startsWith("/assets/emotes/");
  const baseDir = isEmote ? emoteDir : publicDir;
  const relative = isEmote ? pathname.slice("/assets/emotes".length) : pathname;
  let filePath: string;
  try {
    filePath = normalize(join(baseDir, decodeURIComponent(relative)));
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  // Refuse anything that escapes its folder (e.g. /../index.ts or /assets/emotes/../../.env).
  if (!filePath.startsWith(baseDir + sep)) return new Response("Not found", { status: 404 });
  if (isEmote && !filePath.endsWith(".png")) return new Response("Not found", { status: 404 });

  const file = Bun.file(filePath);
  if (!(await file.exists())) return new Response("Not found", { status: 404 });
  // Art, fonts and sound: show the cached copy at once and check for a new one in the background, so a slow
  // connection never leaves BOBO blank while Home redraws (QA 7 Dec). Code (js/css) stays no-cache.
  // shortcut: changed art can show the old picture for up to an hour; rename the file if it must change at once.
  const media = /\.(png|jpe?g|gif|webp|svg|woff2?|ogg|mp3)$/i.test(filePath);
  return new Response(file, { headers: media ? { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } : noCache });
}

// Hardening headers on every response (7-A security review). No X-Frame-Options / frame-ancestors: Santai's
// editor shows the app in a preview frame.
function harden(res: Response): Response {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "same-origin");
  return res;
}

export default {
  port: Number(process.env.PORT) || 3000,
  hostname: "0.0.0.0",
  idleTimeout: 60, // seconds; a chat reply can take 20 s + 15 s (server/chat.ts TIMEOUTS), Bun's default is 10
  async fetch(req: Request, server: Server): Promise<Response> {
    return harden(await route(req, server));
  },

  // Any error a route didn't handle (CLAUDE.md rule 5, prompt 5-A): a generic reply, no stack trace, and a log
  // line with the error's name and code only. The message is never logged, because it can carry user text.
  error(err: Error): Response {
    const code = (err as { code?: unknown })?.code;
    console.error("request failed:", err?.name ?? "Error", typeof code === "string" ? code : "");
    return harden(Response.json({ error: "Something went wrong. Please try again." }, { status: 500, headers: { "Cache-Control": "no-store" } }));
  },
};

async function route(req: Request, server: Server): Promise<Response> {
  const url = new URL(req.url);

  if (url.pathname.startsWith("/api/")) return handleApi(req, url, clientIp(req, server.requestIP(req)?.address));
  if (req.method !== "GET" && req.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405 });
  }

  // Paths with a file extension are assets; every other path is a screen the
  // client-side router handles, so it gets the app shell.
  if (/\.[a-z0-9]+$/i.test(url.pathname)) return serveAsset(url.pathname);
  return new Response(Bun.file(indexFile), {
    headers: { "Content-Type": "text/html; charset=utf-8", ...noCache },
  });
}

console.log(`BOBO is running on port ${Number(process.env.PORT) || 3000}`);
