export type RtosMode = 'hard' | 'soft';

export interface RtosTaskConfig {
  id: string;
  name: string;
  period: number; // ticks
  wcet: number; // worst-case execution ticks
  deadline: number; // relative deadline in ticks
  priority: number; // HIGHER number = HIGHER priority (FreeRTOS style)
  shade: string;
}

export interface RtosJobState {
  taskId: string;
  jobNum: number;
  release: number;
  absDeadline: number;
  remaining: number;
  completed: boolean;
  missed: boolean;
}

export interface RtosTickSlot {
  tick: number;
  taskId: string | 'IDLE';
  shade: string;
  missedIds: string[];
}

export interface RtosStep {
  stepIndex: number;
  tick: number;
  narration: string;
  activeTaskId: string | null;
  readyIds: string[];
  timeline: RtosTickSlot[];
  missedEvents: Array<{ tick: number; taskId: string; severity: 'fatal' | 'degraded' }>;
  totalMissed: number;
}

export interface RtosSimulationResult {
  mode: RtosMode;
  horizon: number;
  utilization: number;
  liuLaylandBound: number;
  schedulable: boolean;
  steps: RtosStep[];
  tasks: RtosTaskConfig[];
}

export const RTOS_PRESETS: Record<string, { label: string; tasks: RtosTaskConfig[]; horizon: number }> = {
  schedulable: {
    label: 'Schedulable (U = 0.67)',
    horizon: 20,
    tasks: [
      { id: 'T1', name: 'BrakeSensor', period: 5, wcet: 1, deadline: 5, priority: 3, shade: '#0A0A0A' },
      { id: 'T2', name: 'AirbagCtrl', period: 10, wcet: 2, deadline: 10, priority: 2, shade: '#334155' },
      { id: 'T3', name: 'Telemetry', period: 15, wcet: 4, deadline: 15, priority: 1, shade: '#10B981' },
    ],
  },
  overload: {
    label: 'Deadline Miss (Overload)',
    horizon: 20,
    tasks: [
      { id: 'T1', name: 'MotorCtrl', period: 4, wcet: 2, deadline: 4, priority: 3, shade: '#0A0A0A' },
      { id: 'T2', name: 'VideoEnc', period: 6, wcet: 3, deadline: 6, priority: 2, shade: '#334155' },
      { id: 'T3', name: 'Logger', period: 12, wcet: 2, deadline: 12, priority: 1, shade: '#10B981' },
    ],
  },
};

