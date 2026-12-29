# LOOM — Engineering Notes & Stitch Deviations

## Stitch Source of Truth
- Project ID: `15937979491095774562` (*Loom AI Classroom Platform*)
- Design System: *LOOM — Classroom Design System* (`canvas_node_node_10697730950583690521`)
- All 8 screens fetched via Stitch MCP and reproduced in React using exact colors, fonts (`Baloo 2`, `Nunito`, `Patrick Hand`), Material Symbols Outlined, radii, spacing, keyframes, and inline SVG artwork.

## Phase 1 Notes
- **Routes mapped:**
  - `/` → `1. Home — Classroom Entrance`
  - `/create` → `2. Create Lesson`
  - `/lesson` and `/lesson/:id` → `3. Lesson Stage & Split Mode`
  - `/notebook` and `/notebook/:id` → `4. Notebook & Sketchpad`
  - `/goals` → `5. Goal Dashboard & Timeline`
  - `/goals/test` and `/goals/:goalId/test/:checkpointId` → `6. Checkpoint Test (10 Questions)`
  - `/trophies` → `7. Trophy Shelf & Streaks`
  - `/focus` → `8. Focus Mode & Wall Clock`
- **No external image assets needed:** All Stitch graphics and Professor Loom poses are pure inline SVG + Material Symbols Outlined.
- **Home nav active pill:** Preserved Stitch's exact active styling (`Board` highlighted on Home/Create/Stage, `Notebook` on Notebook, `Goal Calendar` on Goals, `Trophy Shelf` on Trophies, `Focus Clock` on Focus).
- **Static interactive behaviors preserved:** All Phase 1 inline interactions (greeting cycle, sample fill, simulated generation steps, scene dots, split mode toggle, pop quiz feedback, freehand canvas + shapes, checkpoint selector, 10-question test + preview pass/fail, badge inspect toast, focus clock presets/timer/tab-leave warning/exit confirm) work directly in React state until replaced by real Gemma 4 / IndexedDB / `react-konva` / SpeechSynthesis implementations in Phases 2–9.
- **Reduced motion & light mode:** Added `color-scheme: light` and `@media (prefers-reduced-motion: reduce)` guards.
- **Strictly excluded:** No dark theme, no neon/lime/orange accents, no pricing or plan UI, no non-Gemma model calls.
