import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2 } from 'lucide-react';
import {
  RTOS_PRESETS,
  simulateRtos,
  type RtosMode,
  type RtosTaskConfig,
} from '../../engine/rtosScheduler';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';

export interface RtosInitialData {
  mode: RtosMode;
  tasks: RtosTaskConfig[];
  horizon?: number;
}

export const RtosLab: React.FC<{ initialData?: RtosInitialData }> = ({ initialData }) => {
  const [tab, setTab] = useState<'scheduler' | 'queue' | 'inversion'>('scheduler');
  const [mode, setMode] = useState<RtosMode>(initialData?.mode ?? 'hard');
  const [presetKey, setPresetKey] = useState<string>(initialData ? 'pyq' : 'schedulable');
  const [tasks, setTasks] = useState<RtosTaskConfig[]>(
    () => (initialData?.tasks ?? RTOS_PRESETS.schedulable.tasks).map((t) => ({ ...t }))
  );
  const horizon = initialData?.horizon ?? 20;

  const sim = useMemo(() => simulateRtos(tasks, mode, horizon), [tasks, mode, horizon]);
  const pb = usePlayback({ totalSteps: sim.steps.length, baseIntervalMs: 750, enableShortcuts: tab === 'scheduler' });
  const step = sim.steps[pb.stepIndex];

  useEffect(() => {
    if (!initialData) return;
    setMode(initialData.mode);
    setTasks(initialData.tasks.map((t) => ({ ...t })));
    setPresetKey('pyq');
    pb.reset();
  }, [initialData]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateTask = (idx: number, field: 'wcet' | 'period' | 'priority', raw: string) => {
    const v = Math.max(field === 'priority' ? 0 : 1, Math.min(20, parseInt(raw || '1', 10) || 1));
    setPresetKey('custom');
    setTasks((prev) =>
      prev.map((t, i) =>
        i === idx
          ? { ...t, [field]: v, deadline: field === 'period' ? v : t.deadline }
          : t
      )
    );
    pb.reset();
  };

  // Priority Inversion / Inheritance
  const [inheritanceOn, setInheritanceOn] = useState(false);

  // Note: queue UI renders below when tab === 'queue'
  const [queue, setQueue] = useState<string[]>(['TEMP:24°', 'TEMP:25°']);
  const [qNote, setQNote] = useState('SensorTask calls xQueueSend(); LoggerTask receives safely by value.');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
          <button
            onClick={() => setTab('scheduler')}
            className={`rounded-full px-3.5 py-1 text-xs font-medium ${tab === 'scheduler' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}
          >
            FreeRTOS Scheduler
          </button>
          <button
            onClick={() => setTab('queue')}
            className={`rounded-full px-3.5 py-1 text-xs font-medium ${tab === 'queue' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}
          >
            Intertask Queue
          </button>
          <button
            onClick={() => setTab('inversion')}
            className={`rounded-full px-3.5 py-1 text-xs font-medium ${tab === 'inversion' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}
          >
            Priority Inversion
          </button>
        </div>

        {tab === 'scheduler' && (
          <div className="flex flex-wrap items-center gap-2">
            {presetKey === 'pyq' && (
              <span className="rounded-full bg-[#0A0A0A] px-3 py-1 font-mono text-[10.5px] font-medium text-white">
                PYQ Loaded
              </span>
            )}
            <div className="inline-flex rounded-full border border-[#E5E7EB] bg-white p-0.5 text-[11px]">
              {(['hard', 'soft'] as RtosMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => { setMode(m); pb.reset(); }}
                  className={`rounded-full px-2.5 py-0.5 font-medium capitalize ${mode === m ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}
                >
                  {m}
                </button>
              ))}
            </div>
            {(Object.keys(RTOS_PRESETS) as Array<keyof typeof RTOS_PRESETS>).map((k) => (
              <button
                key={k}
                onClick={() => {
                  setPresetKey(k);
                  setTasks(RTOS_PRESETS[k].tasks.map((t) => ({ ...t })));
                  pb.reset();
                }}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  presetKey === k ? 'border-[#0A0A0A] bg-[#F8F9FA] text-[#0A0A0A]' : 'border-[#E5E7EB] text-[#6B7280]'
                }`}
              >
                {RTOS_PRESETS[k].label}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'scheduler' ? (
        <div className="space-y-4">
          <div className="border-y border-[#E5E7EB] py-3">
            <PlaybackControls
              stepIndex={pb.stepIndex}
              totalSteps={sim.steps.length}
              isPlaying={pb.isPlaying}
              speed={pb.speed}
              onTogglePlay={pb.togglePlay}
              onPrev={pb.prev}
              onNext={pb.next}
              onReset={pb.reset}
              onSpeedChange={pb.setSpeed}
              onJumpTo={pb.jumpTo}
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center font-mono text-xs">
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-2.5">
              <div className="text-[10px] text-[#6B7280]">CPU Util (U)</div>
              <div className={`text-lg font-bold ${sim.utilization > 1 ? 'text-[#EF4444]' : 'text-[#0A0A0A]'}`}>{sim.utilization}</div>
            </div>
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-2.5">
              <div className="text-[10px] text-[#6B7280]">RM Bound</div>
              <div className="text-lg font-bold text-[#0A0A0A]">{sim.liuLaylandBound}</div>
            </div>
            <div className={`rounded-xl border p-2.5 ${step && step.totalMissed > 0 ? 'border-[#EF4444] bg-[#EF4444]/10' : 'border-[#10B981]/60 bg-[#10B981]/10'}`}>
              <div className="text-[10px] text-[#52525B]">Missed</div>
              <div className={`text-lg font-bold ${step && step.totalMissed > 0 ? 'text-[#EF4444]' : 'text-[#065F46]'}`}>{step?.totalMissed ?? 0}</div>
            </div>
          </div>

          {/* Editable Tasks Table */}
          <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
            <table className="w-full text-xs font-mono">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-[10px] uppercase text-[#6B7280]">
                <tr>
                  <th className="px-3 py-2 text-left">Task</th>
                  <th className="px-2 py-2 text-center">WCET (C)</th>
                  <th className="px-2 py-2 text-center">Period (T)</th>
                  <th className="px-2 py-2 text-center">Priority (Higher=Urgent)</th>
                  <th className="px-2 py-2 text-right">
                    <button
                      onClick={() => {
                        if (tasks.length >= 6) return;
                        const n = tasks.length + 1;
                        const shades = ['#0A0A0A', '#334155', '#10B981', '#64748B', '#059669', '#475569'];
                        setPresetKey('custom');
                        setTasks((prev) => [
                          ...prev,
                          { id: `T${n}`, name: `Task${n}`, period: 10, wcet: 1, deadline: 10, priority: 1, shade: shades[(n - 1) % shades.length] },
                        ]);
                        pb.reset();
                      }}
                      disabled={tasks.length >= 6}
                      className="inline-flex items-center gap-0.5 rounded-full border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10px] text-[#0A0A0A]"
                    >
                      <Plus className="h-3 w-3" strokeWidth={1.5} /> Add
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {tasks.map((t, i) => (
                  <tr key={t.id}>
                    <td className="px-3 py-1.5 font-semibold text-[#0A0A0A]">
                      <span className="inline-block h-2 w-2 rounded-sm mr-2" style={{ backgroundColor: t.shade }} />
                      {t.id} · {t.name}
                    </td>
                    <td className="px-2 py-1 text-center"><input type="number" min={1} max={10} value={t.wcet} onChange={(e) => updateTask(i, 'wcet', e.target.value)} className="input-light w-12 py-0.5 text-center" /></td>
                    <td className="px-2 py-1 text-center"><input type="number" min={1} max={20} value={t.period} onChange={(e) => updateTask(i, 'period', e.target.value)} className="input-light w-12 py-0.5 text-center" /></td>
                    <td className="px-2 py-1 text-center"><input type="number" min={0} max={10} value={t.priority} onChange={(e) => updateTask(i, 'priority', e.target.value)} className="input-light w-12 py-0.5 text-center" /></td>
                    <td className="px-2 py-1 text-right">
                      <button
                        onClick={() => {
                          if (tasks.length <= 1) return;
                          setPresetKey('custom');
                          setTasks((prev) => prev.filter((_, idx) => idx !== i));
                          pb.reset();
                        }}
                        disabled={tasks.length <= 1}
                        className="text-[#9CA3AF] hover:text-[#EF4444] disabled:opacity-25"
                        aria-label="Remove task"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tick Timeline */}
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3 overflow-x-auto">
            <div className="flex gap-1 min-w-[520px]">
              {Array.from({ length: horizon }, (_, tick) => {
                const slot = step?.timeline[tick];
                const missed = slot && slot.missedIds.length > 0;
                return (
                  <div key={tick} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      style={{ backgroundColor: slot ? slot.shade : '#FFFFFF' }}
                      className={`h-11 w-full rounded-md border flex items-center justify-center font-mono text-[10px] font-semibold ${
                        missed ? 'border-[#EF4444] ring-2 ring-[#EF4444]' : 'border-[#E5E7EB]'
                      } ${slot && slot.taskId !== 'IDLE' ? 'text-white' : 'text-[#9CA3AF]'}`}
                    >
                      {slot ? (slot.taskId === 'IDLE' ? '—' : slot.taskId) : ''}
                    </div>
                    <span className="font-mono text-[9.5px] text-[#6B7280]">{tick}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <p className={`rounded-xl border px-4 py-2.5 text-sm ${step && step.totalMissed > 0 && mode === 'hard' ? 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#991B1B]' : 'border-[#E5E7EB] bg-[#F8F9FA] text-[#0A0A0A]'}`}>
            {step?.narration}
          </p>
        </div>
      ) : tab === 'inversion' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#E5E7EB] py-3">
            <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5 text-xs">
              <button
                onClick={() => setInheritanceOn(false)}
                className={`rounded-full px-3.5 py-1 font-medium ${!inheritanceOn ? 'bg-[#EF4444] text-white' : 'text-[#52525B]'}`}
              >
                No Inheritance (Inverted!)
              </button>
              <button
                onClick={() => setInheritanceOn(true)}
                className={`rounded-full px-3.5 py-1 font-medium ${inheritanceOn ? 'bg-[#10B981] text-white' : 'text-[#52525B]'}`}
              >
                Priority Inheritance ON
              </button>
            </div>
            <span className={`font-mono text-[11px] font-semibold ${inheritanceOn ? 'text-[#065F46]' : 'text-[#991B1B]'}`}>
              High Task Latency: {inheritanceOn ? '3 ticks' : '8 ticks (blocked!)'}
            </span>
          </div>

          <div className="grid grid-cols-10 gap-1 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3 font-mono text-[10px] font-semibold">
            {(inheritanceOn
              ? ['L', 'L', 'L*', 'L*', 'H', 'H', 'M', 'M', 'M', 'M']
              : ['L', 'L', 'M', 'M', 'M', 'M', 'M', 'L', 'H', 'H']
            ).map((t, i) => (
              <div
                key={i}
                className={`h-12 rounded-md flex flex-col items-center justify-center text-white ${
                  t === 'H'
                    ? 'bg-[#10B981]'
                    : t === 'M'
                      ? 'bg-[#EF4444]'
                      : t === 'L*'
                        ? 'bg-[#0A0A0A] ring-2 ring-[#10B981]'
                        : 'bg-[#334155]'
                }`}
              >
                <span>{t}</span>
                <span className="text-[8.5px] opacity-75">t{i}</span>
              </div>
            ))}
          </div>

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {inheritanceOn
              ? 'At t=2, Low (L*) temporarily inherits High’s priority so Medium cannot preempt it — Low unlocks the mutex quickly and High runs at t=4!'
              : 'At t=2, Medium preempts Low while Low holds High’s mutex — causing unbounded priority inversion (High waits until t=8).'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="rounded-xl border border-[#0A0A0A] bg-white px-4 py-3 text-center">
              <div className="font-mono text-xs font-bold">SensorTask</div>
              <button
                onClick={() => {
                  if (queue.length >= 4) { setQNote('Queue full (4/4) — blocks up to timeout ticks.'); return; }
                  const m = `TEMP:${24 + queue.length}°`;
                  setQueue((q) => [...q, m]);
                  setQNote(`Sent ${m} into FreeRTOS queue (${queue.length + 1}/4).`);
                }}
                className="btn-pill-primary py-1 px-3 text-[11px] mt-2"
              >
                xQueueSend()
              </button>
            </div>
            <div className="flex-1 min-w-[180px] flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#334155] bg-white p-3 min-h-[60px]">
              {queue.length === 0 ? (
                <span className="font-mono text-xs text-[#9CA3AF]">Empty (0/4)</span>
              ) : (
                queue.map((m, i) => (
                  <motion.span key={`${m}-${i}`} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-full bg-[#0A0A0A] px-2.5 py-1 font-mono text-[10.5px] text-white">
                    {m}
                  </motion.span>
                ))
              )}
            </div>
            <div className="rounded-xl border border-[#0A0A0A] bg-white px-4 py-3 text-center">
              <div className="font-mono text-xs font-bold">LoggerTask</div>
              <button
                onClick={() => {
                  if (queue.length === 0) { setQNote('Queue empty (0/4) — LoggerTask sleeps with zero CPU burn.'); return; }
                  const [head, ...rest] = queue;
                  setQueue(rest);
                  setQNote(`Dequeued ${head} FIFO and resumed LoggerTask.`);
                }}
                className="btn-pill-secondary py-1 px-3 text-[11px] mt-2"
              >
                xQueueReceive()
              </button>
            </div>
          </div>
          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">{qNote}</p>
        </div>
      )}
    </div>
  );
};
