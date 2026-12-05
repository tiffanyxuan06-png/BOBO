# Real Apple Watch → BOBO with an iOS Shortcut

Added 5 Dec 2026. A web page can't read Apple Health, so your iPhone does it: a Shortcut reads your Apple Watch data from Health and sends it to BOBO. You don't need a Mac, Xcode or a password on the phone.

> **Not yet tested on a real iPhone.** The action names below are from iOS 17/18 Shortcuts and may differ a little on your phone. Do a test run before the demo.

## What you need

- An iPhone with the Shortcuts app, paired with an Apple Watch (Health has data in it).
- BOBO deployed at its public Santai URL. `localhost` won't work, because the phone can't reach your computer.
- A BOBO account with Apple Watch **Connected** in Settings › Devices.

## 1. Get your sync link

1. In BOBO, open **Settings › Connected devices**.
2. In **Real Apple Watch (iPhone Shortcut)**, tap **Get my sync link**.
3. Copy the **Sync URL** (`https://<your-bobo>/api/watch/sync`) and the **token**. The token is shown only once. If you lose it, tap **Make a new sync link**; the old token then stops working.

## 2. Build the Shortcut

Create a new shortcut called "BOBO sync" and add these actions in order. Every field is optional: if Health has nothing for a field, leave it out or send it empty, and BOBO shows "—" (a gap, never a 0).

| # | Action | Settings | Becomes |
|---|---|---|---|
| 1 | **Find Health Samples** | Type **Heart Rate Variability**, Start Date *is in the last* 1 day, Sort by Start Date, *Latest First*, Limit 1 | |
| 2 | **Get Details of Health Sample** | **Value** of step 1 | `hrv` (ms) |
| 3 | **Find Health Samples** | Type **Steps**, Start Date *is today* | |
| 4 | **Calculate Statistics** | **Sum** of step 3 | `steps` |
| 5 | **Find Health Samples** | Type **Active Energy**, Start Date *is today* | |
| 6 | **Calculate Statistics** | **Sum** of step 5 | `active_kcal` |
| 7 | **Find Health Samples** | Type **Exercise Minutes** (Apple Exercise Time), Start Date *is today* | |
| 8 | **Calculate Statistics** | **Sum** of step 7 | `exercise_minutes` |
| 9 | **Find Health Samples** | Type **Sleep Analysis**, Start Date *is in the last* 1 day, Value *is* Asleep (or Core / Deep / REM) | |
| 10 | **Get Details of Health Sample** | **Duration** of step 9, then **Calculate Statistics → Sum**, converted to **minutes** | `sleep_minutes` |
| 11 | **Get Contents of URL** | URL = your Sync URL · Method **POST** · Headers: `Authorization` = `Bearer <your token>` · Request Body **JSON** with the 5 keys above, each set to its variable | |
| 12 | (optional) **Show Result** | the output of step 11 | `{"ok":true,…}` |

The JSON body looks like this:

```json
{ "hrv": 52, "steps": 4210, "active_kcal": 312, "exercise_minutes": 25, "sleep_minutes": 410 }
```

Numbers can have decimals or be sent as text ("52.4"); BOBO rounds them. These are the ranges BOBO accepts:

| Field | Range |
|---|---|
| `hrv` | 1–300 ms |
| `steps` | 0–100,000 |
| `active_kcal` | 0–10,000 |
| `exercise_minutes` | 0–1,440 |
| `sleep_minutes` | 0–1,440 |

## 3. Run it automatically

Go to **Shortcuts › Automation › New › Time of Day**. Set it to run **BOBO sync** a few times a day (for example 08:00, 12:00, 18:00, 22:00) and choose **Run Immediately**. You can also run it by hand before a demo.

## What BOBO does with it

- **HRV:** becomes a stress reading. Apple has no stress score, so BOBO estimates one from the latest HRV (20 ms → 100, 100 ms → 0) and shows when it was measured.
- **Steps, active energy, exercise minutes and sleep:** become today's totals. They replace the demo numbers for that day on the watch, Body and the report. kcal is Apple's real active energy, shown without "≈".
- **Watch badge:** after the first sync it reads **Apple Watch** instead of *simulated*.
- **Disconnect** in Settings unlinks the Shortcut (its token stops working).

## Replies the Shortcut can get

| Status | Meaning |
|---|---|
| 200 | Saved. |
| 400 | A value is out of range or not a number (`field` says which), or nothing was sent. |
| 401 | Missing or old token. Make a new sync link. |
| 409 | BOBO is disconnected from the watch. Connect it again in Settings › Devices. |
| 429 | More than 120 syncs in an hour. |

## Test without an iPhone

Replace the URL and the token with your own:

```bash
curl -X POST https://<your-bobo>/api/watch/sync \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"hrv":52,"steps":4210,"active_kcal":312,"exercise_minutes":25,"sleep_minutes":410}'
```

## Known limits

- HP bonuses for sleep and workouts still come only from the 15-minute watch readings (the demo week), not from these synced totals.
- Stress is a rough estimate from one HRV value, not a medical measure.
- The data is only as fresh as the last Shortcut run; it isn't a live stream.
