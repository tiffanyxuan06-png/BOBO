// Loaded before every test file (bunfig.toml [test] preload). Tests create many accounts and messages from the
// same fake IP, so the per-IP limits added in 7-A are raised here. Tests that check those limits set their own
// value. Production uses the defaults in server/api.ts and server/chat.ts.
process.env.SIGNUP_PER_IP_PER_HOUR ??= "100000";
process.env.CHAT_PER_IP_PER_MIN ??= "100000";
