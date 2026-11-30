# BOBO

A mobile-first virtual pet self-care app. This is the **skeleton**: layout, routes, placeholder
screens and accounts. No pet features, AI or visual design yet.

## Running

```sh
bun run dev     # watches for changes
bun run start   # production
```

The server listens on `PORT` (default 3000). The SQLite database lives at `DATABASE_URL`,
or `data/bobo.db` locally.

## Structure

```
index.ts               Bun server: /api/*, static files from public/, app shell for every other path
server/db.ts           SQLite setup (users, sessions)
server/auth.ts         Session cookies (only a hash of each token is stored)
server/api.ts          Sign up / sign in / sign out / me
public/index.html      App shell: top bar, screen area, bottom tab bar
public/css/app.css     Neutral skeleton styles; phone frame on screens ≥ 600px
public/js/routes.js    Every screen in one table (path, title, tab, access…)
public/js/app.js       Router, auth guards and screen rendering
public/js/views/auth.js  Sign up / Sign in forms
```

To add or change a screen, edit `public/js/routes.js`. To give a screen real content, add a
`view` name to its route and a renderer in `buildView()` in `app.js`.

## Screens

| Screen | Route | Tab bar |
| --- | --- | --- |
| Welcome | `/welcome` | signed out |
| Demo Login | `/demo-login` | signed out |
| Sign up / Sign in | `/auth?mode=signup` · `/auth?mode=signin` | signed out |
| Stork delivery and name | `/stork` | hidden |
| Preferences | `/preferences` | hidden |
| Onboarding tutorial | `/tutorial` | hidden |
| Home | `/home` | Home |
| Mood check-in | `/home/mood` | Home |
| Quick log | `/home/log` | Home |
| Reminder card | `/home/reminder` | Home |
| Body | `/body` | Body |
| Stress check | `/body/stress` | Body |
| Faint and revive | `/body/faint` | Body |
| Death screen | `/death` | hidden |
| Chat | `/chat` | Chat |
| Safety mode | `/chat/safety` | Chat |
| Memories timeline | `/memories` | Memories |
| Memory detail | `/memories/:id` | Memories |
| Life Replay | `/memories/replay` | Memories |
| Memorial | `/memorial` | Memories |
| Tomb detail | `/memorial/:id` | Memories |
| Me / Settings | `/me` | Me |
| About BOBO | `/me/about` | Me |
| Care Circle | `/me/care-circle` | Me |
| Friend nudge | `/me/care-circle/nudge` | Me |
| Demo Controls | `/me/demo` | Me |

Signed-out users can only open Welcome, Demo Login and Sign up / Sign in; anything else sends
them to Welcome. Signed-in users opening those three are sent to Home. New accounts start at
Stork delivery; returning users land on Home. Demo Controls links to every signed-in screen.

## Accounts API

All POSTs must send `Content-Type: application/json`. Errors return `{ error, field? }`.

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| GET | `/api/me` | — | `{ user }`, or `{ user: null }` when signed out |
| POST | `/api/signup` | `username, email, password, isAdult, pdpaConsent` | Both checkboxes must be `true`; consent times are stored |
| POST | `/api/signin` | `username, password` | Username is case-insensitive |
| POST | `/api/signout` | `{}` | Ends the session |

Rules: username 3–20 letters, numbers or underscores (unique, case-insensitive); valid email
(unique); password at least 8 characters. Sessions last 30 days in an HttpOnly cookie.
There is no guest mode, Google login, password reset or email verification.
