import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle } from 'lucide-react';
import {
  PAGE_PRESETS,
  parseReferenceString,
  simulatePageReplacement,
  type PageAlgorithm,
} from '../../engine/pageReplacement';
import { PAGE_REPLACEMENT_THEORY } from '../../data/theory/phase3Theory';
import { useProgressStore } from '../../store/useProgressStore';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';
import { TheoryModal } from '../theory/TheoryModal';
import { LevelWorkspace } from './LevelWorkspace';

const LEVEL_ID = 'unit-4-page-rep';
const ALGOS: Array<{ id: PageAlgorithm; label: string }> = [
  { id: 'FIFO', label: 'FIFO' },
  { id: 'LRU', label: 'LRU' },
  { id: 'OPTIMAL', label: 'Optimal' },
];

type Mode = 'simulate' | 'compare' | 'predict';

export const PageReplacementLevel: React.FC = () => {
  const progress = useProgressStore((s) => s.levels[LEVEL_ID]);
  const markObjective = useProgressStore((s) => s.markObjective);
  const markTheorySeen = useProgressStore((s) => s.markTheorySeen);
  const preferredSpeed = useProgressStore((s) => s.preferredSpeed);
  const setPreferredSpeed = useProgressStore((s) => s.setPreferredSpeed);

  const [theoryOpen, setTheoryOpen] = useState(() => !(progress?.theorySeen));
  const [mode, setMode] = useState<Mode>('simulate');
  const [algo, setAlgo] = useState<PageAlgorithm>('LRU');
  const [refInput, setRefInput] = useState('7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1');
  const [frames, setFrames] = useState(3);
  const [hintsUsed, setHintsUsed] = useState(false);
  const [preds, setPreds] = useState<Record<number, 'hit' | 'fault'>>({});

  const refs = useMemo(() => parseReferenceString(refInput), [refInput]);
  const sim = useMemo(() => simulatePageReplacement(refs, frames, algo), [refs, frames, algo]);
  const compare = useMemo(
    () => ALGOS.map((a) => ({ ...a, res: simulatePageReplacement(refs, frames, a.id) })),
    [refs, frames]
  );

  // Detect Belady's anomaly on current string for FIFO
  const beladyDetected = useMemo(() => {
    const f3 = simulatePageReplacement(refs, 3, 'FIFO').totalFaults;
    const f4 = simulatePageReplacement(refs, 4, 'FIFO').totalFaults;
    return f4 > f3;
  }, [refs]);

  const pb = usePlayback({
    totalSteps: sim.steps.length,
    baseIntervalMs: 1000,
    enableShortcuts: mode !== 'compare',
  });

  useEffect(() => {
    pb.setSpeed(preferredSpeed);
  }, [preferredSpeed]); // eslint-disable-line react-hooks/exhaustive-deps

  const step = sim.steps[pb.stepIndex];

  useEffect(() => {
    if (beladyDetected) markObjective(LEVEL_ID, 'belady', 4, 25);
  }, [beladyDetected, markObjective]);

  useEffect(() => {
    if (mode === 'compare') markObjective(LEVEL_ID, 'compare', 4, 20);
  }, [mode, markObjective]);

  useEffect(() => {
    if (step && step.stepIndex === sim.steps.length - 1 && sim.steps.length > 1) {
      markObjective(LEVEL_ID, 'finish', 4, 20);
    }
  }, [step, sim.steps.length, markObjective]);

  const closeTheory = () => {
    setTheoryOpen(false);
    markTheorySeen(LEVEL_ID);
    markObjective(LEVEL_ID, 'theory', 4, 15);
  };

  const done = progress?.completedObjectives ?? [];
  const objectives = [
    { id: 'theory', label: 'Read Story & Theory', done: done.includes('theory') },
    { id: 'compare', label: 'Compare FIFO, LRU & Optimal side by side', done: done.includes('compare') },
    { id: 'belady', label: 'Load a Belady’s Anomaly string (FIFO)', done: done.includes('belady') },
    { id: 'finish', label: 'Step through a full reference string', done: done.includes('finish') },
  ];

  const isDecision = mode === 'predict' && step && step.refIndex >= 0;
  const actualStatus: 'hit' | 'fault' | null =
    isDecision ? (step.status === 'hit' ? 'hit' : 'fault') : null;
  const picked = isDecision ? preds[step.stepIndex] : undefined;

  const minFaults = Math.min(...compare.map((c) => c.res.totalFaults));
  const maxFaults = Math.max(...compare.map((c) => c.res.totalFaults), 1);

  return (
    <>
      <LevelWorkspace
        unitLabel="Unit IV · Page Replacement"
        title="Page Replacement Lab"
        goal="Compare FIFO, LRU, and Optimal page replacement, predict hits vs. faults, and trigger Belady’s Anomaly."
        progressPercent={progress?.percent ?? 0}
        objectives={objectives}
        hints={[
          'Click the "Belady’s Anomaly" preset and compare FIFO at 3 frames (9 faults) vs 4 frames (10 faults).',
          'On the classic 20-ref string with 3 frames: FIFO = 15, LRU = 12, Optimal = 9 faults.',
        ]}
        onSample={() => {
          setRefInput('7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1');
          setFrames(3);
          setPreds({});
          pb.reset();
        }}
        onRandomize={() => {
          const arr = Array.from({ length: 14 }, () => Math.floor(Math.random() * 6));
          setRefInput(arr.join(', '));
          setPreds({});
          pb.reset();
        }}
        onClear={() => {
          setRefInput('0, 1, 2');
          setPreds({});
          pb.reset();
        }}
        onOpenTheory={() => {
          setHintsUsed(true);
          setTheoryOpen(true);
        }}
        playbackBar={
          mode !== 'compare' ? (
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
            ? `Comparing all 3 policies on ${refs.length} references with ${frames} frames. Best (lowest faults) = ${minFaults}.`
            : step?.narration
        }
        playground={
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
                {([
                  ['simulate', 'Simulate'],
                  ['compare', 'Compare Mode'],
                  ['predict', 'Predict Hit/Fault'],
                ] as Array<[Mode, string]>).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => {
                      setMode(id);
                      if (id === 'predict' && pb.stepIndex === 0 && sim.steps.length > 1) {
                        pb.jumpTo(1);
                      }
                    }}
                    className={`rounded-full px-3.5 py-1 text-xs font-medium ${
                      mode === id ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PAGE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setRefInput(p.referenceString);
                      setFrames(p.frames);
                      if (p.id === 'belady') setAlgo('FIFO');
                      setPreds({});
                      pb.reset();
                    }}
                    className="rounded-full border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11px] font-medium text-[#52525B] hover:border-[#0A0A0A]"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {mode !== 'compare' && (
                <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
                  {ALGOS.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        setAlgo(a.id);
                        setPreds({});
                        pb.reset();
                      }}
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        algo === a.id ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              )}

              <label className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-xs text-[#52525B] ml-auto">
                <span>What-if Frames:</span>
                <input
                  type="range"
                  min={1}
                  max={6}
                  value={frames}
                  onChange={(e) => {
                    setFrames(Number(e.target.value));
                    setPreds({});
                    pb.reset();
                  }}
                  className="w-20 accent-[#0A0A0A]"
                />
                <span className="font-mono font-bold text-[#0A0A0A]">{frames}</span>
              </label>
            </div>

            {beladyDetected && (
              <div className="rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 px-3.5 py-2 font-mono text-xs text-[#065F46]">
                Belady’s Anomaly detected! On FIFO, 4 frames produces more page faults than 3 frames on this string.
              </div>
            )}

            <input
              value={refInput}
              onChange={(e) => {
                setRefInput(e.target.value);
                setPreds({});
                pb.reset();
              }}
              aria-label="Page reference string"
              className="input-light w-full py-2"
            />

            {mode === 'compare' ? (
              <div className="space-y-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
                {compare.map(({ id, label, res }) => {
                  const best = res.totalFaults === minFaults;
                  const pct = (res.totalFaults / maxFaults) * 100;
                  return (
                    <div key={id} className="rounded-lg border border-[#E5E7EB] bg-white p-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="inline-flex items-center gap-1.5 font-sans font-semibold text-[#0A0A0A]">
                          {best && <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2} />}
                          {label}
                        </span>
                        <span>
                          Faults <strong className={best ? 'text-[#059669]' : 'text-[#EF4444]'}>{res.totalFaults}</strong> · Hits{' '}
                          <strong className="text-[#0A0A0A]">{res.totalHits}</strong> · Rate{' '}
                          <strong>{res.faultRate}%</strong>
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#F1F2F4] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${best ? 'bg-[#10B981]' : 'bg-[#334155]'}`}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                {isDecision && actualStatus && (
                  <div className="rounded-xl border border-[#0A0A0A] bg-[#F8F9FA] p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#0A0A0A]">
                      Access #{step.refIndex + 1} (Page {step.page}): Hit or Fault?
                    </span>
                    <div className="flex items-center gap-2">
                      {(['hit', 'fault'] as const).map((choice) => {
                        const chosen = picked === choice;
                        const right = choice === actualStatus;
                        let cls = 'border-[#E5E7EB] bg-white text-[#0A0A0A]';
                        if (picked) {
                          if (right) cls = 'border-[#10B981] bg-[#10B981] text-white';
                          else if (chosen) cls = 'border-[#EF4444] bg-[#EF4444] text-white';
                        }
                        return (
                          <button
                            key={choice}
                            onClick={() => setPreds((prev) => ({ ...prev, [step.stepIndex]: choice }))}
                            disabled={!!picked}
                            className={`rounded-full border px-4 py-1 text-xs font-semibold capitalize ${cls}`}
                          >
                            {choice}
                          </button>
                        );
                      })}
                      {picked && (
                        picked === actualStatus
                          ? <CheckCircle2 className="h-4 w-4 text-[#10B981]" strokeWidth={2} />
                          : <XCircle className="h-4 w-4 text-[#EF4444]" strokeWidth={2} />
                      )}
                      {picked && !hintsUsed && picked === actualStatus && (
                        <span className="font-mono text-[10px] text-[#059669]">Correct</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Reference Tape */}
                <div className="flex flex-wrap gap-1.5">
                  {refs.map((p, i) => {
                    const s = sim.steps[i + 1];
                    const cur = step?.refIndex === i;
                    const past = step ? i < step.refIndex : false;
                    const hit = s?.status === 'hit';
                    const hide = cur && isDecision && !picked;
                    return (
                      <button
                        key={i}
                        onClick={() => pb.jumpTo(i + 1)}
                        className={`h-9 w-9 rounded-lg border font-mono text-xs font-semibold ${
                          hide
                            ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                            : cur
                              ? hit ? 'border-[#10B981] bg-[#10B981] text-white' : 'border-[#EF4444] bg-[#EF4444] text-white'
                              : past
                                ? hit ? 'border-[#10B981]/50 bg-[#10B981]/10 text-[#065F46]' : 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#991B1B]'
                                : 'border-[#E5E7EB] bg-white text-[#52525B]'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>

                {/* Frames */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {step?.frames.map((v, slot) => {
                    const active = step.affectedSlot === slot && !(isDecision && !picked);
                    const hit = active && step.status === 'hit';
                    const fault = active && (step.status === 'fault' || step.status === 'cold');
                    return (
                      <div
                        key={slot}
                        className={`rounded-xl border p-3.5 text-center ${
                          hit ? 'border-[#10B981] bg-[#10B981]/10' : fault ? 'border-[#EF4444] bg-[#EF4444]/10' : 'border-[#E5E7EB] bg-[#F8F9FA]'
                        }`}
                      >
                        <div className="font-mono text-[10px] text-[#6B7280]">Frame {slot}</div>
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={`${slot}-${v ?? 'e'}`}
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 4 }}
                            className="font-mono text-2xl font-bold text-[#0A0A0A] my-0.5"
                          >
                            {v ?? '—'}
                          </motion.div>
                        </AnimatePresence>
                        <div className="font-mono text-[10px] text-[#6B7280]">{step.frameNotes[slot]}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        }
        visualizer={
          <div className="space-y-3 font-mono text-xs">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-2">
                <div className="text-[9.5px] text-[#6B7280]">Hits</div>
                <div className="text-sm font-bold text-[#059669]">{step?.hits ?? 0}</div>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-2">
                <div className="text-[9.5px] text-[#6B7280]">Faults</div>
                <div className="text-sm font-bold text-[#EF4444]">{step?.faults ?? 0}</div>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-2">
                <div className="text-[9.5px] text-[#6B7280]">Fault %</div>
                <div className="text-sm font-bold text-[#0A0A0A]">{step?.faultRate ?? 0}%</div>
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[10px] uppercase text-[#6B7280]">Totals ({frames} frames)</div>
              {compare.map((c) => (
                <div key={c.id} className="flex justify-between rounded border border-[#E5E7EB] bg-white px-3 py-1.5">
                  <span>{c.label}</span>
                  <span>{c.res.totalFaults} faults / {c.res.totalHits} hits</span>
                </div>
              ))}
            </div>
          </div>
        }
      />

      <TheoryModal
        open={theoryOpen}
        content={PAGE_REPLACEMENT_THEORY}
        onClose={closeTheory}
        onTryInPlayground={() => {
          setRefInput('1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5');
          setAlgo('FIFO');
          setFrames(3);
          pb.reset();
        }}
      />
    </>
  );
};
