import type { ProgressState } from '../store/useProgressStore';

export interface BadgeDef {
  id: string;
  title: string;
  desc: string;
  unlocked: (state: ProgressState) => boolean;
}

export const BADGES: BadgeDef[] = [
  {
    id: 'first-step',
    title: 'First Step',
    desc: 'Earn your first XP in any level or quiz.',
    unlocked: (s) => s.xp > 0,
  },
  {
    id: 'zero-starvation',
    title: 'Zero Starvation',
    desc: 'Complete the CPU Scheduler level.',
    unlocked: (s) => (s.levels['unit-2-cpu']?.completedObjectives.includes('finish') ?? false),
  },
  {
    id: 'deadlock-breaker',
    title: 'Deadlock Breaker',
    desc: 'Test both Safe and Unsafe states in Banker’s.',
    unlocked: (s) => {
      const objs = s.levels['unit-3-banker']?.completedObjectives ?? [];
      return objs.includes('safe') && objs.includes('unsafe');
    },
  },
  {
    id: 'belady-hunter',
    title: 'Belady Hunter',
    desc: 'Trigger Belady’s Anomaly in Page Replacement.',
    unlocked: (s) => (s.levels['unit-4-page-rep']?.completedObjectives.includes('belady') ?? false),
  },
  {
    id: 'exam-ready',
    title: 'Exam Ready',
    desc: 'Mark 5 or more UCS2402 questions as revised.',
    unlocked: (s) => s.revisedQuestions.length >= 5,
  },
  {
    id: 'century',
    title: 'Century Club',
    desc: 'Reach 100+ XP across labs and quizzes.',
    unlocked: (s) => s.xp >= 100,
  },
];
