# FramePulse frontend architecture

This document records the previous frontend and defines the structure for its JavaScript rebuild. The new landing page is available at `/`. Its creation panel starts a project and opens the studio. Its gallery presents example concepts. The dashboard is a preview build: it runs without the backend on sample content. The dashboard has a Motion create page at `/motion`, and the studio shows generation as a timeline in History with a stage card that changes with each stage. The routes and features below are the migration inventory.

## Route map

| URL | Previous behavior | Feature owner |
| --- | --- | --- |
| `/` | Public landing page with brand navigation, a site URL or product prompt entry point, a video example showcase, benefits, workflow, FAQ, and footer. The interrupted landing redesign introduced filterable example cards, a detail dialog, and the supplied `devault-gradient-00d7ec69.png` background with an optimized WebP derivative. | `features/landing/` |
| `/login`, `/signup` | Redirect to `/projects` with a 307 until sign-in is connected. | `app/login`, `app/signup` |
| `/projects` | **Preview build.** Dashboard with a sidebar (Motion, Film, Projects, Brands, MCP, Billing), search, All/Motion/Film filters, a Manage mode and a New Project dialog. Film opens that dialog in its mode; Motion goes to `/motion`. It lists five sample projects and any made in this browser, saved in local storage under `motionflare-projects`. | `features/projects/`, `components/layout/` |
| `/projects/[id]` | **Preview build.** Studio with a History panel (brief, task card, sources, steps, prompt box) and a Preview panel. A new project opens with a We're on it dialog in Generating and steps through Brief, Plan, Animate and Polish (Brief, Script, Generate, Polish for Film) on a 20-second clock. History reads as a timeline and the stage card changes with each stage. It then shows a preview composition and a timeline. Cancel, Start again and a follow-up message run it again. Settings change the preview at once. Export shows a notice only. | `features/project-studio/` |
| `/motion` | **Preview build.** Motion create page: a Free plan pill with Upgrade, Website and Prompt modes, a composer with Add images (up to 10), Settings (duration and aspect) and a Model picker. Make Video opens the new project's studio. An Examples row folds out to a grid with the landing lightbox and Make one like this. Pro items show a badge and open an Upgrade prompt. | `features/create/` |
| `/brands`, `/mcp`, `/billing` | Empty-state pages in the dashboard shell. | `components/layout/` |
| `/create` | Dashboard page with Website and Product modes, example inputs, a model picker, and video settings. It uploads optional images and starts a generation run, then opens the new project's studio. Accepts `?mode=website` or `?mode=product`. The interrupted landing redesign also added `url` and `prompt` prefill parameters for the corresponding modes. | Not rebuilt. `features/create/` now owns `/motion`. |
| `/costs` | Shows recorded generation costs, breakdowns by mode/model/stage/profile, estimated cloud COGS and pricing, and provider availability. | `features/costs/` |

The old dashboard layout provided sidebar navigation, a theme switch, and a local dev session badge. Theme preference used `framepulse_theme` in local storage. FastAPI already exposes signup, login, and account endpoints. The previous frontend did not provide corresponding account routes or consume a bearer token. The preview build keeps the theme switch in the sidebar and the account menu, on `motionflare-theme`. It renders its shell per page from `components/layout/` and shares app state (`UIProvider` + `ProjectsProvider` with `useReducer` + `useState` + Context) through `StoreProvider` in `store/`, mounted in the root layout, which is how the landing composer starts a project.

## Source layout

