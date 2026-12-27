import { describe, expect, it } from 'vitest';
import { simulateCpuScheduling } from './cpuScheduling';
import { parseReferenceString, simulatePageReplacement } from './pageReplacement';
import { simulateDiskScheduling, parseTrackQueue } from './diskScheduling';
import { BANKER_PRESETS, simulateBankersAlgorithm, validateBankerMatrices } from './bankersAlgorithm';
import { parseHash, routeToHash } from '../lib/router';
import { simulateMemoryAllocation } from './memoryAllocation';
import { RTOS_PRESETS, simulateRtos } from './rtosScheduler';

describe('CPU Scheduling Engine', () => {
  it('FCFS with bursts 24, 3, 3 at arrival 0 gives average WT = 17', () => {
    const res = simulateCpuScheduling(
      [
        { id: 'P1', arrivalTime: 0, burstTime: 24, priority: 1, color: '#0A0A0A' },
        { id: 'P2', arrivalTime: 0, burstTime: 3, priority: 2, color: '#334155' },
        { id: 'P3', arrivalTime: 0, burstTime: 3, priority: 3, color: '#10B981' },
      ],
      'FCFS'
    );
    expect(res.averages.wt).toBe(17);
  });

  it('Round Robin (q=4) with bursts 24, 3, 3 at arrival 0 gives average WT ≈ 5.67', () => {
    const res = simulateCpuScheduling(
      [
        { id: 'P1', arrivalTime: 0, burstTime: 24, priority: 1, color: '#0A0A0A' },
        { id: 'P2', arrivalTime: 0, burstTime: 3, priority: 2, color: '#334155' },
        { id: 'P3', arrivalTime: 0, burstTime: 3, priority: 3, color: '#10B981' },
      ],
      'RR',
      4
    );
    expect(res.averages.wt).toBeCloseTo(5.67, 2);
  });
});

describe('Page Replacement Engine', () => {
  it('Reference string 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1 (3 frames): FIFO 15, LRU 12, Optimal 9', () => {
    const refs = parseReferenceString('7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1');
    expect(simulatePageReplacement(refs, 3, 'FIFO').totalFaults).toBe(15);
    expect(simulatePageReplacement(refs, 3, 'LRU').totalFaults).toBe(12);
    expect(simulatePageReplacement(refs, 3, 'OPTIMAL').totalFaults).toBe(9);
  });

  it('Demonstrates Belady’s Anomaly on FIFO (1 2 3 4 1 2 5 1 2 3 4 5): 9 faults (3f) vs 10 faults (4f)', () => {
    const refs = parseReferenceString('1 2 3 4 1 2 5 1 2 3 4 5');
    expect(simulatePageReplacement(refs, 3, 'FIFO').totalFaults).toBe(9);
    expect(simulatePageReplacement(refs, 4, 'FIFO').totalFaults).toBe(10);
  });
});

describe('Disk Scheduling Engine', () => {
  it('Queue 98 183 37 122 14 124 65 67, head 53: FCFS 640, SSTF 236', () => {
    const queue = parseTrackQueue('98 183 37 122 14 124 65 67', 199);
    expect(simulateDiskScheduling(queue, 53, 'FCFS', 200).totalSeek).toBe(640);
    expect(simulateDiskScheduling(queue, 53, 'SSTF', 200).totalSeek).toBe(236);
  });
});

describe('Banker’s Algorithm Engine', () => {
  it('Classic textbook preset finds safe sequence P1 → P3 → P4 → P0 → P2', () => {
    const p = BANKER_PRESETS[0];
    const res = simulateBankersAlgorithm(p.allocation, p.max, p.available);
    expect(res.isSafe).toBe(true);
    expect(res.safeSequence).toEqual(['P1', 'P3', 'P4', 'P0', 'P2']);
  });

  it('Unsafe preset reports isSafe = false', () => {
    const p = BANKER_PRESETS[1];
    const res = simulateBankersAlgorithm(p.allocation, p.max, p.available);
    expect(res.isSafe).toBe(false);
  });

  it('Flags Max < Allocation cells explicitly', () => {
    expect(validateBankerMatrices([[2, 1]], [[1, 3]])).toEqual([
      'P0 · A: Max (1) is less than Allocation (2).',
    ]);
    expect(validateBankerMatrices([[1, 1]], [[2, 3]])).toEqual([]);
  });
});

describe('Hash Router Share Links', () => {
  it('Preserves ?q= query parameter for papers route', () => {
    const route = parseHash('#/papers?q=may24-q13');
    expect(route).toEqual({ page: 'papers', questionId: 'may24-q13' });
    expect(routeToHash(route)).toBe('#/papers?q=may24-q13');
    expect(parseHash('#/papers')).toEqual({ page: 'papers' });
  });
});

describe('Memory Allocation & RTOS Engines', () => {
  it('Best Fit allocates all 4 textbook requests while First/Worst leave 1 unallocated', () => {
    expect(simulateMemoryAllocation([100, 500, 200, 300, 600], [212, 417, 112, 426], 'best').unallocatedCount).toBe(0);
    expect(simulateMemoryAllocation([100, 500, 200, 300, 600], [212, 417, 112, 426], 'first').unallocatedCount).toBe(1);
    expect(simulateMemoryAllocation([100, 500, 200, 300, 600], [212, 417, 112, 426], 'worst').unallocatedCount).toBe(1);
  });

  it('RTOS detects schedulable vs overloaded task sets accurately', () => {
    const ok = simulateRtos(RTOS_PRESETS.schedulable.tasks, 'hard', 20);
    const bad = simulateRtos(RTOS_PRESETS.overload.tasks, 'hard', 20);
    expect(ok.schedulable).toBe(true);
    expect(bad.schedulable).toBe(false);
  });
});
