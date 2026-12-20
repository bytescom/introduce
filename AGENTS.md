# FramePulse Engineering & Agent Rules

## 1. Mandatory `.jobs/` Date-Wise Continuous Serial Logging

Every coding agent working in this repository MUST follow the `.jobs/` logging protocol:

1. **Read `.jobs/index.json` first** before starting any work to read `last_step_no`, `last_session_no`, `current_phase`, and `next_steps`.
2. **One log file per active date:** `.jobs/logs/YYYY-MM-DD.json`. Never create empty log files for idle days.
3. **Multiple sessions per day:** Append each coding session to `sessions[]` inside that day's JSON file (`session_no: 1, 2, 3...`, incrementing `global_session_no = last_session_no + 1`).
4. **Continuous global serial step numbers (`step_no`):** Never reset `step_no` to `1` across sessions or dates. Always continue from `step_no = last_step_no + 1`.
5. **Traceability & verification:** Record `files.added`, `files.modified`, `files.removed`, every `errors_encountered[]` (`error`, `root_cause`, `resolution`), and exact `verification` command + status (`passed` | `failed`) on each step.
6. **Update `.jobs/index.json`** at the end of every session with updated `last_step_no`, `last_session_no`, `last_updated`, `current_phase`, `next_steps`, and `days[]` summary/step_range.

## 2. Three-Folder Architecture Boundaries (Zero-Docker Local-First)

- **`frontend/`** — Next.js App Router with JavaScript and Tailwind CSS (Vercel deploy root). Keep root-level `app/` routes thin and colocate business UI, hooks, and API calls in `features/<feature>/`. Put shared primitives in `components/ui/` and shared theme tokens in `app/globals.css`. See [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) for the route map and backend contracts.
- **`backend/`** — Python FastAPI + SQLAlchemy 2.0 Async + LangGraph (Railway Service 1 deploy root). Keep infrastructure swappable in `src/core/` (`database.py`, `storage.py`, `events.py`), domain APIs in `src/domains/<domain>/` (`models.py`, `schemas.py`, `services.py`, `router.py`), and AI orchestration in `src/ai/`.
- **`render-engine/`** — Node.js TypeScript HyperFrames service (Railway Service 2 deploy root). Exposes internal endpoints (`/health`, `/internal/capture`, `/internal/lint`, `/internal/render`, `/internal/patch`) protected by `x-render-secret` and bounded concurrency semaphores.
- **`storage/`** — Local dev file & SQLite directory ONLY (gitignored, never deployed; replaced by Postgres + Cloudflare R2 + Redis in production via `.env`).
