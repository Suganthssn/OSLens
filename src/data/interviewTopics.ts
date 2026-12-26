import type { LessonDefinition } from './academicUnits';

export const INTERVIEW_TOPICS: LessonDefinition[] = [
  {
    id: 'int-1',
    track: 'interview',
    label: 'Topic 01',
    title: 'Processes vs. Threads',
    summary: 'Shared heap vs. private stack, context-switch cost, and crash isolation.',
    notes: {
      bullets: [
        {
          heading: 'Core Trade-offs',
          points: [
            'Threads share Code, Data, Heap & open FDs; keep private Stack, PC & registers.',
            'Thread context switch keeps CR3/TLB warm — orders of magnitude cheaper than process switch.',
            'Browsers isolate tabs as processes so one exploit/crash cannot kill the rest.',
          ],
        },
      ],
      memoryTrickTitle: 'Memory Trick — "Same House, Own Backpack"',
      memoryTrickText:
        'Threads live in the same house (shared Heap/Code/FDs) and carry their own backpack (private Stack/PC/Registers).',
      formulas: ['Process Switch = Save Regs + Swap CR3 + TLB Flush', 'Thread Switch = Save Regs + Swap SP'],
    },
    playgrounds: [{ key: 'process', label: 'Process vs. Thread Lab' }],
    quiz: [
      {
        id: 'i1q1',
        question: 'Which segment is private to each thread inside one process?',
        options: ['Heap', 'Code', 'Call Stack', 'Open FDs'],
        correctIndex: 2,
        explanation: 'Private call stacks prevent concurrent calls from clobbering return addresses.',
      },
      {
        id: 'i1q2',
        question: 'What makes switching between two processes slower than two threads?',
        options: ['TLB invalidation & CR3 page-table switch', 'No registers exist', 'Threads skip RAM', 'Disk I/O'],
        correctIndex: 0,
        explanation: 'Changing address space flushes cached address translations.',
      },
      {
        id: 'i1q3',
        question: 'If Thread T1 segfaults inside a multi-threaded process, what happens to Thread T2?',
        options: ['T2 keeps running', 'The entire process (including T2) terminates', 'OS forks T2', 'T2 ignores it'],
        correctIndex: 1,
        explanation: 'Threads share one fault domain and virtual address space.',
      },
    ],
  },
  {
    id: 'int-2',
    track: 'interview',
    label: 'Topic 02',
    title: 'CPU Scheduling Trade-offs',
    summary: 'Starvation, aging, convoy effect, and Round Robin time quantum sizing.',
    notes: {
      bullets: [
        {
          heading: 'Interview Gotchas',
          points: [
            'FCFS suffers Convoy Effect; SJF/SRTF optimal for avg WT but burst length is unknown (use exponential avg).',
            'RR quantum too big → FCFS; quantum too small → context-switch thrashing.',
            'Starvation in Priority/SJF is fixed with Aging (boost priority over wait time).',
          ],
        },
      ],
      memoryTrickTitle: 'Memory Trick — "80% Rule for Quantum"',
      memoryTrickText:
        'Aim for ~80% of CPU bursts to finish within one Round Robin quantum — responsive without switch bloat.',
      formulas: ['τₙ₊₁ = α·tₙ + (1−α)·τₙ', 'TAT = CT − AT', 'WT = TAT − BT'],
    },
    playgrounds: [{ key: 'cpu', label: 'CPU Scheduler Lab' }],
    quiz: [
      {
        id: 'i2q1',
        question: 'What happens if Round Robin quantum is set to 10 seconds?',
        options: ['Degrades into FCFS', 'High context switches', 'Deadlock', 'Zero response time'],
        correctIndex: 0,
        explanation: 'Every job completes inside one slice, eliminating preemption.',
      },
      {
        id: 'i2q2',
        question: 'Which technique prevents starvation in Priority Scheduling?',
        options: ['Aging', 'Compaction', 'Swapping', 'Thrashing'],
        correctIndex: 0,
        explanation: 'Aging gradually raises waiting jobs’ priorities.',
      },
      {
        id: 'i2q3',
        question: 'Which algorithm gives the theoretical minimum average waiting time?',
        options: ['FCFS', 'Round Robin', 'SRTF', 'LIFO'],
        correctIndex: 2,
        explanation: 'Finishing the shortest remaining burst first always minimizes aggregate wait.',
      },
    ],
  },
  {
    id: 'int-3',
    track: 'interview',
    label: 'Topic 03',
    title: 'Concurrency Primitives',
    summary: 'Race conditions, Mutex vs. Binary/Counting Semaphore, and Spinlocks.',
    notes: {
      bullets: [
        {
          heading: 'Picking the Right Primitive',
          points: [
            'Mutex: strict ownership (locker must unlock), sleeps while waiting, supports priority inheritance.',
            'Semaphore: signaling counter (no ownership) — ideal for Producer-Consumer or N-slot pools.',
            'Spinlock: busy-waits in a loop; only wins on multi-core CPUs when hold time < context switch cost.',
          ],
        },
      ],
      memoryTrickTitle: 'Memory Trick — "Own = Mutex, Signal = Semaphore, Tiny = Spinlock"',
      memoryTrickText:
        'Need ownership over data? Mutex. Need thread A to wake thread B? Semaphore. Holding for nanoseconds on multi-core? Spinlock.',
      formulas: ['count++ = LOAD + ADD + STORE (3 non-atomic steps)'],
    },
    playgrounds: [{ key: 'sync', label: 'Sync & Lock Lab' }],
    quiz: [
      {
        id: 'i3q1',
        question: 'When is a Spinlock faster than a sleeping Mutex?',
        options: ['Long disk I/O', 'Single-core CPU', 'Very short hold time on multi-core CPU', 'Never'],
        correctIndex: 2,
        explanation: 'Busy-waiting beats sleeping only when spin time is shorter than context switch overhead.',
      },
      {
        id: 'i3q2',
        question: 'Can Thread B unlock a Mutex acquired by Thread A?',
        options: ['Yes always', 'No — Mutex enforces ownership', 'Only in C++', 'Only with RR'],
        correctIndex: 1,
        explanation: 'Ownership guarantees safety and enables priority inheritance.',
      },
      {
        id: 'i3q3',
        question: 'Which bug happens when two threads execute count++ without a lock?',
        options: ['Belady’s Anomaly', 'Lost Update (Race Condition)', 'Thrashing', 'Convoy Effect'],
        correctIndex: 1,
        explanation: 'Both read the same stale value and overwrite each other’s increment.',
      },
    ],
  },
  {
    id: 'int-4',
    track: 'interview',
    label: 'Topic 04',
    title: 'Deadlocks & Avoidance',
    summary: 'Coffman’s 4 conditions, cycle traps, and breaking circular wait.',
    notes: {
      bullets: [
        {
          heading: 'Interview Essentials',
          points: [
            'All 4 Coffman conditions must hold: Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait.',
            'RAG cycle = deadlock ONLY for single-instance resources.',
            'Real DBs prefer detection/rollback (wait-for graph) over Banker’s because max locks aren’t known upfront.',
          ],
        },
      ],
      memoryTrickTitle: 'Memory Trick — "Lock Low → High"',
      memoryTrickText:
        'Always acquire locks in sorted order (e.g., Account ID 12 before ID 99). Circular wait becomes mathematically impossible.',
      formulas: ['Unsafe ≠ Deadlocked (safety cannot be guaranteed)'],
    },
    playgrounds: [
      { key: 'rag', label: 'Coffman & RAG' },
      { key: 'banker', label: 'Banker’s Matrix' },
    ],
    quiz: [
      {
        id: 'i4q1',
        question: 'Does a cycle in a multi-instance Resource Allocation Graph always mean deadlock?',
        options: ['Yes', 'No — another copy can break it', 'Only on Windows', 'Only with mutexes'],
        correctIndex: 1,
        explanation: 'Multi-instance cycles are necessary but not sufficient for deadlock.',
      },
      {
        id: 'i4q2',
        question: 'Sorting lock acquisitions globally breaks which Coffman condition?',
        options: ['Mutual Exclusion', 'Hold & Wait', 'No Preemption', 'Circular Wait'],
        correctIndex: 3,
        explanation: 'Monotonic ordering eliminates closed cycles.',
      },
      {
        id: 'i4q3',
        question: 'How do databases usually handle deadlocks in practice?',
        options: ['Banker’s Algorithm', 'Cycle detection + rollback victim', 'Disable concurrency', 'Reboot'],
        correctIndex: 1,
        explanation: 'Transactions don’t declare max future locks upfront.',
      },
    ],
  },
  {
    id: 'int-5',
    track: 'interview',
    label: 'Topic 05',
    title: 'Virtual Memory & TLB',
    summary: 'Paging, TLB hit/miss math, thrashing, and LRU vs. FIFO.',
    notes: {
      bullets: [
        {
          heading: 'High-Frequency Topics',
          points: [
            'TLB hit skips the Page Table RAM lookup (1 RAM access instead of 2).',
            'Thrashing: working set > available frames → OS swaps constantly (fix: suspend processes).',
            'Copy-on-Write (CoW) makes fork() nearly instant by sharing read-only frames until a write occurs.',
          ],
        },
      ],
      memoryTrickTitle: 'Memory Trick — "1 RAM trip on Hit, 2 on Miss"',
      memoryTrickText:
        'TLB hit = check TLB + read data (1 RAM trip). TLB miss = check TLB + read Page Table + read data (2 RAM trips).',
      formulas: ['EMAT = h(t + m) + (1 − h)(t + 2m)', 'Page Size = 4KB → 12-bit offset'],
    },
    playgrounds: [
      { key: 'tlb', label: 'TLB Translator' },
      { key: 'page-rep', label: 'Page Replacement' },
    ],
    quiz: [
      {
        id: 'i5q1',
        question: 'If t_TLB = 10ns and RAM = 100ns, what is a TLB miss latency (valid page in RAM)?',
        options: ['110 ns', '200 ns', '210 ns', '300 ns'],
        correctIndex: 2,
        explanation: '10ns TLB + 100ns Page Table + 100ns target byte = 210ns.',
      },
      {
        id: 'i5q2',
        question: 'What causes Thrashing?',
        options: ['Working sets exceed available RAM frames', 'Too large TLB', 'Fast SSDs', 'LRU policy'],
        correctIndex: 0,
        explanation: 'Continuous frame stealing forces nonstop page faults.',
      },
      {
        id: 'i5q3',
        question: 'Why is fork() fast even for multi-GB processes on Linux?',
        options: ['Copy-on-Write (CoW)', 'It skips PIDs', 'It drops heap data', 'Uses FIFO'],
        correctIndex: 0,
        explanation: 'Pages are duplicated lazily only when either parent or child writes.',
      },
    ],
  },
];
