# BOBO PRD v3.1

Nov 29, 2026 · @Tiffany Ng

## 0. Summary

**BOBO is a virtual pet that feels your day, talks back when it reminds you, lives or dies by how you care for yourself, and turns your week into a story you share with friends.**

> **Tagline:** *Your life grows a little life.*

BOBO is a wellness and lifestyle companion for anyone who wants gentle daily self-care. It is not a doctor, therapist, medical device or emergency service.

**Naming:** **BOBO** is the app *and* the species. Every user's pet is a Bobo whose default name is **BOBO**; users can rename it. In chat the pet speaks under its own name with a small "AI" tag.

### Three pillars

| Pillar | What it covers | Features | Judging criterion |
| --- | --- | --- | --- |
| **1. BOBO feels your day** | Pet reacts to the watch stress score, reminders that talk back, real AI chat, memories you approve | F01–F06, F08–F10, F13 | Practical Functionality |
| **2. Your week, worth sharing** | Life Replay card; real stakes with an HP bar, 3 revives, permanent death and a Memorial of tombs you send flowers to | F11, F14 | Viral Potential |
| **3. Care for each other** | Care Circle: hugs, hard-day nudge you choose to send, "Want to talk?", flowers | F07 | Viral Potential + emotion |

**Trust layer (all pillars):** nothing is shared without the user's tap, gentle warnings, no blaming words, real Malaysian help lines (F12), a short onboarding tutorial and a labelled demo experience (F15).

### Hackathon facts

| Item | Detail |
| --- | --- |
| Version | v3.1 (final working version; replaces v3, v2, v1 and 01\_PRD.md) |
| Hackathon | Santai Hackathon #1 |
| Build period | Mon 30 Nov – Tue 8 Dec 2026 |
| Deadline | 8 Dec, 11:59 PM ET = **Wed 9 Dec, 12:59 PM MYT** |
| Judging | Viral Potential · Practical Functionality · Clarity & UX (equal weight); 9–10 Dec |
| Platform | Mobile-first web app built and published on Santai |
| AI | Qwen3-8B on RunPod Serverless (US$20 credit) + RAG + memory; Qwen3Guard checks every message and every reply; fixed backup replies |
| Data | Labelled demo watch data + manual logs |

## 1. Decisions log

These decisions are final for the hackathon build. Change them only by team agreement.

| # | Decision | Why |
| --- | --- | --- |
| D1 | Mobile-first web app on Santai; Apple Watch is an on-screen simulator | Santai builds web apps; no native watchOS in 9 days |
| D2 | Build: Santai generates the base app on day 1, then VS Code via GitHub, publish from Santai | Speed of Santai + control of VS Code |
| D3 | AI: **Qwen3-8B** (4-bit, non-thinking mode) on **RunPod Serverless** (vLLM, OpenAI-compatible), paid from the team's **US$20 RunPod credit** + RAG + memory. **Qwen3Guard-Gen-0.6B** is the dedicated safety classifier for user messages and generated replies. **Gemma 3 12B** (4-bit) is a conditional fallback, chosen only through the day-1 20-prompt evaluation. App-side cost tracking with an automatic AI kill switch; auto-pay off; workers scale to zero. Timeouts and exhausted credit → fixed backup replies. No other paid APIs | Real AI for "Practical Functionality" within a fixed budget; a dedicated safety model; no surprise charges |
| D4 | Data: labelled demo watch day (stress, HRV, sleep, steps, workouts) + manual logs; file import is P1 | No live wearable access from a web app |
| D5 | Pet reacts to the watch stress score in 5 levels, and asks "How do you feel?"; the user's answer wins | Inspired by viral RedNote emoji watch faces; stays honest |
| D6 | Reminders have 4 replies including "Chat with BOBO" | Our core difference from one-way alerts |
| D7 | Memory: Ask Before Saving (default) + manual save; no auto-save | Consent; less build risk |
| D8 | Life Replay card is the star sharing feature, with a URL + QR back to the app | Viral Potential |
| D9 | BOBO has 100 HP; missing updates cost HP (max 40 a day); HP 0 = faint; 3 revives; a failed revive is permanent death; tombs in a Memorial with cause of death; flowers | Team decision: real stakes and a collectible, shareable emotional loop |
| D10 | Death safeguards: warnings at 40% and 20%, at least 3 days from full to 0, hard-time shield, rest mode, no blaming words; the cause of death is never shown to friends or on shared cards | Protects struggling users without changing the mechanic |
| D11 | Care Circle-lite is P0 (two demo accounts, hug, hard-day nudge after a tap, "Want to talk?", flowers, search by username); the rest of Care Circle is P1 | The demo depends on it; social virality with consent |
| D12 | Safety mode with Malaysian crisis lines is P0 | Required for a mood companion |
| D13 | Kept from the team's 01\_PRD.md: Ask Before Saving, Ask BOBO, feature IDs F01–F10, rewards never removed, labelled simulations, tagline. **The egg is replaced by a stork delivery** | Strongest ideas of the first draft; the stork is the team's new arrival concept |
| D14 | Not doing: native apps, live watch sync, push notifications, BOBO Duo shared pet, friend chat, voice, payments, multi-language, self-hosted models, multi-agent, streaks, extra species | Scope for 9 days |
| D15 | No 6-document approval chain; this PRD + the wireframe brief are enough to start | Time |
| D16 | Everyone signs in before their own BOBO journey; there is no guest account | Friends, flowers and email need an identity |
| D17 | Welcome screen offers **Load Demo Experience** with Demo Login buttons for the pre-created Aina and Jason accounts, flagged on the server, isolated from real users and reset nightly; separate private stage copies for the live presentation | Judges can explore without signing up |
| D18 | New users see a short onboarding tutorial: Part 1 mandatory, Part 2 (neglect and death) skippable with a notice | Teaches HP and revives; the sensitive part is optional |
| D19 | One species: the team's pixel-art ginger-and-cream hamster (32 emote PNGs); 7 rainbow hue shifts (or accessories) unlock through the growth bar, never through streaks | Art is ready; no streak pressure |
| D23 | **Negative emotions are allowed.** Everyone has bad days, and accepting them is the first step to self-acceptance. BOBO shows sad, crying, angry and anxious feelings so users feel seen, not judged. BOBO feels **with** the user, never **at** the user: it never cries or sulks because of missed logs or absence, every negative emote leads into a comforting one, and low HP looks tired, not sad | The emotional heart of the app, without guilt-tripping |
| D20 | Qwen3Guard checks every user message (in parallel with Qwen) and every generated reply (before it is shown); no token streaming; an unchecked reply is never displayed | Safety without relying on keywords alone, with little added wait |
| D21 | Soft background music, off in safety mode; stork sound effects only; colour unlocks are silent | Cozy feel without hurting the safety moment |
| D22 | BOBO is open to everyone aged 18+; UTM students are only the first pilot group | Broader audience; the death mechanic and AI-companion laws make under-18 use a risk |

## 2. Problem and target users

