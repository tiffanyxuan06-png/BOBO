// Server-only RunPod Serverless client (vLLM, OpenAI-compatible; TRD §6.1). Never import from public/.
import { budgetOpen, recordCall, type CallLabel, type Endpoint } from "./budget";

export type Message = { role: "system" | "user" | "assistant"; content: string };
// label: the ai_calls row this call is counted under (TRD §6.6); defaults to the endpoint's main use.
export type CallOptions = { timeoutMs: number; maxTokens: number; temperature: number; signal?: AbortSignal; label?: CallLabel };

const ENDPOINT_ENV = { chat: "RUNPOD_CHAT_ENDPOINT_ID", guard: "RUNPOD_GUARD_ENDPOINT_ID" } as const;
const MODEL_ENV = { chat: "CHAT_MODEL", guard: "GUARD_MODEL" } as const;

export async function callModel(e: Endpoint, messages: Message[], opts: CallOptions): Promise<{ text: string; ms: number }> {
  // The kill switch, not the daily cap: a chat already counted toward the cap finishes its own calls.
  if (!budgetOpen()) throw new Error("AI is off");
  const key = process.env.RUNPOD_API_KEY;
  const id = process.env[ENDPOINT_ENV[e]];
  const model = process.env[MODEL_ENV[e]];
  if (!key || !id || !model) throw new Error(`RunPod ${e} endpoint is not configured`);

  const timeout = AbortSignal.timeout(opts.timeoutMs);
  const signal = opts.signal ? AbortSignal.any([opts.signal, timeout]) : timeout;
  const start = Date.now();
  let ok = false;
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
    ok = true;
    // Non-thinking mode is requested; strip any <think> block anyway (closed or cut off).
    return { text: text.replace(/<think>[\s\S]*?(<\/think>|$)/g, "").trim(), ms: Date.now() - start };
  } finally {
    // Every call counts, including failures and timeouts.
    recordCall(e, start, Date.now(), { label: opts.label ?? (e === "chat" ? "chat" : "guard_in"), ok });
  }
}
