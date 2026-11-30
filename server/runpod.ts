// Server-only RunPod Serverless client (vLLM, OpenAI-compatible; TRD §6.1). Never import from public/.
import { aiAvailable, recordCall, type Endpoint } from "./budget";

export type Message = { role: "system" | "user" | "assistant"; content: string };
export type CallOptions = { timeoutMs: number; maxTokens: number; temperature: number; signal?: AbortSignal };

const ENDPOINT_ENV = { chat: "RUNPOD_CHAT_ENDPOINT_ID", guard: "RUNPOD_GUARD_ENDPOINT_ID" } as const;
const MODEL_ENV = { chat: "CHAT_MODEL", guard: "GUARD_MODEL" } as const;

export async function callModel(e: Endpoint, messages: Message[], opts: CallOptions): Promise<{ text: string; ms: number }> {
  if (!aiAvailable()) throw new Error("AI is off");
  const key = process.env.RUNPOD_API_KEY;
  const id = process.env[ENDPOINT_ENV[e]];
  const model = process.env[MODEL_ENV[e]];
  if (!key || !id || !model) throw new Error(`RunPod ${e} endpoint is not configured`);

  const timeout = AbortSignal.timeout(opts.timeoutMs);
  const signal = opts.signal ? AbortSignal.any([opts.signal, timeout]) : timeout;
  const start = Date.now();
  try {
    const res = await fetch(`https://api.runpod.ai/v2/${id}/openai/v1/chat/completions`, {
      method: "POST",
      signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: opts.maxTokens,
        temperature: opts.temperature,
        stream: false,
        ...(e === "chat" && { chat_template_kwargs: { enable_thinking: false } }),
      }),
    });
    if (!res.ok) throw new Error(`RunPod ${e} returned HTTP ${res.status}`);
    const body = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
    const text = body.choices?.[0]?.message?.content;
    if (typeof text !== "string") throw new Error(`RunPod ${e} returned no text`);
    // Non-thinking mode is requested; strip any <think> block anyway (closed or cut off).
    return { text: text.replace(/<think>[\s\S]*?(<\/think>|$)/g, "").trim(), ms: Date.now() - start };
  } finally {
    recordCall(e, start, Date.now()); // every call counts, including failures and timeouts
  }
}
