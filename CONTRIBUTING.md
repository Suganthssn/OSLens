# Contributing to OSLens

Thank you for helping make Operating Systems interviews easier to visualize!

## Guidelines

1. **Zero Backend / Pure Engines:** All simulation logic lives as pure deterministic TypeScript functions inside `src/engine/`. Each engine returns immutable step snapshots so `Prev`, `Next`, `Play`, and timeline scrubbing stay consistent.
2. **Consistent 3-Part Workspace:** Reuse `src/components/WorkspaceLayout.tsx`, `PlaybackControls.tsx`, and `InterviewCard.tsx` for any new module or sub-tab.
3. **Interview Focus:** Keep narration concise and explain *why* the step occurred. Update `src/data/interviewQA.ts` if you add a new module.

## Local Workflow

```bash
npm install
npm run dev
npm run build   # Ensure TypeScript strict mode & Vite build pass
```

Pull requests adding classic OS topics (e.g., Multi-Level Feedback Queue, Clock/Second-Chance replacement, Reader-Writer problem, LOOK/C-LOOK disk scheduling, or inode visualization) are very welcome!
