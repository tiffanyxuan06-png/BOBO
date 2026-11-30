import { join, normalize, sep } from "node:path";
import type { Server } from "bun";
import { handleApi } from "./server/api";
import { clientIp } from "./server/auth";

const publicDir = join(import.meta.dir, "public");
const indexFile = join(publicDir, "index.html");
const noCache = { "Cache-Control": "no-cache" };

async function serveAsset(pathname: string): Promise<Response> {
  let filePath: string;
  try {
    filePath = normalize(join(publicDir, decodeURIComponent(pathname)));
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  // Refuse anything that escapes public/ (e.g. /../index.ts).
  if (!filePath.startsWith(publicDir + sep)) return new Response("Not found", { status: 404 });

  const file = Bun.file(filePath);
  if (!(await file.exists())) return new Response("Not found", { status: 404 });
  return new Response(file, { headers: noCache });
}

export default {
  port: Number(process.env.PORT) || 3000,
  hostname: "0.0.0.0",
  async fetch(req: Request, server: Server): Promise<Response> {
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
  },
};

console.log(`BOBO is running on port ${Number(process.env.PORT) || 3000}`);
