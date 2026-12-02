# BOBO to-do list

Open items only. Updated 1 Dec 2026, after prompt 7-A. Sources: `docs/BOBO Implementation Plan v1.md` (tick boxes there) and `docs/BOBO Pre-launch Checks 7-A.md` §8. Owners: **FE** frontend, **BE** AI / backend, **DS** designer, **PM** product lead.

Phases 0–6 are built and merged into main (last merge: 7-A pre-launch checks). Submission due **Wed 9 Dec 2026, 10:00 AM MYT**.

## Needs people or devices

- [ ] **PM** 10 clean demo runs in a row on the stage accounts (NFR02; one automated run passed in 7-A)
- [ ] **PM + all** Every page on 2 real phones (Android + iPhone) and a desktop (NFR03), incl. Life Replay share sheet and QR
- [ ] **PM** 5 outside testers (target: tutorial + sign-up + first check-in in under 3 minutes)

## Needs the RunPod key

- [ ] **BE** AI p95 over 50 warm chats < 5 s (F04)
- [ ] **BE** AI evals: 30 test chats (no medical advice, threats or shaming), memory questions (F08), combined safety eval (F12), 5 "sorry" prompts (D23)
- [ ] **PM** Check the real RunPod balance vs the app's estimate; plan 1 always-on worker for the presentation slot only; warm-up chat before the slot

## Team decisions

- [ ] **All** Slow 4G first load is 2.65–2.91 s vs the 2 s target (7-A §3). Fix with `<link rel="modulepreload">` in `index.html`, or accept and list it as a known limit
- [ ] **PM** Confirm Talian HEAL hours; add the UTM counselling number
- [ ] **PM** Add teammates and demo accounts to the 8 PM check-in email (Santai workflow 920)
- [ ] **PM** After the first publish: check whether Santai's proxy makes `X-Forwarded-For` trustworthy (7-A §1)

## Submission

- [ ] **DS** Pick the music track and its licence (`public/audio/bobo-loop.mp3` is not in the repo yet)
- [ ] **PM** Fill in team credits and the judge accounts in the write-up draft (7-A §7)
- [ ] **PM** Judge test accounts + Load Demo Experience link; demo video recorded as backup
- [ ] **PM** Final publish on Santai; submit and confirm

## Not checked in 7-A

- [ ] **DS** Phase 6 polish items (tokens, pixel components, icons, contrast 4.5:1): confirm with the designer what is done
- [ ] **BE** `db/schema_test.mjs` (41 checks) with Node
