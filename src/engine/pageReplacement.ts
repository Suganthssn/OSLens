export type PageAlgorithm = 'FIFO' | 'LRU' | 'OPTIMAL';

export interface PageStep {
  stepIndex: number;
  refIndex: number; // -1 for initial empty state
  page: number | null;
  frames: Array<number | null>;
  status: 'init' | 'hit' | 'fault' | 'cold';
  affectedSlot: number | null;
  evictedPage: number | null;
  hits: number;
  faults: number;
  faultRate: number;
  hitRate: number;
  frameNotes: string[]; // Short helper label per slot (age / last used / next use)
  title: string;
  narration: string;
}

export interface PageSimulationResult {
  algorithm: PageAlgorithm;
  frameCount: number;
  referenceString: number[];
  steps: PageStep[];
  totalHits: number;
  totalFaults: number;
  faultRate: number;
}

export interface PagePreset {
  id: string;
  label: string;
  referenceString: string;
  frames: number;
  description: string;
}

export const PAGE_PRESETS: PagePreset[] = [
  {
    id: 'classic',
    label: 'Classic Textbook',
    referenceString: '7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2',
    frames: 3,
    description: 'Clear comparison between FIFO, LRU, and Optimal',
  },
  {
    id: 'belady',
    label: "Belady's Anomaly",
    referenceString: '1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5',
    frames: 4,
    description: 'Switch FIFO between 3 and 4 frames: faults jump from 9 to 10!',
  },
  {
    id: 'locality',
    label: 'Strong Locality',
    referenceString: '2, 3, 2, 1, 5, 2, 4, 5, 3, 2, 5, 2',
    frames: 3,
    description: 'Frequent reuse highlights why LRU beats FIFO',
  },
];

export function parseReferenceString(input: string): number[] {
  return input
    .split(/[\s,;]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0)
    .map((token) => Number(token))
    .filter((num) => Number.isFinite(num) && num >= 0 && Number.isInteger(num));
}

