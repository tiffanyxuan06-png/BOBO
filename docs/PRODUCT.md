# Product

<!-- impeccable:product-schema 1 -->

## Platform

web (mobile-first web app built and published on Santai; desktop shows phone + simulated watch side by side)

## Stack

Bun server + plain HTML/CSS/JS (no framework), SQLite via `bun:sqlite`, and Santai's own username + password sign-in, confirmed on day 1 (BOBO TRD v1 §1, Backend Schema v1.1). AI runs on RunPod Serverless (Qwen3-8B + Qwen3Guard).

## Users

Anyone aged 18+ who wants gentle daily self-care: students, workers with irregular routines, busy parents, smartwatch owners, cozy-app fans. First pilot group: Malaysian university students (e.g. UTM). Judges of Santai Hackathon #1 are a second audience: they try the app through Demo Login (Aina / Jason) with no sign-up.

## Product Purpose

BOBO is a virtual pet that feels your day, talks back when it reminds you, lives or dies by how you care for yourself, and turns your week into a story you share with friends. It makes self-care feel like caring for a small life instead of homework. It is a wellness companion, not a doctor, therapist, medical device or emergency service.

Success for the hackathon: judges see real AI replies, a pet that reacts to their actions within a second, a share card they would post, and a safety story they trust (Viral Potential · Practical Functionality · Clarity & UX).

## Positioning

One pet that reacts to the watch stress score and asks how you feel, reminders that talk back with real AI, real stakes (HP, 3 revives, a Memorial), friends who send hugs, and a weekly Life Replay card. Neighbouring products each do one part: Finch (goals only), emoji stress watch faces (face only), Headspace Ebb (AI only), Spotify Wrapped (recap only).

## Brand Commitments

- Name: **BOBO** is the app and the species; the default pet name is "BOBO". Tagline: *Your life grows a little life.*
- Character: the team's **pixel-art ginger-and-cream hamster**, 32 emote PNGs in `assets/emotes/` (emote map in the PRD F02 and the team brief).
- Feelings: negative emotions are allowed. BOBO feels **with** the user, never **at** them; every hard feeling leads into a comforting face; low HP looks tired, never sad.
- Arrival: a stork delivers BOBO in a box (no egg).
- Share to promote, username to connect: URL + QR only on share cards.

## Voice

Short, simple, kind sentences; sometimes playful. Never shaming, never blaming, never medical. "No meal logged", never "you skipped a meal".

## Accessibility

Contrast 4.5:1 for text; 44 px touch targets; reduced-motion option (animations become still images); meaning never by colour alone; body text 16 px; works on 360–430 px phones. 18+ only.

## Source documents

`BOBO PRD v3.3.md` (what and why; v3.1 is in `archive/`), `BOBO TRD v1.md` (how), `BOBO App Flow v1.md` (every screen and button), `brief/BOBO_Team_Brief_v3.1.html` (wireframes), `BOBO UIUX Brief v1.md` (visual design).
