<div align="center">

<img src="assets/emotes/14_bobo_waving.png" width="120" alt="BOBO, a pixel-art hamster, waving">

# BOBO

### *Your life grows a little life.*

A pixel hamster that lives on how you care for yourself, with Apple Watch data, friends who send hugs, and a week you'll want to share.

[![Live demo](https://img.shields.io/badge/Live_demo-open_BOBO-f4a259?style=for-the-badge)](https://rug-lisp-overhead-rumbling.artifacts.sant.ai)
[![Built on Santai](https://img.shields.io/badge/Built_on-Santai-7c5cff?style=for-the-badge)](https://sant.ai)

![Bun](https://img.shields.io/badge/Bun-TypeScript-000?logo=bun)
![SQLite](https://img.shields.io/badge/SQLite-bun%3Asqlite-003b57?logo=sqlite)
![No build](https://img.shields.io/badge/front_end-plain_JS,_no_build-yellow)
![Tests](https://img.shields.io/badge/tests-927_passing-brightgreen)
![License](https://img.shields.io/badge/code-Apache_2.0-blue)

<img src="assets/emotes/02_bobo_sparkling_happy.png" width="56" alt="happy"> <img src="assets/emotes/11_bobo_eating.png" width="56" alt="eating"> <img src="assets/emotes/06_bobo_sleepy.png" width="56" alt="sleepy"> <img src="assets/emotes/28_bobo_anxious.png" width="56" alt="anxious"> <img src="assets/emotes/15_bobo_loving.png" width="56" alt="loving"> <img src="assets/emotes/31_bobo_celebrating.png" width="56" alt="celebrating">

</div>

---

BOBO is a mobile-first web app for adults (18+). Your hamster eats when you eat, sleeps when you sleep and feels stressed when your watch says you are. Care for yourself and BOBO grows and changes colour. Forget for days and BOBO faints. BOBO is a gentle self-care companion. It is **not** a doctor, therapist, medical device or emergency service.

Built for **Santai Hackathon #1** (30 Nov – 8 Dec 2026).

## ✨ Try it in one minute

1. Open the **[live demo](https://rug-lisp-overhead-rumbling.artifacts.sant.ai)** and tap **Try the demo first**. Pick **Aina** or **Jason**.
2. On a computer, the watch sits beside the phone. On a second device, open `/watch` and sign in to the same account. The two stay in step within about 2 seconds.
3. Open **You › Demo Controls** and move BOBO's clock: **+1 hour, +6 hours, +1 day, +3 days, Skip to morning** or **Reset demo**. Watch HP, mood and the Body charts change.
4. Send a hug from **Friends**. The other account sees the hug moment on both the phone and the watch.
5. Open **You › Handbook** to read how HP, colours and quiet hours work.

## 🐹 What you can do

### BOBO feels your day

| | |
| --- | --- |
| **Virtual pet** | A stork delivers BOBO in a box. You name it, and it lives in a pixel room, showing more than 30 hand-drawn moods. |
| **Watch data** | A web page can't read Apple Health, so an iPhone Shortcut sends your Apple Watch's HRV, steps, sleep and active energy to BOBO ([how to set it up](docs/apple-watch-shortcut.md); not yet tested on a real iPhone). HRV becomes a stress score, and BOBO's look follows it. The demo accounts use a simulated watch. |
| **Watch screen** | A simulated watch in the browser (`/watch`, or beside the phone on a computer), 4 pages: Home, Health, Check-in and Reminders. Reminders pop up over any page with a short buzz. |
| **Body tab** | Stress timeline, HRV, sleep, and Week / Month views with a calendar. Tap a day to see its reminders, check-ins and memories. Weekly and monthly reports are rules only, with no AI. |
| **Quick logs and check-ins** | Meals, water, rest and more, a mood check-in, and your own one-time reminders. |
| **AI companion** | BOBO replies with a real AI model, using a small knowledge base and memories you agreed to save. Every reply passes safety checks before it is shown. |
| **Memories** | A mood journal, timeline and search. BOBO always asks before saving anything. |

### HP, growth and goodbye

| Over a 24-hour window | HP |
| --- | --- |
| No meal logged | −20 |
| No sleep logged (watch sleep counts) | −20 |
| Nothing logged at all | −10 |
| Most HP lost in a day | −40 |

- **Quiet hours** (23:00–08:00 by default): BOBO never loses HP during them. A missed day comes off when they end.
- **Growth:** care earns points. Points unlock 7 colours beyond ginger, from red to violet (at 30, 80, 150, 250, 400, 600 and 850 points).
- **At 0 HP BOBO faints.** You have 24 hours to revive it, and 3 revives in all. After that BOBO dies and rests in a **Memorial garden**, where friends can plant flowers.

### Your week, worth sharing

- **Your week with BOBO:** a 4-slide recap made from your own data. Save any slide as a picture.
- **Life Replay:** a weekly card with toggles to hide private stats, ready to share or download.

### Care for each other

- Add friends by exact username or a typed **friend code** (for example `BOBO-7K2Q`), up to 8 friends.
- Send **hugs** (shown on the phone and the watch), hard-day nudges and messages, and visit friends' gardens.
- **Mute** nudges or **hide** your vibe from a friend. Friends only ever see a limited card: never HP, stress, chats or memories.

### Trust built in

AI notice, safety mode with a Malaysian crisis card ("Need help"), rest mode, quiet hours, memory mode, data export and delete, PDPA consent and an 18+ check. Demo accounts are labelled and kept apart from real ones.

## 🧰 Tech stack

| Part | What |
| --- | --- |
| Server | [Bun](https://bun.com) + TypeScript (`index.ts`, `server/`) |
| Front end | Plain HTML, CSS and JavaScript in `public/`, with its own router. No framework, no build step |
| Database | SQLite via `bun:sqlite` (`server/schema.sql` + `server/migrate.ts`) |
| Sign-in | Username + password or Google, both through Supabase Auth on the server (data stays in SQLite); hashed session tokens in an HttpOnly `bobo_session` cookie. Older accounts keep Bun's argon2id check |
| Watch | Simulated watch page (`/watch`) + Apple Watch Shortcut → `POST /api/watch/sync` (Bearer token) |
| AI | Qwen3-8B on RunPod Serverless, with a keyword safety net, a risk check and a local check on every reply |
| Hosting | [Santai](https://sant.ai) codebase, linked to this repo |
| Tests | `bun test` (built in) |

No npm dependencies.

## 🚀 Run it locally

You need [Bun](https://bun.com).

```sh
cp .env.example .env   # leave the RunPod values empty to run with AI off
bun run dev            # http://localhost:3000, restarts on changes
```

Without a RunPod key the app still works: chat shows labelled backup replies.

<details>
<summary><b>Environment variables</b></summary>

| Variable | Purpose |
| --- | --- |
| `RUNPOD_API_KEY`, `RUNPOD_CHAT_ENDPOINT_ID`, `CHAT_MODEL` | AI chat endpoint |
| `AI_ENABLED`, `AI_BUDGET_USD`, `AI_KILL_AT_USD` | AI on/off and spend cap; AI turns itself off at the kill limit |
| `DAILY_CHAT_CAP`, `USER_CHAT_PER_MIN` | Chat limits |
| `APP_PUBLIC_URL` | Public link shown on share cards |
| `TZ_APP` | App time zone (default `Asia/Kuala_Lumpur`) |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Supabase Auth for sign-up, sign-in and Google (server only). `SUPABASE_URL` is the Project URL only, `https://<project>.supabase.co`, with nothing after it (no `/auth/v1` or `/rest/v1`). Without these two, Google sign-in always fails. Turn **off** "Confirm email" in Supabase (Authentication → Providers → Email). Without them, new accounts use the local argon2id sign-in |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional: lets "Delete everything" also remove the Supabase user. Server only; never share it |
| `SUPABASE_TIMEOUT_MS` | Optional: how long to wait for Supabase (default 8000) |
| `FORGOT_PER_IP_PER_HOUR` | Optional: reset emails allowed per IP per hour (default 5) |
| `PORT`, `DATABASE_URL` | Port (default 3000) and database path (default `data/bobo.db`) |

Supabase setup for password reset and Google: add your site's address to **Authentication → URL Configuration → Redirect URLs** (for example `http://localhost:3000/**`, and `https://rug-lisp-overhead-rumbling.artifacts.sant.ai/api/auth/callback` for the live site), and turn on the Google provider with a Google OAuth client. See TRD §9.1.

**Deployed on Santai:** `.env` is not uploaded. Add the same variables under the BOBO codebase's **Secrets** on Santai Hub (not the project's settings), then redeploy: secrets reach the live site only on the next deploy.

The full list is in `.env.example`. Never commit `.env`.

</details>

<details>
<summary><b>Demo accounts</b></summary>

```sh
cp seed/demo.example.json seed/demo.local.json   # set a password for each slot
bun seed/demo.ts
```

This creates Aina and Jason at Level 7, with a week of watch data and 90 days of history (watch, logs and moods), with a different night's sleep every day. It is safe to run twice. `seed/demo.local.json` is git-ignored.

</details>

## 🧪 Tests

```sh
bun test --timeout 60000                                    # 927 tests across 50 files
bun scripts/check_hardcode.ts                               # no hard-coded colours or text in the front end
node db/schema_test.mjs "docs/BOBO Backend Schema v1.1.md"  # schema check (Node 22.5+)
```

Tests use a fake clock and a temporary database. `--timeout 60000` is needed for `server/demo.test.ts`, which builds the 90-day history.

## 🗂️ Project structure

```
index.ts         Bun server: /api routes, static files, app shell
server/          API and engines: hp.ts (HP, faint, death), care.ts (logs, growth),
                 watch_sync.ts, body.ts, report.ts, friends.ts, chat.ts, clock.ts (one now(user)), demo.ts
public/          The app: js/routes.js (every screen), js/views/ (one file per screen),
                 js/copy.js (every word on screen), css/, img/, audio/
assets/emotes/   BOBO's pixel moods
knowledge/       What BOBO's replies draw on (tips, limits, Malaysian crisis lines)
seed/            Demo accounts and demo week
docs/            PRD, TRD, App Flow, Backend Schema, Apple Watch setup
```

## 🤝 Ground rules

- Crisis messages always open safety mode with the help card. Every AI reply passes a local check, or a fixed reply is shown.
- AI spend is capped, and the kill switch turns AI off before the budget runs out.
- You only see and change your own data. The browser never touches the database.
- HP changes and rewards run in single transactions, so nothing is ever counted twice.
- BOBO feels *with* you, never *at* you: no guilt, no shaming, and low HP looks tired, not sad.

## 📚 Documentation

| Need | Read |
| --- | --- |
| What and why | [PRD v3.3](docs/BOBO%20PRD%20v3.3.md) |
| How it works | [TRD v1](docs/BOBO%20TRD%20v1.md) |
| Every screen | [App Flow v1](docs/BOBO%20App%20Flow%20v1.md) |
| Tables and access rules | [Backend Schema v1.1](docs/BOBO%20Backend%20Schema%20v1.1.md) |
| Connect a real Apple Watch | [Apple Watch Shortcut](docs/apple-watch-shortcut.md) |
| Product summary | [PRODUCT.md](docs/PRODUCT.md) |

## 🎵 Credits

Music and sounds from [OpenGameArt](https://opengameart.org) and [Kenney](https://kenney.nl):

- "Cozy Puzzle In-Game 1" mix by glitchart, with music by MintoDog, FrancisLeeMusic, Trevor Lentz and migfus20 (CC BY-SA 4.0), used as the background music
- "Vampire's Piano" by TAD (CC0), in the memorial garden
- "Large wings flap" by AntumDeluge (CC0), for the stork
- Kenney Interface Sounds (CC0), for UI sounds

## 📄 License

Code: Apache License 2.0 (see [`LICENSE`](LICENSE)). BOBO character art © the BOBO team, all rights reserved.

<div align="center">
<img src="assets/emotes/07_bobo_sleeping_blanket.png" width="64" alt="BOBO sleeping">
<br><sub>Made with care by the BOBO team, built on Santai.</sub>
</div>
