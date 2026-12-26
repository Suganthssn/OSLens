import { describe, expect, it } from 'vitest';
import { parseReferenceString, simulatePageReplacement } from './pageReplacement';
import { BANKER_PRESETS, simulateBankersAlgorithm } from './bankersAlgorithm';
import { parseTrackQueue, simulateDiskScheduling } from './diskScheduling';
import { simulateMemoryAllocation } from './memoryAllocation';

describe('Phase 3 Engine Suite', () => {
  it('Page replacement exact counts on textbook 20-ref string (3 frames)', () => {
    const refs = parseReferenceString('7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1');
    expect(simulatePageReplacement(refs, 3, 'FIFO').totalFaults).toBe(15);
    expect(simulatePageReplacement(refs, 3, 'LRU').totalFaults).toBe(12);
    expect(simulatePageReplacement(refs, 3, 'OPTIMAL').totalFaults).toBe(9);
  });

  it('FIFO Belady’s Anomaly: 9 faults (3f) < 10 faults (4f)', () => {
    const refs = parseReferenceString('1 2 3 4 1 2 5 1 2 3 4 5');
    expect(simulatePageReplacement(refs, 3, 'FIFO').totalFaults).toBe(9);
    expect(simulatePageReplacement(refs, 4, 'FIFO').totalFaults).toBe(10);
  });

  it('LRU never increases faults when adding a frame on Belady string', () => {
    const refs = parseReferenceString('1 2 3 4 1 2 5 1 2 3 4 5');
    expect(simulatePageReplacement(refs, 4, 'LRU').totalFaults).toBeLessThanOrEqual(
      simulatePageReplacement(refs, 3, 'LRU').totalFaults
    );
  });

  it('Banker’s Need matrix matches Max - Allocation and finds safe sequence', () => {
    const p = BANKER_PRESETS[0];
    const r = simulateBankersAlgorithm(p.allocation, p.max, p.available);
    expect(r.need[0]).toEqual([7, 4, 3]);
    expect(r.isSafe).toBe(true);
    expect(r.safeSequence).toEqual(['P1', 'P3', 'P4', 'P0', 'P2']);
  });

  it('Disk scheduling all 6 algorithms on classic queue (head 53, 200 cyl)', () => {
    const q = parseTrackQueue('98 183 37 122 14 124 65 67', 199);
    expect(simulateDiskScheduling(q, 53, 'FCFS', 200, 'right').totalSeek).toBe(640);
    expect(simulateDiskScheduling(q, 53, 'SSTF', 200, 'right').totalSeek).toBe(236);
    expect(simulateDiskScheduling(q, 53, 'SCAN', 200, 'right').totalSeek).toBe(331);
    expect(simulateDiskScheduling(q, 53, 'LOOK', 200, 'right').totalSeek).toBe(299);
    expect(simulateDiskScheduling(q, 53, 'CSCAN', 200, 'right').totalSeek).toBe(382);
    expect(simulateDiskScheduling(q, 53, 'CLOOK', 200, 'right').totalSeek).toBe(322);
  });

  it('Memory fit tracks external fragmentation accurately', () => {
    const first = simulateMemoryAllocation([200, 400, 300, 100], [150, 350, 250, 200, 100], 'first');
    const best = simulateMemoryAllocation([200, 400, 300, 100], [150, 350, 250, 200, 100], 'best');
    expect(first.totalFree).toBe(150);
    expect(best.totalFree).toBe(150);
    expect(first.unallocatedCount).toBe(1);
  });
});
