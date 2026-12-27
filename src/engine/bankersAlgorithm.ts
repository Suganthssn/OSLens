export interface BankerStep {
  stepIndex: number;
  phase: 'init' | 'check' | 'grant' | 'skip' | 'pass' | 'safe' | 'unsafe';
  checkingRow: number | null;
  rowStatuses: Array<'pending' | 'checking' | 'granted' | 'skipped'>;
  work: number[];
  workDelta: number[] | null;
  safeSequence: string[];
  passNumber: number;
  title: string;
  narration: string;
}

export interface BankerSimulationResult {
  processNames: string[];
  resourceNames: string[];
  allocation: number[][];
  max: number[][];
  need: number[][];
  available: number[];
  steps: BankerStep[];
  isSafe: boolean;
  safeSequence: string[];
}

export interface BankerPreset {
  id: string;
  label: string;
  description: string;
  available: number[];
  allocation: number[][];
  max: number[][];
}

export const BANKER_PRESETS: BankerPreset[] = [
  {
    id: 'classic-safe',
    label: 'Classic Safe (P0–P4)',
    description: 'Textbook Silberschatz example — safe sequence exists',
    available: [3, 3, 2],
    allocation: [
      [0, 1, 0],
      [2, 0, 0],
      [3, 0, 2],
      [2, 1, 1],
      [0, 0, 2],
    ],
    max: [
      [7, 5, 3],
      [3, 2, 2],
      [9, 0, 2],
      [2, 2, 2],
      [4, 3, 3],
    ],
  },
  {
    id: 'unsafe',
    label: 'Unsafe State',
    description: 'Insufficient available instances cause deadlock risk',
    available: [1, 1, 0],
    allocation: [
      [0, 1, 0],
      [2, 0, 0],
      [3, 0, 2],
      [2, 1, 1],
      [0, 0, 2],
    ],
    max: [
      [7, 5, 3],
      [3, 2, 2],
      [9, 0, 2],
      [4, 2, 2],
      [5, 3, 3],
    ],
  },
  {
    id: 'tight-safe',
    label: 'Tight Safe State',
    description: 'Only a narrow order allows everyone to finish',
    available: [1, 0, 0],
    allocation: [
      [0, 1, 0],
      [2, 0, 0],
      [0, 1, 1],
      [1, 0, 1],
    ],
    max: [
      [2, 1, 1],
      [3, 0, 0],
      [2, 2, 1],
      [1, 2, 1],
    ],
  },
];

function fmtVec(vec: number[]): string {
  return `[${vec.join(', ')}]`;
}

export function validateBankerMatrices(allocation: number[][], max: number[][]): string[] {
  const errors: string[] = [];
  allocation.forEach((allocRow, i) => {
    const maxRow = max[i] ?? [];
    allocRow.forEach((allocVal, j) => {
      const a = Math.max(0, Math.floor(allocVal ?? 0));
      const m = Math.max(0, Math.floor(maxRow[j] ?? 0));
      if (m < a) {
        const res = String.fromCharCode(65 + j);
        errors.push(`P${i} · ${res}: Max (${m}) is less than Allocation (${a}).`);
      }
    });
  });
  return errors;
}

