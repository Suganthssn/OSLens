export type FitAlgorithm = 'first' | 'best' | 'worst';

export interface MemoryHole {
  id: number;
  label: string;
  initialSize: number;
  freeSize: number;
  allocations: Array<{ pid: string; size: number }>;
}

export interface FitStep {
  stepIndex: number;
  activePid: string | null;
  activeSize: number | null;
  chosenHoleId: number | null;
  status: 'init' | 'allocated' | 'failed' | 'compact' | 'done';
  holes: MemoryHole[];
  unallocated: Array<{ pid: string; size: number }>;
  totalFree: number;
  narration: string;
}

export interface FitSimulationResult {
  algorithm: FitAlgorithm;
  blocks: number[];
  requests: number[];
  steps: FitStep[];
  totalFree: number;
  unallocatedCount: number;
}

function cloneHoles(holes: MemoryHole[]): MemoryHole[] {
  return holes.map((h) => ({
    ...h,
    allocations: h.allocations.map((a) => ({ ...a })),
  }));
}

export function parseSizeList(input: string): number[] {
  return input
    .split(/[\s,;]+/)
    .map((t) => Number(t.trim()))
    .filter((n) => Number.isFinite(n) && n > 0)
    .map((n) => Math.min(4096, Math.floor(n)))
    .slice(0, 10);
}

export function simulateMemoryAllocation(
  blocks: number[],
  requests: number[],
  algorithm: FitAlgorithm
): FitSimulationResult {
  const holes: MemoryHole[] = blocks.map((size, i) => ({
    id: i,
    label: `B${i + 1}`,
    initialSize: size,
    freeSize: size,
    allocations: [],
  }));
  const unallocated: Array<{ pid: string; size: number }> = [];
  const steps: FitStep[] = [];

  steps.push({
    stepIndex: 0,
    activePid: null,
    activeSize: null,
    chosenHoleId: null,
    status: 'init',
    holes: cloneHoles(holes),
    unallocated: [],
    totalFree: holes.reduce((s, h) => s + h.freeSize, 0),
    narration: `Initialized ${blocks.length} memory blocks [${blocks.map((b) => `${b}K`).join(', ')}] using ${algorithm.toUpperCase()} Fit.`,
  });

  requests.forEach((req, idx) => {
    const pid = `P${idx + 1}`;
    const candidates = holes.filter((h) => h.freeSize >= req);

    if (candidates.length === 0) {
      unallocated.push({ pid, size: req });
      const totalFree = holes.reduce((s, h) => s + h.freeSize, 0);
      steps.push({
        stepIndex: steps.length,
        activePid: pid,
        activeSize: req,
        chosenHoleId: null,
        status: 'failed',
        holes: cloneHoles(holes),
        unallocated: unallocated.map((u) => ({ ...u })),
        totalFree,
        narration: `Cannot allocate ${pid} (${req}K) — no single hole is large enough (${totalFree}K total free = external fragmentation).`,
      });
      return;
    }

    let chosen = candidates[0];
    let reason = `it is the first block with ≥ ${req}K free`;
    if (algorithm === 'best') {
      chosen = candidates.reduce((a, b) => (a.freeSize <= b.freeSize ? a : b));
      reason = `it leaves the smallest leftover gap (${chosen.freeSize - req}K)`;
    } else if (algorithm === 'worst') {
      chosen = candidates.reduce((a, b) => (a.freeSize >= b.freeSize ? a : b));
      reason = `it is the largest free hole (${chosen.freeSize}K), leaving ${chosen.freeSize - req}K`;
    }

    chosen.allocations.push({ pid, size: req });
    chosen.freeSize -= req;

    steps.push({
      stepIndex: steps.length,
      activePid: pid,
      activeSize: req,
      chosenHoleId: chosen.id,
      status: 'allocated',
      holes: cloneHoles(holes),
      unallocated: unallocated.map((u) => ({ ...u })),
      totalFree: holes.reduce((s, h) => s + h.freeSize, 0),
      narration: `Placed ${pid} (${req}K) in ${chosen.label} because ${reason}. Remaining in ${chosen.label}: ${chosen.freeSize}K.`,
    });
  });

  const finalFree = holes.reduce((s, h) => s + h.freeSize, 0);
  steps.push({
    stepIndex: steps.length,
    activePid: null,
    activeSize: null,
    chosenHoleId: null,
    status: 'done',
    holes: cloneHoles(holes),
    unallocated: unallocated.map((u) => ({ ...u })),
    totalFree: finalFree,
    narration:
      unallocated.length === 0
        ? `Done — all ${requests.length} processes allocated under ${algorithm.toUpperCase()} Fit (${finalFree}K free).`
        : `Done — ${unallocated.length} process(es) unallocated (${unallocated.map((u) => u.pid).join(', ')}); compaction could merge ${finalFree}K free space.`,
  });

  return {
    algorithm,
    blocks,
    requests,
    steps,
    totalFree: finalFree,
    unallocatedCount: unallocated.length,
  };
}
