import type { TheoryContent } from '../../components/theory/TheoryModal';

export const PAGE_REPLACEMENT_THEORY: TheoryContent = {
  id: 'page-replacement',
  unitLabel: 'Unit IV',
  title: 'Page Replacement Algorithms',
  story:
    'Your desk fits only 3 open binders while 1,000 sit in the basement warehouse. When you need a 4th binder, you have to send one back downstairs: the oldest one you opened (FIFO), the one you haven’t touched in longest (LRU), or — with a crystal ball — the one you won’t need for the longest time (Optimal).',
  coreConcept: {
    beginner: [
      'A page hit means the requested page is already in RAM — fast, zero disk access.',
      'A page fault means it is missing — the OS must load it from disk (and evict a victim if frames are full).',
      'FIFO evicts the oldest arrival; LRU evicts the least recently used; Optimal evicts farthest future use.',
    ],
    exam: [
      'Belady’s Anomaly: under FIFO, increasing frame count can paradoxically increase page faults.',
      'Stack algorithms (LRU, Optimal) satisfy inclusion property M(k, t) ⊆ M(k+1, t) and are mathematically immune to Belady’s Anomaly.',
      'Optimal gives the theoretical lower bound on faults and serves as the benchmark for real OS policies.',
    ],
  },
  stepsAndFormulas: {
    beginner: [
      'Start with empty physical frames; first distinct pages are cold faults.',
      'On every access: check if the page is already in frames (Hit vs Fault).',
      'When full and faulting, pick the victim frame using FIFO, LRU, or Optimal.',
    ],
    exam: [
      'In LRU, update the page’s last-used timestamp on every HIT as well as every load.',
      'In Optimal, scan strictly to the right of the current index; any page never referenced again is evicted immediately.',
      'Verify Hits + Faults = Total Reference String Length before computing ratios.',
    ],
    formulas: [
      'Fault Rate = Faults / Total Refs',
      'Hit Ratio = Hits / Total Refs',
      'EMAT = h(t + m) + (1 − h)(t + 2m)',
    ],
  },
  memoryTrick: {
    title: 'F-L-O = Past, Recent, Future',
    text: 'FIFO looks at arrival (Past), LRU looks at recency (Recent), Optimal looks ahead (Future crystal ball).',
  },
  commonMistakes: [
    'Forgetting to refresh a page’s recency timestamp on a HIT in LRU.',
    'Using FIFO arrival order instead of last-used time when evicting in LRU.',
    'Assuming more frames ALWAYS reduces faults under FIFO (remember Belady’s Anomaly!).',
  ],
  tryLabel: 'Try Belady’s Anomaly in the playground',
};

export const BANKER_THEORY: TheoryContent = {
  id: 'bankers-algorithm',
  unitLabel: 'Unit III',
  title: 'Banker’s Algorithm & Deadlock Avoidance',
  story:
    'A cautious bank manager never lends out the last dollar in the vault unless at least one customer can finish their project with the remaining cash and repay their entire loan. Once they repay, the vault grows — letting the next customer finish safely until everyone is paid back.',
  coreConcept: {
    beginner: [
      'Every process declares its Maximum resource demand upfront and holds its current Allocation.',
      'Need = Max − Allocation tells us what each process might still ask for.',
      'If there is an ordering where every process can finish using available Work, the state is SAFE.',
    ],
    exam: [
      'Safety Algorithm initializes Work = Available and scans for an unfinished Pi with Need[i] ≤ Work.',
      'When granting a new Request[i]: verify Request[i] ≤ Need[i], Request[i] ≤ Available, allocate tentatively, and re-run Safety Algorithm.',
      'Crucial distinction: Safe ⇒ guaranteed no deadlock. Unsafe ⇒ deadlock possible (NOT guaranteed!).',
    ],
  },
  stepsAndFormulas: {
    beginner: [
      'Subtract Allocation from Max row-by-row to build the Need matrix.',
      'Copy Available into Work.',
      'Find any unfinished row where every Need ≤ Work, grant it, and add its Allocation to Work.',
      'Repeat passes until all finish (SAFE) or no row fits (UNSAFE).',
    ],
    exam: [
      'Always compare vector elements component-wise: ALL resource types (A, B, C, …) must satisfy Need[i][j] ≤ Work[j].',
      'Check Request[i] ≤ Need[i] before checking Available — exceeding declared Max is an error.',
      'Multiple valid safe sequences may exist depending on scan order.',
    ],
    formulas: [
      'Need[i] = Max[i] − Allocation[i]',
      'Grant if ∀j: Need[i][j] ≤ Work[j]',
      'Work = Work + Allocation[i]',
    ],
  },
  memoryTrick: {
    title: 'M-H-N-C: Must Have No Cycle',
    text: 'Coffman’s 4 conditions are Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait. Banker’s avoids deadlock by refusing unsafe allocations.',
  },
  commonMistakes: [
    'Writing Need = Allocation − Max instead of Max − Allocation.',
    'Forgetting to add Allocation[i] back to Work after a process finishes.',
    'Claiming an UNSAFE state is already deadlocked — unsafe simply means safety cannot be guaranteed.',
  ],
  tryLabel: 'Test a safe sequence in the playground',
};

export const DISK_THEORY: TheoryContent = {
  id: 'disk-scheduling',
  unitLabel: 'Unit IV',
  title: 'Disk Scheduling Algorithms',
  story:
    'An apartment elevator doesn’t chase random button presses from floor 2 to 18 back to 3. Instead, it sweeps smoothly upward to serve nearby floors together, minimizing wasted mechanical travel without leaving penthouse residents waiting forever.',
  coreConcept: {
    beginner: [
      'Seek time is the mechanical distance the disk arm moves across cylinders.',
      'FCFS serves arrival order; SSTF always picks the nearest cylinder.',
      'SCAN/LOOK sweep back and forth; C-SCAN/C-LOOK sweep in one direction for uniform wait times.',
    ],
    exam: [
      'SSTF minimizes local seek distance but can starve distant tracks under continuous local arrivals.',
      'SCAN travels to physical boundary (0 or maxTrack) before reversing; LOOK reverses at the last pending request.',
      'C-SCAN jumps back from boundary to 0 without servicing; C-LOOK jumps between extreme pending requests.',
    ],
  },
  stepsAndFormulas: {
    beginner: [
      'Plot initial head position and sort pending cylinders around it.',
      'Move head according to algorithm rule and direction.',
      'Sum |nextTrack − currentTrack| for every move to get total seek distance.',
    ],
    exam: [
      'State the initial arm direction explicitly (toward 0 vs. toward maxTrack).',
      'Check whether the question counts the circular wrap jump distance in C-SCAN/C-LOOK (most standard textbooks do).',
    ],
    formulas: [
      'Seek = |Target − Current|',
      'Total Seek = Σ |Tᵢ₊₁ − Tᵢ|',
      'Avg Seek = Total Seek / N',
    ],
  },
  memoryTrick: {
    title: 'LOOK saves the edge trip',
    text: 'SCAN goes to the wall (0 or max). LOOK stops and turns at the last waiting request!',
  },
  commonMistakes: [
    'Reversing at the last request when asked for SCAN (SCAN must touch 0 or maxTrack).',
    'Forgetting the initial direction specified in the exam question.',
    'Leaving out the return jump distance in C-SCAN when comparing against textbooks.',
  ],
  tryLabel: 'Compare all 6 disk algorithms',
};