export function simulatePageReplacement(
  referenceString: number[],
  frameCount: number,
  algorithm: PageAlgorithm
): PageSimulationResult {
  const numFrames = Math.max(1, Math.min(8, Math.floor(frameCount || 3)));
  const refs = referenceString.slice(0, 32);
  const frames: Array<number | null> = Array(numFrames).fill(null);
  const loadedAt: number[] = Array(numFrames).fill(-1);
  const lastUsed: number[] = Array(numFrames).fill(-1);
  const steps: PageStep[] = [];

  let hits = 0;
  let faults = 0;

  const buildNotes = (currentIdx: number): string[] => {
    return frames.map((val, slot) => {
      if (val === null) return 'empty';
      if (algorithm === 'FIFO') {
        return `in @#${loadedAt[slot] + 1}`;
      }
      if (algorithm === 'LRU') {
        return `used @#${lastUsed[slot] + 1}`;
      }
      // Optimal: next occurrence
      let nextIdx = -1;
      for (let j = currentIdx + 1; j < refs.length; j++) {
        if (refs[j] === val) {
          nextIdx = j;
          break;
        }
      }
      return nextIdx === -1 ? 'never again' : `next @#${nextIdx + 1}`;
    });
  };

  steps.push({
    stepIndex: 0,
    refIndex: -1,
    page: null,
    frames: [...frames],
    status: 'init',
    affectedSlot: null,
    evictedPage: null,
    hits: 0,
    faults: 0,
    faultRate: 0,
    hitRate: 0,
    frameNotes: buildNotes(-1),
    title: `Ready: ${algorithm} (${numFrames} frames)`,
    narration: `Starting with ${numFrames} empty physical frames and ${refs.length} page references. Press Next or Play to step through each memory access.`,
  });

  for (let i = 0; i < refs.length; i++) {
    const page = refs[i];
    const hitSlot = frames.indexOf(page);

    if (hitSlot !== -1) {
      hits++;
      lastUsed[hitSlot] = i;
      const seen = hits + faults;
      steps.push({
        stepIndex: steps.length,
        refIndex: i,
        page,
        frames: [...frames],
        status: 'hit',
        affectedSlot: hitSlot,
        evictedPage: null,
        hits,
        faults,
        faultRate: Number(((faults / seen) * 100).toFixed(1)),
        hitRate: Number(((hits / seen) * 100).toFixed(1)),
        frameNotes: buildNotes(i),
        title: `Access #${i + 1}: Page ${page} → HIT`,
        narration: `Page ${page} is already resident in Frame ${hitSlot}. No disk I/O required.${
          algorithm === 'LRU' ? ` Updated its last-used timestamp to access #${i + 1}.` : ''
        }`,
      });
      continue;
    }

    faults++;
    const emptySlot = frames.indexOf(null);
    if (emptySlot !== -1) {
      frames[emptySlot] = page;
      loadedAt[emptySlot] = i;
      lastUsed[emptySlot] = i;
      const seen = hits + faults;
      steps.push({
        stepIndex: steps.length,
        refIndex: i,
        page,
        frames: [...frames],
        status: 'cold',
        affectedSlot: emptySlot,
        evictedPage: null,
        hits,
        faults,
        faultRate: Number(((faults / seen) * 100).toFixed(1)),
        hitRate: Number(((hits / seen) * 100).toFixed(1)),
        frameNotes: buildNotes(i),
        title: `Access #${i + 1}: Page ${page} → Cold Fault`,
        narration: `Page ${page} is not in memory. Since Frame ${emptySlot} is free, it is loaded directly without evicting any page.`,
      });
      continue;
    }

    // Need eviction
    let victimSlot = 0;
    let reason = '';

    if (algorithm === 'FIFO') {
      let oldest = Infinity;
      for (let s = 0; s < numFrames; s++) {
        if (loadedAt[s] < oldest) {
          oldest = loadedAt[s];
          victimSlot = s;
        }
      }
      reason = `it was the oldest loaded page (arrived at access #${loadedAt[victimSlot] + 1})`;
    } else if (algorithm === 'LRU') {
      let leastRecent = Infinity;
      for (let s = 0; s < numFrames; s++) {
        if (lastUsed[s] < leastRecent) {
          leastRecent = lastUsed[s];
          victimSlot = s;
        }
      }
      reason = `it was the least recently used page (last accessed at #${lastUsed[victimSlot] + 1})`;
    } else {
      let farthestUse = -1;
      for (let s = 0; s < numFrames; s++) {
        const candidate = frames[s]!;
        let nextUse = Infinity;
        for (let j = i + 1; j < refs.length; j++) {
          if (refs[j] === candidate) {
            nextUse = j;
            break;
          }
        }
        if (nextUse > farthestUse) {
          farthestUse = nextUse;
          victimSlot = s;
        }
      }
      reason =
        farthestUse === Infinity
          ? `it will never be referenced again in the remaining string`
          : `its next use is farthest in the future (at access #${farthestUse + 1})`;
    }

    const evicted = frames[victimSlot]!;
    frames[victimSlot] = page;
    loadedAt[victimSlot] = i;
    lastUsed[victimSlot] = i;
    const seen = hits + faults;

    steps.push({
      stepIndex: steps.length,
      refIndex: i,
      page,
      frames: [...frames],
      status: 'fault',
      affectedSlot: victimSlot,
      evictedPage: evicted,
      hits,
      faults,
      faultRate: Number(((faults / seen) * 100).toFixed(1)),
      hitRate: Number(((hits / seen) * 100).toFixed(1)),
      frameNotes: buildNotes(i),
      title: `Access #${i + 1}: Page ${page} → FAULT (Evict ${evicted})`,
      narration: `Page ${page} missed and all frames are full. ${algorithm} evicts Page ${evicted} from Frame ${victimSlot} because ${reason}, then loads Page ${page}.`,
    });
  }

  const total = hits + faults;
  return {
    algorithm,
    frameCount: numFrames,
    referenceString: refs,
    steps,
    totalHits: hits,
    totalFaults: faults,
    faultRate: total > 0 ? Number(((faults / total) * 100).toFixed(1)) : 0,
  };
}
