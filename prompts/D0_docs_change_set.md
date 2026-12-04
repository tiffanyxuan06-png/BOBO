# Prompt D0 · Docs change set: Chat voice modules & My 7-day report (PRD / TRD / App Flow)

**Role:** any (docs only) · **Decision:** yj, 3 Dec 2026, agreed every recommended option in the Chat & Report plan, including "timeouts: change the code to the PRD numbers".

> Paste this whole prompt into Claude Code in VS Code. One prompt at a time. Do this **before C0**: today the PRD disagrees with itself on timeouts (line ~18 says 3 s / 4 s, line ~20 says 20 s / 20 s), and C0 would have to stop.

**Before changing anything**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**. This prompt changes documents only, so the skill review is short: say which skills you found and that none of the coding skills apply, or name the one you used.
2. `git pull` to the latest `main`. This change set was written against `fbd1365`. Run `git log --oneline -1` and tell me the commit.
3. Check that the plan file exists: `docs/chat-report-plan/00_change_set_chat_report.md`. If it doesn't, **stop** and tell me (I have to copy it in first).
4. Check `docs/` for newer PRD / TRD files (for example `BOBO PRD v3.4.md` or `BOBO TRD v1.1.md`). If any exist, **stop** and tell me: the Body thread is also editing these documents, and we must agree which file gets the edits.
5. Tell me your plan in a few lines, then edit.

**Read first**

- `docs/chat-report-plan/00_change_set_chat_report.md`: the whole file. It is written in Chinese with English document text. Every entry is: document / place / **Old** text / **New** text.
- The sections it points at in `docs/BOBO PRD v3.3.md`, `docs/BOBO TRD v1.md`, `docs/BOBO App Flow v1.md`.

**How to apply it (additive, never a rewrite)**

1. Apply sections **A** (PRD v3.3), **B** (TRD v1) and **C** (App Flow v1), entry by entry.
2. For each entry, find the **Old** text in the document. Line numbers are approximate ("line ~233"); search for the text.
   - Found exactly once → replace it with the **New** text exactly as written (English).
   - "Add" entries → add the new text where the entry says, and change nothing around it.
   - Old text **not found**, or found more than once, or it has changed since `fbd1365` → don't guess. Skip that entry, carry on with the others, and list it under "Open questions".
3. Change **only** the lines the change set names. Don't reformat tables, renumber sections, fix other typos, or rewrite paragraphs nearby. A reviewer must be able to check the diff against the change set line by line.
4. Specific notes:
   - **A4:** change the care-mode note in the PRD (line ~20) and the TRD (line ~198) from `Timeouts: risk 20 s, chat 20 s, care 15 s.` to the new text, and add the "A chat call over 4 s…" sentence right after it. The 3 Dec notes on PRD line ~18 and TRD line ~196 already say 3 s / 4 s: leave them as they are.
   - **A6:** replace steps 2–8 and the decision table under "How one reply is made" with the 9 steps and the table in the change set. Keep the section heading.
   - **B1:** add the `CHAT_VOICE` row to TRD §3, and add "(not used since 3 Dec 2026)" to the purpose of `RUNPOD_GUARD_ENDPOINT_ID`, `GUARD_MODEL` and `PRICE_GUARD_PER_S`. **Don't** edit `.env.example` here: prompt C1 adds `CHAT_VOICE=off` there together with the code.
   - **B2:** replace the code sketch in TRD §6.2 with the new one; replace the `decline` / `safety_fallback` mentions in its bullets with "retired 3 Dec (old rows keep their kind)".
   - **B3:** rename §6.3 and delete only the guard bullets the entry lists. Keep the safety-net bullet (with "before the risk check") and the output-filter bullet.
   - **C3:** the App Flow section is called "§4 Special cases" in the file; add the S16r row to its loading / empty / error table.
   - **Section D (CLAUDE.md):** no change. Don't touch `CLAUDE.md` or `AGENTS.md`.
5. Don't change any code, test or `.env*` file in this prompt.

**Rules you must not break**

- Documents stay in English.
- Additive only: no whole-file rewrite, no section moved, no history removed (`PRD v3.1` stays).
- If two documents still disagree after your edits, list where; don't "fix" it by guessing.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Checks (run them, show the output)**

- [ ] `git diff --stat` shows only the three docs files changed.
- [ ] Search the three docs and show the results:
  - `Timeouts: risk 20 s` → 0 results.
  - `CHAT_VOICE` → TRD §3, §6.2, §6.5 and PRD F04 / §10.
  - `GET /api/report` → TRD §10.
  - `S16r` → App Flow §1, §3, §4.
  - `Qwen3Guard` → list every place it is still mentioned. The old history notes and the D3 decision row may keep it; F04, the §10 model table and the §10 pipeline must not.
- [ ] `bun test` still green. No code changed, so this should be the same result as before.
- [ ] A table in your report: every change-set entry (A1…A9, B1…B8, C1…C4) → applied / skipped (why).

End with the report format from `CLAUDE.md`. Put the skipped entries under "Open questions / risks".
