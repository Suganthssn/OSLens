export type DiskAlgorithm = 'FCFS' | 'SSTF' | 'SCAN' | 'LOOK' | 'CSCAN' | 'CLOOK';

export interface DiskStep {
  stepIndex: number;
  fromTrack: number;
  toTrack: number;
  seekDistance: number;
  cumulativeSeek: number;
  isBoundary: boolean;
  isWrapJump: boolean;
  visitedPath: Array<{ track: number; isBoundary?: boolean; isWrapJump?: boolean }>;
  pendingRequests: number[];
  servedCount: number;
  title: string;
  narration: string;
}

export interface DiskSimulationResult {
  algorithm: DiskAlgorithm;
  initialHead: number;
  diskSize: number;
  direction: 'right' | 'left';
  requests: number[];
  steps: DiskStep[];
  totalSeek: number;
  avgSeek: number;
}

export function parseTrackQueue(input: string, maxTrack = 999): number[] {
  return input
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n) && Number.isInteger(n) && n >= 0 && n <= maxTrack)
    .slice(0, 30);
}

export function simulateDiskScheduling(
  requests: number[],
  initialHead: number,
  algorithm: DiskAlgorithm,
  diskSize = 200,
  direction: 'right' | 'left' = 'right'
): DiskSimulationResult {
  const maxTrack = diskSize - 1;
  const head = Math.max(0, Math.min(maxTrack, Math.floor(initialHead || 0)));
  const cleanReqs = requests.filter((r) => r >= 0 && r <= maxTrack);
  const visitedPath: DiskStep['visitedPath'] = [{ track: head }];
  const steps: DiskStep[] = [];

  steps.push({
    stepIndex: 0,
    fromTrack: head,
    toTrack: head,
    seekDistance: 0,
    cumulativeSeek: 0,
    isBoundary: false,
    isWrapJump: false,
    visitedPath: [...visitedPath],
    pendingRequests: [...cleanReqs],
    servedCount: 0,
    title: `Head at ${head}`,
    narration: `${algorithm} starts at cylinder ${head} (${cleanReqs.length} requests, range 0–${maxTrack}${
      algorithm === 'FCFS' || algorithm === 'SSTF' ? '' : `, direction ${direction}`
    }).`,
  });

  let current = head;
  let cumulative = 0;
  let servedCount = 0;
  const pending = [...cleanReqs];

  const moveTo = (
    target: number,
    isBoundary: boolean,
    isWrapJump: boolean,
    title: string,
    narration: string
  ) => {
    const dist = Math.abs(target - current);
    cumulative += dist;
    visitedPath.push({ track: target, isBoundary, isWrapJump });
    steps.push({
      stepIndex: steps.length,
      fromTrack: current,
      toTrack: target,
      seekDistance: dist,
      cumulativeSeek: cumulative,
      isBoundary,
      isWrapJump,
      visitedPath: visitedPath.map((p) => ({ ...p })),
      pendingRequests: [...pending],
      servedCount,
      title,
      narration,
    });
    current = target;
  };

  const serveList = (list: number[], label: string) => {
    for (const target of list) {
      const idx = pending.indexOf(target);
      if (idx !== -1) pending.splice(idx, 1);
      const dist = Math.abs(target - current);
      servedCount++;
      moveTo(
        target,
        false,
        false,
        `${current} → ${target} (+${dist})`,
        `${label} moves from ${current} to ${target} (seek = ${dist}, total = ${cumulative + dist}).`
      );
    }
  };

  const leftDesc = pending.filter((t) => t < head).sort((a, b) => b - a);
  const leftAsc = pending.filter((t) => t < head).sort((a, b) => a - b);
  const rightAsc = pending.filter((t) => t >= head).sort((a, b) => a - b);
  const rightDesc = pending.filter((t) => t >= head).sort((a, b) => b - a);

  if (algorithm === 'FCFS') {
    const order = [...pending];
    serveList(order, 'FCFS');
  } else if (algorithm === 'SSTF') {
    while (pending.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      pending.forEach((track, idx) => {
        const d = Math.abs(track - current);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      const next = pending.splice(bestIdx, 1)[0];
      servedCount++;
      moveTo(
        next,
        false,
        false,
        `Nearest ${next} (+${bestDist})`,
        `SSTF chooses closest pending cylinder ${next} (distance ${bestDist}, total = ${cumulative + bestDist}).`
      );
    }
  } else if (algorithm === 'SCAN') {
    if (direction === 'right') {
      serveList(rightAsc, 'SCAN →');
      if (leftDesc.length > 0 && current !== maxTrack) {
        const d = Math.abs(maxTrack - current);
        moveTo(maxTrack, true, false, `End ${maxTrack} (+${d})`, `SCAN reaches outer boundary ${maxTrack} before reversing.`);
      }
      serveList(leftDesc, 'SCAN ←');
    } else {
      serveList(leftDesc, 'SCAN ←');
      if (rightAsc.length > 0 && current !== 0) {
        const d = Math.abs(current);
        moveTo(0, true, false, `End 0 (+${d})`, `SCAN reaches cylinder 0 before reversing.`);
      }
      serveList(rightAsc, 'SCAN →');
    }
  } else if (algorithm === 'LOOK') {
    if (direction === 'right') {
      serveList(rightAsc, 'LOOK →');
      serveList(leftDesc, 'LOOK ←');
    } else {
      serveList(leftDesc, 'LOOK ←');
      serveList(rightAsc, 'LOOK →');
    }
  } else if (algorithm === 'CSCAN') {
    if (direction === 'right') {
      serveList(rightAsc, 'C-SCAN →');
      if (leftAsc.length > 0) {
        if (current !== maxTrack) {
          const d = Math.abs(maxTrack - current);
          moveTo(maxTrack, true, false, `End ${maxTrack} (+${d})`, `C-SCAN finishes forward sweep at ${maxTrack}.`);
        }
        moveTo(0, true, true, `Wrap ${maxTrack} → 0 (+${maxTrack})`, `C-SCAN jumps back to cylinder 0 without servicing.`);
        serveList(leftAsc, 'C-SCAN →');
      }
    } else {
      serveList(leftDesc, 'C-SCAN ←');
      if (rightDesc.length > 0) {
        if (current !== 0) {
          moveTo(0, true, false, `End 0 (+${current})`, `C-SCAN finishes inward sweep at 0.`);
        }
        moveTo(maxTrack, true, true, `Wrap 0 → ${maxTrack} (+${maxTrack})`, `C-SCAN jumps back to ${maxTrack} without servicing.`);
        serveList(rightDesc, 'C-SCAN ←');
      }
    }
  } else if (algorithm === 'CLOOK') {
    if (direction === 'right') {
      serveList(rightAsc, 'C-LOOK →');
      if (leftAsc.length > 0) {
        const target = leftAsc[0];
        const d = Math.abs(target - current);
        pending.splice(pending.indexOf(target), 1);
        servedCount++;
        moveTo(target, false, true, `Wrap → ${target} (+${d})`, `C-LOOK jumps straight from ${current} to lowest pending request ${target}.`);
        serveList(leftAsc.slice(1), 'C-LOOK →');
      }
    } else {
      serveList(leftDesc, 'C-LOOK ←');
      if (rightDesc.length > 0) {
        const target = rightDesc[0];
        const d = Math.abs(target - current);
        pending.splice(pending.indexOf(target), 1);
        servedCount++;
        moveTo(target, false, true, `Wrap → ${target} (+${d})`, `C-LOOK jumps straight from ${current} to highest pending request ${target}.`);
        serveList(rightDesc.slice(1), 'C-LOOK ←');
      }
    }
  }

  return {
    algorithm,
    initialHead: head,
    diskSize,
    direction,
    requests: cleanReqs,
    steps,
    totalSeek: cumulative,
    avgSeek: cleanReqs.length > 0 ? Number((cumulative / cleanReqs.length).toFixed(1)) : 0,
  };
}
