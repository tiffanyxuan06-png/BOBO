# Prompt 1-B · Sign-up, sign-in, sign-out, Demo Login (server)

**Role:** BE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `security-review`, `backend-patterns`, `bun-runtime`, `tdd-workflow`, agent `security-reviewer`

**Read first**

- `server/api.ts`, `server/auth.ts` (Santai already built `POST /api/signup`, `/api/signin`, `/api/signout`, `GET /api/me`)
- `docs/BOBO Backend Schema v1.1.md` §1, §4, transaction rule 6
- `docs/BOBO TRD v1.md` §9, §10 (auth routes, error format), §12
- `docs/BOBO App Flow v1.md` Journey 1, Journey 2, §4 Access and accounts

**Build** (extend Santai's code; keep its route names, error format `{ error, field }`, argon2id hashing, hashed session tokens and cookie settings)

1. **Sign-up creates the profile:** in `signUp`, insert the `users` row **and** the `profiles` row (`id` = new user id, defaults) in **one transaction** (transaction rule 6). No pet (B5).
2. **Lowercase usernames:** save `username.toLowerCase()` and allow only `[a-z0-9_]{3,20}` after lowercasing, so the PRD rule holds; update the error text to "Username must be 3–20 lowercase letters, numbers or underscores." Sign-in also lowercases the username it looks up.
3. **Sign-in rate limit:** 5 failed tries in 10 min per username (`profiles.failed_signins`, `profiles.locked_until`) or per IP (a `Map` in server memory) → 429 "Too many tries. Please wait 10 minutes." A success resets the username counter. Keep the dummy-hash check for unknown usernames.
4. **`GET /api/me`** returns the user plus `{ has_pet, is_demo }` (from `profiles` and `pets`), so the app can route to S2 or Home.
5. **`POST /api/demo-login { slot }`** for `aina` / `jason` only (no password): find the profile with that `demo_slot` and `is_demo = 1`, create a normal session. Stage accounts (`stage_aina` / `stage_jason`) sign in with passwords from `seed/demo.local.json` (git-ignored).
6. **Guards:** one helper `requireUser(req)` → 401 when signed out; `requireDemo` (checks `profiles.is_demo = 1`) for every `/api/demo/*` route; `requireTeamAdmin` (checks `team_admins`) for every `/api/admin/*` route. The user id always comes from the session, never from the body (Backend Schema §4 rule 2).
7. **Seed** `seed/demo.ts`: the four demo users (`@demo.invalid` emails, both consent times, `profiles.is_demo = 1`, `demo_slot`), passwords read from `seed/demo.local.json`; safe to run twice. Add `seed/demo.local.json` to `.gitignore` and commit `seed/demo.example.json` (no real passwords).

**Rules you must not break**

- No Google login, no password reset (B1, B2).
- Never return or log a password or hash.
- Every state-changing route still requires `Content-Type: application/json` (this protects the `SameSite=None` cookie).
- After sign-in the app always goes to Home (decision 6).
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (`bun test`, against a temp `DATABASE_URL`; show the output)**

- [ ] Sign-up creates both a `users` and a `profiles` row; if the profile insert fails, no user row is left.
- [ ] `Mei_19` is saved as `mei_19`; signing up `MEI_19` afterwards → 409.
- [ ] Missing 18+ or consent → 400.
- [ ] Wrong password → "Incorrect username or password"; 6th wrong try in 10 min → 429.
- [ ] Sign-out clears the session; `GET /api/me` then returns `user: null` and a protected route returns 401.
- [ ] Demo login sets a session for an `is_demo` profile; a real account on `/api/demo/fast-forward` → 403.
- [ ] A POST without `Content-Type: application/json` → 400.
- [ ] No response body or log line contains a password or hash.

**When you finish**

- Run every test listed above and show the real output.
- Ask the `security-reviewer` agent to review the auth changes; fix real findings, list the rest.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
