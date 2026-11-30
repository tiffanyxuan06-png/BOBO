// AI spend estimate from GPU time per call (TRD §6.6).
// shortcut: kept in memory, so it resets on restart; prompt 3-A moves it into the ai_budget row.
export type Endpoint = "chat" | "guard";

const awakeUntil: Record<Endpoint, number> = { chat: 0, guard: 0 };
let estSpendUsd = 0;

const num = (name: string, fallback: number) => Number(process.env[name] || fallback);

/** Billed ms for one call from start to end, given when the worker would fall asleep. */
export function billedMs(start: number, end: number, awake: number, idleMs: number): number {
  return start > awake ? end - start + idleMs : Math.max(0, end + idleMs - awake);
}

export function recordCall(e: Endpoint, start: number, end: number): void {
  const idleMs = num("IDLE_TIMEOUT_S", 60) * 1000;
  const ms = billedMs(start, end, awakeUntil[e], idleMs);
  awakeUntil[e] = Math.max(awakeUntil[e], end + idleMs);
  // Defaults are the TRD §3 conservative prices, used until the real ones are in .env.
  const price = e === "chat" ? num("PRICE_CHAT_PER_S", 0.000209) : num("PRICE_GUARD_PER_S", 0.000161);
  estSpendUsd += (ms / 1000) * price * num("COST_SAFETY_FACTOR", 1.25);
}

export const estimatedSpendUsd = () => estSpendUsd;

export const aiAvailable = () => process.env.AI_ENABLED === "true" && estSpendUsd < num("AI_KILL_AT_USD", 18);
