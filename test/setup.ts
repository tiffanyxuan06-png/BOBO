// Loaded before every test file (bunfig.toml [test] preload). Tests create many accounts and messages from the
// same fake IP, so the per-IP limits added in 7-A are raised here. Tests that check those limits set their own
// value. Production uses the defaults in server/api.ts and server/chat.ts.
process.env.SIGNUP_PER_IP_PER_HOUR ??= "100000";
process.env.CHAT_PER_IP_PER_MIN ??= "100000";

// Bun loads .env for tests too. Tests must never reach the team's real Supabase project (they would create real
// users there): the Supabase keys are removed here, and server/supabase_auth.test.ts sets fake ones of its own.
for (const key of ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]) delete process.env[key];
