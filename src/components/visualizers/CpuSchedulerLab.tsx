import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2 } from 'lucide-react';
import {
  CPU_PRESETS,
  PROCESS_COLORS,
  simulateCpuScheduling,
  type ProcessInput,
  type SchedulingAlgorithm,
} from '../../engine/cpuScheduling';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';

export interface CpuInitialData {
  algorithm: SchedulingAlgorithm;
  quantum?: number;
  processes: ProcessInput[];
}

interface CpuSchedulerLabProps {
  initialData?: CpuInitialData;
}

const ALGOS: Array<{ id: SchedulingAlgorithm; label: string }> = [
  { id: 'FCFS', label: 'FCFS' },
  { id: 'SJF', label: 'SJF' },
  { id: 'SRTF', label: 'SRTF' },
  { id: 'PRIORITY', label: 'Priority' },
  { id: 'RR', label: 'Round Robin' },
];

export const CpuSchedulerLab: React.FC<CpuSchedulerLabProps> = ({ initialData }) => {
  const [algorithm, setAlgorithm] = useState<SchedulingAlgorithm>(initialData?.algorithm ?? 'SRTF');
  const [quantum, setQuantum] = useState(initialData?.quantum ?? 2);
  const [processes, setProcesses] = useState<ProcessInput[]>(
    () => (initialData?.processes ?? CPU_PRESETS[0].processes).map((p) => ({ ...p }))
  );
  const [preset, setPreset] = useState<string>(initialData ? 'pyq' : CPU_PRESETS[0].id);

  const sim = useMemo(
    () => simulateCpuScheduling(processes, algorithm, quantum),
    [processes, algorithm, quantum]
  );

  const playback = usePlayback({ totalSteps: sim.steps.length, baseIntervalMs: 1100 });
  const step = sim.steps[playback.stepIndex];
  const maxTime = Math.max(sim.totalTime, 1);

  useEffect(() => {
    if (!initialData) return;
    setAlgorithm(initialData.algorithm);
    if (initialData.quantum) setQuantum(initialData.quantum);
    setProcesses(initialData.processes.map((p) => ({ ...p })));
    setPreset('pyq');
    playback.reset();
  }, [initialData]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (idx: number, field: keyof ProcessInput, raw: string) => {
    setPreset('custom');
    setProcesses((prev) =>
      prev.map((p, i) => {
        if (i !== idx) return p;
        if (field === 'id') return { ...p, id: raw.slice(0, 5) };
        const num = Math.max(field === 'burstTime' ? 1 : 0, Math.min(50, parseInt(raw || '0', 10) || 0));
        return { ...p, [field]: num };
      })
    );
    playback.reset();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
            {ALGOS.map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  setAlgorithm(a.id);
                  playback.reset();
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  algorithm === a.id ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B] hover:text-[#0A0A0A]'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
          {algorithm === 'RR' && (
            <label className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] px-3 py-1 text-xs text-[#52525B]">
              q
              <input
                type="range"
                min={1}
                max={8}
                value={quantum}
                onChange={(e) => {
                  setQuantum(Number(e.target.value));
                  playback.reset();
                }}
                className="w-16 accent-[#0A0A0A]"
              />
              <span className="font-mono font-semibold text-[#0A0A0A]">{quantum}</span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {preset === 'pyq' && (
            <span className="rounded-full bg-[#0A0A0A] px-3 py-1 font-mono text-[10.5px] font-medium text-white">
              PYQ Loaded
            </span>
          )}
          {CPU_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setPreset(p.id);
                setAlgorithm(p.algorithm);
                setQuantum(p.quantum);
                setProcesses(p.processes.map((x) => ({ ...x })));
                playback.reset();
              }}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                preset === p.id
                  ? 'border-[#0A0A0A] bg-[#F8F9FA] text-[#0A0A0A]'
                  : 'border-[#E5E7EB] text-[#6B7280] hover:border-[#0A0A0A]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border-y border-[#E5E7EB] py-3">
        <PlaybackControls
          stepIndex={playback.stepIndex}
          totalSteps={sim.steps.length}
          isPlaying={playback.isPlaying}
          speed={playback.speed}
          onTogglePlay={playback.togglePlay}
          onPrev={playback.prev}
          onNext={playback.next}
          onReset={playback.reset}
          onSpeedChange={playback.setSpeed}
          onJumpTo={playback.jumpTo}
        />
      </div>

      {/* Gantt Chart */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#52525B]">
          <span>READY: {step?.readyQueue.length ? step.readyQueue.join(' → ') : 'empty'}</span>
          <span>
            Avg TAT <strong className="text-[#0A0A0A]">{step?.averages.tat ?? 0}</strong> · WT{' '}
            <strong className="text-[#0A0A0A]">{step?.averages.wt ?? 0}</strong> · RT{' '}
            <strong className="text-[#0A0A0A]">{step?.averages.rt ?? 0}</strong>
          </span>
        </div>

        <div className="relative h-14 w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]">
          {step?.gantt.map((b, i) => {
            const left = (b.start / maxTime) * 100;
            const width = ((b.end - b.start) / maxTime) * 100;
            const idle = b.pid === 'IDLE';
            return (
              <motion.div
                key={`${b.pid}-${b.start}-${i}`}
                initial={{ width: 0 }}
                animate={{ width: `${width}%` }}
                transition={{ duration: 0.22 }}
                style={{ left: `${left}%`, backgroundColor: idle ? '#E5E7EB' : b.color }}
                className={`absolute top-1.5 bottom-1.5 rounded-md flex items-center justify-center text-xs font-mono font-semibold overflow-hidden ${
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
            <span key={`${b.end}-${i}`} style={{ left: `${(b.end / maxTime) * 100}%` }} className="absolute -translate-x-1/2">
              {b.end}
            </span>
          ))}
        </div>
      </div>

      <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
        {step?.narration}
      </p>

      {/* Metrics Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
        <table className="w-full text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] font-mono text-[10px] uppercase text-[#6B7280]">
            <tr>
              <th className="px-3 py-2 text-left">PID</th>
              <th className="px-2 py-2 text-left">AT</th>
              <th className="px-2 py-2 text-left">BT</th>
              <th className="px-2 py-2 text-left">PR</th>
              <th className="px-2 py-2 text-center">CT</th>
              <th className="px-2 py-2 text-center">TAT</th>
              <th className="px-2 py-2 text-center">WT</th>
              <th className="px-2 py-2 text-center">RT</th>
              <th className="px-2 py-2 text-right">
                <button
                  onClick={() => {
                    if (processes.length >= 8) return;
                    const n = processes.length + 1;
                    setPreset('custom');
                    setProcesses((prev) => [
                      ...prev,
                      { id: `P${n}`, arrivalTime: n - 1, burstTime: 3, priority: n, color: PROCESS_COLORS[(n - 1) % PROCESS_COLORS.length] },
                    ]);
                  }}
                  className="inline-flex items-center gap-0.5 rounded-full border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10px] text-[#0A0A0A]"
                >
                  <Plus className="h-3 w-3" strokeWidth={1.5} /> Add
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {processes.map((p, idx) => {
              const m = step?.metrics.find((x) => x.id === p.id);
              return (
                <tr key={idx}>
                  <td className="px-3 py-1.5 font-mono font-semibold text-[#0A0A0A]">
                    <span className="inline-block h-2 w-2 rounded-full mr-1.5" style={{ backgroundColor: p.color }} />
                    {p.id}
                  </td>
                  <td className="px-2 py-1.5"><input type="number" min={0} value={p.arrivalTime} onChange={(e) => update(idx, 'arrivalTime', e.target.value)} className="input-light w-12 py-0.5" /></td>
                  <td className="px-2 py-1.5"><input type="number" min={1} value={p.burstTime} onChange={(e) => update(idx, 'burstTime', e.target.value)} className="input-light w-12 py-0.5" /></td>
                  <td className="px-2 py-1.5"><input type="number" min={0} value={p.priority} onChange={(e) => update(idx, 'priority', e.target.value)} className="input-light w-12 py-0.5" /></td>
                  <td className="px-2 py-1.5 text-center font-mono">{m?.completionTime ?? '—'}</td>
                  <td className="px-2 py-1.5 text-center font-mono">{m?.turnaroundTime ?? '—'}</td>
                  <td className="px-2 py-1.5 text-center font-mono">{m?.waitingTime ?? '—'}</td>
                  <td className="px-2 py-1.5 text-center font-mono text-[#10B981] font-medium">{m?.responseTime ?? '—'}</td>
                  <td className="px-2 py-1.5 text-right">
                    <button
                      onClick={() => processes.length > 1 && setProcesses((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[#9CA3AF] hover:text-[#EF4444]"
                      aria-label="Remove process"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
