export type UnitNumber = 'I' | 'II' | 'III' | 'IV' | 'V';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ComparisonTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface StructuredNotes {
  bullets: Array<{ heading: string; points: string[] }>;
  memoryTrickTitle: string;
  memoryTrickText: string;
  formulas: string[];
  comparison?: ComparisonTable;
}

export interface LessonDefinition {
  id: string;
  track: 'academic' | 'interview';
  unit?: UnitNumber;
  label: string;
  title: string;
  summary: string;
  notes: StructuredNotes;
  playgrounds: Array<{ key: 'process' | 'cpu' | 'ipc' | 'sync' | 'banker' | 'rag' | 'memory-fit' | 'page-rep' | 'tlb' | 'disk' | 'rtos'; label: string }>;
  quiz: [QuizQuestion, QuizQuestion, QuizQuestion];
}

export const ACADEMIC_UNITS: LessonDefinition[] = [
  {
    id: 'unit-1',
    track: 'academic',
    unit: 'I',
    label: 'Unit I',
    title: 'Introduction & Processes',
    summary: 'System software, OS types & structures, PCB, process states, and process system calls.',
    notes: {
      bullets: [
        {
          heading: 'OS Fundamentals & Types',
          points: [
            'System software bridging hardware and user apps via kernel mode vs. user mode (dual-mode bit).',
            'Generations & types: Batch → Multiprogramming → Time-Sharing → Distributed → Real-Time (RTOS).',
            'Structures: Monolithic (fast, Linux), Microkernel (safe IPC, Minix), Layered, Modular.',
          ],
        },
        {
          heading: 'Process Control Block & States',
          points: [
            'PCB (task_struct) holds PID, state, Program Counter, registers, memory base/limit, open FDs.',
            '5 states: New → Ready → Running → Waiting → Terminated (I/O Done always goes to Ready).',
            'System calls: fork() clones, exec() replaces image keeping PID, wait() reaps zombie child.',
          ],
        },
      ],
      memoryTrickTitle: 'Memory Trick — "F-E-W" Shell Trio',
      memoryTrickText:
        'When you type a command: Fork copies you, Exec dresses the copy as the new program, Wait sits quietly until it finishes so no Zombie lingers.',
      formulas: ['Processes after n fork() calls = 2ⁿ', 'New children = 2ⁿ − 1', 'Context Switch = Save PCB₁ + Load PCB₂'],
      comparison: {
        title: 'Monolithic vs. Microkernel',
        headers: ['Feature', 'Monolithic', 'Microkernel'],
        rows: [
          ['Speed', 'Fast (direct calls)', 'Slower (IPC overhead)'],
          ['Stability', 'Driver crash can panic OS', 'Crash isolated to user server'],
          ['Size', 'Large kernel space', 'Minimal kernel space'],
        ],
      },
    },
    playgrounds: [{ key: 'process', label: 'State Machine, PCB & fork()' }],
    quiz: [
      {
        id: 'u1q1',
        question: 'When I/O finishes for a blocked process, which state does it move to?',
        options: ['Directly to Running', 'Ready', 'New', 'Terminated'],
        correctIndex: 1,
        explanation: 'The I/O interrupt wakes it into the Ready queue; the scheduler decides when it runs.',
      },
      {
        id: 'u1q2',
        question: 'How many total processes exist after 3 consecutive fork() calls?',
        options: ['3', '4', '6', '8'],
        correctIndex: 3,
        explanation: 'Each fork doubles the active process count: 2³ = 8 processes.',
      },
      {
        id: 'u1q3',
        question: 'Which system call prevents a terminated child from staying a Zombie?',
        options: ['fork()', 'exec()', 'wait()', 'exit()'],
        correctIndex: 2,
        explanation: 'wait() reads the child’s exit status and removes its leftover PCB entry.',
      },
    ],
  },
  {
    id: 'unit-2',
    track: 'academic',
    unit: 'II',
    label: 'Unit II',
    title: 'Process Management & IPC',
    summary: 'Scheduling queues, dispatcher, CPU algorithms, real-time CPU scheduling, and IPC.',
    notes: {
      bullets: [
        {
          heading: 'Schedulers & Criteria',
          points: [
            'Long-term admits jobs (controls multiprogramming); Short-term dispatches CPU; Medium-term swaps out.',
            'Dispatcher switches context, switches to user mode, and jumps to the restored PC.',
            'Non-preemptive (FCFS, SJF) vs. Preemptive (SRTF, Priority-P, Round Robin).',
          ],
        },
        {
          heading: 'Inter-Process Communication (IPC)',
          points: [
            'Anonymous Pipe: unidirectional kernel FIFO buffer for related processes (pipe(), read(), write()).',
            'Shared Memory: zero-copy after mmap() / shmget()+shmat(); fastest IPC, needs explicit mutex/semaphore.',
            'Message Passing: structured msgsnd()/msgrcv() queues via kernel; also covers Real-Time CPU scheduling (RM/EDF).',
          ],
        },
      ],
      memoryTrickTitle: 'Memory Trick — "SRTF = Shortest Remaining wins every tick"',
      memoryTrickText:
        'At every arrival, compare remaining time of the new job vs. the running job. Lower remaining time steals the CPU immediately!',
      formulas: ['TAT = CT − AT', 'WT = TAT − BT', 'RT = FirstStart − AT', 'Throughput = Completed / TotalTime'],
      comparison: {
        title: 'Scheduling Quick Compare',
        headers: ['Algorithm', 'Preemptive?', 'Main Risk'],
        rows: [
          ['FCFS', 'No', 'Convoy Effect'],
          ['SJF / SRTF', 'No / Yes', 'Starvation of long jobs'],
          ['Priority', 'Either', 'Starvation (fix: Aging)'],
          ['Round Robin', 'Yes', 'High switch overhead if q too small'],
        ],
      },
    },
    playgrounds: [
      { key: 'cpu', label: 'CPU Scheduler (Gantt)' },
      { key: 'ipc', label: 'IPC Animator' },
    ],
    quiz: [
      {
        id: 'u2q1',
        question: 'Which formula gives Waiting Time (WT)?',
        options: ['CT − AT', 'TAT − BT', 'BT − AT', 'CT + RT'],
        correctIndex: 1,
        explanation: 'Total time in system (TAT) minus actual CPU work (BT) equals time spent waiting.',
      },
      {
        id: 'u2q2',
        question: 'Which IPC mechanism avoids copying payload bytes through the kernel after setup?',
        options: ['Pipe', 'Shared Memory', 'Message Queue', 'FIFO'],
        correctIndex: 1,
        explanation: 'Both processes map the same physical RAM page directly into their address spaces.',
      },
      {
        id: 'u2q3',
        question: 'How does Aging fix starvation in Priority Scheduling?',
        options: [
          'By deleting low-priority jobs',
          'By gradually increasing priority of waiting processes',
          'By setting quantum to 100ms',
          'By disabling preemption',
        ],
        correctIndex: 1,
        explanation: 'Waiting longer boosts priority so every job eventually runs.',
      },
    ],
  },
  {
    id: 'unit-3',
    track: 'academic',
    unit: 'III',
    label: 'Unit III',
    title: 'Synchronization & Deadlock',
    summary: 'Critical section, Peterson’s, semaphores, classic problems, RAG, and Banker’s Algorithm.',
    notes: {
      bullets: [
        {
          heading: 'Synchronization Requirements',
          points: [
            'Critical section solution must guarantee: Mutual Exclusion, Progress, and Bounded Waiting.',
            'Peterson’s uses flag[] + turn; sync hardware uses atomic test_and_set() and compare_and_swap() (CAS).',
            'Classic problems: Producer-Consumer (wait empty/full BEFORE mutex), Readers-Writers (shared read, exclusive write).',
          ],
        },
        {
          heading: 'Deadlock Handling',
          points: [
            '4 Coffman conditions: Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait.',
            'Avoidance: Banker’s checks Need ≤ Work to maintain a Safe State (unsafe ≠ deadlocked).',
            'Detection & Recovery: wait-for graph cycle check; kill process or preempt/rollback.',
          ],
        },
      ],
      memoryTrickTitle: 'Memory Trick — "M-H-N-C: Must Have No Cycle"',
      memoryTrickText:
        'Coffman’s 4 conditions = Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait. Break just ONE letter and deadlock is impossible!',
      formulas: ['Need[i] = Max[i] − Allocation[i]', 'Grant if Need[i] ≤ Work', 'Work = Work + Allocation[i]'],
    },
    playgrounds: [
      { key: 'banker', label: 'Banker’s Algorithm' },
      { key: 'rag', label: 'RAG & Coffman' },
      { key: 'sync', label: 'Peterson’s / Semaphores' },
    ],
    quiz: [
      {
        id: 'u3q1',
        question: 'In Banker’s Algorithm, what is the condition to grant process Pi?',
        options: ['Max[i] ≤ Available', 'Need[i] ≤ Work', 'Allocation[i] ≤ Work', 'Need[i] > Work'],
        correctIndex: 1,
        explanation: 'If remaining Need fits inside currently available Work, Pi can finish and return Allocation[i].',
      },
      {
        id: 'u3q2',
        question: 'Which condition is broken by locking resources in ascending numerical order?',
        options: ['Mutual Exclusion', 'Hold & Wait', 'No Preemption', 'Circular Wait'],
        correctIndex: 3,
        explanation: 'Global ordering makes it impossible to form a closed dependency loop.',
      },
      {
        id: 'u3q3',
        question: 'In Producer-Consumer, why must wait(empty) happen before wait(mutex)?',
        options: [
          'To avoid deadlock when the buffer is full',
          'To allow two writers simultaneously',
          'To skip counting semaphores',
          'To lower RAM usage',
        ],
        correctIndex: 0,
        explanation: 'Holding mutex while sleeping on empty=0 blocks the Consumer from freeing a slot.',
      },
    ],
  },
  {
    id: 'unit-4',
    track: 'academic',
    unit: 'IV',
    label: 'Unit IV',
    title: 'Memory & File Management',
    summary: 'Contiguous allocation, fragmentation, paging, TLB, page replacement, and file allocation.',
    notes: {
      bullets: [
        {
          heading: 'Contiguous, Paging & Segmentation',
          points: [
            'First Fit (fast), Best Fit (smallest gap, tiny slivers), Worst Fit (largest gap); Compaction merges holes.',
            'Paging eliminates external fragmentation (minor internal frag on last page); Segmentation mirrors user code modules.',
            'TLB caches recent Page → Frame mappings to skip extra RAM lookups.',
          ],
        },
        {
          heading: 'Page Replacement & File Allocation',
          points: [
            'Swapping moves idle processes to backing store; Demand Paging loads pages lazily on page fault.',
            'FIFO (simple, Belady’s Anomaly), LRU (tracks recency), Optimal (theoretical minimum).',
            'Files: Contiguous, Linked, Indexed allocation; syscalls open(), read(), write(), lseek(), close(), unlink().',
          ],
        },
      ],
      memoryTrickTitle: 'Memory Trick — "F-L-O: Past, Recent, Future"',
      memoryTrickText:
        'FIFO evicts the oldest arrival (Past), LRU evicts the least recently touched (Recent), Optimal evicts the farthest next use (Future crystal ball).',
      formulas: ['EMAT = h(t + m) + (1 − h)(t + 2m)', 'Logical Addr = (Page #, Offset)', 'Fault Rate = Faults / Total Refs'],
    },
    playgrounds: [
      { key: 'page-rep', label: 'Page Replacement' },
      { key: 'memory-fit', label: 'First/Best/Worst Fit' },
      { key: 'tlb', label: 'Paging & TLB' },
      { key: 'disk', label: 'Disk Scheduling' },
    ],
    quiz: [
      {
        id: 'u4q1',
        question: 'With TLB = 10ns, RAM = 100ns, and hit rate = 0.9, what is EMAT?',
        options: ['110 ns', '120 ns', '150 ns', '210 ns'],
        correctIndex: 1,
        explanation: '0.9 × (10+100) + 0.1 × (10+200) = 99 + 21 = 120 ns.',
      },
      {
        id: 'u4q2',
        question: 'Which page replacement algorithm suffers from Belady’s Anomaly?',
        options: ['LRU', 'Optimal', 'FIFO', 'All three'],
        correctIndex: 2,
        explanation: 'FIFO lacks the stack property so extra frames can occasionally increase faults.',
      },
      {
        id: 'u4q3',
        question: 'Which file allocation allows random access with zero external fragmentation?',
        options: ['Contiguous', 'Linked', 'Indexed', 'Tape'],
        correctIndex: 2,
        explanation: 'An index block directly maps logical offsets to physical disk blocks.',
      },
    ],
  },
  {
    id: 'unit-5',
    track: 'academic',
    unit: 'V',
    label: 'Unit V',
    title: 'Real-Time OS (RTOS)',
    summary: 'Hard vs. Soft RTOS, IDEs/debug tools, FreeRTOS scheduler, sync, and intertask queues.',
    notes: {
      bullets: [
        {
          heading: 'RTOS Types & Tooling',
          points: [
            'Hard RTOS: missed deadline = catastrophic failure (airbag, avionics); Firm RTOS: late result discarded.',
            'Soft RTOS: occasional missed deadline degrades quality gracefully (video streaming, audio).',
            'Common IDEs & debug tools: STM32CubeIDE, Keil, VS Code + OpenOCD/JTAG, Tracealyzer, logic analyzers.',
          ],
        },
        {
          heading: 'FreeRTOS Scheduling & IPC',
          points: [
            'Fixed-priority preemptive tick scheduler: higher numeric priority always runs first.',
            'Synchronization: Binary/Counting semaphores, Mutex with priority inheritance (prevents inversion).',
            'Intertask comms: bounded queues (xQueueSend / xQueueReceive) copy data safely with timeouts.',
          ],
        },
      ],
      memoryTrickTitle: 'Memory Trick — "FreeRTOS flips Unix priority"',
      memoryTrickText:
        'In Unix nice values, smaller # is urgent. In FreeRTOS, HIGHER number = HIGHER urgency (Priority 3 preempts Priority 1 instantly!).',
      formulas: ['U = Σ (Cᵢ / Tᵢ)', 'Liu-Layland RM Bound = n · (2^(1/n) − 1)', 'n=3 bound ≈ 0.78'],
    },
    playgrounds: [{ key: 'rtos', label: 'FreeRTOS Scheduler & Queue' }],
    quiz: [
      {
        id: 'u5q1',
        question: 'In FreeRTOS, if Task A has priority 3 and Task B has priority 1, which runs?',
        options: ['Task B', 'Task A', 'Whichever is older', 'Round Robin only'],
        correctIndex: 1,
        explanation: 'FreeRTOS uses higher numeric values for higher scheduling urgency.',
      },
      {
        id: 'u5q2',
        question: 'Why does a FreeRTOS mutex include priority inheritance?',
        options: [
          'To fix priority inversion when a low-priority task holds a lock needed by a high-priority task',
          'To increase clock speed',
          'To shrink stack size',
          'To disable interrupts forever',
        ],
        correctIndex: 0,
        explanation: 'Temporarily boosting the holder prevents medium-priority tasks from preempting it.',
      },
      {
        id: 'u5q3',
        question: 'For n = 3 periodic tasks, what is the Liu-Layland sufficient utilization bound?',
        options: ['0.50', '0.69', '0.78', '1.00'],
        correctIndex: 2,
        explanation: '3 × (2^(1/3) − 1) ≈ 0.78; below this bound Rate-Monotonic guarantees zero misses.',
      },
    ],
  },
];