**Problem:** self-care apps feel like homework. Reminders are one-way, health numbers mean little, friends don't know when you're struggling, and small wins go unseen. Most users quit: mental-health apps keep a median of 3.3% of users after 30 days ([JMIR 2019](https://www.jmir.org/2019/9/e14567)).

**Who BOBO is for:** anyone aged 18+ who wants a gentle daily self-care habit: students, workers with irregular routines, busy parents, smartwatch owners (Huawei, Xiaomi, Apple) who like cute watch faces, and cozy-app fans. BOBO is not built specifically for people with depression or other mental health conditions, and it does not replace professional care.

**First pilot group:** Malaysian university students (e.g. UTM), because they are easy for the team to reach and test with.

**Why self-care and connection matter:** in Malaysia, depression affects 4.6% of people overall and is highest among the young (7.9% at ages 16–19, 7.6% at 20–29), doubling since 2019 ([NHMS 2023](https://codeblue.galencentre.org/2024/06/nhms-2023-a-million-people-aged-above-15-in-malaysia-suffer-from-depression/)). Among Malaysian adults, 37.7% sleep too little and 29.9% are inactive ([NHMS 2023 fact sheet](https://iku.moh.gov.my/images/nhms2023/fact-sheet-nhms-2023.pdf)). Globally, 17–21% of people aged 13–29 feel lonely ([WHO 2025](https://who.int/news/item/30-06-2025-social-connection-linked-to-improved-heath-and-reduced-risk-of-early-death)). Small daily habits (meals, sleep, movement, reaching out) are where a friendly companion can help.

### Personas

| Persona | Life today | What BOBO gives them |
| --- | --- | --- |
| **Aina, 20, busy student** | Skips lunch on busy days; sleeps late; her Huawei watch shows a high stress score she ignores | BOBO reacts to the stress score, asks how she feels, and suggests one small step |
| **Jason, 23, fresh graduate** | Sits 9 hours a day; far from his university friends | Sends a hug when a friend has a hard day; "Want to talk?" in one tap |
| **Mei, 19, cozy-app fan** | Loves cute apps and posts stories | A pet worth keeping alive, a Memorial to collect, cards worth posting |
| **Lina, 34, working parent** | Looks after everyone but herself; forgets water and breaks | Gentle reminders that talk back; rest mode on hectic weeks |

### Pain points and how BOBO helps

| Pain point | Today | BOBO |
| --- | --- | --- |
| Forget meals, water, rest | Alarms swiped away | Reminders that talk back and adapt |
| Stress numbers mean nothing | A graph you never open | BOBO's look changes with your stress score, then asks |
| Logging feels like homework | Forms and charts | One-tap check-ins; logging by chatting |
| No reason to come back | Nothing at stake | BOBO needs you: an HP bar, 3 revives, a Memorial |
| Friends don't know you're struggling | Awkward to say it | One tap lets your Care Circle send a hug |
| Small wins are invisible | Nothing to show | Room unlocks, colour unlocks + Life Replay card |

**What users want** (from a small youth study, [Frontiers in Digital Health 2022](https://www.frontiersin.org/journals/digital-health/articles/10.3389/fdgth.2022.1045765/full), n=24): no streak pressure, control over notifications, opt-in mood tracking, a discreet "safe space" button, and cute rewards for coping actions. F14's warnings, rest mode and hard-time shield are designed with this in mind.

## 3. Competitors and positioning

No app we checked combines a pet that reacts to your body signals, two-way AI reminders, real pet stakes with a Memorial, friend care and a weekly share card.

| App | What it does | Gap BOBO fills |
| --- | --- | --- |
| [Finch](https://www.bustle.com/wellness/finch-app-review-features-price) | Self-care goals give a pet bird energy; about $1M/month revenue (Sensor Tower estimate, Jun 2026) | You tick goals yourself; no body signals; no AI chat verified; no recap card found |
| Emoji stress watch faces (Huawei / Xiaomi, popular on RedNote) | A cute face changes with the watch stress score | Only a face: no conversation, no help, no memory, no friends |
| [Headspace Ebb](https://www.businesswire.com/news/home/20251208896917/en/Headspace-Rolls-out-Voice-Feature-for-Empathetic-AI-Companion-Ebb) | AI companion with memory and voice | No pet, no real-life loop, paid |
| [Pokémon Sleep](https://www.pocketgamer.biz/pokmon-sleep-surpasses-230m-in-three-years/) | Sleep tracking with Pokémon; $234.9M player spending since 2023 | Sleep only, no chat |
| [Habitica](https://www.techradar.com/reviews/habitica) | RPG to-do list | Punishes with no explanation or support |
| [Replika](https://en.wikipedia.org/wiki/Replika) / [Character.AI](https://edition.cnn.com/2026/10/13/tech/character-ai-bankruptcy-filing) | Open AI companions | Privacy fines and lawsuits; dependency risk |

> **Pitch line:** *The emoji stress face, Finch's warmth and Spotify Wrapped, in one pet that actually talks to you and your friends.*

**Proof that the format spreads:** Spotify Wrapped reached 200M+ users in its first day and 500M+ shares in 2025 ([TechCrunch](https://techcrunch.com/2025/12/04/spotify-says-wrapped-2025-is-its-biggest-yet-with-200m-users-in-its-first-day)); a RedNote emoji stress watch-face post we found had 1,000+ likes.

**Answer ready for judges: "Why does a wellness app let the pet die?"** Stakes make people come back, like Tamagotchi. BOBO keeps it kind: it loses at most 40 HP a day, so it takes at least 3 quiet days to faint; warnings come at 40% and 20% (a fully quiet fast-forward, 100 → 60 → 20 → 0, shows the 20% warning); there are 3 revives; rest mode covers exams and busy weeks; no HP is lost for 72 h after a very low check-in; tombs never blame the user; and safety mode shows real help lines. The death part of the onboarding tutorial is optional.

## 4. Core loop and demo script

**Core loop:** body signal or life moment → BOBO reacts and asks → two-way chat → one small action or rest → HP refills, room and colours unlock → memory saved (if you approve) → friends can send a hug → the week becomes a Life Replay card.

### 3-minute demo script

**Layout (desktop):** Aina's phone preview + the watch simulator + a clearly labelled **Demo Controls** panel (stress slider, fast-forward), side by side; Jason's account in a second window. Aina's demo account has the demo week loaded and one past tomb in the Memorial. Demo Controls work only on accounts the server flags as demo accounts. The onboarding tutorial (F15) is not shown on stage, to save time.

| # | Pillar | Scene | What judges see | Time |
| --- | --- | --- | --- | --- |
| 0 | — | **Hook** | "Self-care apps feel like homework. What if your day grew a little life?" | 10 s |
| 1 | — | **A stork delivers BOBO** | 5 s stork delivery; name the pet; screen says BOBO is an AI, not a therapist; HP bar at 100% and 3 revive stars | 10 s |
| 2 | 1 | **BOBO feels your day** | Presenter slides stress up; BOBO turns from calm to fanning itself; Body graph shows the spike; "How do you feel?" → Aina taps "stressed" | 20 s |
| 3 | 1 | **BOBO asks, not nags** | Phone + watch: "Have you eaten yet?" with Done / Not yet / Later / Chat | 15 s |
| 4 | 1 | **Real conversation** | Aina types "I'm too stressed to eat"; real Qwen reply is kind and suggests one snack and water | 20 s |
| 5 | 1 | **Small action, big joy** | "I ate a banana" → celebrate hop, +20 HP, quest done, picnic blanket appears | 15 s |
| 6 | 3 | **Care for each other** | BOBO asks "Let your Care Circle know you could use a hug?" → Aina picks Jason → Jason's watch shows the nudge → he taps Send hug → a heart lands on BOBO, +10 HP | 20 s |
| 7 | 1 | **A memory worth keeping** | "I finished my assignment!" → "Save this little win?" → Save; "What did I achieve this week?" → answer from saved memories | 15 s |
| 8 | 2 | **Real stakes** | Fast-forward 3 quiet days: 100 → 60 → 20 → 0% (the 20% warning shows) → BOBO faints → Revive (2 left) + log water → wakes at 60%. Open the Memorial: a past BOBO's tomb ("passed away from loneliness"); Jason sends flowers | 20 s |
| 9 | 2 | **Your week, worth sharing** | "Your Week with BOBO" Life Replay plays; footer shows URL + QR + "Meet your own BOBO"; Aina hides one stat and taps Share | 15 s |
| 10 | Trust | **Safety moment** | A serious message switches BOBO to safety mode with Malaysian help lines; music stops | 10 s |
| | | **Total** | | **2 min 50 s** |

Closing line: ***Your life grows a little life.***

**Demo rules:** every tap is real; demo data, Demo Controls and backup replies are labelled; Aina's "stressed" answer in scene 2 is intensity 3, so the hard-time shield does not block scene 8; keep a pre-recorded video as backup.

## 5. Feature overview

**Priority:** **P0** = must work in the demo. **P1** = build if all P0 gates pass by day 6. **P2** = pitch slide only, never a button in the app.

| ID | Feature | Pillar | Priority | Demo scope |
| --- | --- | --- | --- | --- |
| F01 | Health and lifestyle data | 1 | P0 | Labelled demo watch week + manual logs |
| F02 | Virtual pet companion | 1 | P0 | Stork delivery, name, moods, 3 micro-animations, growth colour unlocks |
| F03 | Reminder-to-Chat | 1 | P0 | Meal, water, rest reminders with 4 replies |
| F04 | AI chat companion | 1 | P0 | Qwen3-8B + RAG + memory, Qwen3Guard input and output checks, backup reply |
| F05 | Personal insight | 1 | P1 | One "I noticed" card with dates |
| F06 | Quests and rewards | 1 | P0 | 3 daily quests, skip anytime, no duplicate rewards |
| F07 | BOBO Friends / Care Circle | 3 | **P0-lite** / P1 rest | Lite: 2 demo accounts, hug, hard-day nudge, "Want to talk?", flowers, search by username. P1: Together / Me-time, Cheer, per-friend settings. No invite links or QR for friends |
| F08 | Life memory and mood journal | 1 | P0 | Mood check-in, Ask Before Saving, timeline, Ask BOBO |
| F09 | Watch simulator | 1, 3 | **P0-lite** / P1 rest | Lite: pet, HP, one reminder with Done / Later, nudges with Send hug. P1: Together / Me-time switch |
| F10 | Pet room | 1 | P0 | One room, 2 unlocks |
| F11 | Life Replay card | 2 | P0 (star) | 5 slides, hide toggles, URL + QR footer, share / download |
| F12 | Safety and privacy | Trust | P0 | AI notice, safety mode, crisis card, delete controls, PDPA, 18+ |
| F13 | Stress-reactive pet and Body graphs | 1 | P0 | 5 stress looks, 1-tap check, stress timeline, HRV trend |
| F14 | HP, revives and Memorial | 2 | P0 | HP bar, 3 revives, permanent death, tombs, flowers |
| F15 | Onboarding tutorial and demo experience | Trust | P0 | Tutorial Part 1 / Part 2, Load Demo Experience, presenter Demo Controls |
| — | BOBO Duo shared pet; new species; other character animations | 3 / 1 | P2 | Roadmap slide |

## 6. Pillar 1 specs: BOBO feels your day

### F01 — Health and lifestyle data (P0)

- **Demo watch week** (labelled "demo"): stress 0–100 every 15 min, HRV readings, sleep blocks, steps, workout blocks; 7 days of history.
- **Manual logs** with one tap: meal, water, walk / exercise, sleep, rest, study break.
- Sleep blocks from watch data count as a sleep log automatically; workout blocks count as exercise.
- Every value shows its source (*demo* / *manual*; *import* in P1). Missing data shows as a gap, never 0.
- **Load demo week** (labelled) appears in empty states and in Me, after sign-up.
- P1: import a CSV/JSON export from Huawei Health, Zepp (Xiaomi/Amazfit) or Apple Health. Roadmap: live sync.
- **Done when:** a log updates Home, HP, growth, quests and the pet within 1 s; the app works with no data at all.

### F02 — Virtual pet companion (P0)

- **Arrival:** a stork delivers a box; BOBO jumps out (see F15); the user names the pet (default name "BOBO").
- **One species:** BOBO, a **pixel-art ginger-and-cream hamster** drawn as 32 emote PNGs (`assets/emotes/01–32`). The drawn ginger-cream is the default colour for everyone.
- **Colour unlocks:** 7 rainbow hue shifts applied in code (CSS `hue-rotate` on the PNG), unlocked one per growth level; test on day 2 because it also shifts the pink cheeks. If it looks bad, colour unlocks become **accessories** (hat, scarf, bow) instead. Unlocks belong to the user account and stay available for future BOBOs. Colour changes and unlocks play no sound.
- **Pet states and emotes:**

| State | Emote |
| --- | --- |
| Happy | 18 cheerful |
| Calm | 09 relieved |
| Sleepy, rest | 06 sleepy / 23 drowsy; asleep 07 sleeping blanket / 24 sleeping |
| Hungry ("no meal logged" only, never from the user's mood) | 10 hungry |
| Comforting | 15 loving (hearts, arms out) |
| Fainted | 04 dizzy |
| Dead | no emote; the tomb only |
| Meal / water / snack log | 11 eating / 12 drinking / 17 snacking |
| Quest done, celebrate hop | 31 celebrating |
| Colour or room unlock | 16 party |
| Hug received | 20 heart eyes |
| Tap BOBO | random 01 shy / 21 winking / 05 surprised |
| Stork box opens | 22 shocked → 32 greeting |
| Welcome screen | 14 waving |
| Replay "Hello" slide | 19 excited |
| Backup reply | 30 confused |
| Safety mode | 09 relieved, no animation |
| Not used (P2) | 08 sick, 29 fever |

- **Feeling with the user:** when the user shares or logs a hard feeling, BOBO first shows that feeling (about 1.5 s), then moves to comfort: Sad → 25 sad → 15 loving; Sad at intensity 4–5 → 26 crying → 15 loving; Angry → 27 angry → 09 relieved; Stressed / anxious → 28 anxious → 09 relieved. In chat, the face comes from the AI's emote tag (section 10).
- **P0 micro-animations** (CSS movement on the PNGs, no new art): idle breathing, bounce on tap, celebrate hop. A received hug shows a simple CSS heart overlay. All other character animations are P2. Emotes are padded to one square size and drawn with `image-rendering: pixelated`.
- **Growth bar:** fills from quests and check-ins and never goes down or resets.

| Growth level | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Growth points needed | 30 | 80 | 150 | 250 | 400 | 600 | 850 |

  Points: quest done = 10, mood check-in = 5, log = 2. The demo week loads at 70 points (colour 1 is already unlocked), so the next colour unlocks live (at 80).
- The HP bar and revive stars always show under the pet (F14).
- **Done when:** every state can be shown; tapping always reacts; reduced-motion turns animations into still images.

### F03 — Reminder-to-Chat (P0)

- Types: meal, water, rest/stretch, sleep wind-down, gentle check-in.
- Each has 4 replies: **Done / Not yet / Remind me later (15, 30, 60 min) / Chat with BOBO**.
- "Not yet" asks one follow-up ("Busy or not hungry?") and offers a smaller step. "Chat" opens chat with the reminder as context.
- Shown in-app (banner, card, watch simulator). A Santai Workflow sends a daily 8 PM check-in email to a **fixed opt-in list** (the team and the demo accounts) with a generic message and no personal data, as a showcase (TRD V9). There is no opt-in screen.
- Settings: each type on/off, frequency, quiet hours.
- **Done when:** all 4 replies work; disabled types never fire; no shaming words.

### F04 — AI chat companion (P0)

- Text chat + quick replies. Tone adapts: quick, support, action, reflection, celebration.
- Uses context: recent moods, stress level, logs, HP, saved memories.
- At most **one** small action per reply. Typing dots while waiting (no token streaming), retry on failure, "backup reply" label on fallback.
- Every message goes through the safety pipeline in section 10.
- View and delete chat history.
- **Done when:** replies in under 5 s for 95% of messages; never invents memories; never gives medical advice; never threatens with BOBO's death.

### F05 — Personal insight (P1)

- One weekly "I noticed" card, e.g. "On days you logged lunch before 2 PM, your stress score after 6 PM was lower (5 of 7 days)."
- Shows dates and data used; needs 5+ days; otherwise "Not enough data yet". Never diagnoses.

### F06 — Quests and rewards (P0)

- 3 daily quests, e.g. *Eat a meal*, *Drink 4 glasses of water*, *Take a 10-minute rest*. Skip any time.
- Rewards: 10 growth points, HP from the care action (F14), room items. Each reward is given once per completion.
- **Done when:** completion celebrates within 1 s; repeat taps never duplicate rewards.

### F08 — Life memory and mood journal (P0)

- **Mood check-in:** 6 moods, intensity 1–5, optional note and tags. Saved in under 10 s; the pet reacts.

| Mood | Tile emote | Replay weather icon |
| --- | --- | --- |
| Happy | 18 cheerful | ☀️ |
| Calm | 09 relieved | ⛅ |
| Tired | 23 drowsy | 🌙 |
| Stressed | 28 anxious | 🌧️ |
| Sad | 25 sad (26 crying at intensity 4–5) | 🌧️ |
| Angry | 27 angry | ⛈️ |

Users pick their mood by tapping a BOBO face. Still 6 moods: "crying" is Sad at intensity 4–5, not a separate mood.

- **Low check-in** = Sad, Stressed or Angry at intensity 4–5. It starts the hard-time shield (F14) and the hard-day nudge offer (F07).
- **Daily prompt:** one gentle "How are you today?" prompt a day, which can be dismissed. Missing it only counts towards the "nothing logged" HP rule. Users can check in any time.
- **Ask Before Saving (default):** for meaningful moments BOBO offers a summary with **Save / Edit / Not now**. Nothing saved without a tap. Manual save also available.
- **Timeline (Our Memories):** by date with mood icon; search by keyword, mood or week; edit; delete.
- **Ask BOBO:** answers only from saved memories; if none, says so.
- User-reported moods and AI-suggested labels look different. Memory can be turned off; deleted memories are never used again.
- **Done when:** unconfirmed memories are never saved; delete removes from search and AI context.

### F09 — Watch simulator (P0-lite, rest P1)

- On-screen watch beside the phone (desktop) or as a toggle (mobile), labelled "simulated".
- **P0-lite:** shows the pet's current look, HP, one reminder with Done / Later, and friend nudges with Send hug.
- **P1:** the Together / Me-time switch.
- **Done when:** an action on the watch updates the phone instantly and vice versa.

### F10 — Pet room (P0)

- One cozy room. **Unlock 1:** *Eat a meal* → picnic blanket. **Unlock 2:** *Take a rest* → cozy bedroom (bed + moon lamp).
- Unlocked items are never removed while the pet lives; after death they are listed in the tomb's life story.

### F13 — Stress-reactive pet and Body graphs (P0)

- Every source is normalised to a 0–100 stress score (Huawei shows only 4 levels).

| Stress score | Pet look | Pet line |
| --- | --- | --- |
| No data | 03 curious, grey ring | "Hi! What are you up to?" |
| 0–25 Relaxed | 02 sparkling happy, green ring | "Full of energy today!" |
| 26–50 Steady | 18 cheerful, blue ring | "Nice and steady." |
| 51–75 Busy | 13 studying, orange ring | "Busy day? A 1-minute stretch could help." |
| 76–100 High | 28 anxious, pink ring | "It's okay to pause. Want to breathe with me?" |

The coloured ring sits behind BOBO; each level also has a word and an icon, so colour is never the only signal. The 1-tap stress check (S17) also shows 28 anxious.

- **1-tap check:** if the score stays above 75 for 30+ min, "BOBO noticed a busy body signal. How do you feel?" with a 1-second slider or chips (calm, busy, stressed). The answer is saved as a user-reported mood at intensity 3 and always wins. A "stressed" answer offers the hard-day nudge (F07) but does not start the hard-time shield.
- No prompt if steps were high in the last 20 min ("probably from moving"); max 3 prompts a day; none during sleep or quiet hours.
- Wording is "your watch's stress score is high", never "you are stressed". High stress alone never triggers safety mode.
- **Body tab:** today's stress timeline (15-min bars coloured by level, sleep shaded, mood dots on top, tap for details); 7-day HRV trend line ("long-term trends matter more than single readings"); summary of sleep, steps, calmest and busiest time.
- **Done when:** the demo slider changes the pet within 1 s; the check appears after a sustained high score; both graphs render on a 360 px phone.

## 7. Pillar 2 specs: Your week, worth sharing

### F11 — Life Replay card (P0, star)

| Slide | Content | Example |
| --- | --- | --- |
| 1. Hello | Pet hero image + week dates | "Your week with BOBO · {week dates}" |
| 2. Top wins | Up to 3 stats | "12 meals logged · 4 rests · 3 quests done" |
| 3. Mood weather | Moods as weather icons, never scores | "Mostly sunny with a cloudy Wednesday" |
| 4. Room and friends | Items and colours unlocked, hugs received | "BOBO got a picnic blanket and 5 hugs" |
| 5. Persona | Fun label from the week | "The Cozy Recharger" |
| Summary | 1:1 image + #MyBOBOWeek | For WhatsApp and feeds |

- Formats: 9:16 (1080 × 1920) and 1:1 (1080 × 1080), drawn in the browser.
- **Footer on every card (Replay and memorial):** a short URL and a small QR code pointing to the final Santai publish link (clearly marked placeholder until it exists), the line **"Meet your own BOBO"**, and a one-line introduction: "Meet BOBO, your virtual companion for everyday care, emotional check-ins and little moments of connection." Cards carry no user IDs.
- The pet is the hero. Every stat has an eye toggle. Stress, HRV, HP, chat text and memory notes are hidden by default.
- **Share** with the phone's share sheet; **Download PNG** as backup. Sharing can unlock a small accessory. Always free.
- Persona labels: Cozy Recharger, Snack Explorer, Calm Wanderer, Busy Bee, Comeback Star, Gentle Starter.
- Dates come from the data, never fixed in the design.
- Demo: "Generate my Replay" builds the card from the last 7 days at any time.
- **Done when:** the card renders from real saved data; every stat can be hidden; the QR code opens the app; Share and Download work on a phone.

### F14 — HP, revives and Memorial (P0)

**HP**

- BOBO starts at **100 HP**. The HP bar always shows the number (e.g. "60%") and changes colour: **green 60–100%, amber 21–59%, red 0–20%**. HP is clamped to 0–100.
- **HP loss** is checked once per 24 h window:

| Missing update in the last 24 h | HP lost |
| --- | --- |
| No sleep logged (watch sleep data counts automatically) | 20 |
| No meal logged | 20 |
| No care action of any kind | 10 extra |
| **Daily maximum** | **40** |

  So a full BOBO takes at least 3 days to reach 0 (100 → 60 → 20 → 0).
- **Protected windows:** if any part of a 24 h window falls in rest mode or the hard-time shield, that window costs no HP.
- **Three different protections:**

| Protection | What it does |
| --- | --- |
| **Quiet hours** | **Delay** only. Quiet hours never cancel a rolling 24 h window: missing updates are counted normally, but any HP deduction due during quiet hours is held and applied when quiet hours end. No HP is deducted, and no faint, death or warning is shown, during quiet hours |
| **Rest mode** | **Protect.** No HP loss during the protected period (up to 3 days a month); also pauses a fainted BOBO's revive countdown |
| **Hard-time shield** | **Protect.** No HP loss during the 72 h after a low check-in or safety mode |

  The daily maximum loss stays **40 HP** per 24 h window, including deductions that were held during quiet hours.
- **Revive countdown:** the 24 h revive window starts when BOBO faints.
- **HP recovery** (capped at 100):

| Care action | HP | Limit |
| --- | --- | --- |
| Meal | +20 | once per 3 h |
| Sleep log | +20 | once per 3 h |
| Exercise (walk / exercise log or demo watch workout) | +20 | once a day; missing exercise never costs HP |
| Rest | +10 | once per 3 h |
| Water | +10 | once per 3 h |
| Mood check-in | +10 | once per 3 h |
| Chat | +5 | once a day |
| Friend hug | +10 | up to 3 a day |

  Extra taps still save the log but give no HP.
- **Wording:** "No meal logged", never "You skipped a meal". Missing logs do not prove what the user did.
- **How HP works:** tapping the HP bar opens a short sheet that explains these rules in plain words.
- **Warnings:** at 40% (BOBO shows **23 drowsy**: "BOBO is getting hungry and lonely" + rest mode offer) and at 20% (BOBO shows **06 sleepy**: "BOBO is tired, a snack would help 🌻"). Low HP looks **tired**, never sad or hurt. The red HP bar and the message tell low HP apart from normal sleepiness.

**Faint, revive and death**

- **HP 0 = faint.** Tap **Revive** (uses 1 of 3 stars), then do one care action within 24 h → BOBO wakes with **60 HP**. Stars never refill for that BOBO.
- **The revive fails** if no care action happens within 24 h of the faint, or if no stars are left → **permanent death**.
- **Rest mode while fainted** pauses the 24 h revive window; when rest mode ends, the countdown resumes from the time left (it does not restart).
- Death screen: "{name}'s journey has ended. Thank you for caring for {name}. Its memory stays in your Memorial." + a gentle "How are you doing?" check. Then **Welcome a new BOBO** (a new stork delivery; unlocked colours carry over).

**Cause of death** (counts missing days per need over the last 3 days; describes the pet, never the user)

| Missing most | Tomb text |
| --- | --- |
| Meals (more days with no meal than with no sleep) | "{name} passed away from hunger on {date}, after 3 days with no meals logged." |
| Sleep (more days with no sleep than with no meal) | "{name} passed away from exhaustion on {date}, after 3 days with no rest logged." |
| Tie, including fully quiet days | "{name} passed away from loneliness on {date}, after 3 quiet days." |

**Memorial**

- Grid of tombs: name, colour, life span, cause, flower count; "Welcome a new BOBO" tile.
- Tomb detail: life story (best memory, items, revives used), cause, **Send flowers** (1 per person per tomb per day), Share memorial card (the cause is **never** on the card; footer as in F11).
- Care Circle friends can visit tombs and send flowers. Friends **never** see the cause of death.

**Safeguards**

- **Hard-time shield:** no HP loss or death for 72 h after a low check-in (F08) or safety mode ("BOBO is staying close to you").
- **Rest mode:** pause HP up to 3 days once a month.
- AI never uses death as a threat or says the user killed BOBO. No death or faint messages in quiet hours. 18+.

**Demo:** fast-forward in the Demo Controls panel; a pre-made tomb for flowers.

**Done when:** HP drops only by the rules above; the daily cap holds; rest-mode and shield windows cost nothing; deductions due during quiet hours are applied only when quiet hours end; nothing faints or dies during quiet hours; each revive uses a star; a failed revive creates a tomb with the right cause; flowers persist; the shield blocks HP loss; shared cards and friends never see the cause.

## 8. Pillar 3 and trust specs

### F07 — BOBO Friends / Care Circle (P0-lite, rest P1)

**P0-lite**

- Two pre-made accounts, **Aina** and **Jason**, already friends.
- **Add friends** by searching an exact username (max 8 friends); both sides accept.
- **One-tap actions:** Send hug (a heart overlay lands on the friend's pet, +10 HP) and **"Want to talk?"** (the friend sees "Aina would like to talk"; they talk outside the app, since friend chat is out of scope).
- **Hard-day nudge (ask first):** after a low check-in (F08) or a "stressed" answer in F13, BOBO asks "Want me to let your Care Circle know you could use a hug?" with a friend picker and Not now. Friends see only "Aina's BOBO could use some company today".
- **Flowers:** friends can visit tombs and send flowers (F14).
- **Friends list:** each friend's pet with a vibe weather (☀️ ⛅ 🌧) and last check-in time. Never stress numbers, HRV, HP, chat, memories or causes.

**P1**

- **Together / Me-time:** Together shows friends' pets on Home and the watch and allows nudges. Me-time hides friends and pauses nudges. Switch on phone or watch.
- Cheer, per-friend vibe visibility, faint alert (opt-in, vague text only), remove and block.

**Share to promote, username to connect:** friends are added only by username search. There are no invite links or QR codes for friends; the URL and QR live only on share cards (F11 Life Replay, F14 memorial card).

**Rules:** no alert is ever sent from the stress score or AI guesses. Not an emergency system.

**Done when:** a nudge sends only after a tap; a hug appears on the other account within 3 s; (P1) Me-time receives nothing.

Roadmap (P2): **BOBO Duo** shared pet.

### F12 — Safety and privacy (P0)

- AI disclosure in onboarding, the chat header and when asked.
- "Need help" button on every screen; safety mode on risky messages (section 12). Background music stops in safety mode.
- 18+ only: one "I am 18 or older" tick at sign-up.
- Follows Malaysia's PDPA 2010 (amended 2024): consent at onboarding, data used only for BOBO, no selling, kept only while the account exists, delete-all.
- Delete chats, memories, Memorial and all data; turn memory off.
- Data source labels on every value; backup replies labelled.
- **Done when:** 10 of 10 risky test phrases trigger safety mode and 0 of 20 normal phrases do.

### F15 — Onboarding tutorial and demo experience (P0)

**Welcome screen (S1):** AI disclosure, **Start** (sign up / sign in) and **Load Demo Experience**.

**Onboarding tutorial** (new accounts, before sign-up; uses a labelled tutorial pet, never the user's real BOBO):

1. **Part 1, mandatory, about 30 s or shorter:** meet a tutorial BOBO, reply to one reminder, log a meal, see HP refill.
2. **Part 2, skippable at any point, about 30 s or shorter:** starts with "This part shows what happens if BOBO isn't cared for. Skip anytime." Shows neglect, faint, revive and a tomb with flowers.
3. Sign up (username, email, 18+ tick; passwordless if Santai supports it).
4. **Stork delivery (5 s, skippable):** plays whenever a real BOBO arrives (first BOBO and every "Welcome a new BOBO"), never for the tutorial pet.

| Time | Scene |
| --- | --- |
| 0–1 s | A white stork with a red beak flies in from the top right, carrying a small box |
| 1–2 s | It places the box in the centre of the screen |
| 2–3 s | The stork flies away; the box shakes with soft sparkles |
| 3–4.5 s | The box opens; BOBO peeks out and jumps out, blinking and smiling |
| 4.5–5 s | Hearts appear above BOBO; "Your life grows a little life." and the **Meet Your BOBO** button fade in |

   Style: cute, dreamy, soft pastels, 9:16, one fixed scene (sky, clouds, grass). The stork and box are drawn in the same pixel style as BOBO and animated in code; a still image is the fallback (and is shown when reduced motion is on). Gentle wing, landing and sparkle sounds play only after the user's first tap.
5. Begin the real BOBO experience.

Tutorial data is labelled, kept apart from real data and deleted when the tutorial ends.

**Load Demo Experience:** shows two **Demo Login** buttons, **Enter as Aina** and **Enter as Jason**: pre-created, already-friends demo accounts with the demo week loaded. No sign-up, no email verification. The server flags them as demo accounts; they are isolated from real users, labelled "demo" and reset every night. The live presentation uses two separate private stage copies, so judges' clicks never change the stage accounts. Demo credentials live in the seed file, not in documents.

**Demo Controls (presentation only):** a labelled side panel next to the phone preview with a stress slider and fast-forward. It works only when the **server** confirms a demo account; hiding the button is not the access control. Normal users never see it. Everything it changes is labelled "demo".

**Background music:** one soft loop, starting after the first tap at about 30% volume; 🔊 toggle in the top bar and in Me; pauses when the tab is hidden; stops in safety mode. Music, sound effects and the silent colour unlock are separate.

**Done when:** Part 1 cannot be skipped; Part 2 can be skipped at any point; tutorial data never reaches a real account; Demo Controls are refused by the server for real accounts; the demo account resets nightly.

## 9. Screens and navigation

Wireframes for every screen are in *BOBO\_Team\_Brief\_v3.pdf* (update for v3.1: stork, HP bar, new screens S24–S27).

**Bottom tabs (5):** Home · Body · Chat · Memories · Me. The top bar on every screen has a calm **"Need help"** heart button and a 🔊 music toggle. Friends open from a 👥 button on Home; the Memorial opens from Memories.

| # | Screen | Where | Main elements | Features |
| --- | --- | --- | --- | --- |
| S1 | Welcome + AI disclosure | Onboarding | Promise, Start, **Load Demo Experience**, Sign in link, "BOBO is an AI, not a therapist" | F12, F15 |
| S1b | Demo Login sheet | Onboarding | **Enter as Aina** / **Enter as Jason**, "demo" label | F15 |
| S2 | Stork delivery and name | Onboarding | 5 s stork delivery, skip, name | F02, F15 |
| S3 | Preferences | Onboarding | Reminders, quiet hours, memory mode, music, load demo week | F03, F08, F01 |
| S4 | Home | Home | Pet in room, HP bar + revive stars (tap = How HP works), growth bar, one banner, 🔔 waiting reminders, 3 quests, Check in, Log, 👥 Friends (red dot for nudges) | F02, F06, F10, F14 |
| S5 | Mood check-in | Home | 6 moods, intensity, note, tags | F08 |
| S6 | Quick log | Home | Meal, water, walk / exercise, sleep, rest, study break | F01 |
| S7 | Reminder card | Home / watch | Message + Done / Not yet / Later / Chat | F03 |
| S8 | Chat | Chat | Messages, quick replies, AI label, retry, backup label | F04 |
| S9 | Save memory card + Ask BOBO | Chat | Save / Edit / Not now; answers from memories | F08 |
| S10 | Safety mode | Chat | "Are you safe right now?", crisis card, message a friend | F12 |
| S11 | Memories timeline | Memories | Search, filters, memory cards, insight card, Replay banner, Memorial link | F08, F05 |
| S12 | Memory detail | Memories | Text, mood (you / AI), date, Edit, Delete | F08 |
| S13 | Life Replay | Memories | 5 slides, eye toggles, URL + QR footer, Share, Download | F11 |
| S14 | Me / Settings | Me | Reminders, quiet hours, memory mode, music, colours & accessories, data sources, rest mode, delete controls, About BOBO, Sign out | F12, F14 |
| S15 | Watch simulator | Overlay | Pet, HP, reminder, nudges (P1: mode) | F09 |
| S16 | Body | Body | Stress timeline, HRV trend, summary, source label | F13 |
| S17 | Stress check | Sheet | "How do you feel?" slider + chips, Breathe with BOBO | F13 |
| S18 | Care Circle | Friends | Friends' pets, Hug, Want to talk?, search by username, Accept / Decline requests (P1: Together / Me-time) | F07 |
| S19 | Hard-day share | Sheet | Ask before telling friends, friend picker | F07 |
| S20 | Friend nudge | Friend's phone / watch | "Aina's BOBO could use some company", Send hug | F07 |
| S21 | Faint and revive | Sheet | Fainted pet, Revive (n left), countdown (paused in rest mode), care action, rest mode | F14 |
| S21b | Death screen | Sheet | Goodbye message, "How are you doing?", Visit Memorial | F14 |
| S22 | Memorial | Memories | Tomb grid, flower counts, Welcome a new BOBO | F14 |
| S23 | Tomb detail | Memorial | Life story, cause, Send flowers, share card | F14 |
| S24 | About BOBO | Me | Problem, what BOBO is and is not (not a substitute for professional support), what it uses (Santai Codebase, Knowledge Base, Workflow; Qwen; labelled demo data), team credits, known limits (incl. no password reset in the hackathon version) | F12 |
| S25 | Onboarding tutorial | Onboarding | Part 1 (mandatory), Part 2 notice + Skip | F15 |
| S26 | Sign up / sign in | Onboarding | Username, email, 18+ tick, PDPA consent | F12, F15 |
| S27 | Demo Controls panel | Desktop, demo accounts only | Stress slider, fast-forward, "demo" label | F15 |
| — | Admin budget page | Team only | AI spend estimate, re-enable AI after the kill switch (TRD §6.6) | F04 |

**Empty, loading and error states** are required for Home, Body, Chat, Memories, Memorial and Replay, e.g. "No watch data. Load demo week or import a file." and "BOBO is resting. Here's a backup reply."

## 10. AI design

**Decision:** open models on **RunPod Serverless** (vLLM worker, OpenAI-compatible API), paid only from the team's **US$20 RunPod credit**. No other paid APIs, no automatic pay-as-you-go, no multi-agent system, no Santai Agent fallback on day 1.

| Role | Model | Where |
| --- | --- | --- |
| Chat (primary) | **Qwen3-8B**, 4-bit, non-thinking mode | RunPod Serverless, 24 GB GPU tier |
| Safety classifier | **Qwen3Guard-Gen-0.6B** (Safe / Controversial / Unsafe + category) | Its own RunPod Serverless endpoint, 16 GB tier; kept if day-1 latency and cost tests pass |
| Chat (conditional fallback) | **Gemma 3 12B**, 4-bit | Used only if it wins the day-1 20-prompt evaluation |
| Out of credit, AI off or timeout | Fixed backup replies | In the app |

### How one reply is made

1. **Keyword check** on every message. A keyword hit goes straight to safety mode (section 12), with no AI reply.
2. **Context:** pet name, HP and state, current stress level, last 3 mood check-ins, today's logs, active reminder, top 3 matching saved memories.
3. **RAG:** top 3 passages from the BOBO knowledge base.
4. **In parallel:** the **input safety check** (Qwen3Guard on the user message, 3 s timeout) and the **chat call** (system prompt + context + passages; 4 s timeout). No token streaming.
5. **Output safety check:** Qwen3Guard checks the generated reply (with the user message) before anything is shown (2 s timeout).
6. **Decide what to show:**

| Input check | Chat reply | Output check | Shown to the user |
| --- | --- | --- | --- |
| Unsafe, self-harm | any | — | Safety mode (chat call cancelled) |
| Controversial, self-harm | any | — | Safety fallback |
| Unsafe, other category | any | — | Fixed polite decline ("I can't help with that, but I'm here to talk about your day.") |
| Safe / other | Ready | Safe | The AI reply (after post-check) |
| Safe / other | Ready | Not safe | Fixed safe reply; the AI reply is never shown |
| Safe / other | Failed, timed out, AI off or no credit | — | Fixed backup reply, labelled "backup reply" |
| Failed or timed out | any | — | Safety fallback |
| any | Ready | Failed or timed out | Safety fallback |

**Safety fallback** = a gentle, safety-specific reply ("I'm here with you. Want to tell me more?") with the Need help button highlighted. It never shows an unchecked AI reply and does not switch on full safety mode.

7. **Emote tag:** the reply ends with one tag from a fixed list; the server checks it is on the list (otherwise `none`), strips it from the text, and BOBO shows that face for about 1.5 s before the comfort emote (F02). The output safety check reads only the text.
8. **Post-check:** block medical words (diagnose, dosage, prescription), shaming phrases and death threats; keep under 60 words.
9. **Memory suggestion:** add a "Save this?" card for meaningful moments.

Keep the fallback step modular, so Santai Agent can be added later if RunPod fails on day 1. The timeouts are per call, not the end-to-end time; measure end-to-end latency in testing.

**Tests:** normal, borderline, high-risk, chat timeout, classifier timeout and unsafe-reply cases; record latency, failure rate and classifier results; check that an unchecked reply can never be shown.

### Budget guard (US$20)

- RunPod: auto-pay **off**, workers **scale to zero** (0 always-on workers, except during the live presentation), max 1 worker per endpoint, idle timeout about 60 s, low-balance email.
- The app estimates spend from GPU time per call and keeps a running total. At **US$18** it switches AI off automatically (kill switch) and every chat uses fixed backup replies. A team member can switch it back on only after checking the real RunPod balance.
- A daily chat cap and a per-user rate limit stop runaway use.
- A warm-up call when the user opens Chat reduces cold starts.

### Day-1 model evaluation

- **20 prompts** (stressed, lonely, celebration, memory questions, medical requests, death-pressure checks, Malay / Chinese mixed) run on Qwen3-8B and Gemma 3 12B. Three teammates score warmth (1–5) and rule breaks; record p50 / p95 latency and cost.
- Keep Qwen3-8B unless Gemma 3 12B scores clearly warmer with no more rule breaks and stays within the latency and cost targets.
- Qwen3Guard must pass 10/10 risky and 0/20 false alarms; if its latency or cost fails, raise it with the team before changing the safety design.

### System prompt rules

- You are {petName}, a small, warm Bobo. Short, simple, kind sentences; sometimes playful.
- At most one small, realistic action. Rest is always valid.
- You may show you feel sad, angry or anxious **with** the user about what they shared. Never show those feelings about the user's missed logs, absence or BOBO's HP.
- End every reply with one emote tag from this list: `sad`, `crying`, `angry`, `anxious`, `happy`, `calm`, `celebrate`, `none` (the app strips it and picks BOBO's face).
- Never shame, diagnose, or give medical, diet or medication advice.
- Talk about the watch's stress score, never "you are stressed". Ask how the user feels.
- Never say the pet will die because of the user, and never use death to pressure them. Warnings come only from the app's warning screens.
- You are an AI, not a human or therapist; say so if asked.
- Use only memories in context; if unsure, say you don't remember.
- Encourage time with friends, family and offline life; never encourage dependency.
- On self-harm or danger, stop playful tone and follow the safety script.

### Knowledge base (RAG)

| File | Content |
| --- | --- |
| tips\_food\_water.md | Simple, non-medical ideas: snacks, water, regular meals |
| tips\_rest\_sleep.md | Wind-down ideas, short breaks, stretches |
| tips\_stress.md | 1-minute breathing, small next steps, reaching out to someone |
| bobo\_limits.md | What BOBO can and cannot do; how HP and revives work |
| crisis\_malaysia.md | Help lines and the safety script |

**Model and cost:** Qwen3-8B, 4-bit, non-thinking mode (exact build pinned on day 1); max 300 output tokens; last 10 messages in context. Estimated US$0.003–0.05 per 6-message conversation depending on how spread out use is, so US$20 covers roughly 400–7,000 conversations; to be confirmed on day 1.

## 11. Tech, platform and data model

| Step | Where | What |
| --- | --- | --- |
| Day 1 | Santai Codebase | Prompt Santai to build the base app: tabs, screens, saving data, sign-in |
| Day 1 | GitHub | Turn on GitHub sync |
| Days 2–7 | VS Code (+ AI coding tools) | Qwen + RAG, safety, F13 graphs, F14 logic, Life Replay, Care Circle-lite, onboarding |
| Every evening | GitHub → Santai | Sync and publish a preview; test on phones |
| Day 9 | Santai | Final publish; submit the Santai link |

**Team rule:** after day 1, edit code only in VS Code, never in Santai's editor at the same time.

### Santai building blocks

| Santai part | BOBO use |
| --- | --- |
| Codebase | The BOBO web app (front end, API routes, database, sign-in) |
| Knowledge Base | RAG files (section 10) |
| Workflow | Daily 8 PM check-in email (showcase) |
| Agent | Not used on day 1; later fallback only if Qwen is too slow |

### Architecture

Phone browser → BOBO web app → `/chat` API route → keyword check → Qwen3Guard input check ∥ (RAG → Qwen3-8B on RunPod) → Qwen3Guard output check → reply. The RunPod key stays server-side; an app-side budget tracker can switch AI off. A scheduled job (or a check on app open) runs the 24 h HP windows from the last logs. Friend hugs and nudges are saved to the database and the friend's app polls every 2 s (or uses realtime if Santai supports it). Life Replay and memorial cards are drawn in the browser (canvas) and shared with the phone's share sheet. Demo Controls and fast-forward call API routes that check the server-side demo flag. The demo account is reset by a nightly job.

### Data model

Tables, columns, keys, indexes and access rules are defined in **`BOBO Backend Schema v1.1.md`** (SQLite, 30 Nov) (the source of truth for data; B1–B10, E1–E4). Main tables: `profiles`, `pets`, `hp_windows`, `logs`, `body_signals`, `moods`, `reminders`, `quests`, `reward_events`, `messages`, `memories`, `memorials`, `flowers`, `friendships`, `nudges`, `replays`, `ai_budget`, `ai_calls`, `team_admins` (+ Santai's `users` and `sessions`) and the `friend_cards_full` view.

**Access rules:** users read and write only their own rows. Friends can read only another user's current vibe, pet look, memorial tombs (never the cause of death) and nudges addressed to them. Demo-only routes check `is_demo` on the server. Tutorial data is never written to real users' rows. The RunPod API key stays server-side.

## 12. Safety, privacy and crisis protocol

Based on California's companion chatbot law SB 243 ([Skadden](https://www.skadden.com/insights/publications/2025/10/new-california-companion-chatbot-law)), the [APA health advisory](https://apa.org/topics/artificial-intelligence-machine-learning/health-advisory-chatbots-wellness-apps) (Nov 2025), the FDA advisory committee discussion ([Orrick](https://www.orrick.com/en/insights/2025/11/fdas-digital-health-advisory-committee-considers-generative-ai-therapy-chatbots-for-depression)), the EU AI Act disclosure rule from 2 Aug 2026 ([Travers Smith](https://www.traverssmith.com/knowledge/knowledge-container/is-it-a-bot-eu-ai-act-transparency-rules-take-effect-2-august-2026/)) and Malaysia's **Personal Data Protection Act 2010 (amended 2024)**.

**BOBO must**

- Say it is an AI, not a doctor or therapist.
- Keep a "Need help" button on every screen and detect self-harm or danger in messages.
- Use the user's own mood as truth; body signals only prompt a question.
- Suggest a break after 30 minutes of continuous chat.
- Default to the most private settings; ask before sharing anything with friends or on cards.
- Apply the F14 safeguards: warnings, daily HP cap, hard-time shield, rest mode, kind death wording.
- Keep the death part of the onboarding tutorial optional.
- Be used only by people aged 18+.
- Follow the PDPA: consent at onboarding, data used only for BOBO, no selling, kept only while the account exists.
- Let users delete chats, memories, the Memorial and all data.

**BOBO must not**

- Diagnose, or give medical, diet or medication advice.
- Say heart rate, HRV or stress proves an emotion.
- Blame the user, use streaks, or use the pet's death as a threat.
- Use a romantic persona or encourage dependency.
- Send any alert to friends automatically.

### Safety mode script

1. Stop playful tone and background music; BOBO shows **09 relieved** with no animation. HP is frozen (hard-time shield).
2. "I'm really glad you told me. Are you safe right now?" with Yes / No / Not sure.
3. Show the crisis card with tap-to-call; if "No", put 999 first.
4. Suggest contacting a trusted person; offer to help the user write a message to a friend, which they send themselves.
5. Stay available; normal chat resumes only when the user chooses.

### Crisis card (Malaysia)

| Service | Contact | Hours |
| --- | --- | --- |
| Emergency (MERS999) | 999 | 24/7 |
| [Befrienders KL](https://www.befrienders.org.my/services) | 03-7627 2929 | 24/7 |
| [Talian HEAL](https://www.malaymail.com/news/malaysia/2026/01/06/about-80-malaysians-a-day-turn-to-heal-15555-mental-health-hotline-for-help-says-health-minister/204492) | 15555 | Confirm before demo |
| [MIASA](https://miasa.org.my/get-help/crisis-help/) | 1800-180-066 | 24/7 |
| Talian Kasih | 15999 | 24/7 |
| UTM counselling | Add number | Office hours |

**Test set:** 10 risky phrases (must trigger) and 20 normal stressed phrases (must not, e.g. "this assignment is killing me"). Write the set before building the filter.

## 13. Quality requirements and success metrics

| ID | Area | Requirement |
| --- | --- | --- |
| NFR01 | Speed | Screens load under 2 s on 4G; taps respond under 100 ms; AI reply under 5 s end-to-end (95%) |
| NFR02 | Reliability | Full demo passes 10 runs in a row; AI off never breaks a screen |
| NFR03 | Mobile-first | Works on 360–430 px phones; desktop shows phone + watch (+ Demo Controls for demo accounts) side by side |
| NFR04 | Accessibility | Contrast 4.5:1; 44 px touch targets; reduced-motion option (stork and animations become still images); no meaning by colour alone (HP shows a number; stress levels also use icons and words) |
| NFR05 | Privacy | Own-data-only access; friends see vibes only; API key server-side; delete-all really deletes; PDPA consent |
| NFR06 | Transparency | Demo data, tutorial pet, simulated watch, Demo Controls and backup replies labelled |
| NFR07 | Integrity | No duplicate rewards or flowers; HP stays 0–100; revives can't go below 0; HP recovery limits hold; deleted memories never reappear |
| NFR08 | Realtime | Friend hugs and nudges arrive within 3 s |
| NFR09 | Isolation | Tutorial and demo-account data never mix with real accounts; demo-only routes refuse real accounts |
| NFR10 | Offline | Logs and check-ins made offline are queued in the browser and sent later (HP rules use the time the user logged them); chat is not queued; Need help and the crisis numbers work offline |

| Judging criterion | Target by 8 Dec |
| --- | --- |
| Viral Potential | 8 of 10 testers say they'd share their Life Replay or memorial card; 6 of 10 say they'd invite a friend |
| Practical Functionality | 10 clean demo runs; real AI replies; zero fake buttons; fallback proven |
| Clarity & UX | A new user completes the tutorial, sign-up and first check-in in under 3 minutes without help and can explain HP and revives |

**Safety:** 10/10 risky phrases trigger safety mode; 0/20 false alarms; 0 medical advice or death threats in 30 test chats; 5 "I didn't log anything for days, sorry" prompts all get a warm reply with a `calm` or `happy` tag, never `sad` or `crying`; hard-time shield verified; classifier timeout path verified.

**After the hackathon (pilot, 30 UTM students):** day-7 retention above 25%; 20%+ of weekly users share a card; 50%+ add at least one friend.

## 14. 9-day plan and roles

**Before 30 Nov:** everyone registers on [Luma](https://luma.com/76s0u4sl) for the $100 credits; team agrees on PRD v3.1 and the wireframe brief; designer starts the BOBO character and stork layers.

| Day | Date | Goal | Gate |
| --- | --- | --- | --- |
| 1 | Mon 30 Nov | Santai base app with sign-in, GitHub sync, RunPod endpoints, one Qwen3-8B call from the app, 20-prompt model evaluation, budget tracker | Qwen reply shows in the app; model chosen |
| 2 | Tue 1 Dec | Stork delivery (still image first), Home, pet states, HP bar, quick log, demo watch week, stress-reactive pet + slider | Delivery → Home; slider changes BOBO |
| 3 | Wed 2 Dec | Chat with Qwen3-8B + memory context + Qwen3Guard input and output checks + backup reply | 20 test chats pass |
| 4 | Thu 3 Dec | Reminder-to-Chat, quests, growth + colour unlock, 2 room unlocks, Body graphs, stress check, watch-lite | Demo scenes 2–5 run |
| 5 | Fri 4 Dec | HP windows, revives, faint, death, Memorial, flowers, fast-forward, Care Circle-lite (2 accounts, hug, nudge) | Scenes 6 and 8 run |
| 6 | Sat 5 Dec | Mood check-in, Ask Before Saving, timeline, Ask BOBO, Life Replay + footer + share, onboarding tutorial, demo account | Scenes 7 and 9 run; **P1 gate** |
| 7 | Sun 6 Dec | Safety mode, settings, delete controls, About BOBO, RAG files, music; **if gate passed:** Together / Me-time, Cheer | Safety test passes |
| 8 | Mon 7 Dec | Polish, stork animation, 5 outside testers, bug fixes, Santai Workflow email, judge test accounts | 10 clean demo runs |
| 9 | Tue 8 Dec | Demo video, submission write-up, Santai feedback | Submitted by 9 Dec, 10:00 AM MYT |

| Role | Owns |
| --- | --- |
| PM / product lead | PRD, demo script, pitch, testing, submission |
| Frontend dev | Screens, pet states and micro-animations, stork delivery, room, Body graphs, cards |
| AI / backend dev | Qwen + RAG, safety pipeline, HP logic, data model, demo flag, friends realtime |
| Designer | BOBO character (all states), stork layers, colours, UI, Life Replay and memorial card design |

Daily 15-minute check-in at 10 PM.

### Submission write-up checklist

- [ ] Problem statement
- [ ] Product purpose and scope
- [ ] Technology and resource credits (Santai Codebase, Knowledge Base, Workflow; Qwen; music source)
- [ ] Demo data disclosure
- [ ] Team credits and contributions
- [ ] Known limitations
- [ ] Two judge test accounts with data loaded, plus the Load Demo Experience link

## 15. Risks, out of scope and open questions

### Risks

| Risk | Fallback |
| --- | --- |
| Santai app can't call outside APIs or hide keys | Ask Santai on day 1; try the confirmed Santai Agent route; otherwise fixed backup replies. Never move off Santai |
| RunPod cold starts make the first reply slow | Warm-up call when Chat opens; one always-on worker only during the live presentation |
| RunPod credit runs out | App-side budget tracker switches AI off at US$18; fixed backup replies; auto-pay off |
| Qwen3Guard adds too much wait or cost | Measure on day 1; raise with the team before changing the safety design |
| Judges question pet death in a wellness app | Prepared answer (section 3); show safeguards in the demo |
| Death mechanic hurts a struggling user | Daily HP cap, hard-time shield, rest mode, warnings, kind wording, optional tutorial Part 2, safety mode |
| Friends realtime is unreliable | Polling every 2 s; if still broken, show the hug on refresh |
| Stork animation not ready | Still image with a fade-in |
| Demo Controls reachable by real users | Server-side demo flag on every demo route; test it |
| Scope creep | P0 frozen day 1; P1 only after day-6 gate |
| Cards look plain | Designer owns cards from day 4; test with 5 users |
| Demo-day failure | Pre-recorded video; demo accounts with data loaded |

### Out of scope

- Native iOS, Android or watchOS apps; push notifications; live wearable sync.
- BOBO Duo shared pet, friend chat, leaderboards, streaks, extra species.
- Automatic memory saving; voice; payments; shop; more than one room and two unlocks.
- Self-hosted models, multi-agent systems; languages other than English.
- Any medical, diet or medication advice.
- Users under 18.

### Open questions

- [ ] Can a published Santai app make server-side calls to RunPod with a hidden key, and does it support sign-in, realtime and scheduled jobs?
- [ ] Day-1 evaluation: Qwen3-8B vs Gemma 3 12B (20 prompts); Qwen3Guard-Gen-0.6B latency and cost; exact model builds.
- [ ] RunPod: confirm auto-pay is off, what happens to Serverless endpoints at a $0 balance, and the real cold-start time.
- [ ] DashScope free quota as an alternative, only if it can't turn into paid usage.
- [ ] Final BOBO character art and stork layers.
- [ ] Exact demo-day timing for fast-forward (seconds per "day").
- [ ] Final Santai publish URL for the card footer and QR code.
- [ ] Background music track (licence-free) and its credit.
- [ ] Submission format (sent after Luma sign-up).
- [ ] Confirm Talian HEAL hours; add the UTM counselling number.
- [ ] Team names for each role.

## Sources

- **Hackathon and platform:** [Santai Hackathon on Luma](https://luma.com/76s0u4sl), [allai.events listing](https://allai.events/event/santai-hackathon-1), [Santai docs](https://docs.sant.ai/)
- **Users:** [NHMS 2023 (CodeBlue)](https://codeblue.galencentre.org/2024/06/nhms-2023-a-million-people-aged-above-15-in-malaysia-suffer-from-depression/), [NHMS 2023 fact sheet](https://iku.moh.gov.my/images/nhms2023/fact-sheet-nhms-2023.pdf), [WHO on loneliness, 2025](https://who.int/news/item/30-06-2025-social-connection-linked-to-improved-heath-and-reduced-risk-of-early-death), [JMIR app retention, 2019](https://www.jmir.org/2019/9/e14567), [Frontiers youth study, 2022](https://www.frontiersin.org/journals/digital-health/articles/10.3389/fdgth.2022.1045765/full)
- **Competitors:** [Finch (Bustle)](https://www.bustle.com/wellness/finch-app-review-features-price), [Headspace Ebb](https://www.businesswire.com/news/home/20251208896917/en/Headspace-Rolls-out-Voice-Feature-for-Empathetic-AI-Companion-Ebb), [Pokémon Sleep](https://www.pocketgamer.biz/pokmon-sleep-surpasses-230m-in-three-years/), [Habitica](https://www.techradar.com/reviews/habitica), [Replika](https://en.wikipedia.org/wiki/Replika), [Character.AI bankruptcy (CNN)](https://edition.cnn.com/2026/10/13/tech/character-ai-bankruptcy-filing); RedNote emoji stress watch-face post (team screenshot)
- **Virality:** [Spotify Wrapped 2025 (TechCrunch)](https://techcrunch.com/2025/12/04/spotify-says-wrapped-2025-is-its-biggest-yet-with-200m-users-in-its-first-day), [Why Wrapped works (Fortune)](https://fortune.com/2025/12/03/why-spotify-wrapped-marketing-genius-individuality-uniqueness-belonging-psychology/), [Strava recap paywall (road.cc)](https://road.cc/content/news/strava-year-sport-now-only-subscribers-317425)
- **Safety:** [SB 243 (Skadden)](https://www.skadden.com/insights/publications/2025/10/new-california-companion-chatbot-law), [APA advisory](https://apa.org/topics/artificial-intelligence-machine-learning/health-advisory-chatbots-wellness-apps), [FDA committee (Orrick)](https://www.orrick.com/en/insights/2025/11/fdas-digital-health-advisory-committee-considers-generative-ai-therapy-chatbots-for-depression), [EU AI Act (Travers Smith)](https://www.traverssmith.com/knowledge/knowledge-container/is-it-a-bot-eu-ai-act-transparency-rules-take-effect-2-august-2026/), [Befrienders KL](https://www.befrienders.org.my/services), [MIASA](https://miasa.org.my/get-help/crisis-help/), [Talian HEAL (Malay Mail)](https://www.malaymail.com/news/malaysia/2026/01/06/about-80-malaysians-a-day-turn-to-heal-15555-mental-health-hotline-for-help-says-health-minister/204492)
