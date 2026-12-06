# BOBO to-do list

Open items only. Updated **6 Dec 2026**. Submission due **Wed 9 Dec 2026, 10:00 AM MYT**.
Owners: **FE** frontend, **BE** AI / backend, **DS** designer, **PM** product lead.

Done since 1 Dec (no action needed): PRD v3.3 is the source of truth; dual-device watch (4 pages, swipe) and friend chat;
one-time and editable reminders; real Apple Watch sync through an iPhone Shortcut; Week / Month report with "why";
hug inbox fix, data export, crash fixes; 865 automated tests pass; Santai codebase synced with GitHub `main` and published.

## Before the demo (blocking)

- [ ] **PM / BE** Create the demo accounts on the **live** Santai site: run `bun seed/demo.ts` there once, with real passwords in
      `seed/demo.local.json` (git-ignored). Until then Demo Login (Aina / Jason) shows "The demo isn't ready yet".
- [ ] **PM** Publish the latest `main` on Santai after each push (codebase 869 → GitHub panel → Pull latest → Publish).
- [ ] **PM** One real iPhone run of the Apple Watch Shortcut against the live site (`docs/apple-watch-shortcut.md`).

## Needs people or devices

- [ ] **PM** 10 clean demo runs in a row on the stage accounts (NFR02)
- [ ] **PM + all** Every page on 2 real phones (Android + iPhone) and a desktop (NFR03), incl. Life Replay share sheet and QR
- [ ] **PM** Outside testers (target: tutorial + sign-up + first check-in in under 3 minutes)

## AI (RunPod)

- [ ] **BE** Turn the AI back on in the server settings for the demo (it is off to save budget; chat then gives the backup reply)
- [ ] **PM** Check the real RunPod balance; plan 1 always-on worker for the presentation slot; warm-up chat before the slot

## Submission

- [ ] **DS** Pick the music track and its licence (`public/audio/bobo-loop.mp3` is not in the repo yet)
- [ ] **PM** Team credits, judge accounts and the Load Demo Experience link in the write-up
- [ ] **PM** Demo video recorded as backup
- [ ] **PM** Submit and confirm
- [ ] **PM** After 9 Dec: pause or delete the Santai workflows 917, 918 and 920