export function simulateBankersAlgorithm(
  allocation: number[][],
  max: number[][],
  available: number[]
): BankerSimulationResult {
  const n = allocation.length;
  const m = available.length;
  const processNames = Array.from({ length: n }, (_, i) => `P${i}`);
  const resourceNames = Array.from({ length: m }, (_, j) => String.fromCharCode(65 + j));

  const safeAlloc = allocation.map((row) =>
    Array.from({ length: m }, (_, j) => Math.max(0, Math.floor(row[j] ?? 0)))
  );
  const safeMax = max.map((row, i) =>
    Array.from({ length: m }, (_, j) => Math.max(safeAlloc[i][j], Math.floor(row[j] ?? 0)))
  );
  const safeAvail = available.map((v) => Math.max(0, Math.floor(v ?? 0)));
  const need = safeMax.map((row, i) => row.map((val, j) => val - safeAlloc[i][j]));

  const steps: BankerStep[] = [];
  const finish = Array(n).fill(false);
  const rowStatuses: BankerStep['rowStatuses'] = Array(n).fill('pending');
  const work = [...safeAvail];
  const safeSequence: string[] = [];

  steps.push({
    stepIndex: 0,
    phase: 'init',
    checkingRow: null,
    rowStatuses: [...rowStatuses],
    work: [...work],
    workDelta: null,
    safeSequence: [],
    passNumber: 1,
    title: 'Compute Need Matrix',
    narration: `Initialized Need = Max − Allocation for ${n} processes and ${m} resource types (${resourceNames.join(', ')}). Work starts at Available = ${fmtVec(work)}.`,
  });

  let passNumber = 1;
  let progress = true;

  while (progress && safeSequence.length < n && passNumber <= n + 1) {
    progress = false;

    for (let i = 0; i < n; i++) {
      if (finish[i]) continue;

      const checkingStatuses = [...rowStatuses];
      checkingStatuses[i] = 'checking';

      const deficitParts: string[] = [];
      for (let j = 0; j < m; j++) {
        if (need[i][j] > work[j]) {
          deficitParts.push(`${resourceNames[j]}: need ${need[i][j]} > work ${work[j]}`);
        }
      }

      if (deficitParts.length === 0) {
        const beforeWork = [...work];
        for (let j = 0; j < m; j++) {
          work[j] += safeAlloc[i][j];
        }
        finish[i] = true;
        rowStatuses[i] = 'granted';
        safeSequence.push(processNames[i]);
        progress = true;

        steps.push({
          stepIndex: steps.length,
          phase: 'grant',
          checkingRow: i,
          rowStatuses: [...rowStatuses],
          work: [...work],
          workDelta: [...safeAlloc[i]],
          safeSequence: [...safeSequence],
          passNumber,
          title: `Pass ${passNumber}: ${processNames[i]} Granted ✓`,
          narration: `Need[${processNames[i]}] = ${fmtVec(need[i])} ≤ Work = ${fmtVec(beforeWork)}. ${processNames[i]} can finish and release its Allocation ${fmtVec(safeAlloc[i])}, updating Work to ${fmtVec(work)}.`,
        });
      } else {
        rowStatuses[i] = 'skipped';
        steps.push({
          stepIndex: steps.length,
          phase: 'skip',
          checkingRow: i,
          rowStatuses: [...rowStatuses],
          work: [...work],
          workDelta: null,
          safeSequence: [...safeSequence],
          passNumber,
          title: `Pass ${passNumber}: ${processNames[i]} Skipped`,
          narration: `Cannot satisfy ${processNames[i]} yet — Need ${fmtVec(need[i])} exceeds Work ${fmtVec(work)} (${deficitParts.join(', ')}). Skip it for now and check remaining processes.`,
        });
      }
    }

    if (safeSequence.length < n && progress) {
      // Reset skipped rows to pending for next pass
      for (let i = 0; i < n; i++) {
        if (!finish[i]) rowStatuses[i] = 'pending';
      }
      passNumber++;
      steps.push({
        stepIndex: steps.length,
        phase: 'pass',
        checkingRow: null,
        rowStatuses: [...rowStatuses],
        work: [...work],
        workDelta: null,
        safeSequence: [...safeSequence],
        passNumber,
        title: `Starting Pass ${passNumber}`,
        narration: `Work grew to ${fmtVec(work)} after releasing resources. Re-checking the ${n - safeSequence.length} remaining skipped process(es).`,
      });
    }
  }

  const isSafe = safeSequence.length === n;

  steps.push({
    stepIndex: steps.length,
    phase: isSafe ? 'safe' : 'unsafe',
    checkingRow: null,
    rowStatuses: [...rowStatuses],
    work: [...work],
    workDelta: null,
    safeSequence: [...safeSequence],
    passNumber,
    title: isSafe ? 'System is in a SAFE State' : 'UNSAFE State Detected',
    narration: isSafe
      ? `All ${n} processes can finish safely! Safe sequence: ⟨ ${safeSequence.join(' → ')} ⟩. Final Work = ${fmtVec(work)}.`
      : `No remaining process can be satisfied with Work = ${fmtVec(work)}. The system is in an UNSAFE state — deadlock is possible (note: unsafe ≠ guaranteed deadlock, it means safety cannot be guaranteed).`,
  });

  return {
    processNames,
    resourceNames,
    allocation: safeAlloc,
    max: safeMax,
    need,
    available: safeAvail,
    steps,
    isSafe,
    safeSequence,
  };
}
