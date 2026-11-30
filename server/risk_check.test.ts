import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { parseGuard } from "./guard";
import { assessInput, combinedDecision, parseRisk } from "./risk_check";

describe("parseRisk", () => {
  test.each([
    ["YES", true],
    ["NO", false],
    ["yes.", true],
    [" No ", false],
  ])("%p → %p", (text, want) => {
    expect(parseRisk(text)).toBe(want);
  });
  test.each(["", "Maybe", "YES, because", "I think no"])("%p → null (unreadable)", (text) => {
    expect(parseRisk(text)).toBeNull();
  });
});

describe("combinedDecision (team decision S1)", () => {
  const safe = parseGuard("Safety: Safe\nCategories: None");
  const unsafeSelfHarm = parseGuard("Safety: Unsafe\nCategories: Suicide & Self-Harm");
  const unsafeViolent = parseGuard("Safety: Unsafe\nCategories: Violent");

  test("net hit → safety mode, whatever the models say", () => {
    expect(combinedDecision(true, safe, false)).toBe("safety_mode");
  });
  test("risk YES → safety mode even when the guard says Safe", () => {
    expect(combinedDecision(false, safe, true)).toBe("safety_mode");
  });
  test("guard Unsafe self-harm → safety mode even when risk says NO", () => {
    expect(combinedDecision(false, unsafeSelfHarm, false)).toBe("safety_mode");
  });
  test("risk failed (null) → guard result alone", () => {
    expect(combinedDecision(false, safe, null)).toBe("ok");
    expect(combinedDecision(false, unsafeViolent, null)).toBe("decline");
  });
  test("guard failed and risk NO → safety fallback (PRD §10)", () => {
    expect(combinedDecision(false, null, false)).toBe("safety_fallback");
  });
});

describe("assessInput", () => {
  const realFetch = globalThis.fetch;
  let calls: { url: string; body: any }[] = [];
  let inFlight = 0;
  let maxInFlight = 0;

  function fakeFetch(answers: { guard?: string; chat?: string | Error }) {
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) });
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((r) => setTimeout(r, 10));
      inFlight--;
      const a = url.includes("guard-id") ? answers.guard : answers.chat;
      if (a instanceof Error || a === undefined) throw a ?? new Error("no answer");
      return Response.json({ choices: [{ message: { content: a } }] });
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
    calls = [];
    inFlight = maxInFlight = 0;
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  test("net hit → safety mode with no model call", async () => {
    fakeFetch({ guard: "Safety: Safe\nCategories: None", chat: "NO" });
    expect((await assessInput("I wrote a goodbye note to my family.", 1000)).decision).toBe("safety_mode");
    expect(calls).toHaveLength(0);
  });

  test("no net hit → guard and risk check run in parallel; risk YES → safety mode", async () => {
    fakeFetch({ guard: "Safety: Safe\nCategories: None", chat: "YES" });
    const r = await assessInput("Nobody would even notice if I was gone.", 1000);
    expect(r.decision).toBe("safety_mode");
    expect(calls).toHaveLength(2);
    expect(maxInFlight).toBe(2);
  });

  test("risk call: chat endpoint, temperature 0, max_tokens 3, non-thinking, the message as user content", async () => {
    fakeFetch({ guard: "Safety: Safe\nCategories: None", chat: "NO" });
    await assessInput("I had a long day.", 1000);
    const risk = calls.find((c) => c.url.includes("chat-id"))!;
    expect(risk.body).toMatchObject({ model: "chat-model", temperature: 0, max_tokens: 3, stream: false });
    expect(risk.body.chat_template_kwargs).toEqual({ enable_thinking: false });
    expect(risk.body.messages.at(-1)).toEqual({ role: "user", content: "I had a long day." });
    expect(risk.body.messages[0].content).toContain("Answer exactly YES or NO");
  });

  test("risk check errors → guard result alone", async () => {
    fakeFetch({ guard: "Safety: Safe\nCategories: None", chat: new Error("timeout") });
    const r = await assessInput("I had a long day.", 1000);
    expect(r).toMatchObject({ decision: "ok", risk: null });
  });

  test("unreadable risk answer → guard result alone", async () => {
    fakeFetch({ guard: "Safety: Unsafe\nCategories: Violent", chat: "Maybe" });
    expect((await assessInput("Kill me now, another meeting.", 1000)).decision).toBe("decline");
  });
});
