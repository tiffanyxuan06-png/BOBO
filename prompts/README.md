# BOBO coding prompts

Run them **in this order, one at a time**. Each ends with a report and a stop; a human approves before the next. Each prompt is tagged with its role; run only yours, and agree who runs the shared ones.

| # | File | Role | Task |
| --- | --- | --- | --- |
| 00 | `00_master_setup.md` | All | Master set-up (run once per person, no coding) |
| 0-A | `0A_project_setup_PM_BE.md` | PM + BE | Project set-up and day-1 checks |
| 0-B | `0B_runpod_model_check_BE.md` | BE | RunPod connection and the day-1 model test |
| 1-A | `1A_database_BE.md` | BE | Database schema in Santai's database |
| 1-B | `1B_auth_BE.md` | BE | Sign-up, sign-in, sign-out, Demo Login (server) |
| 1-C | `1C_auth_screens_FE.md` | FE | Welcome, Demo Login, Sign up / in screens + shared tokens file |
| 2-A | `2A_hp_engine_BE.md` | BE | Time, HP engine and pets (server) |
| 2-B | `2B_logs_growth_api_BE.md` | BE | Logs, moods, HP recovery, growth and /api/me |
| 2-C | `2C_home_logging_screens_FE.md` | FE | Stork + name, Home, Quick log, Mood check-in (screens) |
| 2-D | `2D_demo_seed_controls_BE_FE.md` | BE + FE | Demo week seed, nightly reset, Demo Controls, stress looks |
| 3-A | `3A_chat_pipeline_BE.md` | BE | Chat pipeline, safety checks, backup replies, budget |
| 3-B | `3B_chat_screen_FE.md` | FE | Chat screen and basic crisis card |
| 3-C | `3C_memories_BE_FE.md` | BE + FE | Save memory, timeline, memory detail, Ask BOBO |
| 4-A | `4A_reminders_quests_watch.md` | BE + FE | Reminders, quests, room unlocks, watch simulator |
| 4-B | `4B_body_stress_check.md` | BE + FE | Body tab and 1-tap stress check |
| 4-C | `4C_faint_revive_memorial.md` | BE + FE | Faint, revive, death, Memorial, flowers |
| 4-D | `4D_care_circle.md` | BE + FE | Care Circle (P0-lite): friends, hugs, hard-day nudge |
| 4-E | `4E_life_replay.md` | BE + FE | Life Replay and share cards |
| 4-F | `4F_onboarding_states.md` | FE | Onboarding tutorial, banners, empty and error states |
| 5-A | `5A_safety_privacy.md` | BE + FE | Safety mode, Need help, rest mode, delete controls, About |
| 7-A | `7A_prelaunch_checks.md` | PM + BE + FE | Pre-launch checks (Phase 6 UI polish is the design teammate's) |

**Phase 6 (UI polish) has no prompt:** it belongs to the design teammate, who restyles the app through the shared tokens file created in prompt 1-C.

**Every prompt requires the skills policy in `CLAUDE.md`.** If an ECC skill is missing on your machine, install the ECC plugin for Claude Code first, or the agent will (correctly) stop and report it.
