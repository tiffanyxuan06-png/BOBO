// Safety mode from Need help, and the delete controls (prompt 5-A; PRD F12, §12; App Flow Journey 10–11,
// decisions 2 and 4; Backend Schema §1 "Delete everything", §4, B8).
import { db, writeTx } from "./db";
import { iso, now } from "./clock";

const SHIELD_MS = 72 * 3600_000;

/**
 * Need help → S10 (App Flow Journey 11 step 5): safety mode on and HP frozen by the 72 h shield.
 * No AI call. The screen itself never waits for this (crisis numbers are bundled in the app).
 */
export function startSafety(profileId: number): boolean {
  return writeTx(() => {
    const p = db.query<{ is_demo: number; clock_offset_ms: number }, [number]>("SELECT is_demo, clock_offset_ms FROM profiles WHERE id = ?").get(profileId);
    if (!p) return false;
    const until = iso(now(p).getTime() + SHIELD_MS);
    // Never shorten a longer shield that is already running.
    db.query(
      `UPDATE profiles SET safety_mode = 1,
         shield_until = CASE WHEN shield_until IS NOT NULL AND shield_until > ?1 THEN shield_until ELSE ?1 END
       WHERE id = ?2`,
    ).run(until, profileId);
    return true;
  });
}

export type DeleteScope = "chats" | "memories" | "all";
export const DELETE_SCOPES: DeleteScope[] = ["chats", "memories", "all"];

/**
 * DELETE /api/data?scope= (TRD §10). The profile id always comes from the session.
 *   chats    → the user's chat history (memories stay; their source link is cleared by the FK)
 *   memories → all saved memories (hard delete, so they are never used again)
 *   all      → DELETE FROM users WHERE id = me: profile, sessions and every owned row cascade, including
 *              both sides of friendships, nudges and flowers sent or received (Backend Schema B8).
 * Demo accounts can't delete everything (they reset every night).
 */
export function deleteData(profileId: number, scope: DeleteScope): { ok: true } | { ok: false; reason: "demo" | "no_profile" } {
  return writeTx(() => {
    const p = db.query<{ is_demo: number }, [number]>("SELECT is_demo FROM profiles WHERE id = ?").get(profileId);
    if (!p) return { ok: false as const, reason: "no_profile" as const };
    if (scope === "chats") {
      db.query("DELETE FROM messages WHERE profile_id = ?").run(profileId);
      db.query("DELETE FROM friend_messages WHERE from_id = ?").run(profileId); // friend chat: the ones you sent (4 Dec)
    }
    else if (scope === "memories") db.query("DELETE FROM memories WHERE profile_id = ?").run(profileId);
    else {
      if (p.is_demo === 1) return { ok: false as const, reason: "demo" as const };
      db.query("DELETE FROM users WHERE id = ?").run(profileId);
    }
    return { ok: true as const };
  });
}
