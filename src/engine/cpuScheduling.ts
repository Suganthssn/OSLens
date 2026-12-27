export type SchedulingAlgorithm =
  | 'FCFS'
  | 'SJF'
  | 'SRTF'
  | 'PRIORITY'
  | 'PRIORITY_P'
  | 'RR';

export type CpuEventTag =
  | 'start'
  | 'dispatch'
  | 'preempt'
  | 'quantum-expired'
  | 'aging-boost'
  | 'idle'
  | 'complete'
  | 'finish';

export interface ProcessInput {
  id: string;
  arrivalTime: number;
  burstTime: number;
  priority: number; // Lower value = higher priority
  color: string;
}

export interface GanttBlock {
  pid: string; // 'IDLE' for idle CPU
  start: number;
  end: number;
  color: string;
}

export interface ProcessMetrics {
  id: string;
  color: string;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  effectivePriority: number;
  remainingTime: number;
  waitTicksForAging: number;
  startTime: number | null;
  completionTime: number | null;
  turnaroundTime: number | null;
  waitingTime: number | null;
  responseTime: number | null;
  state: 'new' | 'ready' | 'running' | 'completed';
}

export interface CpuStep {
  stepIndex: number;
  time: number;
  eventType: CpuEventTag;
  events: CpuEventTag[];
  title: string;
  narration: string;
  activePid: string | null;
  readyQueue: string[];
  gantt: GanttBlock[];
  metrics: ProcessMetrics[];
  averages: {
    tat: number;
    wt: number;
    rt: number;
  };
  highlightPids: string[];
  /** Present when this step represents a decision where the student can predict the next running process */
  prediction?: {
    candidates: string[];
    correctPid: string;
    reason: string;
  };
}

export interface CpuSimulationOptions {
  agingInterval?: number; // 0 or undefined = disabled
  contextSwitchTime?: number; // default 0 (displayed explicitly as a tie-breaking rule)
}

export interface CpuSimulationResult {
  algorithm: SchedulingAlgorithm;
  timeQuantum: number;
  agingInterval: number;
  contextSwitchTime: number;
  tieBreakingRules: string[];
  steps: CpuStep[];
  finalGantt: GanttBlock[];
  finalMetrics: ProcessMetrics[];
  averages: {
    tat: number;
    wt: number;
    rt: number;
  };
  totalTime: number;
  cpuUtilization: number;
}

export const PROCESS_COLORS = [
  '#0A0A0A', // ink black
  '#334155', // slate 700
  '#10B981', // soft emerald
  '#64748B', // slate 500
  '#059669', // emerald 600
  '#475569', // slate 600
  '#1F2937', // gray 800
  '#94A3B8', // slate 400
];

export interface CpuPreset {
  id: string;
  label: string;
  description: string;
  algorithm: SchedulingAlgorithm;
  quantum: number;
  processes: ProcessInput[];
}

