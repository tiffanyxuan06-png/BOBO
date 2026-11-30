import { afterEach, beforeEach, expect, test } from "bun:test";
import { callModel } from "./runpod";
import { estimatedSpendUsd } from "./budget";

const realFetch = globalThis.fetch;
let sent: { url: string; init: RequestInit } | undefined;

function fakeFetch(content: string, delayMs = 0) {
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    sent = { url, init };
    await new Promise((resolve, reject) => {
      const t = setTimeout(resolve, delayMs);
      init.signal?.addEventListener("abort", () => (clearTimeout(t), reject(init.signal!.reason)));
    });
    return Response.json({ choices: [{ message: { content } }] });
  }) as typeof fetch;
}

beforeEach(() => {
  Object.assign(process.env, {
    RUNPOD_API_KEY: "test-key",
    RUNPOD_CHAT_ENDPOINT_ID: "chat-id",
    RUNPOD_GUARD_ENDPOINT_ID: "guard-id",
    CHAT_MODEL: "chat-model",
    GUARD_MODEL: "guard-model",
    AI_ENABLED: "true",
  });
  sent = undefined;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const opts = { timeoutMs: 1000, maxTokens: 300, temperature: 0.7 };

test("chat call: OpenAI-compatible URL, key in header, no streaming, non-thinking", async () => {
  fakeFetch("Hello! [emote:happy]");
  const r = await callModel("chat", [{ role: "user", content: "hi" }], opts);
  expect(r.text).toBe("Hello! [emote:happy]");
  expect(sent!.url).toBe("https://api.runpod.ai/v2/chat-id/openai/v1/chat/completions");
  expect((sent!.init.headers as Record<string, string>).Authorization).toBe("Bearer test-key");
  const body = JSON.parse(String(sent!.init.body));
  expect(body).toMatchObject({ model: "chat-model", stream: false, max_tokens: 300 });
  expect(body.chat_template_kwargs).toEqual({ enable_thinking: false });
});

test("strips a <think> block, closed or cut off", async () => {
  fakeFetch("<think>hmm</think>\nHi there");
  expect((await callModel("chat", [], opts)).text).toBe("Hi there");
  fakeFetch("Hi <think>never closed");
  expect((await callModel("chat", [], opts)).text).toBe("Hi");
});

test("times out per call and still counts toward the budget", async () => {
  fakeFetch("late", 500);
  const before = estimatedSpendUsd();
  await expect(callModel("guard", [], { ...opts, timeoutMs: 50 })).rejects.toThrow();
  expect(estimatedSpendUsd()).toBeGreaterThan(before);
});

test("AI off → no call is made", async () => {
  process.env.AI_ENABLED = "false";
  fakeFetch("x");
  await expect(callModel("chat", [], opts)).rejects.toThrow("AI is off");
  expect(sent).toBeUndefined();
});

test("missing configuration → error that never contains the key", async () => {
  delete process.env.RUNPOD_CHAT_ENDPOINT_ID;
  fakeFetch("x");
  const err = await callModel("chat", [], opts).catch((e: Error) => e);
  expect(String(err)).toContain("not configured");
  expect(String(err)).not.toContain("test-key");
});
