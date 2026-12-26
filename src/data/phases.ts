export interface ProgressRingMeta {
  id: string;
  unitLabel: string;
  title: string;
  description: string;
  levelId: string;
  /** Number of interactive levels in this unit */
  levelCount: number;
}

/**
 * Feature flags for progressive rollout. All core Phase 1–6 modules are active.
 */
export const FEATURE_FLAGS = {
  practice: true,
  search: true,
  dailyChallenge: true,
} as const;

export const HOME_UNIT_CARDS: ProgressRingMeta[] = [
  {
    id: 'unit-1',
    unitLabel: 'Unit I',
    title: 'Processes & System Calls',
    description: 'Process states, PCB inspector, fork()/exec()/wait() tree, and OS structures.',
    levelId: 'unit-1',
    levelCount: 1,
  },
  {
    id: 'unit-2',
    unitLabel: 'Unit II',
    title: 'CPU Scheduling & IPC',
    description: 'FCFS, SJF, SRTF, Priority, Round Robin, and inter-process communication.',
    levelId: 'unit-2',
    levelCount: 2,
  },
  {
    id: 'unit-3',
    unitLabel: 'Unit III',
    title: 'Synchronization & Deadlock',
    description: 'Peterson’s, semaphores, Producer-Consumer, RAG, and Banker’s algorithm.',
    levelId: 'unit-3',
    levelCount: 3,
  },
  {
    id: 'unit-4',
    unitLabel: 'Unit IV',
    title: 'Memory, Files & Disk',
    description: 'First/Best/Worst Fit, paging, page replacement, file allocation, and disk scheduling.',
    levelId: 'unit-4',
    levelCount: 3,
  },
  {
    id: 'unit-5',
    unitLabel: 'Unit V',
    title: 'Real-Time OS (RTOS)',
    description: 'Hard vs. soft deadlines, FreeRTOS priority ticks, and intertask queues.',
    levelId: 'unit-5',
    levelCount: 1,
  },
];
