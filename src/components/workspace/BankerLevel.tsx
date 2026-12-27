import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import {
  BANKER_PRESETS,
  simulateBankersAlgorithm,
  validateBankerMatrices,
} from '../../engine/bankersAlgorithm';
import { BANKER_THEORY } from '../../data/theory/phase3Theory';
import { useProgressStore } from '../../store/useProgressStore';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';
import { TheoryModal } from '../theory/TheoryModal';
import { LevelWorkspace } from './LevelWorkspace';

const LEVEL_ID = 'unit-3-banker';

export const BankerLevel: React.FC = () => {
  const progress = useProgressStore((s) => s.levels[LEVEL_ID]);
  const markObjective = useProgressStore((s) => s.markObjective);
  const markTheorySeen = useProgressStore((s) => s.markTheorySeen);
  const preferredSpeed = useProgressStore((s) => s.preferredSpeed);
  const setPreferredSpeed = useProgressStore((s) => s.setPreferredSpeed);

  const [theoryOpen, setTheoryOpen] = useState(() => !(progress?.theorySeen));
  const [alloc, setAlloc] = useState(BANKER_PRESETS[0].allocation.map((r) => [...r]));
  const [maxM, setMaxM] = useState(BANKER_PRESETS[0].max.map((r) => [...r]));
  const [avail, setAvail] = useState([...BANKER_PRESETS[0].available]);
  const [safeGuess, setSafeGuess] = useState<null | 'safe' | 'unsafe'>(null);

  const validationErrors = useMemo(() => validateBankerMatrices(alloc, maxM), [alloc, maxM]);
  const sim = useMemo(() => simulateBankersAlgorithm(alloc, maxM, avail), [alloc, maxM, avail]);
  const pb = usePlayback({ totalSteps: sim.steps.length, baseIntervalMs: 1100 });
  const step = sim.steps[pb.stepIndex];

  useEffect(() => {
    pb.setSpeed(preferredSpeed);
  }, [preferredSpeed]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!step) return;
    if (step.phase === 'safe') markObjective(LEVEL_ID, 'safe', 4, 20);
    if (step.phase === 'unsafe') markObjective(LEVEL_ID, 'unsafe', 4, 20);
  }, [step, markObjective]);

  const closeTheory = () => {
    setTheoryOpen(false);
    markTheorySeen(LEVEL_ID);
    markObjective(LEVEL_ID, 'theory', 4, 15);
  };

  const handleGuess = (g: 'safe' | 'unsafe') => {
    setSafeGuess(g);
    const correct = (g === 'safe') === sim.isSafe;
    if (correct) markObjective(LEVEL_ID, 'predict', 4, 20);
  };

  const done = progress?.completedObjectives ?? [];
  const objectives = [
    { id: 'theory', label: 'Read Story & Theory', done: done.includes('theory') },
    { id: 'predict', label: 'Predict Safe vs. Unsafe accurately', done: done.includes('predict') },
    { id: 'safe', label: 'Run a SAFE state to completion', done: done.includes('safe') },
    { id: 'unsafe', label: 'Trigger an UNSAFE state', done: done.includes('unsafe') },
  ];

  return (
    <>
      <LevelWorkspace
        unitLabel="Unit III · Deadlock Avoidance"
        title="Banker’s Algorithm Lab"
        goal="Compute Need = Max − Allocation, predict Safe vs. Unsafe states, and break unsafe allocations."
        progressPercent={progress?.percent ?? 0}
        objectives={objectives}
        hints={[
          'Need[i] = Max[i] − Allocation[i]. Grant Pi only when EVERY resource satisfies Need ≤ Work.',
          'Try the "Unsafe State" preset to see what happens when Work stalls.',
        ]}
        onSample={() => {
          setAlloc(BANKER_PRESETS[0].allocation.map((r) => [...r]));
          setMaxM(BANKER_PRESETS[0].max.map((r) => [...r]));
          setAvail([...BANKER_PRESETS[0].available]);
          setSafeGuess(null);
          pb.reset();
        }}
        onRandomize={() => {
          const p = BANKER_PRESETS[Math.floor(Math.random() * BANKER_PRESETS.length)];
          setAlloc(p.allocation.map((r) => [...r]));
          setMaxM(p.max.map((r) => [...r]));
          setAvail([...p.available]);
          setSafeGuess(null);
          pb.reset();
        }}
        onClear={() => {
          setAvail([0, 0, 0]);
          setSafeGuess(null);
          pb.reset();
        }}
        onOpenTheory={() => setTheoryOpen(true)}
        playbackBar={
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
        }
        caption={step?.narration}
        playground={
          <div className="space-y-4">
            {/* Presets + Safe/Unsafe prediction */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {BANKER_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setAlloc(p.allocation.map((r) => [...r]));
                      setMaxM(p.max.map((r) => [...r]));
                      setAvail([...p.available]);
                      setSafeGuess(null);
                      pb.reset();
                    }}
                    className="rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-[11px] font-medium text-[#52525B] hover:border-[#0A0A0A]"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[10.5px] text-[#6B7280]">Predict:</span>
                {(['safe', 'unsafe'] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => handleGuess(g)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold capitalize ${
                      safeGuess === g
                        ? (g === 'safe') === sim.isSafe
                          ? 'border-[#10B981] bg-[#10B981] text-white'
                          : 'border-[#EF4444] bg-[#EF4444] text-white'
                        : 'border-[#E5E7EB] bg-white text-[#0A0A0A] hover:border-[#0A0A0A]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
                {safeGuess && (
                  (safeGuess === 'safe') === sim.isSafe
                    ? <CheckCircle2 className="h-4 w-4 text-[#10B981]" strokeWidth={2} />
                    : <XCircle className="h-4 w-4 text-[#EF4444]" strokeWidth={2} />
                )}
              </div>
            </div>

            {/* Available vector editor */}
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
              <span className="text-[#6B7280]">Available:</span>
              {sim.resourceNames.map((r, j) => (
                <label key={r} className="flex items-center gap-1">
                  <span>{r}</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={avail[j]}
                    onChange={(e) => {
                      const nv = Math.max(0, Math.min(30, Number(e.target.value) || 0));
                      setAvail((prev) => prev.map((x, ci) => (ci === j ? nv : x)));
                      setSafeGuess(null);
                      pb.reset();
                    }}
                    className="input-light w-12 py-0.5 text-center"
                  />
                </label>
              ))}
            </div>

            {validationErrors.length > 0 && (
              <div
                role="alert"
                className="rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/[0.05] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#991B1B]"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#EF4444]" strokeWidth={1.75} />
                <div className="space-y-0.5">
                  <p className="font-semibold">Max must be ≥ Allocation (clamped to 0 for Need):</p>
                  <p>{validationErrors.join(' ')}</p>
                </div>
              </div>
            )}

            {/* Matrix */}
            <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
              <table className="w-full font-mono text-xs">
                <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-[10px] uppercase text-[#6B7280]">
                  <tr>
                    <th className="px-3 py-2 text-left">Proc</th>
                    <th colSpan={sim.resourceNames.length} className="px-2 py-2 border-l border-[#E5E7EB]">Alloc</th>
                    <th colSpan={sim.resourceNames.length} className="px-2 py-2 border-l border-[#E5E7EB]">Max</th>
                    <th colSpan={sim.resourceNames.length} className="px-2 py-2 border-l border-[#E5E7EB]">Need</th>
                    <th className="px-3 py-2 border-l border-[#E5E7EB]">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {sim.processNames.map((pid, i) => {
                    const st = step?.rowStatuses[i] ?? 'pending';
                    return (
                      <tr key={pid} className={st === 'granted' ? 'bg-[#10B981]/10' : st === 'skipped' ? 'bg-[#F8F9FA]' : ''}>
                        <td className="px-3 py-1.5 font-bold text-[#0A0A0A]">{pid}</td>
                        {alloc[i].map((v, j) => (
                          <td key={`a${j}`} className={`px-1 py-1 text-center ${j === 0 ? 'border-l border-[#E5E7EB]' : ''}`}>
                            <input
                              type="number"
                              min={0}
                              max={30}
                              value={v}
                              onChange={(e) => {
                                const nv = Math.max(0, Math.min(30, Number(e.target.value) || 0));
                                setAlloc((prev) => prev.map((r, ri) => (ri === i ? r.map((x, ci) => (ci === j ? nv : x)) : r)));
                                setSafeGuess(null);
                                pb.reset();
                              }}
                              className="input-light w-10 py-0.5 text-center"
                            />
                          </td>
                        ))}
                        {maxM[i].map((v, j) => (
                          <td key={`m${j}`} className={`px-1 py-1 text-center ${j === 0 ? 'border-l border-[#E5E7EB]' : ''}`}>
                            <input
                              type="number"
                              min={0}
                              max={30}
                              value={v}
                              onChange={(e) => {
                                const nv = Math.max(0, Math.min(30, Number(e.target.value) || 0));
                                setMaxM((prev) => prev.map((r, ri) => (ri === i ? r.map((x, ci) => (ci === j ? nv : x)) : r)));
                                setSafeGuess(null);
                                pb.reset();
                              }}
                              className="input-light w-10 py-0.5 text-center"
                            />
                          </td>
                        ))}
                        {sim.need[i].map((v, j) => (
                          <td
                            key={`n${j}`}
                            className={`px-2 py-1 text-center ${j === 0 ? 'border-l border-[#E5E7EB]' : ''} ${
                              step && v > step.work[j] && st !== 'granted' ? 'text-[#EF4444] font-bold' : ''
                            }`}
                          >
                            {v}
                          </td>
                        ))}
                        <td className="px-3 py-1.5 text-center border-l border-[#E5E7EB]">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${st === 'granted' ? 'bg-[#10B981]/15 text-[#065F46]' : st === 'skipped' ? 'bg-[#EF4444]/10 text-[#991B1B]' : 'bg-[#F1F2F4] text-[#6B7280]'}`}>
                            {st}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        }
        visualizer={
          <div className="space-y-3 font-mono text-xs">
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-3">
              <div className="text-[10px] text-[#6B7280] uppercase mb-1">Current Work Vector</div>
              <div className="text-base font-bold text-[#0A0A0A]">[{step?.work.join(', ')}]</div>
            </div>
            <div className="space-y-1.5">
              <div className="text-[10px] text-[#6B7280] uppercase">Safe Sequence</div>
              <div className="flex flex-wrap gap-1.5">
                {step?.safeSequence.length ? (
                  step.safeSequence.map((pid) => (
                    <motion.span key={pid} initial={{ scale: 0.85 }} animate={{ scale: 1 }} className="rounded-full bg-[#10B981] px-2.5 py-0.5 text-white font-semibold">
                      {pid}
                    </motion.span>
                  ))
                ) : (
                  <span className="text-[#9CA3AF]">Pending…</span>
                )}
              </div>
            </div>
          </div>
        }
      />

      <TheoryModal open={theoryOpen} content={BANKER_THEORY} onClose={closeTheory} />
    </>
  );
};
