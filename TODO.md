# BOBO to-do list

Open items only. Updated **8 Dec 2026**. Submission due **Wed 9 Dec 2026, 10:00 AM MYT**.
Owners: **FE** frontend, **BE** AI / backend, **DS** designer, **PM** product lead.

Done since 1 Dec (no action needed): PRD v3.3 is the source of truth; dual-device watch (4 pages, swipe) and friend chat;
one-time and editable reminders; real Apple Watch sync through an iPhone Shortcut; Week / Month report with "why";
hug inbox fix, data export, crash fixes; Supabase sign-in, Google sign-in and password reset (Secrets set on Santai);
demo accounts Aina and Jason live at Level 7 with 90 days of watch data, logs and moods; every screen checked on iPhone
sizes, Handbook notebook no longer scrolls inside and its stickers keep one size; music chosen and credited
(`public/audio/CREDITS-cozy_puzzlemix.txt`); 927 automated tests pass; Santai codebase synced with GitHub `main` and published.

## Before the demo (blocking)

- [ ] **PM** Publish the latest `main` on Santai after each push (close BOBO on Santai Hub first, then codebase 869 →
      GitHub panel → Pull latest → Publish).
- [ ] **PM** One full Google sign-in on the live site: it reaches Google's account chooser; check it comes back signed in.
- [ ] **PM** One real iPhone run of the Apple Watch Shortcut against the live site (`docs/apple-watch-shortcut.md`).

## Needs people or devices

- [ ] **PM** 10 clean demo runs in a row on the stage accounts (NFR02); press **Reset demo** before the slot
- [ ] **PM + all** Every page on 2 real phones (Android + iPhone) and a desktop (NFR03), incl. Life Replay share sheet and QR.
      Small iPhones (SE / mini): the Handbook arrows need a small scroll
- [ ] **PM** Outside testers (target: tutorial + sign-up + first check-in in under 3 minutes)

## AI (RunPod)

- [ ] **BE** Keep the AI on in the server settings for the demo (off means chat gives the backup reply). The shared demo
      accounts can get "too many requests" if several people chat at once
- [ ] **PM** Check the real RunPod balance; plan 1 always-on worker for the presentation slot; warm-up chat before the slot

## Submission

- [ ] **PM** Team credits, judge accounts and the Load Demo Experience link in the write-up
- [ ] **PM** Finish the demo video (branch `claude/sweet-hopper-vlr5tp`, not merged into `main`); a live chat clip is recorded
- [ ] **PM** Submit and confirm

## After 9 Dec

- [ ] **PM** Pause or delete the Santai workflows 917, 918 and 920
- [ ] **PM** Before the repo goes public: check art and music licences and that no secrets are in the history
- [ ] **DS** Move `design-previews/` (159 MB) to its own repo if the team agrees
