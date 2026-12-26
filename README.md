# OSLens — Operating Systems Visualizer & UCS2402 PYQ Workbench

100% client-side, zero-backend, zero-Docker open-source web application for mastering Operating Systems through interactive step-by-step simulations, gamified practice, concise study notes, and PDF-verified SSN College of Engineering `UCS2402` exam papers.

## Highlights
- **Split-Screen Level Workspaces:** Editable inputs, `Prev` / `Play/Pause` / `Next` / `Reset` playback (`0.5x`–`4x`), step scrubber, milestone progress bar, and auto-ticking mission objectives persisted in `localStorage` via Zustand.
- **Dedicated Theory Pop-ups:** `Beginner` / `Exam Mode` toggle with story analogy, core concepts, formulas, memory trick, diagram, and common exam mistakes.
- **Interactive Learning Modes:**
  - **Predict Before Reveal** (CPU Scheduling, Page Replacement, Banker’s Algorithm)
  - **Compare Mode** (run multiple algorithms side by side on the same input)
  - **What-If Sliders** (time quantum, aging interval, frame count, disk head position)
  - **Practice & Gamification** (`#/practice`): date-seeded Daily Challenge, unlimited Easy/Medium/Hard generator graded by pure TS engines, Guess the Algorithm puzzle, XP, and unlockable Badges.
- **Interview Prep (`#/interview`):** Fast-revision modules, 10 flip Flashcards, and a 60-second Rapid-Fire MCQ round.
- **Notes & Utilities (`#/notes`):** Auto-saved personal notes with Markdown export, printable one-page Formula Sheet across Units I–V, JSON progress export/import, progress reset, curated interview experiences, and free study links.
- **Offline Search (`Ctrl+K` / `⌘+K`):** Instant search across all units, formulas, and all 40 official `UCS2402` questions.
- **Installable PWA & GitHub Pages Ready:** Hash-based routing (`#/`), `public/manifest.json`, cache-first `public/sw.js`, and `prefers-reduced-motion` support.

## Official UCS2402 Question Papers Included
Only the two official SSN College of Engineering `UCS2402` PDFs are included (no invented papers):
- `src/data/paperMay2024.ts` — **April / May 2024** (`Q1–Q20`, Parts A, B, and C).
- `src/data/paperNovDec2025.ts` — **Nov / Dec 2025** (`Q1–Q20`, Parts A, B, and C).

Every question opens in `QuestionSolutionModal.tsx` with `Try First` mode, an exam answer outline matched to marks, `Mark revised` / `Bookmark`, shareable link, `Previous Q` / `Next Q` navigation, and (for numerical questions) a live pre-loaded interactive animation. The `UCS2402 Papers` view also includes filters, a timed **Mock Exam** with self-marking rubric (`/100M`), and a past-data topic frequency chart.

### PDF Verification Notes (`TODO: verify`)
- **May 2024 Q14 (Banker’s Algorithm):** Printed PDF table contains `Max < Allocation` entries (likely swapped column headers). Simulator uses swapped orientation with an explicit verification banner.
- **Nov/Dec 2025 Q17 (Disk Scheduling):** Maximum cylinder count is omitted in the printed PDF. Standard `0–199` range is assumed and labeled inside the question modal.

## Keyboard Shortcuts
- `Ctrl+K` / `⌘+K` — Open / close offline Search
- `Space` — Play / Pause active simulation
- `←` / `→` — Step Backward / Forward
- `R` — Reset active simulation
- `Esc` — Close open modal (Search, Theory, or Question Solution)

## Pure Simulation Engines (`src/engine/`)
All algorithms run deterministically in the browser as `input -> Snapshot[]`:
- `cpuScheduling.ts` — `FCFS`, `SJF`, `SRTF`, `PRIORITY`, `PRIORITY_P`, `RR` (with optional aging)
- `pageReplacement.ts` — `FIFO`, `LRU`, `OPTIMAL` (including Belady’s Anomaly detection)
- `bankersAlgorithm.ts` — Safe sequence & deadlock detection matrices
- `memoryAllocation.ts` — `First Fit`, `Best Fit`, `Worst Fit`, fragmentation & utilization
- `diskScheduling.ts` — `FCFS`, `SSTF`, `SCAN`, `LOOK`, `C-SCAN`, `C-LOOK`
- `rtosScheduler.ts` — Hard/Soft deadlines, FreeRTOS priority ticks, and priority inversion/inheritance

## Local Development & Verification

```bash
npm install
npm run dev
npm test       # Runs Vitest unit & PDF-solution parity tests
npm run build  # Type-checks (tsc -b) and builds production bundle
```

## Contributing & License
See [CONTRIBUTING.md](./CONTRIBUTING.md) and [LICENSE](./LICENSE) (MIT).