export function simulateRtos(
  tasks: RtosTaskConfig[],
  mode: RtosMode,
  horizon = 20
): RtosSimulationResult {
  const n = tasks.length;
  const utilization = Number(
    tasks.reduce((sum, t) => sum + t.wcet / Math.max(1, t.period), 0).toFixed(2)
  );
  const liuLaylandBound = Number((n * (Math.pow(2, 1 / Math.max(1, n)) - 1)).toFixed(2));

  const jobs: RtosJobState[] = [];
  const jobCounters: Record<string, number> = {};
  tasks.forEach((t) => (jobCounters[t.id] = 0));

  const timeline: RtosTickSlot[] = [];
  const missedEvents: RtosStep['missedEvents'] = [];
  const steps: RtosStep[] = [];

  steps.push({
    stepIndex: 0,
    tick: 0,
    narration: `${mode === 'hard' ? 'Hard RTOS' : 'Soft RTOS'} initialized with ${n} periodic FreeRTOS tasks (CPU utilization U = ${utilization}, RM bound = ${liuLaylandBound}).`,
    activeTaskId: null,
    readyIds: [],
    timeline: [],
    missedEvents: [],
    totalMissed: 0,
  });

  const taskById = (id: string) => tasks.find((t) => t.id === id)!;

  for (let tick = 0; tick < horizon; tick++) {
    // 1. Check deadlines expiring at this tick
    const missedNow: string[] = [];
    for (const j of jobs) {
      if (!j.completed && !j.missed && j.absDeadline <= tick) {
        j.missed = true;
        missedNow.push(j.taskId);
        missedEvents.push({
          tick,
          taskId: j.taskId,
          severity: mode === 'hard' ? 'fatal' : 'degraded',
        });
      }
    }

    // 2. Release new periodic jobs
    const released: string[] = [];
    for (const t of tasks) {
      if (tick % t.period === 0) {
        jobCounters[t.id]++;
        jobs.push({
          taskId: t.id,
          jobNum: jobCounters[t.id],
          release: tick,
          absDeadline: tick + t.deadline,
          remaining: t.wcet,
          completed: false,
          missed: false,
        });
        released.push(t.id);
      }
    }

    // 3. Pick highest-priority ready job (FreeRTOS preemptive fixed-priority)
    const ready = jobs
      .filter((j) => !j.completed && !j.missed && j.remaining > 0)
      .sort((a, b) => {
        const pa = taskById(a.taskId).priority;
        const pb = taskById(b.taskId).priority;
        if (pa !== pb) return pb - pa; // higher priority number first
        return a.absDeadline - b.absDeadline;
      });

    const chosen = ready[0] ?? null;
    if (chosen) {
      chosen.remaining -= 1;
      const t = taskById(chosen.taskId);
      timeline.push({ tick, taskId: t.id, shade: t.shade, missedIds: missedNow });
      if (chosen.remaining === 0) {
        chosen.completed = true;
      }

      const prevSlot = timeline[timeline.length - 2];
      const preempted = prevSlot && prevSlot.taskId !== 'IDLE' && prevSlot.taskId !== t.id && ready.some((j) => j.taskId === prevSlot.taskId);

      let narration = `Tick ${tick}: Running ${t.id} (${t.name}, P${t.priority}) — ${chosen.completed ? 'completed job' : `${chosen.remaining} tick left`}.`;
      if (missedNow.length > 0) {
        narration =
          mode === 'hard'
            ? `Tick ${tick}: CRITICAL — ${missedNow.join(', ')} missed its hard deadline (system failure). Running ${t.id}.`
            : `Tick ${tick}: ${missedNow.join(', ')} missed soft deadline (quality degraded, continues). Running ${t.id}.`;
      } else if (preempted) {
        narration = `Tick ${tick}: ${t.id} (P${t.priority}) preempted ${prevSlot.taskId} on tick interrupt.`;
      } else if (released.length > 0) {
        narration = `Tick ${tick}: Released [${released.join(', ')}]; scheduler runs highest-priority ${t.id} (P${t.priority}).`;
      }

      steps.push({
        stepIndex: steps.length,
        tick: tick + 1,
        narration,
        activeTaskId: t.id,
        readyIds: ready.slice(1).map((j) => j.taskId),
        timeline: timeline.map((s) => ({ ...s, missedIds: [...s.missedIds] })),
        missedEvents: missedEvents.map((m) => ({ ...m })),
        totalMissed: missedEvents.length,
      });
    } else {
      timeline.push({ tick, taskId: 'IDLE', shade: '#E5E7EB', missedIds: missedNow });
      steps.push({
        stepIndex: steps.length,
        tick: tick + 1,
        narration:
          missedNow.length > 0
            ? `Tick ${tick}: ${missedNow.join(', ')} missed deadline. CPU enters Idle task.`
            : `Tick ${tick}: No ready tasks — FreeRTOS Idle task runs.`,
        activeTaskId: null,
        readyIds: [],
        timeline: timeline.map((s) => ({ ...s, missedIds: [...s.missedIds] })),
        missedEvents: missedEvents.map((m) => ({ ...m })),
        totalMissed: missedEvents.length,
      });
    }
  }

  return {
    mode,
    horizon,
    utilization,
    liuLaylandBound,
    schedulable: missedEvents.length === 0,
    steps,
    tasks,
  };
}
