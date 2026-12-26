import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Plus, Trash2, XCircle } from 'lucide-react';
import {
  CPU_PRESETS,
  PROCESS_COLORS,
  simulateCpuScheduling,
  validateCpuProcesses,
  type ProcessInput,
  type SchedulingAlgorithm,
} from '../../engine/cpuScheduling';
import { CPU_THEORY } from '../../data/theory/cpuTheory';
import { useProgressStore } from '../../store/useProgressStore';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';
import { TheoryModal } from '../theory/TheoryModal';
import { LevelWorkspace } from './LevelWorkspace';

const LEVEL_ID = 'unit-2-cpu';

const ALL_ALGOS: Array<{ id: SchedulingAlgorithm; label: string }> = [
  { id: 'FCFS', label: 'FCFS' },
  { id: 'SJF', label: 'SJF (NP)' },
  { id: 'SRTF', label: 'SRTF (P)' },
  { id: 'PRIORITY', label: 'Priority (NP)' },
  { id: 'PRIORITY_P', label: 'Priority (P)' },
  { id: 'RR', label: 'Round Robin' },
];

type LabMode = 'simulate' | 'compare' | 'predict';

const CpuFlowDiagram: React.FC = () => (
  <svg viewBox="0 0 560 92" className="w-full max-w-lg mx-auto h-auto select-none">
    <defs>
      <marker id="cpu-th-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#0A0A0A" />
      </marker>
    </defs>
    {[
      { x: 10, label: 'Arrivals' },
      { x: 150, label: 'Ready Queue' },
      { x: 295, label: 'Scheduler' },
      { x: 435, label: 'CPU Core' },
    ].map((box, i) => (
      <g key={box.label}>
        <rect x={box.x} y={24} width={110} height={42} rx={10} fill={i === 3 ? '#0A0A0A' : '#FFFFFF'} stroke="#0A0A0A" strokeWidth={1.25} />
        <text x={box.x + 55} y={49} textAnchor="middle" fill={i === 3 ? '#FFFFFF' : '#0A0A0A'} fontSize={11.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">
          {box.label}
        </text>
        {i < 3 && (
          <line x1={box.x + 112} y1={45} x2={box.x + 136} y2={45} stroke="#0A0A0A" strokeWidth={1.4} markerEnd="url(#cpu-th-arr)" />
        )}
      </g>
    ))}
    <path d="M 490 68 C 490 86, 205 86, 205 68" fill="none" stroke="#64748B" strokeWidth={1.25} strokeDasharray="4 3" markerEnd="url(#cpu-th-arr)" />
    <text x={348} y={84} textAnchor="middle" fill="#64748B" fontSize={9.5} fontFamily="JetBrains Mono, monospace">
      preempt / quantum expired
    </text>
  </svg>
);

export const CpuSchedulerLevel: React.FC = () => {
  const levelProgress = useProgressStore((s) => s.levels[LEVEL_ID]);
  const markObjective = useProgressStore((s) => s.markObjective);
  const markTheorySeen = useProgressStore((s) => s.markTheorySeen);
  const preferredSpeed = useProgressStore((s) => s.preferredSpeed);
  const setPreferredSpeed = useProgressStore((s) => s.setPreferredSpeed);

  const [theoryOpen, setTheoryOpen] = useState(() => !(levelProgress?.theorySeen));
  const [mode, setMode] = useState<LabMode>('simulate');
  const [algorithm, setAlgorithm] = useState<SchedulingAlgorithm>('SRTF');
  const [quantum, setQuantum] = useState(2);
  const [agingInterval, setAgingInterval] = useState(0);
  const [processes, setProcesses] = useState<ProcessInput[]>(() =>
    CPU_PRESETS[0].processes.map((p) => ({ ...p }))
  );
  const [hintsUsed, setHintsUsed] = useState(false);

  // Predict-before-reveal state
  const [predictionAnswers, setPredictionAnswers] = useState<Record<number, string>>({});

  const validationErrors = useMemo(() => validateCpuProcesses(processes), [processes]);
  const isValid = validationErrors.length === 0;

  const sim = useMemo(
    () =>
      isValid
        ? simulateCpuScheduling(processes, algorithm, quantum, { agingInterval })
        : null,
    [processes, algorithm, quantum, agingInterval, isValid]
  );

  const compareResults = useMemo(() => {
    if (!isValid || mode !== 'compare') return [];
    return ALL_ALGOS.map((a) => ({
      id: a.id,
      label: a.label,
      res: simulateCpuScheduling(processes, a.id, quantum, { agingInterval }),
    }));
  }, [isValid, mode, processes, quantum, agingInterval]);

  const pb = usePlayback({
    totalSteps: sim?.steps.length ?? 1,
    baseIntervalMs: 1100,
    enableShortcuts: mode !== 'compare',
  });

  useEffect(() => {
    pb.setSpeed(preferredSpeed);
  }, [preferredSpeed]); // eslint-disable-line react-hooks/exhaustive-deps

  const step = sim?.steps[pb.stepIndex];
  const maxTime = Math.max(sim?.totalTime ?? 1, 1);

  // Track real simulator events to auto-tick objectives
  useEffect(() => {
    if (!step) return;
    if (step.events.includes('preempt') || step.events.includes('quantum-expired')) {
      markObjective(LEVEL_ID, 'preempt', 5, 20);
    }
    if (step.events.includes('finish')) {
      markObjective(LEVEL_ID, 'finish', 5, 25);
    }
  }, [step, markObjective]);

  useEffect(() => {
    if (mode === 'compare' && isValid) {
      markObjective(LEVEL_ID, 'compare', 5, 20);
    }
  }, [mode, isValid, markObjective]);

  const closeTheory = () => {
    setTheoryOpen(false);
    markTheorySeen(LEVEL_ID);
    markObjective(LEVEL_ID, 'theory', 5, 15);
  };

  const loadSample = () => {
    setProcesses(CPU_PRESETS[0].processes.map((p) => ({ ...p })));
    setAlgorithm('SRTF');
    setQuantum(2);
    setAgingInterval(0);
    setPredictionAnswers({});
    pb.reset();
  };

  const randomize = () => {
    const count = 4 + Math.floor(Math.random() * 2); // 4 or 5
    const next: ProcessInput[] = Array.from({ length: count }, (_, i) => ({
      id: `P${i + 1}`,
      arrivalTime: i === 0 ? 0 : Math.floor(Math.random() * 6),
      burstTime: 1 + Math.floor(Math.random() * 9),
      priority: 1 + Math.floor(Math.random() * 5),
      color: PROCESS_COLORS[i % PROCESS_COLORS.length],
    }));
    setProcesses(next);
    setPredictionAnswers({});
    pb.reset();
  };

  const clearProcesses = () => {
    setProcesses([
      { id: 'P1', arrivalTime: 0, burstTime: 4, priority: 1, color: PROCESS_COLORS[0] },
    ]);
    setPredictionAnswers({});
    pb.reset();
  };

  const updateProc = (idx: number, field: keyof ProcessInput, raw: string) => {
    setProcesses((prev) =>
      prev.map((p, i) => {
        if (i !== idx) return p;
        if (field === 'id') return { ...p, id: raw.slice(0, 6) };
        const parsed = raw === '' ? NaN : Number(raw);
        return { ...p, [field]: parsed };
      })
    );
    setPredictionAnswers({});
    pb.reset();
  };

  const doneIds = levelProgress?.completedObjectives ?? [];
  const objectives = [
    { id: 'theory', label: 'Read Story & Theory pop-up', done: doneIds.includes('theory') },
    { id: 'preempt', label: 'Observe a preemption or RR quantum slice', done: doneIds.includes('preempt') },
    { id: 'compare', label: 'Compare all 6 algorithms side by side', done: doneIds.includes('compare') },
    { id: 'predict', label: 'Predict the next running process correctly', done: doneIds.includes('predict') },
    { id: 'finish', label: 'Play a schedule to completion', done: doneIds.includes('finish') },
  ];

  // Prediction prompt at current step
  const prediction = mode === 'predict' ? step?.prediction : undefined;
  const userPick = prediction ? predictionAnswers[step!.stepIndex] : undefined;
  const handlePredict = (pid: string) => {
    if (!step?.prediction || userPick !== undefined) return;
    setPredictionAnswers((prev) => ({ ...prev, [step.stepIndex]: pid }));
    if (pid === step.prediction.correctPid) {
      markObjective(LEVEL_ID, 'predict', 5, hintsUsed ? 10 : 20);
    }
  };

  const lowestWt =
    compareResults.length > 0
      ? Math.min(...compareResults.map((c) => c.res.averages.wt))
      : 0;
  const maxCompareWt =
    compareResults.length > 0
      ? Math.max(...compareResults.map((c) => c.res.averages.wt), 1)
      : 1;

  return (
    <>
      <LevelWorkspace
        unitLabel="Unit II · CPU Scheduling"
        title="CPU Scheduler"
        goal="Compare non-preemptive vs. preemptive schedulers, prevent starvation with aging, and predict the next running process."
        progressPercent={levelProgress?.percent ?? 0}
        objectives={objectives}
        hints={[
          'Remember: in SRTF, compare REMAINING time (not original BT) when a new job arrives.',
          'Try the "Convoy Effect" preset (24, 3, 3 at t=0): FCFS avg WT = 17 ms, RR (q=4) ≈ 5.67 ms.',
          'Enable Aging on Priority (P) so waiting jobs get boosted every few milliseconds.',
        ]}
        onSample={loadSample}
        onRandomize={randomize}
        onClear={clearProcesses}
        onOpenTheory={() => {
          setHintsUsed(true);
          setTheoryOpen(true);
        }}
        playbackBar={
          mode !== 'compare' && sim ? (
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
            ? 'Compare Mode runs every algorithm on the exact same process table. Green highlights the lowest average waiting time.'
            : step?.narration
        }
        playground={
          <div className="space-y-4">
            {/* Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
                {([
                  ['simulate', 'Simulate'],
                  ['compare', 'Compare Mode'],
                  ['predict', 'Predict'],
                ] as Array<[LabMode, string]>).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => {
                      setMode(id);
                      if (id === 'predict') {
                        pb.setIsPlaying(false);
                        // Jump straight to first decision step so students can predict immediately
                        const firstDecision = sim?.steps.findIndex((s) => !!s.prediction) ?? -1;
                        if (firstDecision >= 0) pb.jumpTo(firstDecision);
                      }
                    }}
                    className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                      mode === id
                        ? 'bg-[#0A0A0A] text-white'
                        : 'text-[#52525B] hover:text-[#0A0A0A]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Presets */}
              <div className="flex flex-wrap gap-1.5">
                {CPU_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setProcesses(p.processes.map((x) => ({ ...x })));
                      setAlgorithm(p.algorithm);
                      setQuantum(p.quantum);
                      setAgingInterval(p.id === 'priority' ? 3 : 0);
                      setPredictionAnswers({});
                      pb.reset();
                    }}
                    className="rounded-full border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11px] font-medium text-[#52525B] hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Algorithm selector & What-if sliders */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {mode !== 'compare' && (
                <div className="inline-flex flex-wrap rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
                  {ALL_ALGOS.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        setAlgorithm(a.id);
                        setPredictionAnswers({});
                        pb.reset();
                      }}
                      className={`rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors ${
                        algorithm === a.id
                          ? 'bg-[#0A0A0A] text-white'
                          : 'text-[#52525B] hover:text-[#0A0A0A]'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 ml-auto">
                {(algorithm === 'RR' || mode === 'compare') && (
                  <label className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-xs text-[#52525B]">
                    <span>What-if q:</span>
                    <input
                      type="range"
                      min={1}
                      max={8}
                      value={quantum}
                      onChange={(e) => {
                        setQuantum(Number(e.target.value));
                        setPredictionAnswers({});
                        pb.reset();
                      }}
                      className="w-16 accent-[#0A0A0A]"
                    />
                    <span className="font-mono font-semibold text-[#0A0A0A] w-6">{quantum}ms</span>
                  </label>
                )}

                {(algorithm === 'PRIORITY' || algorithm === 'PRIORITY_P' || mode === 'compare') && (
                  <label className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-xs text-[#52525B]">
                    <span>Aging:</span>
                    <input
                      type="range"
                      min={0}
                      max={8}
                      value={agingInterval}
                      onChange={(e) => {
                        setAgingInterval(Number(e.target.value));
                        setPredictionAnswers({});
                        pb.reset();
                      }}
                      className="w-14 accent-[#0A0A0A]"
                    />
                    <span className="font-mono font-semibold text-[#0A0A0A]">
                      {agingInterval === 0 ? 'off' : `${agingInterval}ms`}
                    </span>
                  </label>
                )}
              </div>
            </div>

            {/* Tie-breaking rules strip (required by Section 11) */}
            {sim && mode !== 'compare' && (
              <div className="flex flex-wrap gap-1.5">
                {sim.tieBreakingRules.map((rule) => (
                  <span key={rule} className="code-pill text-[10px]">
                    {rule}
                  </span>
                ))}
              </div>
            )}

            {/* Plain-English Validation Errors */}
            {!isValid && (
              <div
                role="alert"
                className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/[0.06] p-3.5 space-y-1 text-xs text-[#991B1B]"
              >
                <div className="inline-flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="h-3.5 w-3.5 text-[#EF4444]" strokeWidth={1.75} />
                  Fix input errors to run the simulation:
                </div>
                <ul className="list-disc pl-5 space-y-0.5">
                  {validationErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Editable Process Table */}
            <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
              <table className="w-full text-xs">
                <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] font-mono text-[10px] uppercase text-[#6B7280]">
                  <tr>
                    <th className="px-3 py-2 text-left">PID</th>
                    <th className="px-2 py-2 text-left">Arrival (AT)</th>
                    <th className="px-2 py-2 text-left">Burst (BT)</th>
                    <th className="px-2 py-2 text-left">Priority</th>
                    <th className="px-3 py-2 text-right">
                      <button
                        onClick={() => {
                          if (processes.length >= 8) return;
                          const n = processes.length + 1;
                          setProcesses((prev) => [
                            ...prev,
                            {
                              id: `P${n}`,
                              arrivalTime: n - 1,
                              burstTime: 3,
                              priority: n,
                              color: PROCESS_COLORS[(n - 1) % PROCESS_COLORS.length],
                            },
                          ]);
                          pb.reset();
                        }}
                        disabled={processes.length >= 8}
                        className="inline-flex items-center gap-0.5 rounded-full border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10px] text-[#0A0A0A]"
                      >
                        <Plus className="h-3 w-3" strokeWidth={1.5} /> Add
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {processes.map((p, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: p.color }}
                          />
                          <input
                            type="text"
                            value={p.id}
                            aria-label={`Process ${idx + 1} ID`}
                            onChange={(e) => updateProc(idx, 'id', e.target.value)}
                            className="input-light w-14 py-1 font-semibold"
                          />
                        </div>
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          value={Number.isNaN(p.arrivalTime) ? '' : p.arrivalTime}
                          aria-label={`${p.id} arrival time`}
                          onChange={(e) => updateProc(idx, 'arrivalTime', e.target.value)}
                          className="input-light w-16 py-1"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          value={Number.isNaN(p.burstTime) ? '' : p.burstTime}
                          aria-label={`${p.id} burst time`}
                          onChange={(e) => updateProc(idx, 'burstTime', e.target.value)}
                          className="input-light w-16 py-1"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          value={Number.isNaN(p.priority) ? '' : p.priority}
                          aria-label={`${p.id} priority`}
                          onChange={(e) => updateProc(idx, 'priority', e.target.value)}
                          className="input-light w-16 py-1"
                        />
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <button
                          onClick={() => {
                            if (processes.length <= 1) return;
                            setProcesses((prev) => prev.filter((_, i) => i !== idx));
                            pb.reset();
                          }}
                          disabled={processes.length <= 1}
                          className="text-[#9CA3AF] hover:text-[#EF4444] disabled:opacity-25"
                          aria-label={`Remove ${p.id}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MODE: COMPARE */}
            {mode === 'compare' && isValid && (
              <div className="space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
                <div className="flex items-center justify-between text-xs font-medium text-[#0A0A0A]">
                  <span>Side-by-Side Comparison (Avg WT bar)</span>
                  <span className="font-mono text-[10.5px] text-[#059669]">
                    Lowest WT = {lowestWt} ms
                  </span>
                </div>
                <div className="space-y-2.5">
                  {compareResults.map(({ id, label, res }) => {
                    const isBest = res.averages.wt === lowestWt;
                    const width = (res.averages.wt / maxCompareWt) * 100;
                    return (
                      <div key={id} className="rounded-lg border border-[#E5E7EB] bg-white p-3 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A0A0A]">
                            {isBest && <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2} />}
                            {label}
                            {id === 'RR' && <span className="font-mono text-[10px] text-[#6B7280]">(q={quantum})</span>}
                          </span>
                          <span className="font-mono text-[11px] text-[#52525B]">
                            WT <strong className={isBest ? 'text-[#059669]' : 'text-[#0A0A0A]'}>{res.averages.wt}</strong> · TAT{' '}
                            <strong className="text-[#0A0A0A]">{res.averages.tat}</strong> · RT{' '}
                            <strong className="text-[#0A0A0A]">{res.averages.rt}</strong>
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#F1F2F4] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${isBest ? 'bg-[#10B981]' : 'bg-[#334155]'}`}
                            style={{ width: `${Math.max(4, width)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MODE: SIMULATE / PREDICT */}
            {mode !== 'compare' && sim && (
              <div className="space-y-3">
                {/* Predict-before-reveal prompt card */}
                {mode === 'predict' && prediction && (
                  <div className="rounded-xl border border-[#0A0A0A] bg-[#F8F9FA] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#0A0A0A]">
                        PREDICT AT t = {step!.time} ms: Which process runs next?
                      </span>
                      <span className="font-mono text-[10px] text-[#6B7280]">
                        {hintsUsed ? '+10 XP (hint used)' : '+20 XP'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {prediction.candidates.map((cid) => {
                        const picked = userPick === cid;
                        const isRight = cid === prediction.correctPid;
                        let cls = 'border-[#E5E7EB] bg-white text-[#0A0A0A] hover:border-[#0A0A0A]';
                        if (userPick !== undefined) {
                          if (isRight) cls = 'border-[#10B981] bg-[#10B981] text-white';
                          else if (picked) cls = 'border-[#EF4444] bg-[#EF4444] text-white';
                          else cls = 'border-[#E5E7EB] bg-white text-[#9CA3AF]';
                        }
                        return (
                          <button
                            key={cid}
                            onClick={() => handlePredict(cid)}
                            disabled={userPick !== undefined}
                            className={`rounded-full border px-4 py-1.5 font-mono text-xs font-semibold transition-colors ${cls}`}
                          >
                            {cid}
                          </button>
                        );
                      })}
                    </div>
                    {userPick !== undefined && (
                      <div className="flex items-start gap-2 text-xs">
                        {userPick === prediction.correctPid ? (
                          <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" strokeWidth={2} />
                        ) : (
                          <XCircle className="h-4 w-4 text-[#EF4444] shrink-0 mt-0.5" strokeWidth={2} />
                        )}
                        <span className={userPick === prediction.correctPid ? 'text-[#065F46]' : 'text-[#991B1B]'}>
                          {prediction.reason}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {mode === 'predict' && !prediction && (
                  <p className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] px-3 py-2 text-xs text-[#52525B]">
                    No tie/choice at this step — press <strong>Next</strong> to reach the next scheduling decision.
                  </p>
                )}

                {/* Gantt Chart */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#52525B]">
                    <span>Gantt Chart</span>
                    <span>
                      t = <strong className="text-[#0A0A0A]">{step?.time ?? 0}</strong> / {sim.totalTime} ms
                    </span>
                  </div>
                  <div className="relative h-14 w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]">
                    {step?.gantt.map((b, i) => {
                      const left = (b.start / maxTime) * 100;
                      const width = ((b.end - b.start) / maxTime) * 100;
                      const idle = b.pid === 'IDLE';
                      const hideActive = mode === 'predict' && prediction && userPick === undefined && i === step.gantt.length - 1;
                      if (hideActive) return null;
                      return (
                        <motion.div
                          key={`${b.pid}-${b.start}-${i}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${width}%` }}
                          transition={{ duration: 0.2 }}
                          style={{ left: `${left}%`, backgroundColor: idle ? '#E5E7EB' : b.color }}
                          className={`absolute top-1.5 bottom-1.5 rounded-md flex items-center justify-center font-mono text-xs font-semibold overflow-hidden ${
                            idle ? 'text-[#52525B]' : 'text-white'
                          } ${i === step.gantt.length - 1 ? 'ring-2 ring-[#10B981]' : ''}`}
                        >
                          {b.pid}
                        </motion.div>
                      );
                    })}
                  </div>
                  <div className="relative h-4 font-mono text-[10px] text-[#6B7280]">
                    <span className="absolute left-0">0</span>
                    {step?.gantt.map((b, i) => (
                      <span
                        key={`${b.end}-${i}`}
                        style={{ left: `${(b.end / maxTime) * 100}%` }}
                        className="absolute -translate-x-1/2"
                      >
                        {b.end}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        }
        visualizer={
          sim ? (
            <div className="space-y-4">
              {/* Ready Queue */}
              <div className="space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#6B7280]">
                  Ready Queue
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {step && step.readyQueue.length > 0 ? (
                    step.readyQueue.map((pid) => (
                      <span key={pid} className="code-pill">
                        {pid}
                      </span>
                    ))
                  ) : (
                    <span className="font-mono text-xs text-[#9CA3AF]">Empty</span>
                  )}
                </div>
              </div>

              {/* Averages */}
              <div className="grid grid-cols-3 gap-2 text-center font-mono">
                <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-2">
                  <div className="text-[9.5px] text-[#6B7280]">Avg TAT</div>
                  <div className="text-sm font-bold text-[#0A0A0A]">{step?.averages.tat ?? 0}</div>
                </div>
                <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-2">
                  <div className="text-[9.5px] text-[#6B7280]">Avg WT</div>
                  <div className="text-sm font-bold text-[#0A0A0A]">{step?.averages.wt ?? 0}</div>
                </div>
                <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-2">
                  <div className="text-[9.5px] text-[#6B7280]">Avg RT</div>
                  <div className="text-sm font-bold text-[#059669]">{step?.averages.rt ?? 0}</div>
                </div>
              </div>

              {/* Metrics Table */}
              <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
                <table className="w-full font-mono text-[11px]">
                  <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-[9.5px] uppercase text-[#6B7280]">
                    <tr>
                      <th className="px-2 py-1.5 text-left">PID</th>
                      <th className="px-1.5 py-1.5 text-center">Rem</th>
                      <th className="px-1.5 py-1.5 text-center">CT</th>
                      <th className="px-1.5 py-1.5 text-center">TAT</th>
                      <th className="px-1.5 py-1.5 text-center">WT</th>
                      <th className="px-1.5 py-1.5 text-center">RT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {step?.metrics.map((m) => (
                      <tr key={m.id}>
                        <td className="px-2 py-1.5 font-semibold text-[#0A0A0A]">
                          {m.id}
                          {agingInterval > 0 && m.effectivePriority !== m.priority && (
                            <span className="ml-1 text-[9.5px] text-[#10B981]">P{m.effectivePriority}</span>
                          )}
                        </td>
                        <td className="px-1.5 py-1.5 text-center text-[#52525B]">{m.remainingTime}</td>
                        <td className="px-1.5 py-1.5 text-center">{m.completionTime ?? '—'}</td>
                        <td className="px-1.5 py-1.5 text-center">{m.turnaroundTime ?? '—'}</td>
                        <td className="px-1.5 py-1.5 text-center">{m.waitingTime ?? '—'}</td>
                        <td className="px-1.5 py-1.5 text-center text-[#059669]">{m.responseTime ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : undefined
        }
      />

      <TheoryModal
        open={theoryOpen}
        content={CPU_THEORY}
        diagram={<CpuFlowDiagram />}
        onClose={closeTheory}
        onTryInPlayground={() => {
          loadSample();
          setMode('simulate');
        }}
      />
    </>
  );
};
