// Demo accounts (F15, D17; TRD §9.3): Aina and Jason for judges (Demo Login, no password typed),
// plus private stage copies for the live presentation. Run: `bun seed/demo.ts`.
// Passwords come from seed/demo.local.json (git-ignored); seed/demo.example.json shows the shape.
// Safe to run twice: existing demo accounts are updated, never duplicated.
// After the accounts exist, each gets the demo week from seed/demo.json (server/demo.ts resetDemo, prompt 2-D).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { db, writeTx } from "../server/db";
import { resetDemo } from "../server/demo";

export const DEMO_SLOTS = ["aina", "jason", "stage_aina", "stage_jason"] as const;
export type DemoPasswords = Record<(typeof DEMO_SLOTS)[number], string>;

const demoEmail = (slot: string) => `${slot}@demo.invalid`;

export function seedDemo(passwords: Record<string, unknown>, slots: readonly string[] = DEMO_SLOTS): void {
  // Hash outside the transaction (slow), then write everything in one transaction.
  const hashes = slots.map((slot) => {
    const pw = passwords[slot];
    if (typeof pw !== "string" || pw.length < 8 || pw.length > 128 || pw.toLowerCase().includes("change-me")) {
      throw new Error(`seed/demo.local.json: set a real password (8–128 characters) for "${slot}"`);
    }
    return Bun.password.hashSync(pw);
  });

  writeTx(() => {
    const now = new Date().toISOString();
    slots.forEach((slot, i) => {
      const existing = db
        .query<{ id: number; email: string; is_demo: number | null }, [string]>(
          "SELECT u.id, u.email, p.is_demo FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.username = ?",
        )
        .get(slot);
      // Never take over a real person's account that happens to use a demo username: an existing
      // account must be one this seed made before (demo email and already flagged is_demo).
      if (existing && (existing.email.toLowerCase() !== demoEmail(slot) || existing.is_demo !== 1)) {
        throw new Error(`Username "${slot}" belongs to a real account; demo seed stopped, nothing changed`);
      }
      if (existing) {
        db.query("UPDATE users SET password_hash = ? WHERE id = ?").run(hashes[i], existing.id);
        db.query("DELETE FROM sessions WHERE user_id = ?").run(existing.id); // new password: old sessions end
      }
      const id = existing
        ? existing.id
        : (db
            .query<{ id: number }, [string, string, string, string, string, string]>(
              `INSERT INTO users (username, email, password_hash, age_confirmed_at, pdpa_consent_at, created_at)
               VALUES (?, ?, ?, ?, ?, ?) RETURNING id`,
            )
            .get(slot, demoEmail(slot), hashes[i], now, now, now) as { id: number }).id;
      db.query(
        `INSERT INTO profiles (id, is_demo, demo_slot) VALUES (?, 1, ?)
         ON CONFLICT (id) DO UPDATE SET is_demo = 1, demo_slot = excluded.demo_slot`,
      ).run(id, slot);
    });
  });
  // The demo week, one account at a time (each reset is its own transaction; partners pair up as they load).
  for (const slot of slots) {
    const { id } = db.query<{ id: number }, [string]>("SELECT id FROM profiles WHERE demo_slot = ?").get(slot)!;
    resetDemo(id);
  }
}

/**
 * Boot-time safety net (7 Dec 2026): any demo slot with no account (a fresh live deploy, where nobody ran
 * this script), make them with random passwords nobody knows, so Demo Login (which needs no password) works at once.
 * It never touches a slot that exists, so it can't change passwords set by `bun seed/demo.ts`; running the
 * script later sets the real (stage) passwords on these same accounts. Returns true when it created them.
 */
export function ensureDemoAccounts(): boolean {
  // Only the missing slots (QA 7 Dec): with some demo accounts present but Aina or Jason gone, Demo Login said "not ready".
  const missing = DEMO_SLOTS.filter((slot) => !db.query("SELECT 1 FROM profiles WHERE demo_slot = ? AND is_demo = 1").get(slot));
  if (!missing.length) return false;
  const random = () => `${crypto.randomUUID()}-${crypto.randomUUID()}`; // never shown or stored in plain text
  seedDemo(Object.fromEntries(missing.map((slot) => [slot, random()])), missing);
  return true;
}

if (import.meta.main) {
  const file = join(import.meta.dir, "demo.local.json");
  let passwords: Record<string, unknown>;
  try {
    passwords = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    console.error("Missing or invalid seed/demo.local.json: copy seed/demo.example.json and fill in the passwords.");
    process.exit(1);
  }
  seedDemo(passwords);
  console.log(`Seeded ${DEMO_SLOTS.length} demo accounts with the demo week: ${DEMO_SLOTS.join(", ")}.`);
}
