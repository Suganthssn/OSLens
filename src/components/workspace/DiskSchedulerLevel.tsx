import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import {
  parseTrackQueue,
  simulateDiskScheduling,
  type DiskAlgorithm,
} from '../../engine/diskScheduling';
import { DISK_THEORY } from '../../data/theory/phase3Theory';
import { useProgressStore } from '../../store/useProgressStore';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';
import { TheoryModal } from '../theory/TheoryModal';
import { LevelWorkspace } from './LevelWorkspace';

const LEVEL_ID = 'unit-4-disk';
const ALGOS: Array<{ id: DiskAlgorithm; label: string }> = [
  { id: 'FCFS', label: 'FCFS' },
  { id: 'SSTF', label: 'SSTF' },
  { id: 'SCAN', label: 'SCAN' },
  { id: 'LOOK', label: 'LOOK' },
  { id: 'CSCAN', label: 'C-SCAN' },
  { id: 'CLOOK', label: 'C-LOOK' },
];

export const DiskSchedulerLevel: React.FC = () => {
  const progress = useProgressStore((s) => s.levels[LEVEL_ID]);
  const markObjective = useProgressStore((s) => s.markObjective);
  const markTheorySeen = useProgressStore((s) => s.markTheorySeen);
  const preferredSpeed = useProgressStore((s) => s.preferredSpeed);
  const setPreferredSpeed = useProgressStore((s) => s.setPreferredSpeed);

  const [theoryOpen, setTheoryOpen] = useState(() => !(progress?.theorySeen));
  const [mode, setMode] = useState<'simulate' | 'compare'>('simulate');
  const [algo, setAlgo] = useState<DiskAlgorithm>('SSTF');
  const [head, setHead] = useState(53);
  const [diskSize, setDiskSize] = useState(200);
  const [direction, setDirection] = useState<'right' | 'left'>('right');
  const [queueInput, setQueueInput] = useState('98, 183, 37, 122, 14, 124, 65, 67');

  const maxTrack = diskSize - 1;
  const queue = useMemo(() => parseTrackQueue(queueInput, maxTrack), [queueInput, maxTrack]);
  const sim = useMemo(
    () => simulateDiskScheduling(queue, head, algo, diskSize, direction),
    [queue, head, algo, diskSize, direction]
  );
  const comparison = useMemo(
    () => ALGOS.map((a) => ({ ...a, total: simulateDiskScheduling(queue, head, a.id, diskSize, direction).totalSeek })),
    [queue, head, diskSize, direction]
  );

  const pb = usePlayback({ totalSteps: sim.steps.length, baseIntervalMs: 950, enableShortcuts: mode === 'simulate' });
  useEffect(() => {
    pb.setSpeed(preferredSpeed);
  }, [preferredSpeed]); // eslint-disable-line react-hooks/exhaustive-deps

  const step = sim.steps[pb.stepIndex];
  const curTrack = step?.toTrack ?? head;

  useEffect(() => {
    if (mode === 'compare') markObjective(LEVEL_ID, 'compare', 3, 20);
  }, [mode, markObjective]);
  useEffect(() => {
    if (step && step.stepIndex === sim.steps.length - 1 && sim.steps.length > 1) {
      markObjective(LEVEL_ID, 'finish', 3, 20);
    }
  }, [step, sim.steps.length, markObjective]);

  const closeTheory = () => {
    setTheoryOpen(false);
    markTheorySeen(LEVEL_ID);
    markObjective(LEVEL_ID, 'theory', 3, 15);
  };

  const done = progress?.completedObjectives ?? [];
  const objectives = [
    { id: 'theory', label: 'Read Story & Theory', done: done.includes('theory') },
    { id: 'compare', label: 'Compare all 6 disk algorithms', done: done.includes('compare') },
    { id: 'finish', label: 'Complete a full disk sweep', done: done.includes('finish') },
  ];

  const minSeek = Math.min(...comparison.map((c) => c.total));
  const maxSeek = Math.max(...comparison.map((c) => c.total), 1);

  return (
    <>
      <LevelWorkspace
        unitLabel="Unit IV · Disk Scheduling"
        title="Disk Arm Lab"
        goal="Compare FCFS, SSTF, SCAN, LOOK, C-SCAN, and C-LOOK seek distances using the what-if head slider."
        progressPercent={progress?.percent ?? 0}
        objectives={objectives}
        hints={[
          'On the classic queue (head 53): FCFS = 640 cylinders, SSTF = 236 cylinders.',
          'LOOK avoids touching the boundary cylinder 0 or 199.',
        ]}
        onSample={() => {
          setHead(53);
          setDiskSize(200);
          setDirection('right');
          setQueueInput('98, 183, 37, 122, 14, 124, 65, 67');
          pb.reset();
        }}
        onRandomize={() => {
          const arr = Array.from({ length: 8 }, () => Math.floor(Math.random() * maxTrack));
          setQueueInput(arr.join(', '));
          pb.reset();
        }}
        onClear={() => {
          setQueueInput('50, 120');
          pb.reset();
        }}
        onOpenTheory={() => setTheoryOpen(true)}
        playbackBar={
          mode === 'simulate' ? (
            <PlaybackControls
              stepIndex={pb.stepIndex}
              totalSteps={sim.steps.length}
              isPlaying={pb.isPlaying}
              speed={preferredSpeed}
              onTogglePlay={pb.togglePlay}
              onPrev={pb.prev}
              onNext={pb.next}
              onReset={pb.reset}
              onSpeedChange={(s) => {
                pb.setSpeed(s);
                setPreferredSpeed(s);
              }}
              onJumpTo={pb.jumpTo}
            />
          ) : undefined
        }
        caption={
          mode === 'compare'
            ? `Lowest total seek on this queue is ${minSeek} cylinders (direction: ${direction}).`
            : step?.narration
        }
        playground={
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
                <button onClick={() => setMode('simulate')} className={`rounded-full px-3.5 py-1 text-xs font-medium ${mode === 'simulate' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}>Simulate</button>
                <button onClick={() => setMode('compare')} className={`rounded-full px-3.5 py-1 text-xs font-medium ${mode === 'compare' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}>Compare All 6</button>
              </div>
              <div className="inline-flex rounded-full border border-[#E5E7EB] bg-white p-0.5 text-[11px]">
                <button onClick={() => { setDirection('left'); pb.reset(); }} className={`rounded-full px-2.5 py-0.5 ${direction === 'left' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}>← 0</button>
                <button onClick={() => { setDirection('right'); pb.reset(); }} className={`rounded-full px-2.5 py-0.5 ${direction === 'right' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}>→ {maxTrack}</button>
              </div>
            </div>

            {mode === 'simulate' && (
              <div className="inline-flex flex-wrap rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
                {ALGOS.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => { setAlgo(a.id); pb.reset(); }}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${algo === a.id ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-xs text-[#52525B]">
                <span>What-if Head:</span>
                <input type="range" min={0} max={maxTrack} value={head} onChange={(e) => { setHead(Number(e.target.value)); pb.reset(); }} className="w-24 accent-[#0A0A0A]" />
                <span className="font-mono font-bold text-[#0A0A0A] w-8">{head}</span>
              </label>
              <input value={queueInput} onChange={(e) => { setQueueInput(e.target.value); pb.reset(); }} aria-label="Cylinder request queue" className="input-light flex-1 min-w-[180px] py-1.5" />
            </div>

            {mode === 'compare' ? (
              <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
                {comparison.map((c) => {
                  const best = c.total === minSeek;
                  return (
                    <div key={c.id} className="rounded-lg border border-[#E5E7EB] bg-white p-2.5 space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="inline-flex items-center gap-1.5 font-sans font-semibold text-[#0A0A0A]">
                          {best && <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2} />}
                          {c.label}
                        </span>
                        <strong className={best ? 'text-[#059669]' : 'text-[#0A0A0A]'}>{c.total} cyl</strong>
                      </div>
                      <div className="h-2 rounded-full bg-[#F1F2F4] overflow-hidden">
                        <div className={`h-full rounded-full ${best ? 'bg-[#10B981]' : 'bg-[#334155]'}`} style={{ width: `${Math.max(4, (c.total / maxSeek) * 100)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-5 pt-9 pb-4 space-y-2">
                <div className="relative h-1.5 w-full rounded-full bg-[#D1D5DB]">
                  {queue.map((t, i) => (
                    <span
                      key={`${t}-${i}`}
                      style={{ left: `${(t / maxTrack) * 100}%` }}
                      className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full border ${
                        step?.pendingRequests.includes(t) ? 'border-[#0A0A0A] bg-white' : 'border-[#10B981] bg-[#10B981]'
                      }`}
                    />
                  ))}
                  <motion.div
                    initial={false}
                    animate={{ left: `${(curTrack / maxTrack) * 100}%` }}
                    transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                    className="absolute -top-6 -translate-x-1/2 flex flex-col items-center"
                  >
                    <span className="rounded-full bg-[#0A0A0A] px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                      {curTrack}
                    </span>
                    <span className="h-3.5 w-[1.5px] bg-[#0A0A0A]" />
                  </motion.div>
                </div>
                <div className="flex justify-between font-mono text-[10px] text-[#6B7280]">
                  <span>0</span>
                  <span>{Math.round(maxTrack / 2)}</span>
                  <span>{maxTrack}</span>
                </div>
              </div>
            )}
          </div>
        }
        visualizer={
          <div className="space-y-2.5 font-mono text-xs">
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-3 flex justify-between">
              <span className="text-[#6B7280]">Cumulative seek</span>
              <strong className="text-[#0A0A0A]">{step?.cumulativeSeek ?? 0}</strong>
            </div>
            <div className="space-y-1">
              {comparison.map((c) => (
                <div key={c.id} className="flex justify-between rounded border border-[#E5E7EB] bg-white px-3 py-1.5">
                  <span>{c.label}</span>
                  <span>{c.total}</span>
                </div>
              ))}
            </div>
          </div>
        }
      />

      <TheoryModal open={theoryOpen} content={DISK_THEORY} onClose={closeTheory} />
    </>
  );
};
