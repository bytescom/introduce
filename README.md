# FramePulse — AI Marketing & Product Video SaaS

Zero-Docker, local-first monorepo combining **HeyGen HyperFrames** (HTML5/GSAP deterministic capture, lint, SDK, and Chrome `BeginFrame` + FFmpeg renderer), a **FastAPI + LangGraph** multi-model AI Decision Engine, and a **Next.js App Router** frontend.

## Monorepo Layout

- `frontend/` — Next.js App Router UI (`src/app/` thin routes + `src/features/` modules)
- `backend/` — Python FastAPI + SQLAlchemy 2.0 Async + LangGraph orchestration (`src/core/`, `src/domains/`, `src/ai/`)
- `render-engine/` — Node.js TypeScript HyperFrames capture, lint, patch, and MP4 render service
- `storage/` — Local development files & SQLite DB (gitignored, never deployed)
- `.jobs/` — Date-wise, session-wise continuous serial-step engineering logs

## Local Development (Zero Docker)

1. Copy `.env.example` to `.env` at the repo root.
2. **Backend (port 8000):**
   ```powershell
   cd backend
   uv sync
   uv run alembic upgrade head
   uv run uvicorn src.main:app --host 127.0.0.1 --port 8000 --reload
   ```
3. **Render Engine (port 4100):**
   ```powershell
   cd render-engine
   npm install
   npm run dev
   ```
4. **Frontend (port 3000):**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

## Phase 5 Benchmark & Verified COGS Matrix

Measured locally across **30 end-to-end runs** (5 public Websites + 5 uploaded Product images/prompts × 3 profiles: `free_dev`, `balanced`, `flagship`) in `159.6s` with **30/30** `@hyperframes/lint` passes, **0** concurrent API/UI probe errors (114 samples each; `/healthz` p50 `8.03 ms`, max `376.94 ms`), live `@hyperframes/sdk` patching, and Chrome `BeginFrame` + FFmpeg MP4 export (`439,825` bytes):

| Tier | Profile | Price | Included Videos | Est. Cloud COGS / Video | Gross Margin |
| --- | --- | --- | --- | --- | --- |
| Starter / Dev | `free_dev` | \$0/mo | 5 | \$0.002600 | Free Dev |
| Creator / Growth | `balanced` | \$29/mo | 30 | \$0.013306 | 98.62% |
| Studio / Pro | `flagship` | \$79/mo | 40 | \$0.347750 | 82.39% |

Run the reproducible 30-video suite with all 3 local services active:
```powershell
uv run --directory backend python scripts/run_phase5_benchmark.py
```

## Future Zero-Conflict Deployment Map

| Folder | Platform | Root Directory | Production Swaps |
| --- | --- | --- | --- |
| `frontend/` | Vercel | `frontend` | `NEXT_PUBLIC_API_URL` |
| `backend/` | Railway (Service 1) | `backend` | `DATABASE_URL` (Postgres), `STORAGE_BACKEND=r2`, `EVENT_BUS_BACKEND=redis` |
| `render-engine/` | Railway (Service 2) | `render-engine` | Private internal URL + App Sleeping |
