import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Dices, Sparkles, XCircle } from 'lucide-react';
import { simulateCpuScheduling } from '../../engine/cpuScheduling';
import { simulatePageReplacement } from '../../engine/pageReplacement';
import { simulateDiskScheduling } from '../../engine/diskScheduling';
import { BADGES } from '../../data/badges';
import { useProgressStore } from '../../store/useProgressStore';

type Difficulty = 'easy' | 'medium' | 'hard';
type GenKind = 'cpu' | 'page' | 'disk';

interface GeneratedProblem {
  kind: GenKind;
  prompt: string;
  answer: number;
  unit: string;
  explanation: string;
  options: number[];
}

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function generateProblem(kind: GenKind, diff: Difficulty, seed: number): GeneratedProblem {
  const rand = seededRandom(seed);
  if (kind === 'cpu') {
    const count = diff === 'easy' ? 3 : diff === 'medium' ? 4 : 5;
    const procs = Array.from({ length: count }, (_, i) => ({
      id: `P${i + 1}`,
      arrivalTime: diff === 'easy' ? 0 : Math.floor(rand() * 3),
      burstTime: 2 + Math.floor(rand() * (diff === 'hard' ? 9 : 6)),
      priority: 1 + i,
      color: '#0A0A0A',
    }));
    const algo = diff === 'easy' ? 'FCFS' : 'SJF';
    const res = simulateCpuScheduling(procs, algo);
    const ans = res.averages.wt;
    const summary = procs.map((p) => `${p.id}(AT=${p.arrivalTime}, BT=${p.burstTime})`).join(', ');
    const options = Array.from(
      new Set([ans, Number((ans + 1.5).toFixed(2)), Number(Math.max(0, ans - 1.25).toFixed(2)), Number((ans + 3).toFixed(2))])
    ).sort((a, b) => a - b);
    return {
      kind,
      prompt: `Find average Waiting Time (WT) using ${algo} for: ${summary}.`,
      answer: ans,
      unit: 'ms',
      explanation: `Engine computed Avg TAT = ${res.averages.tat} ms and Avg WT = ${ans} ms.`,
      options,
    };
  }
  if (kind === 'page') {
    const len = diff === 'easy' ? 8 : diff === 'medium' ? 11 : 14;
    const frames = diff === 'hard' ? 4 : 3;
    const refs = Array.from({ length: len }, () => Math.floor(rand() * 6));
    const algo = diff === 'easy' ? 'FIFO' : 'LRU';
    const res = simulatePageReplacement(refs, frames, algo);
    const ans = res.totalFaults;
    const options = Array.from(new Set([ans, ans + 1, Math.max(1, ans - 1), ans + 2])).sort((a, b) => a - b);
    return {
      kind,
      prompt: `Count total Page Faults using ${algo} with ${frames} frames on: ${refs.join(', ')}.`,
      answer: ans,
      unit: 'faults',
      explanation: `${algo} produced ${ans} faults and ${res.totalHits} hits (${res.faultRate}% fault rate).`,
      options,
    };
  }
  const len = diff === 'easy' ? 4 : diff === 'medium' ? 5 : 7;
  const head = 40 + Math.floor(rand() * 100);
  const queue = Array.from({ length: len }, () => 10 + Math.floor(rand() * 180));
  const algo = diff === 'easy' ? 'FCFS' : 'SSTF';
  const res = simulateDiskScheduling(queue, head, algo, 200, 'right');
  const ans = res.totalSeek;
  const options = Array.from(new Set([ans, ans + 24, Math.max(10, ans - 18), ans + 45])).sort((a, b) => a - b);
  return {
    kind,
    prompt: `Find total seek distance using ${algo} from head ${head} on queue: ${queue.join(', ')} (0–199).`,
    answer: ans,
    unit: 'cyl',
    explanation: `${algo} total seek distance is ${ans} cylinders.`,
    options,
  };
}

