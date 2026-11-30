import { expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Throwaway database so tests never touch data/bobo.db; must be set before server/db.ts loads.
process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "bobo-test-")), "bobo.db");
const { handleApi } = await import("./api");

const call = (method: string, path: string) => {
  const url = new URL(path, "http://localhost");
  return handleApi(new Request(url, { method }), url);
};

test("GET /api/health returns 200 with ok and an ISO time", async () => {
  const res = await call("GET", "/api/health");
  expect(res.status).toBe(200);
  const body = await res.json();
  expect(body.ok).toBe(true);
  expect(new Date(body.time).toISOString()).toBe(body.time);
});
