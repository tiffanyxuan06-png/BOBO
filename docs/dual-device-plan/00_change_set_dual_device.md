# 00 Change set: Dual device (phone + watch on two screens)

> Decided 4 Dec 2026 (Tiffany, grill round 1–6, all recommended answers).
> 叠加式:每条 = 文件 / 位置 / 旧 / 新。先批准这份,再改代码。没有 push / pull。

## Decisions

1. New page **`/watch`**: the watch alone, full screen, watch-sized. Opened on a second phone or a small browser window.
2. Pairing = **the same account signed in on both devices**. No QR pairing.
3. **⌚ toggle on phone Home is removed** (the mobile overlay and its P1 audit issues go with it).
4. **Desktop side-by-side stays** (stage layout). `/home` on a wide screen still shows phone + watch.
5. **Sync ≈ 2 s across devices** by reusing the existing 2 s nudge poll; no WebSocket.
6. PRD, App Flow and TRD change together with the code.

## A. Code

| # | File | Change |
|---|---|---|
| A1 | `server/api.ts` `getNudges` (l. 663) | Response gains `rev`: a short string from cheap reads for this profile — pet hp / status / revives, logs count + max id, moods max id, messages max id, safety_mode, reminders' last response. No writes, no `settle()`. |
| A2 | `public/js/app.js` `syncPoller` (l. 207) | Keep the last `rev`; when it changes → `store.load()` and dispatch `bobo:sync`. Hug toasts stay as they are. |
| A3 | `public/js/views/watch.js` `mountWatch` | Listen for `bobo:sync` → `refresh()` (today only the 30 s tick). Tick stays as a fallback. |
| A4 | `public/js/routes.js` | Add `{ path: "/watch", tabbar: false, view: "watchOnly" }` (private). |
| A5 | `public/js/app.js` `paint` / `buildView` | `watchOnly` → empty view; `body.classList.toggle("watch-only", …)`; `showWatch` true there. Tapping BOBO on `/watch` does nothing (no jump to phone Home). |
| A6 | `public/css/app.css` l. 1792–1822 | Delete the `body.watch-open` overlay + `.watch-toggle`. Add `body.watch-only`: hide `.phone` and `.demo-panel`, centre `.watch` in the viewport, larger scale, safe-area padding. Desktop `min-width: 760px` rule unchanged. |
| A7 | `public/js/views/home.js` l. 170–190 | Remove the ⌚ button (keep the 🔔 bell). Remove `copy.home.watch` / `watchLabel` if unused. |
| A8 | `public/js/views/devices.js` | Add a line + link: "Open the watch on another device: sign in, go to **/watch**". |
| A9 | `public/index.html` l. 61 | Comment: "beside the phone on desktop; alone on `/watch`". |
| A10 | Tests | `server/api.test.ts`: `rev` changes after a log, stays the same with no change, never mixes users. `test/watch.test.ts`: `bobo:sync` triggers a refresh; `/watch` renders watch only. `test/home.test.ts`: no ⌚ button. `bun test` all green. |

## B. PRD v3.3

- **B1 l. 276 F09 row** — Old: `… labelled simulated **[UI · C52]**` → New: `… labelled simulated; beside the phone (desktop) or alone on a second device at /watch, same account **[UI · C52 · 4 Dec dual device]**`
- **B2 l. 414 F09 detail, first sentence** — Old: `On-screen Apple Watch beside the phone (desktop) or as a toggle (mobile), labelled **"simulated"**.` → New: `On-screen Apple Watch, labelled **"simulated"**: beside the phone on a desktop, or on its own at **/watch** on a second device (another phone or a small window) signed in to the same account. There is no watch toggle on the phone.`
- **B3 same paragraph** — Old: `every action on the watch updates the phone at once and the other way round.` → New: `every action on the watch updates the phone at once on one screen, and within about 2 s across two devices, and the other way round.`
- **B4 F09 table, feature 3 rules** — Old: `Tapping BOBO opens the app (in the simulator: the phone Home).` → New: `Tapping BOBO opens the app (side by side: the phone Home; on /watch: nothing).`
- **B5 l. 689 S15 row** — Old: `| S15 | Watch simulator | Overlay / Devices |` → New: `| S15 | Watch simulator | Beside phone (desktop) / /watch (second device) |`

## C. App Flow v1

- **C1 l. 45 S15 row** — Old: `(desktop beside phone; toggle on mobile)` → New: `(desktop beside phone; alone at /watch on a second device, same account)`
- **C2 l. 83 Demo step 3** — Old: `On a phone the watch opens from a toggle.` → New: `For two devices, sign in as the same demo user on a second phone and open **/watch**; the two stay in sync within about 2 s.`
- **C3 S4 actions table** — remove the `⌚ (mobile only) | Shows / hides the watch | S15 overlay` row (l. ~259).
- **C4 l. 267 S15 Done / Later** — Old: `updates the phone instantly` → New: `updates the phone instantly (same screen) or within ~2 s (second device)`

## D. TRD v1

- **D1 l. 91** — Old: `**One page holds phone and watch.** The watch simulator is a second view of the same front-end store, so phone ↔ watch updates are instant (F09).` → New: `**Phone and watch share one page on a desktop** (one store, instant). **On two devices** the watch runs alone at /watch with the same account; both sync through the 2 s poll (section 8).`
- **D2 §8 l. 330** — Old: `- **Watch ↔ phone:** both views read and write the same front-end store, so changes are instant.` → New: `- **Watch ↔ phone:** on one page they share the store (instant). Across devices, GET /api/nudges also returns rev (a fingerprint of pet, logs, moods, messages, reminders, safety mode); when rev changes the app reloads /api/me and the watch reloads /api/watch, so a change on one device shows on the other within about 2 s (3 s with network).`
- **D3 §13 l. 466 F09 test row** — Old: `Tap Done on the watch → phone updates; and back` → New: `Tap Done on the watch → phone updates (same page instantly; second device ≤ 3 s); and back`

## E. Not changing

- No new tables or migrations; no WebSocket; no QR pairing.
- Watch features 1–7, `GET /api/watch` shape, sticker packs: unchanged.
- Jason in a second window (friends polling) unchanged.

## Risks

| Risk | Mitigation |
|---|---|
| 2 s poll on two devices doubles requests | `rev` is a few indexed SELECTs, no writes; hidden tab drops to 30 s |
| HP decays with time, not with a write → `rev` doesn't change | Each device's own `/api/me` + 30 s watch tick still show decay |
| Demo fast-forward on phone | Changes hp/status → `rev` changes → watch follows |
| Judges with one laptop | Desktop side-by-side kept |

Complexity: **Medium** (≈ 2–3 h code + tests, 30 min docs).

## Status (4 Dec, same day)

Applied. Also added after this set was written: watch trimmed to 4 screens (PRD change log E2), Need help answers (E3), Memories search/Ask/Add and recap fixes (E4). Not committed, not pushed.