export const CPU_PRESETS: CpuPreset[] = [
  {
    id: 'preemption',
    label: 'SRTF Preemption',
    description: 'Staggered arrivals trigger classic preemption vs SJF',
    algorithm: 'SRTF',
    quantum: 2,
    processes: [
      { id: 'P1', arrivalTime: 0, burstTime: 8, priority: 3, color: PROCESS_COLORS[0] },
      { id: 'P2', arrivalTime: 1, burstTime: 4, priority: 1, color: PROCESS_COLORS[1] },
      { id: 'P3', arrivalTime: 2, burstTime: 2, priority: 2, color: PROCESS_COLORS[2] },
      { id: 'P4', arrivalTime: 3, burstTime: 1, priority: 4, color: PROCESS_COLORS[3] },
    ],
  },
  {
    id: 'convoy',
    label: 'Convoy Effect',
    description: 'Textbook 24, 3, 3 at t=0 (FCFS avg WT = 17, RR q=4 ≈ 5.67)',
    algorithm: 'FCFS',
    quantum: 4,
    processes: [
      { id: 'P1', arrivalTime: 0, burstTime: 24, priority: 3, color: PROCESS_COLORS[0] },
      { id: 'P2', arrivalTime: 0, burstTime: 3, priority: 1, color: PROCESS_COLORS[1] },
      { id: 'P3', arrivalTime: 0, burstTime: 3, priority: 2, color: PROCESS_COLORS[2] },
    ],
  },
  {
    id: 'round-robin',
    label: 'Round Robin (q=2)',
    description: 'Fair time-sliced execution with preemption',
    algorithm: 'RR',
    quantum: 2,
    processes: [
      { id: 'P1', arrivalTime: 0, burstTime: 5, priority: 2, color: PROCESS_COLORS[0] },
      { id: 'P2', arrivalTime: 1, burstTime: 4, priority: 1, color: PROCESS_COLORS[1] },
      { id: 'P3', arrivalTime: 2, burstTime: 2, priority: 3, color: PROCESS_COLORS[2] },
      { id: 'P4', arrivalTime: 4, burstTime: 3, priority: 2, color: PROCESS_COLORS[3] },
    ],
  },
  {
    id: 'priority',
    label: 'Starvation & Aging',
    description: 'Low-priority P1 waits until aging boosts it under Priority-P',
    algorithm: 'PRIORITY_P',
    quantum: 2,
    processes: [
      { id: 'P1', arrivalTime: 0, burstTime: 4, priority: 5, color: PROCESS_COLORS[0] },
      { id: 'P2', arrivalTime: 0, burstTime: 3, priority: 1, color: PROCESS_COLORS[1] },
      { id: 'P3', arrivalTime: 2, burstTime: 3, priority: 2, color: PROCESS_COLORS[2] },
      { id: 'P4', arrivalTime: 4, burstTime: 3, priority: 1, color: PROCESS_COLORS[3] },
    ],
  },
];

export function validateCpuProcesses(processes: ProcessInput[]): string[] {
  const errors: string[] = [];
  if (processes.length === 0) {
    errors.push('Add at least one process to run the simulation.');
    return errors;
  }
  const seen = new Set<string>();
  processes.forEach((p, idx) => {
    const label = p.id.trim() || `Row ${idx + 1}`;
    if (!p.id.trim()) {
      errors.push(`Row ${idx + 1} needs a process name (e.g., P${idx + 1}).`);
    } else if (seen.has(p.id.trim().toUpperCase())) {
      errors.push(`Duplicate process ID "${p.id.trim()}" — give every process a unique name.`);
    } else {
      seen.add(p.id.trim().toUpperCase());
    }
    if (!Number.isFinite(p.arrivalTime) || p.arrivalTime < 0) {
      errors.push(`${label}: Arrival time must be 0 or greater.`);
    }
    if (!Number.isFinite(p.burstTime) || p.burstTime <= 0) {
      errors.push(`${label}: Burst time must be at least 1 ms.`);
    }
    if (!Number.isFinite(p.priority) || p.priority < 0) {
      errors.push(`${label}: Priority must be 0 or greater.`);
    }
  });
  return errors;
}

export function getTieBreakingRules(
  algorithm: SchedulingAlgorithm,
  agingInterval: number,
  contextSwitchTime: number
): string[] {
  const rules = [
    `Context switch = ${contextSwitchTime} ms`,
    'Tie-break: earlier AT, then PID order',
  ];
  if (algorithm === 'PRIORITY' || algorithm === 'PRIORITY_P') {
    rules.push('Priority: lower # = higher urgency');
    if (agingInterval > 0) {
      rules.push(`Aging: −1 priority every ${agingInterval} ms wait`);
    }
  }
  if (algorithm === 'RR') {
    rules.push('Simultaneous arrivals enqueue before re-queued job');
  }
  return rules;
}

function cloneMetrics(metrics: ProcessMetrics[]): ProcessMetrics[] {
  return metrics.map((m) => ({ ...m }));
}

