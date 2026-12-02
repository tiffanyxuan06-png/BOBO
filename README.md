# BOBO

*Your life grows a little life.*

BOBO is a mobile-first web app where a pixel-art hamster called BOBO lives or dies by how you care for yourself. It reacts to your day, talks back when it reminds you, and turns your week into a story you can share with friends. It is a gentle self-care companion for adults (18+). It is **not** a doctor, therapist, medical device or emergency service.

Built for **Santai Hackathon #1** (build 30 Nov – 8 Dec 2026) and published on Santai.

## Features

BOBO is organised around three pillars plus a trust layer (full specs in [`docs/BOBO PRD v3.1.md`](docs/BOBO%20PRD%20v3.1.md)).

### 1. BOBO feels your day

- **Virtual pet:** a stork delivers your BOBO in a box; you name it, and it shows moods through 32 pixel emotes ([`assets/emotes/`](assets/emotes/)), grows, and unlocks colours.
- **Health and lifestyle data:** quick logs (meals, water, rest and more) and mood check-ins, plus a labelled demo week of watch data.
- **Stress-reactive pet and Body tab:** five stress looks driven by the watch stress score, a 1-tap stress check after a sustained high score, a stress timeline and HRV trend.
- **Reminder-to-Chat:** meal, water and rest reminders with four quick replies; respects quiet hours.
- **AI chat companion:** BOBO replies with a real AI model, uses a small knowledge base and your saved memories, and every message and reply passes safety checks.
- **Memories and mood journal:** BOBO asks before saving anything; timeline, memory detail and "Ask BOBO".
- **Quests and pet room:** three daily quests (skip anytime) and room unlocks.
- **Watch simulator:** a simulated watch beside the phone on desktop, with HP, a reminder with Done / Later, and friend nudges.

### 2. Your week, worth sharing

- **HP, revives and Memorial:** an HP bar, three revives, permanent death, and a Memorial of tombs friends can send flowers to.
- **Life Replay:** a five-slide weekly card built from your real data, with toggles to hide private stats, and share / download.

### 3. Care for each other

- **Care Circle:** find friends by exact username, send hugs, choose to send a hard-day nudge, and visit friends' tombs. Friends only ever see a limited card (never HP, stress, chats or memories).

### Trust layer

- AI notice, safety mode and a Malaysian crisis card ("Need help"), rest mode, delete controls (chat history, memories, everything), PDPA consent and an 18+ check.
- An onboarding tutorial and a labelled demo experience (Demo Login as Aina or Jason, presenter Demo Controls).

## Tech stack

| Part | What |
| --- | --- |
| Server | [Bun](https://bun.com) + TypeScript (`index.ts`, `server/`) |
| Front end | Plain HTML, CSS and JavaScript in `public/`, with its own router. No framework, no build step |
| Database | SQLite via `bun:sqlite` (`server/schema.sql`) |
| Sign-in | Username + password (Bun's argon2id hashing), hashed session tokens in an HttpOnly `bobo_session` cookie |
| AI | Qwen3-8B chat model on RunPod, with a keyword safety net, a risk check and local reply checks Serverless, with keyword retrieval over `knowledge/` (no embeddings) |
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
| `APP_PUBLIC_URL` | Public link shown on share cards |
| `TZ_APP` | App time zone (default `Asia/Kuala_Lumpur`) |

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
  auth.ts            Sessions, cookies, sign-in rate limit
  clock.ts           now(user): one clock for every engine, demo fast-forward, quiet hours
  hp.ts              HP engine: settle, faint, revive, death
  care.ts            Logs, moods, growth, quests, rewards
  chat.ts            Chat pipeline (safety net, risk check, post-check, backup replies)
  runpod.ts, guard.ts, risk_check.ts, safety_net.ts, prompts.ts, replies.ts, budget.ts
  rag.ts             Knowledge base and memory retrieval
  memories.ts, reminders.ts, body.ts, friends.ts, memorial.ts, replay.ts, privacy.ts, me.ts, demo.ts
public/              Browser app (served as is)
  index.html         App shell
  css/tokens.css     Shared design tokens (colours, fonts); app.css uses only these
  js/routes.js       Every screen in one table
  js/app.js          Router, sign-in guards, screen rendering
  js/api.js          All calls to the server
  js/views/          One file per screen
  js/*_rules.js      Pure logic used by screens (tested in test/)
assets/emotes/       The 32 BOBO pixel emotes
knowledge/           Knowledge base for BOBO's replies (tips, limits, Malaysian crisis lines)
seed/                Demo accounts and demo week
eval/                AI model and pipeline evaluation scripts
test/                Front-end tests and test setup
db/schema_test.mjs   Standalone schema check
docs/                PRD, TRD, App Flow, Backend Schema, Implementation Plan, pre-launch checks
prompts/             Step-by-step coding prompts used to build the app
CLAUDE.md, AGENTS.md Rules for AI coding agents working on this repo
```

## Screens

| Area | Screens |
| --- | --- |
| Signed out | Welcome, Demo Login, Sign up / Sign in |
| First run | Stork delivery and name, Preferences, Onboarding tutorial |
| Home | Home, Mood check-in, Quick log, Reminder card |
| Body | Body, Stress check, Faint and revive, Death screen |
| Chat | Chat, Safety mode |
| Memories | Timeline, Memory detail, Life Replay, Memorial, Tomb detail |
| Me | Settings, Colours, About BOBO, Rest mode, Care Circle, Friend nudge, Demo Controls |

Routes live in `public/js/routes.js`. Every screen, button and empty / error state is described in [`docs/BOBO App Flow v1.md`](docs/BOBO%20App%20Flow%20v1.md).

## Ground rules

These hold everywhere in the code (details in [`CLAUDE.md`](CLAUDE.md)):

- Every AI reply passes the input and output safety checks, or a fixed reply is shown. No streaming.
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
| What and why | [`docs/BOBO PRD v3.1.md`](docs/BOBO%20PRD%20v3.1.md) |
| How (engines, AI pipeline, API, tests) | [`docs/BOBO TRD v1.md`](docs/BOBO%20TRD%20v1.md) |
| Every screen and journey | [`docs/BOBO App Flow v1.md`](docs/BOBO%20App%20Flow%20v1.md) |
| Tables, access rules, transactions | [`docs/BOBO Backend Schema v1.1.md`](docs/BOBO%20Backend%20Schema%20v1.1.md) |
| Phases and approval gates | [`docs/BOBO Implementation Plan v1.md`](docs/BOBO%20Implementation%20Plan%20v1.md) |
| Latest pre-launch results | [`docs/BOBO Pre-launch Checks 7-A.md`](docs/BOBO%20Pre-launch%20Checks%207-A.md) |

## License

Apache License 2.0. See [`LICENSE`](LICENSE).
