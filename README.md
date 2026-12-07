# BOBO

*Your life grows a little life.*

BOBO is a mobile-first web app where a pixel-art hamster called BOBO lives or dies by how you care for yourself. It reacts to your day, talks back when it reminds you, and turns your week into a story you can share with friends. It is a gentle self-care companion for adults (18+). It is **not** a doctor, therapist, medical device or emergency service.

Built for **Santai Hackathon #1** (build 30 Nov – 8 Dec 2026) and published on Santai.

## Features

BOBO is organised around three pillars plus a trust layer (full specs in [`docs/BOBO PRD v3.3.md`](docs/BOBO%20PRD%20v3.3.md)).

### 1. BOBO feels your day

- **Virtual pet:** a stork delivers your BOBO in a box; you name it, and it shows moods through pixel emotes ([`assets/emotes/`](assets/emotes/)), grows, and unlocks colours. It lives in a pixel room on Home.
- **Health and lifestyle data:** quick logs (meals, water, rest and more) and mood check-ins, plus a labelled demo week of watch data.
- **Stress-reactive pet and Body tab:** stress looks driven by the watch stress score, a 1-tap stress check after a sustained high score, a stress timeline, HRV trend, Week / Month views and a 7-day report (rules only, no AI).
- **Reminder-to-Chat:** meal, water and rest reminders with quick replies; respects quiet hours.
- **Your own reminders:** add a one-time reminder (what, date, time) on Home under the mood check-in. At that time it shows on the phone 🔔 and the watch; once answered or the day ends it is kept under Past reminders on the 🔔 page. Today's reminders are on the watch right away (another day's appears on its date), and at its time the watch pops it up over any screen with a short vibration. (Settings › Reminders now only sets BOBO's built-in reminders.)
- **AI chat companion:** BOBO replies with a real AI model, uses a small knowledge base and your saved memories, and every reply passes safety checks before it is shown.
- **Memories and mood journal:** BOBO asks before saving anything; search, "+ Add memory", timeline, memory detail and "Ask BOBO".
- **Quests and pet room:** daily quests (skip anytime) and room unlocks.
- **Watch simulator:** a simulated watch with six screens (Home, Health, Stress, Activity, Check-in, Reminders). It sits beside the phone on desktop, or opens alone at `/watch` on a second device signed in to the same account; the two stay in sync within about 2 seconds.
- **Music and sound effects:** a soft background loop, gentle UI sounds and a sound for sending flowers; a sad piano track plays in the memorial garden and after BOBO dies, until a new BOBO starts. Everything can be turned off and stays silent in safety mode.

### 2. Your week, worth sharing

- **HP, revives and Memorial:** an HP bar, three revives, permanent death, and a memorial garden where you choose who rests on the stone and friends plant flowers.
- **Your week with BOBO:** a 4-slide weekly recap from your own data that plays by itself; save any slide as a picture that matches what you see.
- **Life Replay:** a weekly card built from your real data, with toggles to hide private stats, and share / download.

### 3. Care for each other

- **Friends:** find friends by exact username, send hugs, choose to send a hard-day nudge, chat with a friend, and visit friends' gardens. Friends only ever see a limited card (never HP, stress, chats or memories).

### Trust layer

- AI notice, safety mode and a Malaysian crisis card ("Need help"), rest mode, quiet hours, memory mode, delete and export controls (Your data), PDPA consent and an 18+ check.
- An onboarding tutorial and a labelled demo experience (Demo Login as Aina or Jason, presenter Demo Controls).

## Tech stack

| Part | What |
| --- | --- |
| Server | [Bun](https://bun.com) + TypeScript (`index.ts`, `server/`) |
| Front end | Plain HTML, CSS and JavaScript in `public/`, with its own router. No framework, no build step |
| Database | SQLite via `bun:sqlite` (`server/schema.sql`, plus later changes in `server/migrate.ts`) |
| Sign-in | Username + password, checked by Supabase Auth on the server (data stays in SQLite); hashed session tokens in an HttpOnly `bobo_session` cookie. Older accounts keep Bun's argon2id check |
| AI | Qwen3-8B chat model on RunPod Serverless, with a keyword safety net, a risk check and a local check on every reply; keyword retrieval over `knowledge/` (no embeddings) |
| Tests | `bun test` (built in) |

There are no npm dependencies.

## Getting started

### Requirements

- [Bun](https://bun.com)
- Node.js 22.5 or newer, only for the optional schema check

### Run the app

```sh
cp .env.example .env   # fill in values; leave the RunPod ones empty to run with AI off
bun run dev            # http://localhost:3000, restarts on changes
```

Use `bun run start` to run without watching. The server listens on `PORT` (default 3000). The SQLite database is stored at `DATABASE_URL`, or `data/bobo.db` locally (created on first run).

Without a RunPod key the app still works: chat shows labelled backup replies instead of AI replies.

### Environment variables

`.env.example` lists the names. The main ones:

| Variable | Purpose |
| --- | --- |
| `RUNPOD_API_KEY`, `RUNPOD_CHAT_ENDPOINT_ID`, `RUNPOD_GUARD_ENDPOINT_ID`, `CHAT_MODEL`, `GUARD_MODEL` | RunPod chat endpoint (the guard values are for `eval/` only) |
| `AI_ENABLED`, `AI_BUDGET_USD`, `AI_KILL_AT_USD`, `PRICE_CHAT_PER_S`, `PRICE_GUARD_PER_S`, `COST_SAFETY_FACTOR` | AI on/off and the spend estimate; AI turns itself off at `AI_KILL_AT_USD` |
| `DAILY_CHAT_CAP`, `USER_CHAT_PER_MIN`, `IDLE_TIMEOUT_S` | Chat limits |
| `CHAT_VOICE` | Optional: `on` lets normal chat pick a tone module by rules (never in care or safety mode) |
| `APP_PUBLIC_URL` | Public link shown on share cards |
| `TZ_APP` | App time zone (default `Asia/Kuala_Lumpur`) |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Supabase Auth for sign-up and sign-in (server only). Turn **off** "Confirm email" in Supabase (Authentication → Providers → Email). Without them, new accounts use the local argon2id sign-in |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional: lets "Delete everything" also remove the Supabase user. Server only; never share it |
| `SUPABASE_TIMEOUT_MS` | Optional: how long to wait for Supabase (default 8000) |
| `FORGOT_PER_IP_PER_HOUR` | Optional: reset emails allowed per IP per hour (default 5) |

Supabase setup for password reset and Google: add your site's address to **Authentication → URL Configuration → Redirect URLs** (for example `http://localhost:3000/**`), and turn on the Google provider with a Google OAuth client. See TRD §9.1.

Never commit `.env`. Secrets stay on the server; nothing in `public/` reads them.

### Demo accounts (optional)

```sh
cp seed/demo.example.json seed/demo.local.json   # set a real password for each slot
bun seed/demo.ts
```

This creates the demo accounts (Aina and Jason for Demo Login, plus private stage copies) and loads the demo week from `seed/demo.json`. It is safe to run twice. `seed/demo.local.json` is git-ignored.

## Tests

```sh
bun test                                                    # unit, API and front-end tests
bun scripts/check_hardcode.ts                               # no hard-coded colours, text or data in the front end
node db/schema_test.mjs "docs/BOBO Backend Schema v1.1.md"  # schema check (Node 22.5+)
```

Tests use a fake clock and a temporary database. Server tests sit next to their modules (`server/*.test.ts`); front-end tests are in `test/`.

### AI evaluation (needs a RunPod key)

```sh
bun eval/run_eval.ts smoke|guard|chat   # day-1 model and safety checks
bun eval/run_pipeline.ts                # live checks through the real chat pipeline
```

Results go to `eval/results/` (git-ignored).

## Project structure

```
index.ts             Bun server: /api/* routes, static files, app shell for every screen path
server/              API and engines
  api.ts             Route table for every /api endpoint
  db.ts, schema.sql  SQLite connection and schema
  migrate.ts         Schema changes added after Backend Schema v1.1, applied once
  auth.ts            Sessions, cookies, sign-in rate limit
  clock.ts           now(user): one clock for every engine, demo fast-forward, quiet hours
  hp.ts              HP engine: settle, faint, revive, death
  care.ts            Logs, moods, growth, quests, rewards
  chat.ts            Chat pipeline (safety net, risk check, post-check, backup replies)
  runpod.ts, risk_check.ts, safety_net.ts, prompts.ts, replies.ts, voice.ts, budget.ts, guard.ts (eval only)
  rag.ts             Knowledge base and memory retrieval
  report.ts          My 7-day report (rules only)
  uiux.ts            Watch simulator, devices, profile, weekly recap, data export, Body Week / Month
  memories.ts, reminders.ts, body.ts, friends.ts, memorial.ts, replay.ts, privacy.ts, me.ts, demo.ts
public/              Browser app (served as is)
  index.html         App shell
  css/tokens.css     Shared design tokens (colours, fonts); app.css and uiux.css use only these
  js/routes.js       Every screen in one table
  js/app.js          Router, sign-in guards, screen rendering
  js/api.js          All calls to the server
  js/assets.js       Every picture and sound the app uses, in one place (pixel icons such as the Home bell and Settings gear too)
  js/config.js       Sizes, timings and other tunable numbers
  js/copy.js         Every word on screen
  js/views/          One file per screen
  js/*_rules.js      Pure logic used by screens (tested in test/)
  js/music.js, sfx.js  Background music and sound effects
  img/, assets/      Room, stork, garden and UI art
  audio/             Music and sound effects (CC0)
assets/emotes/       BOBO's pixel emotes
knowledge/           Knowledge base for BOBO's replies (tips, limits, Malaysian crisis lines)
seed/                Demo accounts and demo week
eval/                AI model and pipeline evaluation scripts
scripts/             check_hardcode.ts
test/                Front-end tests and test setup
db/schema_test.mjs   Standalone schema check
docs/                PRD, TRD, App Flow, Backend Schema, Implementation Plan, pre-launch checks
design-previews/     UI/UX design bundle and canvas artboards (reference only, not app code)
pv/                  Static preview pages and art (reference only)
prompts/             Step-by-step coding prompts used to build the app
CLAUDE.md, AGENTS.md Rules for AI coding agents working on this repo
```

## Screens

| Area | Screens |
| --- | --- |
| Signed out | Welcome, Demo Login, Sign up / Sign in |
| First run | Stork delivery and name, Onboarding tutorial |
| Home | Home, Watch (on a second device), Mood check-in, Quick log, Reminders |
| Body | Body, Report, Faint and revive, Death screen |
| Chat | Chat, Safety mode (opens over any screen) |
| Memories | Memories, Memory, Your week with BOBO, Life Replay |
| Friends | Friends, Friend's garden, Friend chat, Friend nudge, Memorial garden |
| You and Settings | You, Settings, Devices, Reminders, Quiet hours, Rest mode, Look, Sound & motion, Memory mode, Your data, About BOBO, Demo Controls |

Routes live in [`public/js/routes.js`](public/js/routes.js). Every screen, button and empty / error state is described in [`docs/BOBO App Flow v1.md`](docs/BOBO%20App%20Flow%20v1.md).

## Ground rules

These hold everywhere in the code (details in [`CLAUDE.md`](CLAUDE.md)):

- Crisis messages always get safety mode with the help card. Every AI reply passes the local check, or a fixed reply is shown. No streaming.
- AI spend is capped: the kill switch turns AI off before the US$20 budget runs out.
- Users only read and change their own data; friends see a limited card; logs never contain message text, moods, memories or passwords.
- The browser never talks to the database; all writes go through the API.
- HP changes and rewards run in single `BEGIN IMMEDIATE` transactions, so rewards are never doubled.
- Time comes from one `now(user)` function; nothing depends on cron.
- Demo accounts are labelled and isolated from real ones.
- BOBO feels *with* you, never *at* you: no guilt or shaming words, and low HP looks tired, not sad.

## Documentation

| Need | Read |
| --- | --- |
| What and why | [`docs/BOBO PRD v3.3.md`](docs/BOBO%20PRD%20v3.3.md) (v3.1 kept for history) |
| How (engines, AI pipeline, API, tests) | [`docs/BOBO TRD v1.md`](docs/BOBO%20TRD%20v1.md) |
| Every screen and journey | [`docs/BOBO App Flow v1.md`](docs/BOBO%20App%20Flow%20v1.md) |
| Tables, access rules, transactions | [`docs/BOBO Backend Schema v1.1.md`](docs/BOBO%20Backend%20Schema%20v1.1.md) |
| Phases and approval gates | [`docs/BOBO Implementation Plan v1.md`](docs/BOBO%20Implementation%20Plan%20v1.md) |
| Product summary | [`docs/PRODUCT.md`](docs/PRODUCT.md) |
| UI/UX check log | [`docs/UIUX_RECHECK_LOG.md`](docs/UIUX_RECHECK_LOG.md) |
| Latest pre-launch results | [`docs/BOBO Pre-launch Checks 7-A.md`](docs/BOBO%20Pre-launch%20Checks%207-A.md) |

## Credits

Music and sound effects are CC0 (free to use, no credit required); credited here with thanks:

- "Cozy Puzzle In-Game 1" mix by glitchart, with music by MintoDog, FrancisLeeMusic, Trevor Lentz and migfus20, CC BY-SA 4.0 (background music, https://opengameart.org/content/cozy-puzzle-in-game-1-mintodog-congusbongus-migfus20-trevor-lentz)
- "Vampire's Piano" by TAD (memorial garden and after BOBO dies)
- "Large wings flap" by AntumDeluge (stork wings)
- Kenney Interface Sounds (UI sounds, flower sound, stork box drop and sparkle)

All from [OpenGameArt](https://opengameart.org) and [Kenney](https://kenney.nl).

## License

Apache License 2.0. See [`LICENSE`](LICENSE).
