# 07 · Testing plan

Same approach as v5: Playwright in headless Chromium, pixel comparisons with PIL, screenshots at 360 / 390 / 430. Results are simulated front-end checks only, not production verification.

## 1. Preservation (must pass before anything else)

| Test | Pass when |
| --- | --- |
| v4 and v5 folders unchanged | File hashes equal to the approved ZIPs |
| v5 regression suite on v6 | The 238 v5 checks pass on v6, except checks of the old Memories placeholder, which are replaced |
| Pixel comparison v5 vs v6 | Home, Body, Chat, More, onboarding: identical at 360 / 390 / 430 with banners hidden (as in v5) |
| Nav | 5 tabs, highlight, onboarding lock unchanged |

## 2. Memories

| Test | Pass when |
| --- | --- |
| Chat → Save → Memories | The saved win appears on top with "Just saved" and "Saved from Chat" |
| Not now | Nothing is added |
| Search | Finds title and text after 300 ms; count announced; Clear resets all filters |
| Mood filter | Shows only that mood; toggles off |
| Week filter | Monday–Sunday range; ▶ disabled on the current week |
| User vs AI mood | "You felt" and "BOBO's guess" look different (border style, not colour only); with D3 off, no guess tags exist |
| Edit | Limits 80 / 1000 enforced; mood chosen in Edit is a user mood; Cancel keeps the original |
| Delete | Keep it focused first; Esc keeps; Delete removes from timeline, search, Ask and Replay; toast shown |
| Add (if D1) | Save disabled without a title; new memory on top |
| States | Empty, loading, error, no match show official copy |
| Reload | All session memories gone, as labelled |

## 3. Ask BOBO

| Test | Pass when |
| --- | --- |
| Greeting and banner | Official copy |
| Answer with matches | Mentions only saved memories; source chips open the right memory |
| No match | Exactly "I don't remember that one. Want to tell me about it?" |
| Deleted memory | Never mentioned after delete |
| No storage | Ask turns are not added to memories and never offer Save |
| Safety | v5 safety stand-in and Need help behave as in v5 |

## 4. Life Replay

| Test | Pass when |
| --- | --- |
| Slides | 6, in official order, "n of 6", ‹ › and dots |
| Data honesty | Every number equals the demo seed or session counts; nothing appears without a source event |
| Persona | Official rule order gives the expected label for Aina (Snack Explorer) and for 3 more test weeks |
| Fallbacks | "Small steps count too", "A cozy week at home" when there is nothing |
| Private defaults | Watch stress, HRV, HP, Chats, Best memory start hidden; turning on is per line |
| Toggles | Turning a line off removes it from the slide, summary and downloaded PNG |
| Not enough | Under 3 logs + check-ins shows the official copy; after 3 the slides appear |
| PNG | Download gives 1080 × 1920 or 1080 × 1080; footer, CTA, tagline and both placeholders present; no user ID |
| Share | Uses the share sheet where available, else falls back to Download; toast |

## 5. Accessibility and responsive

- Every control has a name; 44 px targets; focus order follows reading order; dialogs trap focus and return it.
- Count line and toasts are live regions.
- Card text is real HTML on screen (readable by screen readers); the PNG has alt text in the share.
- Reduced motion: no slide or drop animation.
- No horizontal overflow at 360 / 390 / 430 except the chip row.
- Need help visible and clickable on every v6 screen, including with a dialog open.

## 6. Copy and safety rules

- Automated scan: no guilt or shaming words, no "streak", no "egg" or "hatch", tagline and CTA exact.
- Every simulated or temporary thing is labelled.

## 7. Not covered (stays open)

Real phones, Safari / iOS share sheet, a real screen reader, slow networks (U13); production safety (G1).