function computeAverages(metrics: ProcessMetrics[]) {
  const completed = metrics.filter((m) => m.completionTime !== null);
  if (completed.length === 0) return { tat: 0, wt: 0, rt: 0 };
  const tat = completed.reduce((s, m) => s + (m.turnaroundTime ?? 0), 0) / completed.length;
  const wt = completed.reduce((s, m) => s + (m.waitingTime ?? 0), 0) / completed.length;
  const rt = completed.reduce((s, m) => s + (m.responseTime ?? 0), 0) / completed.length;
  return {
    tat: Number(tat.toFixed(2)),
    wt: Number(wt.toFixed(2)),
    rt: Number(rt.toFixed(2)),
  };
}

function pushGantt(gantt: GanttBlock[], pid: string, start: number, end: number, color: string) {
  if (end <= start) return;
  const last = gantt[gantt.length - 1];
  if (last && last.pid === pid && last.end === start) {
    last.end = end;
  } else {
    gantt.push({ pid, start, end, color });
  }
}

function sortByOrder(list: ProcessMetrics[], algorithm: SchedulingAlgorithm): ProcessMetrics[] {
  return [...list].sort((a, b) => {
    if (algorithm === 'SJF' || algorithm === 'SRTF') {
      if (a.remainingTime !== b.remainingTime) return a.remainingTime - b.remainingTime;
    } else if (algorithm === 'PRIORITY' || algorithm === 'PRIORITY_P') {
      if (a.effectivePriority !== b.effectivePriority) {
        return a.effectivePriority - b.effectivePriority;
      }
    }
    if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
    return a.id.localeCompare(b.id, undefined, { numeric: true });
  });
}

