import { describe, expect, it } from 'vitest';
import {
  simulateCpuScheduling,
  validateCpuProcesses,
  type ProcessInput,
} from './cpuScheduling';

const mk = (id: string, at: number, bt: number, pr = 1): ProcessInput => ({
  id,
  arrivalTime: at,
  burstTime: bt,
  priority: pr,
  color: '#0A0A0A',
});

describe('CPU Scheduling Engine (Phase 2 suite)', () => {
  it('FCFS (24, 3, 3 at t=0) yields Avg WT = 17', () => {
    const r = simulateCpuScheduling([mk('P1', 0, 24), mk('P2', 0, 3), mk('P3', 0, 3)], 'FCFS');
    expect(r.averages.wt).toBe(17);
    expect(r.cpuUtilization).toBe(100);
  });

  it('Round Robin q=4 (24, 3, 3 at t=0) yields Avg WT ≈ 5.67', () => {
    const r = simulateCpuScheduling([mk('P1', 0, 24), mk('P2', 0, 3), mk('P3', 0, 3)], 'RR', 4);
    expect(r.averages.wt).toBeCloseTo(5.67, 2);
    expect(r.steps.some((s) => s.events.includes('quantum-expired'))).toBe(true);
  });

  it('SRTF emits a preempt event when a shorter process arrives', () => {
    const r = simulateCpuScheduling(
      [mk('P1', 0, 8), mk('P2', 1, 4), mk('P3', 2, 2), mk('P4', 3, 1)],
      'SRTF'
    );
    expect(r.steps.some((s) => s.events.includes('preempt'))).toBe(true);
    expect(r.averages.wt).toBe(2.75);
  });

  it('Preemptive Priority preempts lower-urgency running jobs', () => {
    const r = simulateCpuScheduling([mk('P1', 0, 6, 4), mk('P2', 1, 2, 1)], 'PRIORITY_P');
    expect(r.steps.some((s) => s.events.includes('preempt'))).toBe(true);
    const p2 = r.finalMetrics.find((m) => m.id === 'P2')!;
    expect(p2.completionTime).toBe(3);
  });

  it('Aging boosts waiting low-priority jobs and emits aging-boost events', () => {
    const r = simulateCpuScheduling(
      [mk('P1', 0, 4, 5), mk('P2', 0, 3, 1), mk('P3', 2, 3, 2), mk('P4', 4, 3, 1)],
      'PRIORITY_P',
      2,
      { agingInterval: 2 }
    );
    expect(r.steps.some((s) => s.events.includes('aging-boost'))).toBe(true);
  });

  it('Handles CPU idle gaps accurately', () => {
    const r = simulateCpuScheduling([mk('P1', 4, 3)], 'FCFS');
    expect(r.steps.some((s) => s.events.includes('idle'))).toBe(true);
    expect(r.totalTime).toBe(7);
  });

  it('Does not truncate valid workloads exceeding 1000 ms', () => {
    const r = simulateCpuScheduling([mk('P1', 0, 700), mk('P2', 0, 500)], 'FCFS');
    expect(r.totalTime).toBe(1200);
    expect(r.finalMetrics.every((m) => m.state === 'completed')).toBe(true);
  });

  it('Validation catches duplicate PIDs, zero burst, and negative arrival time', () => {
    expect(validateCpuProcesses([mk('P1', 0, 3), mk('P1', 1, 2)]).length).toBeGreaterThan(0);
    expect(validateCpuProcesses([mk('P1', 0, 0)]).length).toBeGreaterThan(0);
    expect(validateCpuProcesses([mk('P1', -1, 3)]).length).toBeGreaterThan(0);
    expect(validateCpuProcesses([mk('P1', 0, 3)]).length).toBe(0);
  });
});