export const PracticeView: React.FC = () => {
  const store = useProgressStore();
  const [kind, setKind] = useState<GenKind>('cpu');
  const [diff, setDiff] = useState<Difficulty>('easy');
  const [seed, setSeed] = useState(() => Date.now() % 100000);
  const [picked, setPicked] = useState<number | null>(null);

  // Guess the algorithm challenge
  const [guessPick, setGuessPick] = useState<string | null>(null);

  const problem = useMemo(() => generateProblem(kind, diff, seed), [kind, diff, seed]);

  // Daily Challenge deterministic from today's date
  const dailyKey = new Date().toISOString().slice(0, 10);
  const dailySeed = dailyKey.split('-').reduce((acc, part) => acc * 100 + Number(part), 7);
  const dailyProblem = useMemo(() => generateProblem('page', 'medium', dailySeed), [dailySeed]);
  const dailyDone = store.levels['daily']?.completedObjectives.includes(dailyKey) ?? false;
  const [dailyPick, setDailyPick] = useState<number | null>(null);

  const guessPuzzle = useMemo(() => {
    const refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3];
    const fifo = simulatePageReplacement(refs, 3, 'FIFO').totalFaults;
    const lru = simulatePageReplacement(refs, 3, 'LRU').totalFaults;
    const opt = simulatePageReplacement(refs, 3, 'OPTIMAL').totalFaults;
    return {
      refs,
      targetFaults: opt,
      answer: 'Optimal',
      hint: `FIFO = ${fifo}, LRU = ${lru}, Optimal = ${opt} faults on 3 frames.`,
    };
  }, []);

  const choose = (val: number) => {
    if (picked !== null) return;
    setPicked(val);
    if (val === problem.answer) {
      store.markObjective('practice', `p-${seed}`, 999, diff === 'hard' ? 25 : diff === 'medium' ? 15 : 10);
    }
  };

  return (
    <section className="space-y-8">
      <div className="border-b border-[#E5E7EB] pb-4">
        <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-[#0A0A0A]">
          Practice &amp; Gamification
        </h1>
        <p className="text-sm text-[#52525B] mt-0.5">
          Unlimited engine-checked numericals, daily challenge, Guess the Algorithm, and badges.
        </p>
      </div>

      {/* Daily Challenge */}
      <div className="rounded-2xl border border-[#0A0A0A] bg-[#F8F9FA] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#0A0A0A]">
            <Sparkles className="h-4 w-4 text-[#10B981]" strokeWidth={1.75} />
            Daily Challenge · {dailyKey}
          </div>
          <span className="font-mono text-[11px] text-[#52525B]">
            {dailyDone ? 'Completed (+30 XP)' : '+30 XP'}
          </span>
        </div>
        <p className="text-sm font-medium text-[#0A0A0A]">{dailyProblem.prompt}</p>
        <div className="flex flex-wrap gap-2">
          {dailyProblem.options.map((opt) => {
            const right = opt === dailyProblem.answer;
            let cls = 'border-[#E5E7EB] bg-white text-[#0A0A0A] hover:border-[#0A0A0A]';
            if (dailyPick !== null) {
              if (right) cls = 'border-[#10B981] bg-[#10B981] text-white';
              else if (dailyPick === opt) cls = 'border-[#EF4444] bg-[#EF4444] text-white';
            }
            return (
              <button
                key={opt}
                disabled={dailyPick !== null || dailyDone}
                onClick={() => {
                  setDailyPick(opt);
                  if (opt === dailyProblem.answer) {
                    store.markObjective('daily', dailyKey, 1, 30);
                  }
                }}
                className={`rounded-full border px-4 py-1.5 font-mono text-xs font-semibold ${cls}`}
              >
                {opt} {dailyProblem.unit}
              </button>
            );
          })}
        </div>
        {dailyPick !== null && (
          <p className="text-xs text-[#52525B]">{dailyProblem.explanation}</p>
        )}
      </div>

      {/* Practice Generator */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {([
              ['cpu', 'CPU Scheduling'],
              ['page', 'Page Replacement'],
              ['disk', 'Disk Scheduling'],
            ] as Array<[GenKind, string]>).map(([k, label]) => (
              <button
                key={k}
                onClick={() => { setKind(k); setPicked(null); setSeed((s) => s + 13); }}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${kind === k ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white' : 'border-[#E5E7EB] text-[#52525B]'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => { setDiff(d); setPicked(null); setSeed((s) => s + 7); }}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize ${diff === d ? 'border-[#0A0A0A] bg-[#F8F9FA] text-[#0A0A0A]' : 'border-[#E5E7EB] text-[#6B7280]'}`}
              >
                {d}
              </button>
            ))}
            <button
              onClick={() => { setPicked(null); setSeed((s) => s + 29); }}
              className="btn-pill-soft py-1 px-3 text-[11px]"
            >
              <Dices className="h-3.5 w-3.5" strokeWidth={1.5} /> New
            </button>
          </div>
        </div>

        <p className="font-display text-base font-semibold text-[#0A0A0A]">{problem.prompt}</p>

        <div className="flex flex-wrap gap-2">
          {problem.options.map((opt) => {
            const right = opt === problem.answer;
            let cls = 'border-[#E5E7EB] bg-white text-[#0A0A0A] hover:border-[#0A0A0A]';
            if (picked !== null) {
              if (right) cls = 'border-[#10B981] bg-[#10B981] text-white';
              else if (picked === opt) cls = 'border-[#EF4444] bg-[#EF4444] text-white';
            }
            return (
              <button
                key={opt}
                onClick={() => choose(opt)}
                disabled={picked !== null}
                className={`rounded-full border px-4 py-1.5 font-mono text-xs font-semibold ${cls}`}
              >
                {opt} {problem.unit}
              </button>
            );
          })}
        </div>

        {picked !== null && (
          <div className="flex items-center gap-2 text-xs">
            {picked === problem.answer ? (
              <CheckCircle2 className="h-4 w-4 text-[#10B981]" strokeWidth={2} />
            ) : (
              <XCircle className="h-4 w-4 text-[#EF4444]" strokeWidth={2} />
            )}
            <span className="text-[#52525B]">{problem.explanation}</span>
          </div>
        )}
      </div>

      {/* Guess the Algorithm */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-[#0A0A0A]">Guess the Algorithm</h2>
        <p className="text-sm text-[#52525B]">
          Reference string <span className="code-pill">{guessPuzzle.refs.join(' ')}</span> with 3 frames produced exactly{' '}
          <strong className="font-mono text-[#0A0A0A]">{guessPuzzle.targetFaults} page faults</strong>. Which policy was it?
        </p>
        <div className="flex flex-wrap gap-2">
          {['FIFO', 'LRU', 'Optimal'].map((alg) => (
            <button
              key={alg}
              onClick={() => setGuessPick(alg)}
              className={`rounded-full border px-4 py-1.5 text-xs font-medium ${
                guessPick === alg
                  ? alg === guessPuzzle.answer
                    ? 'border-[#10B981] bg-[#10B981] text-white'
                    : 'border-[#EF4444] bg-[#EF4444] text-white'
                  : 'border-[#E5E7EB] bg-white text-[#0A0A0A] hover:border-[#0A0A0A]'
              }`}
            >
              {alg}
            </button>
          ))}
        </div>
        {guessPick && <p className="text-xs font-mono text-[#52525B]">{guessPuzzle.hint}</p>}
      </div>

      {/* Badges */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-bold text-[#0A0A0A]">Badges</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BADGES.map((b) => {
            const on = b.unlocked(store);
            return (
              <div
                key={b.id}
                className={`rounded-xl border p-4 flex items-start gap-3 ${
                  on ? 'border-[#10B981] bg-[#10B981]/[0.05]' : 'border-[#E5E7EB] bg-[#F8F9FA] opacity-70'
                }`}
              >
                <Award className={`h-5 w-5 shrink-0 mt-0.5 ${on ? 'text-[#10B981]' : 'text-[#9CA3AF]'}`} strokeWidth={1.75} />
                <div>
                  <div className="text-xs font-bold text-[#0A0A0A]">{b.title}</div>
                  <div className="text-[11px] text-[#52525B]">{b.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
