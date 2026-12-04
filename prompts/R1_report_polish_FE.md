# Prompt R1 · My 7-day report polish: headline, 7-day strip, new order, wording (frontend only)

**Role:** FE · **Needs:** nothing (independent of C0 / C1; can run in parallel) · **Decision:** yj, 3 Dec 2026, agreed: the report uses **no AI text**, only rules and templates; frontend only; no API or database change.

> Paste this whole prompt into Claude Code in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review, then read the `SKILL.md` of each skill under **Skills** **before** coding. If an installed skill is missing, stop and tell me.
3. Read the sections under **Read first**.
4. `git pull` to the latest `main` (written against `fbd1365`). If `public/js/report_rules.js` no longer has `REPORT_TEXT`, `patternLines` and `basedOnText`, or `public/js/views/report.js` no longer draws intro → happier → harder → together → based, stop and tell me.
5. Tell me your plan in a few lines, then **write the tests first**, show them failing, then build.

**Skills**

- Installed (required): `frontend-patterns`, `tdd-workflow`; `/ecc:code-review` at the end.
- `dataviz`: built into Claude Code in some environments. If it is listed, read it before building the strip. If it isn't, say so and follow the strip rules below (they came from it).
- Reference reading, **not installed** (team decision 3 Dec). Open the pages if you can, and say in the report if you couldn't:
  - data-storytelling: https://skills.sh/wshobson/agents/data-storytelling (lead with the "so what"; don't pile up data). **BOBO rule wins** where it disagrees: the report never gives causes or advice.
  - humanizer: https://skills.sh/blader/humanizer/humanizer (plainer wording)

**Read first**

- `docs/chat-report-plan/02_report_polish.md`: the whole design (Chinese). This prompt repeats what you need; if the two disagree, stop and ask.
- `docs/BOBO PRD v3.3.md` F05 detail (updated by D0), D23
- `docs/BOBO App Flow v1.md` S16r rows (added by D0)
- Code: `public/js/report_rules.js`, `public/js/views/report.js`, `public/js/copy.js` (`report: { ...REPORT_TEXT, week, moment }`), `public/js/body_rules.js` (`dayTitle`, `minutesText`), `public/css/app.css` (`.visually-hidden`), `server/report.ts` (shape only: `start`, `end`, `lighter[]`, `harder[]` with `date`, `patterns.tags[]` `{group, tag, count, total}`, `patterns.sleep`, `patterns.watch`, `based_on`), `test/report_screen.test.ts`, `test/check_hardcode.test.ts`

## Build

### 1. `public/js/report_rules.js`

**`headlineText(r)`**: pure. Use the first rule that holds:

1. A tag pattern exists. Use the **harder** group's tag first, else the lighter one.
   - `count > total / 2` → `Most of your harder check-ins had “exam”.` (or `happier`)
   - otherwise → `“exam” came up in 2 of 5 harder check-ins.`

   (Team choice: "Most" only when **more than** half. Exactly half, such as 2 of 4, uses the second sentence.)
2. A sleep pattern exists → `You slept about 40 min more on happier days.` The difference is `lighter.minutes − harder.minutes`, rounded to the nearest 10 min and shown with `minutesText` once it is ≥ 60. If happier days had less sleep, say `less`.
3. A watch pattern exists → `Your watch's stress score was busy or high around 3 of 4 harder check-ins.`
4. No pattern but there are check-ins → `5 check-ins this week: 3 happier, 2 harder.` Leave out a part that is 0 (`2 check-ins this week: 2 happier.`). Use `1 check-in`, singular.
5. No check-ins → `null` (the existing empty state shows instead).

Every sentence says what showed up together. Never "because", "should", "try", "you need", or a diagnosis.

**`weekStrip(r)`**: pure. Always returns **7** items `{ date, lighter, harder }` from `r.start` to `r.end`, counted from the `date` field of `r.lighter` / `r.harder`. A day with no check-ins → `lighter: null, harder: null`, not 0. A day with only happier check-ins → `harder: 0` is fine, because it had check-ins. The frontend does **no** time-zone maths; the server's `date` is the truth.

**Wording changes in `REPORT_TEXT`**:

