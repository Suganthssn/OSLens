export type ExpTopic = 'All' | 'Processes' | 'Scheduling' | 'Concurrency' | 'Deadlocks' | 'Memory';

export interface ExperienceItem {
  id: string;
  topic: Exclude<ExpTopic, 'All'>;
  company: string;
  question: string;
  answer: string;
}

export const EXP_TOPICS: ExpTopic[] = ['All', 'Processes', 'Scheduling', 'Concurrency', 'Deadlocks', 'Memory'];

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: 'e1',
    topic: 'Processes',
    company: 'Google · SDE',
    question: 'What happens under the hood when you run `ls` in bash?',
    answer: 'fork() clones the shell process, the child calls exec() to load `/bin/ls` into the same PID, and the parent calls wait() to reap exit status.',
  },
  {
    id: 'e2',
    topic: 'Processes',
    company: 'Amazon · SDE-1',
    question: 'Zombie vs. Orphan process?',
    answer: 'Zombie exited before parent called wait() (PCB lingers). Orphan lost its parent and gets adopted by init/systemd (PID 1).',
  },
  {
    id: 'e3',
    topic: 'Scheduling',
    company: 'Atlassian · Backend',
    question: 'Why does a tiny Round Robin quantum hurt throughput?',
    answer: 'Frequent context switches burn CPU cycles saving registers and polluting caches/TLB.',
  },
  {
    id: 'e4',
    topic: 'Concurrency',
    company: 'Meta · Production Eng',
    question: 'When would you choose a Spinlock over a Mutex?',
    answer: 'Only on multi-core CPUs when the lock hold time is shorter than sleeping/waking a thread.',
  },
  {
    id: 'e5',
    topic: 'Deadlocks',
    company: 'Oracle · DB Core',
    question: 'How do databases handle deadlocks instead of Banker’s?',
    answer: 'Wait-for graph cycle detection + aborting/rolling back the cheapest victim transaction.',
  },
  {
    id: 'e6',
    topic: 'Memory',
    company: 'NVIDIA · Systems',
    question: 'Calculate EMAT with 95% TLB hit rate, 10ns TLB, 100ns RAM.',
    answer: '0.95 × (10 + 100) + 0.05 × (10 + 200) = 104.5 + 10.5 = 115 ns.',
  },
];

export const FREE_RESOURCES = [
  {
    name: 'takeUforward — OS Sheet',
    url: 'https://takeuforward.org/operating-system/most-asked-operating-system-interview-questions/',
    desc: 'Crisp placement & FAANG revision sheet for Operating Systems.',
    tag: 'Cheat Sheet',
  },
  {
    name: 'GeeksforGeeks — Operating Systems',
    url: 'https://www.geeksforgeeks.org/operating-systems/',
    desc: 'Complete syllabus articles and worked numerical examples.',
    tag: 'Syllabus',
  },
  {
    name: 'InterviewBit — OS Q&A',
    url: 'https://www.interviewbit.com/operating-system-interview-questions/',
    desc: 'Structured interview questions with concise comparison tables.',
    tag: 'Q&A Bank',
  },
];

export const CONTRIBUTE_ISSUE_URL =
  'https://github.com/oslens/oslens/issues/new?title=%5BPYQ%20%2F%20Experience%5D%20&body=**Type:**%20(PYQ%20%7C%20Interview%20Experience)%0A**Unit%20%2F%20Topic:**%0A**Year%20%2F%20Company:**%0A**Question:**%0A**Solution%20Outline:**';
