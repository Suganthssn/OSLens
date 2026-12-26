import type { TheoryContent } from '../../components/theory/TheoryModal';

export const CPU_THEORY: TheoryContent = {
  id: 'cpu-scheduling',
  unitLabel: 'Unit II',
  title: 'CPU Scheduling Algorithms',
  story:
    'Picture a hospital ER waiting room vs. a bakery counter. A bakery serves strictly first-come, first-served — so one giant 400-cupcake order stalls everyone buying a single coffee. An ER doctor either finishes quick cases first, gives urgent patients priority, or checks each patient for 2 minutes before rotating so nobody waits forever.',
  coreConcept: {
    beginner: [
      'A CPU scheduler chooses which Ready process gets the CPU core next.',
      'Non-preemptive schedulers (FCFS, SJF, Priority-NP) let a running job finish voluntarily.',
      'Preemptive schedulers (SRTF, Priority-P, Round Robin) can pause a job mid-way to run a better candidate.',
      'Aging gradually raises a waiting process’s priority so low-priority jobs never starve.',
    ],
    exam: [
      'Short-term scheduler selects from the Ready Queue; Dispatcher handles context switch, mode switch, and PC jump.',
      'SJF/SRTF is provably optimal for average WT when bursts are known; approximated in practice via exponential averaging.',
      'Round Robin bounds response time via time quantum q; large q → FCFS, tiny q → excessive context-switch overhead.',
      'Priority scheduling risks indefinite blocking (starvation); solved via Aging (decrementing effective priority number over wait time).',
    ],
  },
  stepsAndFormulas: {
    beginner: [
      'Sort arrivals by AT and add arrived jobs to the Ready Queue.',
      'Pick the winner based on the active algorithm’s rule (earliest, shortest, highest priority, or FIFO front).',
      'Draw its block on the Gantt chart and record Completion Time (CT).',
      'Calculate TAT, WT, and RT for every process, then take averages.',
    ],
    exam: [
      'Document tie-breaking rules explicitly: context switch = 0 ms, lower priority # = higher urgency, ties broken by AT then PID.',
      'In Round Robin, enqueue newly arrived processes at time t BEFORE re-queueing the process whose quantum just expired at t.',
      'Verify sum of Gantt durations equals ΣBT + total IDLE time before computing averages.',
    ],
    formulas: [
      'TAT = CT − AT',
      'WT = TAT − BT',
      'RT = FirstStart − AT',
      'Util = BusyTime / TotalTime',
      'τₙ₊₁ = α·tₙ + (1 − α)·τₙ',
    ],
  },
  memoryTrick: {
    title: 'SRTF = "Shortest Remaining wins every tick"',
    text: 'Check the clock at every arrival: if the newcomer’s burst is strictly smaller than the running job’s remaining time, steal the CPU immediately!',
  },
  commonMistakes: [
    'Using BT instead of remaining time when checking preemption in SRTF.',
    'Confusing Waiting Time (WT) with Response Time (RT) — they are identical only for non-preemptive algorithms.',
    'Re-queueing a Round Robin job ahead of a process that arrived at the exact same timestamp t.',
  ],
  tryLabel: 'Try SRTF preemption in the playground',
};