| Key | Old | New |
| --- | --- | --- |
| `noHappier` | No happy or calm check-ins this week. | No happy or calm check-ins yet this week. |
| `noHarder` | No tired, stressed, sad or angry check-ins this week. | No harder check-ins this week. |
| `nothing` | Nothing stood out this week. | Nothing stood out this week. That's fine too. |

`patternLines(null, basedOn)` (not enough data) becomes: `Patterns show up after check-ins on 5 different days. This week has 3 so far.` (numbers from `days_needed` / `checkin_days`). Other text stays as it is. Emoji stay (the design teammate decides them).

New text for the strip and headline goes in `REPORT_TEXT` / `copy.report` (no words hard-coded in the view; `test/check_hardcode.test.ts` checks this), for example: a headline label, a strip title ("This week"), the legend words "happier" / "harder", a no-check-ins day word, the strip's summary label `Week: 3 happier and 2 harder check-ins`, and the day detail `Tue 1 Dec: 1 happier, 1 harder` (a part that is 0 is left out, as in `Wed 2 Dec: 2 happier`; a no-check-in day reads `Tue 1 Dec: no check-ins`).

### 2. `public/js/views/report.js`: the new order

intro (week + demo badge, unchanged) → **headline** → **7-day strip** (+ hidden table) → 🔎 What showed up together → 😊 Happier times → 🌧️ Harder times → 📋 What this is based on.

The 7-day strip:
- Plain DOM, **no chart library and no new dependency**. Seven day cells, each a `<button>` (≥ 44 px target) showing the short day and the happier / harder counts. A day with no check-ins shows an empty cell, never "0".
- Tapping a cell shows its detail line (`Tue 1 Dec: 1 happier, 1 harder`) in one `role="status"` line under the strip. Only one is shown at a time.
- The strip group has an `aria-label` with the week summary. Next to it, a `.visually-hidden` `<table>` with 7 rows (date / happier / harder) for screen readers.
- Identity never by colour alone: the legend has the words "happier" / "harder". Use only CSS variables from `tokens.css` if you need any style hook; better, add class names and leave styling to the design teammate (rule 11).

Page states (keep all of them):

| State | Shows |
| --- | --- |
| Loading | "Making your report…" with `aria-busy` (unchanged) |
| Empty (0 check-ins) | Existing empty state + "How do I feel today?" button. **No** headline, **no** strip |
| Fewer than 5 check-in days | Headline uses rule 4 (counts); the strip is drawn; the together section shows the new "Patterns show up after…" text |
| Error | "Couldn't make your report." + Retry, which calls `api.report()` again (unchanged) |
| Demo data | Demo badge unchanged |

Don't change: `server/report.ts`, `GET /api/report`, Life Replay, the Body entry to `/body/report`, routes.

## Rules you must not break

- No AI text, no cause, no advice, no diagnosis, no guilt words (PRD D23, F05). Keep "Things that show up together are not always the reason. You know your week best."
- Missing data is left out, never shown as 0.
- No hard-coded colours, fonts or words in views (rule 11, `check_hardcode`).
- Everything in `CLAUDE.md` → "Rules that must never break".

## Tests (write first; extend `test/report_screen.test.ts`; show the output)

- [ ] `headlineText`: one test per rule (5); "Most" at 3 of 5, not at 2 of 4; sleep "more" and "less"; singular "1 check-in".
- [ ] Banned words: every headline output and every `REPORT_TEXT` value contain none of `because`, `should`, `try`, `you need`, `diagnos`.
- [ ] `weekStrip`: always 7 days in order `start…end`; an empty day → `null, null`; counts match the input dates.
- [ ] Screen: with data, the section order is headline → strip → together → happier → harder → based; the hidden table has 7 rows; the strip has an `aria-label`; tapping a cell updates the status line.
- [ ] Empty state: no headline and no strip; the check-in link `/home/mood` is still there.
- [ ] Error → Retry → success still works (update the existing test's text: "Not enough data yet" becomes "Patterns show up after").
- [ ] `test/check_hardcode.test.ts` green; `bun test` all green.

## Report also

- A short manual check: `bun run dev`, sign in with the demo account, open Body → My 7-day report. Say whether you saw the headline and the strip, and whether, with the dev server stopped, Retry shows the error and then works after restarting it. If you can't run it, say so.

End with the report format from `CLAUDE.md`.
