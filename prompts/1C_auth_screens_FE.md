# Prompt 1-C · Welcome, Demo Login, Sign up / in screens + shared tokens file

**Role:** FE · **Plan:** `docs/BOBO Implementation Plan v1.md`

> Paste this whole prompt into Claude Code (or your AI chat) in VS Code. One prompt at a time.

**Before writing any code**

1. Read `CLAUDE.md` and follow it, including the **mandatory skills policy**.
2. Do the skill review: list the skills you found, then read the `SKILL.md` of each skill named below (and any other relevant one) **before** coding. If one is missing, stop and tell me.
3. Read the document sections listed under **Read first**. Quote the rule you are implementing when it matters.
4. Tell me your plan in a few lines (files you will touch, tests you will write). Then build.

**Skills to read first:** `frontend-patterns`, `tdd-workflow`

**Read first**

- `docs/BOBO App Flow v1.md` §1 (S1, S1b, S26), Journey 1–2, §3 Onboarding buttons, §4 Access
- `docs/BOBO PRD v3.1.md` F12, F15

**Build**

0. The app is **plain HTML / CSS / JavaScript** (no React). Santai already made `public/js/views/auth.js`, the router `public/js/routes.js` and 26 placeholder pages: **extend them**, don't replace them, and keep their structure.
1. Create the **shared tokens file** `public/css/tokens.css` (loaded before `public/css/app.css`) with placeholder values the design teammate will replace: `--color-primary`, `--color-primary-soft`, `--color-bg`, `--color-surface`, `--color-ink`, `--color-muted`, `--color-secondary`, `--color-success`, `--color-warning`, `--color-error`, `--color-demo-bg`, `--color-demo`, `--font-heading`, `--font-body`, `--radius`, `--space-1` … `--space-6`. Every screen uses only these.
2. S1 Welcome (AI notice, **Start**, **Load Demo Experience**), S1b Demo Login sheet (**Enter as Aina / Jason**), S26 Sign up / Sign in (labels above fields, error under the field, button disabled until valid).
3. Route guard: signed out → S1; signed in on S1 / S26 → Home; signed in without a pet → S2 (placeholder page for now); after sign-in → Home.
4. Sign out button on the Me tab (placeholder page).

**Rules you must not break**

- Unstyled but complete: loading, error and disabled states; 44 px targets; real labels; keyboard focus.
- No hard-coded colours or fonts.
- Everything in `CLAUDE.md` → "Rules that must never break".

**Tests (write them, run them, show the output)**

- [ ] Page tests (`bun test` with a DOM helper only if the code already has one; otherwise a manual checklist): Create account disabled until both ticks and valid fields.
- [ ] Errors show under the right field with App Flow's wording.
- [ ] Visiting Home signed out redirects to S1.
- [ ] Manual on a 360 px phone: no sideways scroll.

**When you finish**

- Run every test listed above and show the real output.
- Give the report from `CLAUDE.md` (files, tests, open questions, skills discovered / used / how they helped).
- Tick the matching boxes in `docs/BOBO Implementation Plan v1.md` only for tests that really passed.
- **Stop.** Do not start the next prompt. A human must approve this one first.