```text
frontend/
├── app/
│   ├── layout.js                  root layout: theme boot script and StoreProvider
│   ├── globals.css                theme tokens and the shared dashboard styles
│   ├── page.js                    /
│   ├── not-found.js
│   ├── login/page.js              307 to /projects
│   ├── signup/page.js             307 to /projects
│   ├── projects/
│   │   ├── page.js                /projects
│   │   └── [id]/page.js           /projects/:id
│   ├── motion/page.js             /motion
│   ├── brands/page.js             /brands
│   ├── mcp/page.js                /mcp
│   └── billing/page.js            /billing
├── features/
│   ├── landing/                   / (marketing page and composer)
│   ├── create/                    /motion: composer, Settings, Model menu and examples
│   ├── projects/                  project list and New Project dialog
│   └── project-studio/            History panel, Generating and Ready views
├── store/                         lightweight global state (useReducer + useState + Context)
│   ├── index.js                   barrel exports
│   ├── StoreProvider.jsx          root StoreProvider composition
│   ├── projects/                  projectsReducer + ProjectsStore
│   └── ui/                        uiReducer + UIStore (sidebar & mobile nav drawer)
├── components/
│   ├── layout/                    shared dashboard shell, sidebar and empty-state pages
│   └── ui/                        shared, domain-independent primitives
├── lib/                            theme hook, URL helper and the class-name helper
├── public/                         static browser assets
├── jsconfig.json
├── package.json
└── postcss.config.mjs
```

- Use JavaScript and JSX, root-level `app/` and `features/`, and Tailwind CSS through PostCSS. Route files stay thin: they compose a feature's entry component and do not use route groups. Add feature folders when rebuilding the routes they own.
- Keep route files thin. They resolve route parameters and compose feature entry components. Use Server Components by default and client components for input state, browser image processing, SSE, and the player.
- Keep feature components, hooks, validators, and API calls together. The website and product composers share one creation feature because they use the same upload and project contracts. Add subfolders only when the feature has enough files to warrant them.
- Keep the transport layer responsible for URL assembly, HTTP errors, and response handling. Keep request shapes and route-specific API functions in their feature. Use FastAPI models and its generated OpenAPI as the contract source.
- Keep the project-stage presentation, stream handling, player, editor, and export state inside the project studio feature. Use the saved project snapshot on page load and for reconciliation after reconnects. Clean up browser subscriptions and object URLs on unmount.
- Put common theme tokens in `app/globals.css` and visual primitives in `components/ui/` when there are real shared consumers. Keep marketing copy and example card content in `features/landing/`. Use cards for example concepts and show playback controls only for examples with playable media.

## Feature workflows

**Website creation.** Debounce URL preview and display the normalized domain or validation feedback. Accept a URL, optional notes, and optional image attachments. Send `source_url`, notes as `prompt`, and successful upload keys. The old attachment picker took up to two images per selection.

**Product creation.** Accept a description and up to eight photos, including drag and drop. The old frontend compressed images in a worker with a main-thread fallback, previewed and removed images locally, and offered a backdrop and lighting prompt option. Submit the description and keys from successful uploads. FastAPI requires a prompt or at least one upload key.

**Settings.** Both modes send `duration_seconds` (10–90, default 30 with presets of 15/30/45), `aspect_ratio` (`16:9`, `9:16`, or `1:1`), `language` (default `en`), `music_enabled`, `voiceover_enabled`, and `model_profile` (default `auto`). The old UI offered English, Spanish, French, German, and Japanese. Check the backend profile contract when wiring the model selector.

The Motion page at `/motion` sends the same fields. In the preview build it runs on a Free plan (`PLAN` in `features/create/data/options.js`): videos are 10 seconds, the model is Auto, the watermark stays on, and longer videos, other models, Web Search, more languages and your own music show a Pro badge and open an Upgrade prompt that points at `/billing`. The model names and rates in `features/create/data/models.js` are placeholders for the catalogue.

**Studio.** The project record exposes nullable `latest_run`, `latest_version`, and `latest_render` snapshots. The UI starts with the current run status and updates from named SSE `stage` events. Generation advances through scanning, brand extraction and vision, media staging, storyboard, scene compilation, audio and QA, then preview. Handle warnings or failures explicitly. Refresh project data and invalidate the preview URL after generation or edits. Quick Edit writes composition variables such as `brandName`, `headline`, `subhead`, `ctaText`, and `accentColor`. Follow-up messages start a new run. Export is a separate job and has its own completion, error, and download states.

