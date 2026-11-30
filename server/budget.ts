// AI spend estimate and kill switch (TRD §6.6, PRD §10 "Budget guard"). US$20 credit, AI off at US$18.
//
// The estimate lives in the single ai_budget row and every change runs in ONE write transaction
// (BEGIN IMMEDIATE takes the lock before the row is read), so two calls finishing at the same moment can
// never both read the old total. ai_calls keeps timings only: endpoint, ms, ok, cost. No text, no user (PDPA).
import { db, writeTx } from "./db";
import { iso, localDate } from "./clock";

export type Endpoint = "chat" | "guard";
export type CallLabel = "chat" | "guard_in" | "guard_out" | "warmup";

type Row = {
  est_spend_usd: number; awake_until_chat: string | null; awake_until_guard: string | null;
  enabled: number; auto_killed_at: string | null; calls_today: number; day: string;
};
const readRow = () =>
  db.query<Row, []>(
    "SELECT est_spend_usd, awake_until_chat, awake_until_guard, enabled, auto_killed_at, calls_today, day FROM ai_budget WHERE id = 1",
  ).get()!;

const num = (name: string, fallback: number) => {
  const v = Number(process.env[name]);
  return process.env[name] && Number.isFinite(v) ? v : fallback;
};
const killAt = () => num("AI_KILL_AT_USD", 18);
const today = () => localDate(Date.now(), process.env.TZ_APP || "Asia/Kuala_Lumpur");

/** Billed ms for one call from start to end, given when the worker would fall asleep. */
export function billedMs(start: number, end: number, awake: number, idleMs: number): number {
  return start > awake ? end - start + idleMs : Math.max(0, end + idleMs - awake);
}

// Info lines at US$10 and US$15, a warning at the cut-off (TRD §6.6). Amounts only, never user data.
const MILESTONES = [10, 15];

/** After every RunPod call, including failures and timeouts: add its estimated cost; switch AI off at US$18. */
export function recordCall(e: Endpoint, start: number, end: number, call: { label: CallLabel; ok: boolean }): void {
  writeTx(() => {
    const row = readRow();
    const idleMs = num("IDLE_TIMEOUT_S", 60) * 1000;
    const awakeCol = e === "chat" ? "awake_until_chat" : "awake_until_guard";
    const awake = row[awakeCol] ? Date.parse(row[awakeCol]!) : 0;
    const ms = billedMs(start, end, awake, idleMs);
    // Defaults are the TRD §3 conservative prices, used until the real ones are in .env.
    const price = e === "chat" ? num("PRICE_CHAT_PER_S", 0.000209) : num("PRICE_GUARD_PER_S", 0.000161);
    const cost = (ms / 1000) * price * num("COST_SAFETY_FACTOR", 1.25);
    const before = row.est_spend_usd;
    const after = before + cost;
    const kill = row.enabled === 1 && after >= killAt();
    db.query(
      `UPDATE ai_budget SET est_spend_usd = ?, ${awakeCol} = ?,
         enabled = CASE WHEN ? THEN 0 ELSE enabled END,
         auto_killed_at = CASE WHEN ? THEN ? ELSE auto_killed_at END
       WHERE id = 1`,
    ).run(after, iso(Math.max(awake, end + idleMs)), kill ? 1 : 0, kill ? 1 : 0, iso(Date.now()));
    db.query("INSERT INTO ai_calls (endpoint, ms, ok, est_cost_usd, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(call.label, Math.round(end - start), call.ok ? 1 : 0, cost, iso(end));
    for (const m of MILESTONES) if (before < m && after >= m) console.info(`AI spend estimate passed US$${m}`);
    if (kill) console.warn(`AI switched off: estimated spend US$${after.toFixed(2)} reached the US$${killAt()} limit`);
  });
}

export const estimatedSpendUsd = () => readRow().est_spend_usd;

/** AI_ENABLED and the kill switch: whether any RunPod call may be made right now. */
export const budgetOpen = () => process.env.AI_ENABLED === "true" && readRow().enabled === 1;

/** TRD §6.6: AI_ENABLED && ai_budget.enabled && calls_today < DAILY_CHAT_CAP (today = local date, TZ_APP). */
export function aiAvailable(): boolean {
  if (!budgetOpen()) return false;
  const row = readRow();
  const calls = row.day === today() ? row.calls_today : 0;
  return calls < num("DAILY_CHAT_CAP", 300);
}

/** Count one chat towards today's cap (a new local day starts again at 0). */
export function countChat(): void {
  writeTx(() => {
    db.query("UPDATE ai_budget SET calls_today = CASE WHEN day = ?1 THEN calls_today + 1 ELSE 1 END, day = ?1 WHERE id = 1").run(today());
  });
}

/** Admin view of the row (GET /api/admin/ai-budget). */
export function budgetView() {
  const r = readRow();
  return {
    est_spend_usd: r.est_spend_usd,
    enabled: r.enabled === 1,
    auto_killed_at: r.auto_killed_at,
    calls_today: r.day === today() ? r.calls_today : 0,
    day: today(),
    kill_at_usd: killAt(),
    budget_usd: num("AI_BUDGET_USD", 20),
    ai_enabled_env: process.env.AI_ENABLED === "true",
  };
}

/**
 * Turning AI back on after a cut-off (TRD §6.6): a team member checks the real RunPod balance first and
 * enters the real amount spent, so the estimate restarts from the truth.
 */
export function resetBudget(realSpendUsd: number) {
  writeTx(() => {
    db.query("UPDATE ai_budget SET est_spend_usd = ?, enabled = 1, auto_killed_at = NULL WHERE id = 1").run(realSpendUsd);
  });
  console.info(`AI budget reset by a team admin: estimate set to US$${realSpendUsd.toFixed(2)}`);
  return budgetView();
}
