import { describe, expect, it } from 'vitest';
import { simulateCpuScheduling } from './cpuScheduling';
import { parseReferenceString, simulatePageReplacement } from './pageReplacement';
import { parseTrackQueue, simulateDiskScheduling } from './diskScheduling';
import { simulateMemoryAllocation } from './memoryAllocation';
import { simulateBankersAlgorithm } from './bankersAlgorithm';

describe('Official UCS2402 Paper Numerical Cross-Checks', () => {
  it('May 2024 Q3 — Segmentation exact PDF table (Limit, Base)', () => {
    const segs = [
      { id: 0, limit: 4000, base: 1000 },
      { id: 1, limit: 8000, base: 12000 },
    ];
    const translate = (seg: number, off: number) => {
      const s = segs.find((x) => x.id === seg);
      if (!s || off < 0 || off >= s.limit) return 'TRAP';
      return s.base + off;
    };
    expect(translate(1, 12033)).toBe('TRAP');
    expect(translate(0, 500)).toBe(1500);
    expect(translate(2, 1000)).toBe('TRAP');
    expect(translate(1, 6789)).toBe(18789);
  });

  it('May 2024 Q13 — CPU Scheduling (FCFS, NPSJF, PSJF, RR q=4)', () => {
    const procs = [
      { id: 'P1', arrivalTime: 0, burstTime: 8, priority: 1, color: '#0A0A0A' },
      { id: 'P2', arrivalTime: 1, burstTime: 4, priority: 2, color: '#334155' },
      { id: 'P3', arrivalTime: 2, burstTime: 9, priority: 3, color: '#10B981' },
      { id: 'P4', arrivalTime: 3, burstTime: 5, priority: 4, color: '#64748B' },
      { id: 'P5', arrivalTime: 4, burstTime: 3, priority: 5, color: '#059669' },
    ];
    expect(simulateCpuScheduling(procs, 'FCFS').averages.wt).toBe(11.4);
    expect(simulateCpuScheduling(procs, 'SJF').averages.wt).toBe(8.8);
    expect(simulateCpuScheduling(procs, 'SRTF').averages.wt).toBe(7.2);
    expect(simulateCpuScheduling(procs, 'RR', 4).averages.wt).toBe(13.6);
  });

  it('May 2024 Q15 — Page Replacement (4 frames)', () => {
    const refs = parseReferenceString('7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1');
    expect(simulatePageReplacement(refs, 4, 'FIFO').totalFaults).toBe(9);
    expect(simulatePageReplacement(refs, 4, 'LRU').totalFaults).toBe(7);
    expect(simulatePageReplacement(refs, 4, 'OPTIMAL').totalFaults).toBe(7);
  });

  it('May 2024 Q16 — Contiguous Memory Allocation (1000 KB)', () => {
    const ff = simulateMemoryAllocation([200, 400, 300, 100], [150, 350, 250, 200, 100], 'first');
    const bf = simulateMemoryAllocation([200, 400, 300, 100], [150, 350, 250, 200, 100], 'best');
    const wf = simulateMemoryAllocation([200, 400, 300, 100], [150, 350, 250, 200, 100], 'worst');
    expect(ff.totalFree).toBe(150);
    expect(bf.totalFree).toBe(150);
    expect(wf.totalFree).toBe(300);
  });

  it('May 2024 Q17 — Disk Scheduling (1000 cyl, head 305 left)', () => {
    const q = parseTrackQueue('23, 374, 622, 435, 135, 676', 999);
    expect(simulateDiskScheduling(q, 305, 'FCFS', 1000, 'left').totalSeek).toBe(1909);
    expect(simulateDiskScheduling(q, 305, 'SSTF', 1000, 'left').totalSeek).toBe(1024);
    expect(simulateDiskScheduling(q, 305, 'SCAN', 1000, 'left').totalSeek).toBe(981);
    expect(simulateDiskScheduling(q, 305, 'LOOK', 1000, 'left').totalSeek).toBe(935);
    expect(simulateDiskScheduling(q, 305, 'CSCAN', 1000, 'left').totalSeek).toBe(1929);
    expect(simulateDiskScheduling(q, 305, 'CLOOK', 1000, 'left').totalSeek).toBe(1237);
  });

  it('Nov/Dec 2025 Q7 — Deadlock Detection (total 7,2,6)', () => {
    const alloc = [
      [0, 1, 0],
      [2, 0, 0],
      [3, 0, 3],
      [2, 1, 1],
      [0, 0, 2],
    ];
    const reqInit = [
      [0, 0, 0],
      [2, 0, 2],
      [0, 0, 0],
      [1, 0, 0],
      [0, 0, 2],
    ];
    const maxInit = alloc.map((r, i) => r.map((v, j) => v + reqInit[i][j]));
    const r1 = simulateBankersAlgorithm(alloc, maxInit, [0, 0, 0]);
    expect(r1.isSafe).toBe(true);

    // P0 requests (0, 1, 1)
    const maxMod = maxInit.map((r) => [...r]);
    maxMod[0] = [0, 2, 1];
    const r2 = simulateBankersAlgorithm(alloc, maxMod, [0, 0, 0]);
    expect(r2.isSafe).toBe(true);
  });

  it('Nov/Dec 2025 Q13 — CPU Scheduling (exact PDF table)', () => {
    const procs = [
      { id: 'P1', arrivalTime: 0, burstTime: 4, priority: 2, color: '#0A0A0A' },
      { id: 'P2', arrivalTime: 1, burstTime: 3, priority: 3, color: '#334155' },
      { id: 'P3', arrivalTime: 2, burstTime: 1, priority: 4, color: '#10B981' },
      { id: 'P4', arrivalTime: 3, burstTime: 5, priority: 5, color: '#64748B' },
      { id: 'P5', arrivalTime: 4, burstTime: 2, priority: 5, color: '#059669' },
    ];
    expect(simulateCpuScheduling(procs, 'FCFS').averages).toEqual({ tat: 7.4, wt: 4.4, rt: 4.4 });
    expect(simulateCpuScheduling(procs, 'PRIORITY').averages).toEqual({ tat: 7.4, wt: 4.4, rt: 4.4 });
  });

  it('Nov/Dec 2025 Q15 & Q17 — Page Replacement & Disk (200 cyl)', () => {
    const refs = parseReferenceString('1 2 3 2 5 6 3 4 6 3 7 3 1 5 3 6 3 4 2 4 3 4 5 1');
    expect(simulatePageReplacement(refs, 4, 'FIFO').totalFaults).toBe(16);
    expect(simulatePageReplacement(refs, 4, 'LRU').totalFaults).toBe(14);
    expect(simulatePageReplacement(refs, 4, 'OPTIMAL').totalFaults).toBe(11);

    const q = parseTrackQueue('55, 180, 42, 98, 150, 9, 120, 36, 101', 199);
    expect(simulateDiskScheduling(q, 100, 'LOOK', 200, 'right').totalSeek).toBe(251);
    expect(simulateDiskScheduling(q, 100, 'SCAN', 200, 'right').totalSeek).toBe(289);
    expect(simulateDiskScheduling(q, 100, 'CLOOK', 200, 'right').totalSeek).toBe(340);
    expect(simulateDiskScheduling(q, 100, 'CSCAN', 200, 'right').totalSeek).toBe(396);
  });
});