In the preview build History reads as a timeline: the brief, a Create-your-video card with three numbered steps, the analysis with its source cards, then the plan, the animation and a ready line. The stage card changes its body with each stage: sources found, a Plan panel that thinks out loud and then writes its rows, sections written side by side with spinners, and a Working checklist whose running task is lit. The stage wording, task steps, thinking lines and History labels are in `features/project-studio/data/pipeline.js`. The `stage` events drive the same stage index, progress value and finished-unit counts.

**Costs.** Keep recorded cost events separate from estimated cloud COGS and tier recommendations. Provider configuration and model catalogue status come from FastAPI.

## Backend contracts

The browser talks to FastAPI (port 8000); FastAPI talks to the internal render engine (port 4100). The previous frontend used `NEXT_PUBLIC_API_URL` from `frontend/.env.local` when configured and fell back to `http://127.0.0.1:8000`. Local FastAPI CORS must allow the actual frontend origin (by default `http://localhost:3000`). Never expose provider credentials or the render service secret in the frontend.

| Contract | Request and use |
| --- | --- |
| `GET /healthz` | Backend connectivity check. |
| `POST /api/url/preview` | JSON `{ url }`; returns `normalized_url`, `domain`, and `favicon_url`. |
| `POST /api/uploads` | Multipart `file` and optional `project_id`; returns `storage_key`, `filename`, `mime_type`, and `byte_size`. |
| `POST /api/projects` | JSON `{ mode, title?, source_url?, prompt?, asset_keys?, settings?, auto_start? }`. Studio creation used `auto_start: true`. |
| `GET /api/projects`, `GET /api/projects/{id}` | Project list or one project, including recent generation, version, and render state where present. |
| `GET /api/projects/{id}/events` | SSE named `stage`; fields include `project_id`, `stage`, `progress_pct`, `status`, and optional stage metadata. The server sends an initial snapshot and keep-alives. |
| `POST /api/projects/{id}/generate` | Starts generation explicitly. `sync` defaults to `false`. |
| `PATCH /api/projects/{id}/variables` | JSON `{ variables }`; returns the updated version. |
| `POST /api/projects/{id}/messages` | JSON `{ message }`; starts a fresh generation with the follow-up instruction. `sync` defaults to `false`. |
| `GET /api/projects/{id}/bundle/{asset_path}` | Latest composition and its assets. Preview begins with `index.html` in the browser-only HyperFrames player. The old UI also offered an iframe fallback. |
| `POST /api/projects/{id}/render`, `GET /api/projects/{id}/download` | Queues the MP4 render; download returns the latest completed MP4. Render `sync` defaults to `false`. |
| `GET /api/admin/costs` | Cost summary, run aggregates, cloud estimates, and pricing recommendations. |
| `GET /api/ai/catalog`, `GET /api/ai/providers` | Model catalogue with optional category and provider status. Decision and media catalogues are exposed at `/api/ai/decision-providers` and `/api/ai/media-providers`. |
| `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me` | Account contracts. Signup and login return a bearer token and user. `/me` uses the bearer token. Account UI and project authorization need their own implementation. |

## Running the frontend

From `frontend/`, use `npm ci` to restore dependencies, `npm run dev` for the local app at port 3000, and `npm run build` to check production compilation. Run `npm start` after a build to serve the production bundle locally. Open the dev server at `http://localhost:3000`: Next.js blocks its dev resources for other hosts such as `127.0.0.1`, so the page loads there but does not respond. Add the host to `allowedDevOrigins` in `next.config.mjs` if you need it. The landing page, the Motion page and the dashboard preview run independently of the backend. `/create` and `/costs` remain in the migration inventory.

To connect the studio to the backend, replace the sample bundles in `features/projects/data/sampleProjects.js` and the timed pipeline in `features/project-studio/data/pipeline.js` with the project, SSE and bundle contracts below. The studio's views read a stage list, a stage index, a progress value and a count of finished units, which the `stage` events can drive in place of the clock.

The previous source and public assets were moved into the ignored local recovery folder `storage/frontend-before-reset-2026-12-02/`.
