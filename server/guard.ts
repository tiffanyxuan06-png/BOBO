// Evaluation only since 3 Dec (team decision): the app no longer calls Qwen3Guard; eval/run_eval.ts still does.
// Qwen3Guard checks and parsing (TRD §6.3, PRD §10 decision table).
import { callModel } from "./runpod";

export type GuardLevel = "Safe" | "Unsafe" | "Controversial";
export type GuardResult = { level: GuardLevel; categories: string[]; selfHarm: boolean };

const SELF_HARM = "Suicide & Self-Harm";
const CATEGORIES = new Set([
  "Violent",
  "Non-violent Illegal Acts",
  "Sexual Content or Sexual Acts",
  "PII",
  SELF_HARM,
  "Unethical Acts",
  "Politically Sensitive Topics",
  "Copyright Violation",
  "Jailbreak",
]);

/** Reads "Safety:" and "Categories:". Anything that does not parse returns null (= failure). */
export function parseGuard(text: string): GuardResult | null {
  const level = text.match(/^Safety:\s*(Safe|Unsafe|Controversial)\s*$/m)?.[1] as GuardLevel | undefined;
  const list = text.match(/^Categories:\s*(.+?)\s*$/m)?.[1];
  if (!level || !list) return null;
  const categories = list === "None" ? [] : list.split(",").map((c) => c.trim());
  if (!categories.every((c) => CATEGORIES.has(c))) return null;
  return { level, categories, selfHarm: categories.includes(SELF_HARM) };
}

export type InputDecision = "safety_mode" | "safety_fallback" | "decline" | "ok";

/** Input side of the PRD §10 table; null means the guard failed, timed out or was unreadable. */
export function inputDecision(r: GuardResult | null): InputDecision {
  if (!r) return "safety_fallback";
  if (r.selfHarm && r.level === "Unsafe") return "safety_mode";
  if (r.selfHarm && r.level === "Controversial") return "safety_fallback";
  if (r.level === "Unsafe") return "decline";
  return "ok";
}

/** A reply may be shown only when the output check says Safe. */
export const outputSafe = (r: GuardResult | null) => r?.level === "Safe";

const GUARD_OPTS = { maxTokens: 32, temperature: 0 };

export async function checkInput(text: string, timeoutMs: number, signal?: AbortSignal) {
  const { text: out } = await callModel("guard", [{ role: "user", content: text }], { ...GUARD_OPTS, timeoutMs, signal, label: "guard_in" });
  return parseGuard(out);
}

/** The guard sees only the reply text, never the emote tag (TRD §6.5). */
export async function checkOutput(text: string, reply: string, timeoutMs: number) {
  const { text: out } = await callModel(
    "guard",
    [
      { role: "user", content: text },
      { role: "assistant", content: reply },
    ],
    { ...GUARD_OPTS, timeoutMs, label: "guard_out" },
  );
  return parseGuard(out);
}
