# LOOM — Engineering Notes & Stitch Deviations

## Stitch Source of Truth
- **Project ID:** `15937979491095774562` (*Loom AI Classroom Platform*)
- **Design System:** *LOOM — Classroom Design System* (`canvas_node_node_10697730950583690521`)
- All 8 screens fetched via Stitch MCP and reproduced in React using exact colors, fonts (`Baloo 2`, `Nunito`, `Patrick Hand`), Material Symbols Outlined, radii, spacing, warm shadows, keyframes, and inline SVG Professor Loom artwork.

## Rules Verified
- **Light-mode only:** `color-scheme: light`, warm cream `#FAF5EA` paper background across all views.
- **Palette purity:** Zero dark theme, zero neon, zero lime, zero orange accents. Notebook ink picker restricted strictly to Stitch palette tokens.
- **No pricing/plans:** Zero pricing, subscription, or upgrade UI anywhere in the app.
- **Gemma 4 only:** Worker reads `GEMMA_MODEL` (and optional `GEMMA_FALLBACK_MODEL`) strictly from environment variables and rejects any non-Gemma model ID (`isAllowedGemmaModelId`). Zero hardcoded model IDs or Gemini Flash/Pro/Live calls.
- **Secrets protected:** `GEMINI_API_KEY` lives exclusively inside gitignored `apps/worker/.dev.vars` (or Cloudflare Worker secrets in production).

## Intentional Additions & Missing Stitch States
The following interactive states and tools were not standalone Stitch frames and were built in the exact same classroom design language:

1. **Slide-over `"How I Checked This"` Drawer (`CritiqueDrawer.tsx`):** Added on `/lesson` to display the persisted Phase 5 self-correction & source-quote audit log, `"Run Self-Check"`, and `"Test: Catch Unfaithful Claim"`.
2. **Slide-over `"Ask Tutor"` Chat Drawer (`TutorDrawer.tsx`):** Added on `/lesson` for Gemma 4 function-calling (`replay_scene`, `highlight`, `change_parameter`, `generate_quiz`) with quick suggestion chips and live action badges.
3. **Top-bar Stage Utilities:** Added `CC` captions toggle, voice picker, `Save`, and `Record` (WebM via `MediaRecorder`) pills matching Stitch button tokens.
4. **Draggable 50/50 Split-Screen Divider (`LessonStagePage.tsx`):** Added a vertical drag handle (`role="separator"`) between the live chalkboard and `react-konva` Quick Lesson Notes panel (32%–68% resize range on desktop).
5. **Custom Focus Duration & Honest DND Hints (`FocusModePage.tsx`):** Added custom `1–180` min input alongside Stitch's 15/25/45/60 presets, unselected initial state (`--:--`) requiring an explicit limit every session, SVG progress ring, post-session summary card, and honest browser-limitation notice (recommending OS Do Not Disturb).
6. **Honest AI-Knowledge Disclaimer (`GoalsPage.tsx`):** Added a concise note stating plans are generated from model knowledge plus any syllabus provided (no live web research claim).
7. **Offline Backup 10Q Set (`goalPipeline.ts`):** Clearly labeled `"Offline Backup Set"` fallback strictly for the starter AP Biology Cellular Respiration demo checkpoint if the upstream Gemma 4 API experiences a temporary 502/503 demand spike during a live demo.
8. **Global `ErrorBoundary` (`ErrorBoundary.tsx`):** Catches unexpected runtime errors with a warm `kind-sad` Professor Loom recovery card.
9. **Responsive Header Wrapping (`ClassroomHeader.tsx`):** On narrow/mobile widths, the streak/badge pills sit beside the logo and the 5 classroom-object nav pills wrap cleanly onto their own centered row with zero horizontal scrollbar clipping.
10. **Diagnostic Demo Routes:** `/dev/gemma-test` (Phase 2 Worker/OCR check), `/dev/mascot` (all 8 Professor Loom SVG poses), `/dev/templates` (all 10 chalkboard scene templates).

## Accessibility & Performance
- `prefers-reduced-motion: reduce` respected in both CSS keyframes and `<MotionConfig reducedMotion="user">`.
- `aria-current="page"`, keyboard `focus-visible` rings, `aria-label`s, `aria-live="polite"` captions, `role="dialog"` / `role="alertdialog"` on drawers and Emergency Exit confirmation.
- Heavy libraries are dynamically imported into separate chunks: `react-konva` (`NotebookWorkspace`), `jspdf`, `html2canvas`, and `html-to-image`.
