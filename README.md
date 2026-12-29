# LOOM — AI Classroom Platform

LOOM turns any pasted textbook paragraph or page photo (any subject) into an animated, narrated chalkboard lesson led by **Professor Loom**. It also includes a freehand paper Notebook with live 50/50 split-screen notes, a Goal Calendar with exact 10-question Checkpoint Tests (80% gating), a Trophy Shelf with streaks, and a distraction-free Focus Clock.

Built strictly in light mode following **Stitch Project `15937979491095774562`** (*LOOM — Classroom Design System*), powered exclusively by **Google Gemma 4** through a Cloudflare Worker proxy.

## Architecture

- **`apps/web`** — React 18 + Vite + TypeScript + Tailwind (Stitch tokens) + Framer Motion
  - **Storage:** IndexedDB via `idb` (`lessons`, `notes`, `goals`, `checkpointTests`, `badges`, `streaks`, `settings`) — zero login required.
  - **Narration:** Browser `SpeechSynthesis` with voice picker, `0.75x–1.5x` speed, captions, and `onboundary` step sync (with word-count timer fallback).
  - **Heavy libs (lazy-loaded chunks):** `react-konva`, `jspdf`, `html2canvas`, `html-to-image`.
- **`apps/worker`** — Cloudflare Worker (`POST /api/gemma`, `GET /api/health`)
  - Holds `GEMINI_API_KEY` as a Worker secret (never reaches the browser).
  - Reads model ID strictly from env `GEMMA_MODEL` (optional Gemma 4 fallback in `GEMMA_FALLBACK_MODEL`) and **rejects any non-Gemma model ID**.
  - Enforces images-before-text ordering, JSON-only output, payload caps, restricted CORS (`ALLOWED_ORIGIN`), timeout + backoff retry, and fast failover.
- **`packages/shared`** — Zod schemas (`GemmaRequestSchema`, `ConceptGraphSchema`, `StoryboardSchema`, `SceneCritiqueSchema`, `GoalPlanSchema`, `CheckpointTestSchema`), source-quote faithfulness helpers, and Stitch palette tokens.

## Routes

| Route | Screen |
|---|---|
| `/` | Home — Classroom Entrance (live streak, saved lessons shelf, waving Professor Loom) |
| `/create` | Create Lesson (paste text or drag/upload photo with ~1600px resize, Gemma 4 OCR + Concept Graph + Storyboard + self-check) |
| `/lesson` & `/lesson/:id` | Lesson Stage (all 10 SVG chalk templates, SpeechSynthesis narration, pop quizzes, `"How I checked this"` drawer, `"Ask Tutor"` function-calling chat, WebM recording, draggable 50/50 split-screen notes) |
| `/notebook` & `/notebook/:id` | Notebook & Sketchpad (IndexedDB bookshelf, `react-konva` shapes/freehand tools, Stitch-only inks, PDF export) |
| `/goals` | Goal Calendar (weeks/exam date + optional syllabus text/photo, winding hallway timeline, honest AI-knowledge notice) |
| `/goals/:goalId/test/:checkpointId` | Checkpoint Test (exact 10 MCQs cached in IndexedDB, 80% pass gating, confetti + badge unlock on pass, explanation review + fresh retry on fail) |
| `/trophies` | Trophy Shelf (live collectible badges & streak counters) |
| `/focus` | Focus Clock (mandatory duration per session, Fullscreen API overlay, `visibilitychange`/`blur`/`beforeunload` guards, Emergency Exit, honest Do Not Disturb hint) |

Diagnostic routes for quick demo/verification: `/dev/gemma-test`, `/dev/mascot`, `/dev/templates`.

## Local Development

```bash
# 1. Install all workspace dependencies
npm install

# 2. Configure Worker secrets locally (gitignored — NEVER commit .dev.vars!)
cp apps/worker/.dev.vars.example apps/worker/.dev.vars
# Edit apps/worker/.dev.vars with GEMINI_API_KEY and your Gemma 4 model ID in GEMMA_MODEL

# 3. Start the Cloudflare Worker (http://127.0.0.1:8787)
npm run dev:worker

# 4. In a second terminal, start the frontend (http://127.0.0.1:5173)
npm run dev
```

## Verification & Build

```bash
npm run typecheck   # Typechecks @loom/shared, @loom/web, and @loom/worker
npm run build       # Builds shared types + production Vite bundle in apps/web/dist
```

## Deploying to Cloudflare

### 1. Deploy the Worker (`apps/worker`)

```bash
cd apps/worker
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put GEMMA_MODEL
# Optional fallback Gemma 4 model:
npx wrangler secret put GEMMA_FALLBACK_MODEL
npm run deploy
```

Update `ALLOWED_ORIGIN` in `apps/worker/wrangler.jsonc` to your production Cloudflare Pages URL (comma-separated origins supported).

### 2. Deploy the Web App (`apps/web`) to Cloudflare Pages

- **Root directory:** `/` (monorepo root)
- **Build command:** `npm run build`
- **Build output directory:** `apps/web/dist`
- **Environment variable:** `VITE_API_BASE_URL=https://<your-worker-subdomain>.workers.dev`