export function simulateCpuScheduling(
  rawProcesses: ProcessInput[],
  algorithm: SchedulingAlgorithm,
  timeQuantum = 2,
  options: CpuSimulationOptions = {}
): CpuSimulationResult {
  const quantum = Math.max(1, Math.floor(timeQuantum || 1));
  const agingInterval = Math.max(0, Math.floor(options.agingInterval ?? 0));
  const contextSwitchTime = Math.max(0, Math.floor(options.contextSwitchTime ?? 0));
  const tieBreakingRules = getTieBreakingRules(algorithm, agingInterval, contextSwitchTime);

  const cleanProcesses = rawProcesses
    .filter((p) => p.burstTime > 0 && p.id.trim().length > 0)
    .map((p, idx) => ({
      ...p,
      arrivalTime: Math.max(0, Math.floor(p.arrivalTime)),
      burstTime: Math.max(1, Math.floor(p.burstTime)),
      priority: Math.max(0, Math.floor(p.priority)),
      color: p.color || PROCESS_COLORS[idx % PROCESS_COLORS.length],
    }));

  if (cleanProcesses.length === 0) {
    return {
      algorithm,
      timeQuantum: quantum,
      agingInterval,
      contextSwitchTime,
      tieBreakingRules,
      steps: [],
      finalGantt: [],
      finalMetrics: [],
      averages: { tat: 0, wt: 0, rt: 0 },
      totalTime: 0,
      cpuUtilization: 0,
    };
  }

  const metrics: ProcessMetrics[] = cleanProcesses.map((p) => ({
    id: p.id,
    color: p.color,
    arrivalTime: p.arrivalTime,
    burstTime: p.burstTime,
    priority: p.priority,
    effectivePriority: p.priority,
    remainingTime: p.burstTime,
    waitTicksForAging: 0,
    startTime: null,
    completionTime: null,
    turnaroundTime: null,
    waitingTime: null,
    responseTime: null,
    state: 'new',
  }));

  const byId = (id: string) => metrics.find((m) => m.id === id)!;
  const gantt: GanttBlock[] = [];
  const steps: CpuStep[] = [];

  const pushStep = (
    time: number,
    eventType: CpuEventTag,
    title: string,
    narration: string,
    activePid: string | null,
    readyIds: string[],
    highlightPids: string[] = [],
    extraEvents: CpuEventTag[] = [],
    prediction?: CpuStep['prediction']
  ) => {
    steps.push({
      stepIndex: steps.length,
      time,
      eventType,
      events: Array.from(new Set([eventType, ...extraEvents])),
      title,
      narration,
      activePid,
      readyQueue: [...readyIds],
      gantt: gantt.map((b) => ({ ...b })),
      metrics: cloneMetrics(metrics),
      averages: computeAverages(metrics),
      highlightPids,
      prediction,
    });
  };

  pushStep(
    0,
    'start',
    `Initialized ${algorithm}${algorithm === 'RR' ? ` (q=${quantum})` : ''}`,
    `Loaded ${metrics.length} process(es). ${
      algorithm === 'PRIORITY' || algorithm === 'PRIORITY_P'
        ? `Lower priority number runs first${agingInterval > 0 ? `, aging every ${agingInterval} ms` : ''}.`
        : algorithm === 'SRTF'
          ? 'At every arrival/tick, the shortest remaining burst preempts the CPU.'
          : algorithm === 'SJF'
            ? 'Whenever the CPU is free, the shortest burst runs to completion.'
            : algorithm === 'RR'
              ? `Each job receives up to ${quantum} ms per turn in FIFO order.`
              : 'Jobs execute strictly in arrival order (non-preemptive).'
    }`,
    null,
    []
  );

  const totalProcesses = metrics.length;
  let completedCount = 0;
  let time = 0;
  const maxArrival = Math.max(...metrics.map((m) => m.arrivalTime));
  const totalBurst = metrics.reduce((s, m) => s + m.burstTime, 0);
  // Dynamic bound so large arrival/burst workloads are never truncated silently.
  const safetyLimit = maxArrival + totalBurst + 1;

  if (algorithm === 'FCFS' || algorithm === 'SJF' || algorithm === 'PRIORITY') {
    while (completedCount < totalProcesses && time < safetyLimit) {
      metrics.forEach((m) => {
        if (m.state === 'new' && m.arrivalTime <= time) m.state = 'ready';
      });
      const arrived = metrics.filter((m) => m.state !== 'completed' && m.arrivalTime <= time);

      if (arrived.length === 0) {
        const nextArrival = Math.min(
          ...metrics.filter((m) => m.state !== 'completed').map((m) => m.arrivalTime)
        );
        pushGantt(gantt, 'IDLE', time, nextArrival, '#CBD5E1');
        pushStep(
          nextArrival,
          'idle',
          `CPU Idle (${time} → ${nextArrival} ms)`,
          `Ready queue empty at t=${time} ms. CPU idles until t=${nextArrival} ms.`,
          null,
          []
        );
        time = nextArrival;
        continue;
      }

      const ordered = sortByOrder(arrived, algorithm);
      const chosen = ordered[0];
      const waitingIds = ordered.slice(1).map((m) => m.id);

      const reason =
        algorithm === 'FCFS'
          ? `arrived earliest (AT=${chosen.arrivalTime} ms)`
          : algorithm === 'SJF'
            ? `has the shortest burst (${chosen.burstTime} ms)`
            : `has the highest priority (effective P=${chosen.effectivePriority})`;

      const prediction =
        ordered.length >= 2
          ? {
              candidates: ordered.map((m) => m.id),
              correctPid: chosen.id,
              reason: `${chosen.id} wins because it ${reason}.`,
            }
          : undefined;

      if (chosen.startTime === null) {
        chosen.startTime = time;
        chosen.responseTime = time - chosen.arrivalTime;
      }
      chosen.state = 'running';

      const endTime = time + chosen.remainingTime;
      pushGantt(gantt, chosen.id, time, endTime, chosen.color);

      pushStep(
        time,
        'dispatch',
        `Dispatch ${chosen.id} (t=${time} ms)`,
        `${chosen.id} is selected because it ${reason}. Runs non-preemptively until t=${endTime} ms.`,
        chosen.id,
        waitingIds,
        [chosen.id],
        [],
        prediction
      );

      const duration = endTime - time;
      // Apply aging to waiting ready processes if enabled
      const boosted: string[] = [];
      if (algorithm === 'PRIORITY' && agingInterval > 0) {
        ordered.slice(1).forEach((m) => {
          m.waitTicksForAging += duration;
          const drops = Math.floor(m.waitTicksForAging / agingInterval);
          if (drops > 0 && m.effectivePriority > 0) {
            m.effectivePriority = Math.max(0, m.effectivePriority - drops);
            m.waitTicksForAging = m.waitTicksForAging % agingInterval;
            boosted.push(`${m.id}→P${m.effectivePriority}`);
          }
        });
      }

      time = endTime;
      metrics.forEach((m) => {
        if (m.state === 'new' && m.arrivalTime <= time) m.state = 'ready';
      });

      chosen.remainingTime = 0;
      chosen.completionTime = time;
      chosen.turnaroundTime = time - chosen.arrivalTime;
      chosen.waitingTime = chosen.turnaroundTime - chosen.burstTime;
      chosen.state = 'completed';
      completedCount++;

      const nextReady = sortByOrder(
        metrics.filter((m) => m.state === 'ready'),
        algorithm
      ).map((m) => m.id);

      pushStep(
        time,
        'complete',
        `${chosen.id} Completed (t=${time} ms)`,
        `${chosen.id} finishes at t=${time} ms (TAT=${chosen.turnaroundTime}, WT=${chosen.waitingTime}, RT=${chosen.responseTime}).${
          boosted.length > 0 ? ` Aging boosted: ${boosted.join(', ')}.` : ''
        }`,
        null,
        nextReady,
        [chosen.id],
        boosted.length > 0 ? ['aging-boost'] : []
      );
    }
  } else if (algorithm === 'SRTF' || algorithm === 'PRIORITY_P') {
    let runningId: string | null = null;
    while (completedCount < totalProcesses && time < safetyLimit) {
      metrics.forEach((m) => {
        if (m.state === 'new' && m.arrivalTime <= time) m.state = 'ready';
      });

      const available = metrics.filter((m) => m.state !== 'completed' && m.arrivalTime <= time);
      if (available.length === 0) {
        const nextArrival = Math.min(
          ...metrics.filter((m) => m.state !== 'completed').map((m) => m.arrivalTime)
        );
        pushGantt(gantt, 'IDLE', time, nextArrival, '#CBD5E1');
        pushStep(
          nextArrival,
          'idle',
          `CPU Idle (${time} → ${nextArrival} ms)`,
          `Ready queue empty at t=${time} ms. CPU idles until t=${nextArrival} ms.`,
          null,
          []
        );
        time = nextArrival;
        runningId = null;
        continue;
      }

      const ordered = sortByOrder(available, algorithm);
      const best = ordered[0];
      const prevRunning = runningId ? byId(runningId) : null;

      if (best.id !== runningId) {
        const readyIds = ordered.slice(1).map((m) => m.id);
        const reason =
          algorithm === 'SRTF'
            ? `remaining ${best.remainingTime} ms < ${prevRunning?.remainingTime ?? '∞'} ms`
            : `effective priority P${best.effectivePriority} beats P${prevRunning?.effectivePriority ?? '∞'}`;

        const prediction =
          ordered.length >= 2
            ? {
                candidates: ordered.map((m) => m.id),
                correctPid: best.id,
                reason: `${best.id} wins at t=${time} ms because ${
                  algorithm === 'SRTF'
                    ? `its remaining time (${best.remainingTime} ms) is smallest`
                    : `its effective priority (P${best.effectivePriority}) is highest`
                }.`,
              }
            : undefined;

        if (prevRunning && prevRunning.state !== 'completed') {
          prevRunning.state = 'ready';
          if (best.startTime === null) {
            best.startTime = time;
            best.responseTime = time - best.arrivalTime;
          }
          best.state = 'running';
          runningId = best.id;
          pushStep(
            time,
            'preempt',
            `${best.id} Preempts ${prevRunning.id} (t=${time} ms)`,
            `${best.id} preempts ${prevRunning.id} because ${reason}.`,
            best.id,
            readyIds,
            [best.id, prevRunning.id],
            ['dispatch'],
            prediction
          );
        } else {
          if (best.startTime === null) {
            best.startTime = time;
            best.responseTime = time - best.arrivalTime;
          }
          best.state = 'running';
          runningId = best.id;
          pushStep(
            time,
            'dispatch',
            `Dispatch ${best.id} (t=${time} ms)`,
            `${best.id} starts/resumes (${
              algorithm === 'SRTF'
                ? `remaining ${best.remainingTime} ms`
                : `effective P${best.effectivePriority}`
            }).`,
            best.id,
            readyIds,
            [best.id],
            [],
            prediction
          );
        }
      }

      // Tick by 1 ms when aging is active; otherwise jump to next arrival or completion
      const stepSize = (() => {
        if (algorithm === 'PRIORITY_P' && agingInterval > 0) return 1;
        const futureArrivals = metrics
          .filter((m) => m.arrivalTime > time && m.state !== 'completed')
          .map((m) => m.arrivalTime);
        const nextArr = futureArrivals.length > 0 ? Math.min(...futureArrivals) : Infinity;
        return Math.min(best.remainingTime, nextArr - time);
      })();

      const nextTime = time + stepSize;
      pushGantt(gantt, best.id, time, nextTime, best.color);
      best.remainingTime -= stepSize;
      time = nextTime;

      const boosted: string[] = [];
      if (algorithm === 'PRIORITY_P' && agingInterval > 0) {
        metrics.forEach((m) => {
          if (m.state === 'ready' && m.id !== best.id && m.arrivalTime < time) {
            m.waitTicksForAging += stepSize;
            if (m.waitTicksForAging >= agingInterval && m.effectivePriority > 0) {
              m.effectivePriority -= 1;
              m.waitTicksForAging = 0;
              boosted.push(`${m.id}→P${m.effectivePriority}`);
            }
          }
        });
        if (boosted.length > 0 && best.remainingTime > 0) {
          const nextReady = sortByOrder(
            metrics.filter((m) => m.state === 'ready' && m.id !== best.id),
            algorithm
          ).map((m) => m.id);
          pushStep(
            time,
            'aging-boost',
            `Aging Boost at t=${time} ms`,
            `Waiting process priority raised to prevent starvation: ${boosted.join(', ')}.`,
            best.id,
            nextReady,
            [best.id]
          );
        }
      }

      metrics.forEach((m) => {
        if (m.state === 'new' && m.arrivalTime <= time) m.state = 'ready';
      });

      if (best.remainingTime === 0) {
        best.completionTime = time;
        best.turnaroundTime = time - best.arrivalTime;
        best.waitingTime = best.turnaroundTime - best.burstTime;
        best.state = 'completed';
        completedCount++;
        runningId = null;

        const nextReady = sortByOrder(
          metrics.filter((m) => m.state === 'ready'),
          algorithm
        ).map((m) => m.id);

        pushStep(
          time,
          'complete',
          `${best.id} Completed (t=${time} ms)`,
          `${best.id} finishes at t=${time} ms (TAT=${best.turnaroundTime}, WT=${best.waitingTime}, RT=${best.responseTime}).`,
          null,
          nextReady,
          [best.id]
        );
      }
    }
  } else if (algorithm === 'RR') {
    const queue: string[] = [];
    const enqueued = new Set<string>();

    const enqueueArrivals = (upToTime: number) => {
      const newcomers = metrics
        .filter((m) => m.arrivalTime <= upToTime && m.state !== 'completed' && !enqueued.has(m.id))
        .sort((a, b) => a.arrivalTime - b.arrivalTime || a.id.localeCompare(b.id, undefined, { numeric: true }));
      newcomers.forEach((m) => {
        m.state = 'ready';
        queue.push(m.id);
        enqueued.add(m.id);
      });
    };

    enqueueArrivals(0);

    while (completedCount < totalProcesses && time < safetyLimit) {
      if (queue.length === 0) {
        const nextArrival = Math.min(
          ...metrics.filter((m) => m.state !== 'completed').map((m) => m.arrivalTime)
        );
        pushGantt(gantt, 'IDLE', time, nextArrival, '#CBD5E1');
        pushStep(
          nextArrival,
          'idle',
          `CPU Idle (${time} → ${nextArrival} ms)`,
          `Ready queue empty at t=${time} ms. CPU idles until t=${nextArrival} ms.`,
          null,
          []
        );
        time = nextArrival;
        enqueueArrivals(time);
        continue;
      }

      const snapshotQueue = [...queue];
      const currentId = queue.shift()!;
      const current = byId(currentId);
      const prediction =
        snapshotQueue.length >= 2
          ? {
              candidates: snapshotQueue,
              correctPid: currentId,
              reason: `${currentId} is at the front of the FIFO ready queue.`,
            }
          : undefined;

      if (current.startTime === null) {
        current.startTime = time;
        current.responseTime = time - current.arrivalTime;
      }
      current.state = 'running';

      const slice = Math.min(quantum, current.remainingTime);
      const endTime = time + slice;
      pushGantt(gantt, current.id, time, endTime, current.color);

      pushStep(
        time,
        'dispatch',
        `Dispatch ${current.id} (slice ${slice} ms)`,
        `${current.id} dequeues from the front and runs for ${slice} ms (q=${quantum} ms, rem=${current.remainingTime} ms).`,
        current.id,
        [...queue],
        [current.id],
        [],
        prediction
      );

      current.remainingTime -= slice;
      time = endTime;
      enqueueArrivals(time);

      if (current.remainingTime === 0) {
        current.completionTime = time;
        current.turnaroundTime = time - current.arrivalTime;
        current.waitingTime = current.turnaroundTime - current.burstTime;
        current.state = 'completed';
        completedCount++;

        pushStep(
          time,
          'complete',
          `${current.id} Completed (t=${time} ms)`,
          `${current.id} finishes inside its slice at t=${time} ms (TAT=${current.turnaroundTime}, WT=${current.waitingTime}, RT=${current.responseTime}).`,
          null,
          [...queue],
          [current.id]
        );
      } else {
        current.state = 'ready';
        queue.push(current.id);
        pushStep(
          time,
          'quantum-expired',
          `${current.id} Quantum Expired (t=${time} ms)`,
          `Slice expired for ${current.id} (${current.remainingTime} ms left). Moved to the back of the queue.`,
          null,
          [...queue],
          [current.id]
        );
      }
    }
  }

  const finalAverages = computeAverages(metrics);
  const totalTime = gantt.length > 0 ? gantt[gantt.length - 1].end : 0;
  const busyTime = gantt.filter((b) => b.pid !== 'IDLE').reduce((s, b) => s + (b.end - b.start), 0);
  const cpuUtilization = totalTime > 0 ? Number(((busyTime / totalTime) * 100).toFixed(1)) : 0;

  pushStep(
    totalTime,
    'finish',
    'Schedule Complete',
    `Completed at t=${totalTime} ms (${cpuUtilization}% CPU utilization). Avg TAT=${finalAverages.tat} ms, WT=${finalAverages.wt} ms, RT=${finalAverages.rt} ms.`,
    null,
    []
  );

  return {
    algorithm,
    timeQuantum: quantum,
    agingInterval,
    contextSwitchTime,
    tieBreakingRules,
    steps,
    finalGantt: gantt,
    finalMetrics: cloneMetrics(metrics),
    averages: finalAverages,
    totalTime,
    cpuUtilization,
  };
}
