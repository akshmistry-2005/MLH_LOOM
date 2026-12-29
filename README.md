# LOOM — AI Classroom Platform

LOOM turns any pasted paragraph or textbook photo into an animated, narrated chalkboard lesson led by **Professor Loom**. It includes a freehand paper Notebook, a Goal Calendar with 10-question Checkpoint Tests, a Trophy Shelf with streaks, and a Focus Clock.

## Structure

- `apps/web` — React + Vite + TypeScript + Tailwind (tokens mapped to Stitch project `15937979491095774562`) + Framer Motion
- `apps/worker` — Cloudflare Worker (`/api/gemma`) holding `GEMINI_API_KEY` secret and `GEMMA_MODEL` env var (Gemma 4 only)
- `packages/shared` — Shared Zod schemas, Scene DSL types, API contracts, and Stitch color tokens

## Local Development (Phase 1)

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Environment Variables (used starting Phase 2)

Copy `apps/worker/.dev.vars.example` to `apps/worker/.dev.vars` (gitignored — never commit):

```ini
GEMINI_API_KEY=your_gemini_api_key_here
GEMMA_MODEL=your_gemma_4_model_id_here
ALLOWED_ORIGIN=http://localhost:5173
```

## Production Deploy (Cloudflare)

- **Worker:** `npm --workspace=apps/worker run deploy` (after setting `wrangler secret put GEMINI_API_KEY` and `GEMMA_MODEL`)
- **Web:** Build with `npm run build` and deploy `apps/web/dist` to Cloudflare Pages.
