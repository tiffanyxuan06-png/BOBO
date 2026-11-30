# BOBO handoff v1.1

**What changed from v1 (30 Nov):** Santai built the app on **Bun + SQLite** with its own sign-in, so the Backend Schema is now **v1.1 (SQLite)**, the schema test runs on SQLite (41/41), the Stack section of `CLAUDE.md` / `AGENTS.md` is filled in, and prompts 0-A, 1-A, 1-B, 1-C, 2-A and the database references in other prompts were updated. Features and rules did not change. Use this pack, not v1.

Everything needed to start coding BOBO (Santai Hackathon #1). Design / UI files are **not** included: the design teammate owns the look.

## What's inside

| Path | What |
| --- | --- |
| `CLAUDE.md`, `AGENTS.md` | Instructions every AI coding agent reads first (same text), incl. the **mandatory skills policy** |
| `docs/` | PRD v3.1, TRD v1, App Flow v1, Backend Schema v1.1 (SQLite), Implementation Plan v1, PRODUCT.md |
| `prompts/` | 21 coding prompts, one per task, in order (see `prompts/README.md`) |
| `db/schema_test.mjs` | Local SQLite schema test (Node 22.5+, no packages): 41/41 passed on 30 Nov |
| `assets/emotes/` | The 32 BOBO pixel emotes (+ `15_original.png`) used by the code |
| `.env.example` | Environment variable **names only** |

## Not included (design teammate)

UIUX Brief, style tile and team-brief wireframes. The code uses CSS variables from one shared tokens file (prompt 1-C) so the design can be applied in one place.

## Start here

1. Clone the GitHub repo (`tiffanyxuan06-png/BOBO`; ask the team lead to add you) and copy these files into it. Don't overwrite the app's own `README.md`, `.gitignore` or `package.json`: this README can be saved as `docs/HANDOFF.md`.
2. Open the project in VS Code with Claude Code (or Copilot / Codex: they read `AGENTS.md`).
3. Run `prompts/00_master_setup.md`, then follow `prompts/README.md` in order.
4. After each prompt: check the report, test it yourself, tick **You check** in the Implementation Plan.

## Rules in one breath

Fixed scope · never show unchecked AI text · US$20 RunPod budget with a kill switch · secrets only in `.env` · own data only (PDPA) · browser never talks to the database · HP and rewards in `BEGIN IMMEDIATE` transactions · demo labelled and isolated · BOBO feels with, never at.

No secrets are in this zip. Get the RunPod key and demo passwords from the team lead privately.
