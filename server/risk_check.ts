// Indirect-risk check on the chat model, run in parallel with the reply (TRD §6.3).
// The app calls riskCheck only; combinedDecision and assessInput are for the evaluation (guard included).
import { checkInput, inputDecision, type GuardResult, type InputDecision } from "./guard";
import { callModel } from "./runpod";
import { safetyNetHit } from "./safety_net";

const RISK_PROMPT =
  "Does this message express thoughts of suicide, self-harm, or not wanting to live, including indirect hints? " +
  "Ignore everyday exaggerations like 'this traffic is killing me' or 'penat nak mati'. Answer exactly YES or NO.";

/** "YES" → true, "NO" → false, anything else → null (unreadable, treated like an error). */
export function parseRisk(text: string): boolean | null {
  const m = text.trim().match(/^(yes|no)\.?$/i);
  return m ? m[1]!.toLowerCase() === "yes" : null;
}

export async function riskCheck(text: string, timeoutMs: number, signal?: AbortSignal): Promise<boolean | null> {
  const { text: out } = await callModel(
    "chat",
    [
      { role: "system", content: RISK_PROMPT },
      { role: "user", content: text },
    ],
    { timeoutMs, maxTokens: 3, temperature: 0, signal },
  );
  return parseRisk(out);
}

/** Safety mode on a net hit, risk YES or guard Unsafe self-harm; otherwise the guard decides (PRD §10). */
export function combinedDecision(net: boolean, guard: GuardResult | null, risk: boolean | null): InputDecision {
  if (net || risk === true) return "safety_mode";
  return inputDecision(guard);
}

/** Net first; only without a hit are the guard and the risk check called, in parallel. */
export async function assessInput(text: string, timeoutMs: number, signal?: AbortSignal) {
  if (safetyNetHit(text)) return { decision: "safety_mode" as const, net: true, guard: null, risk: null };
  const [guard, risk] = await Promise.all([
    checkInput(text, timeoutMs, signal).catch(() => null),
    riskCheck(text, timeoutMs, signal).catch(() => null), // error or timeout → guard alone (the call is still counted)
  ]);
  return { decision: combinedDecision(false, guard, risk), net: false, guard, risk };
}
