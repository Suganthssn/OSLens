import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import {
  BANKER_PRESETS,
  simulateBankersAlgorithm,
  validateBankerMatrices,
} from '../../engine/bankersAlgorithm';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';

export interface BankerInitialData {
  available: number[];
  allocation: number[][];
  max: number[][];
}

interface BankerLabProps {
  initialData?: BankerInitialData;
}

export const BankerLab: React.FC<BankerLabProps> = ({ initialData }) => {
  const [presetId, setPresetId] = useState<string>(initialData ? 'pyq' : BANKER_PRESETS[0].id);
  const [alloc, setAlloc] = useState<number[][]>(
    () => (initialData ?? BANKER_PRESETS[0]).allocation.map((r) => [...r])
  );
  const [maxM, setMaxM] = useState<number[][]>(
    () => (initialData ?? BANKER_PRESETS[0]).max.map((r) => [...r])
  );
  const [avail, setAvail] = useState<number[]>(
    () => [...(initialData ?? BANKER_PRESETS[0]).available]
  );

  const validationErrors = useMemo(() => validateBankerMatrices(alloc, maxM), [alloc, maxM]);
  const sim = useMemo(() => simulateBankersAlgorithm(alloc, maxM, avail), [alloc, maxM, avail]);
  const pb = usePlayback({ totalSteps: sim.steps.length, baseIntervalMs: 1100 });
  const step = sim.steps[pb.stepIndex];

  useEffect(() => {
    if (!initialData) return;
    setPresetId('pyq');
    setAlloc(initialData.allocation.map((r) => [...r]));
    setMaxM(initialData.max.map((r) => [...r]));
    setAvail([...initialData.available]);
    pb.reset();
  }, [initialData]); // eslint-disable-line react-hooks/exhaustive-deps

  const resCount = avail.length;

  const addRow = () => {
    if (alloc.length >= 7) return;
    setPresetId('custom');
    setAlloc((prev) => [...prev, Array(resCount).fill(0)]);
    setMaxM((prev) => [...prev, Array(resCount).fill(1)]);
    pb.reset();
  };

  const removeRow = (i: number) => {
    if (alloc.length <= 2) return;
    setPresetId('custom');
    setAlloc((prev) => prev.filter((_, ri) => ri !== i));
    setMaxM((prev) => prev.filter((_, ri) => ri !== i));
    pb.reset();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {presetId === 'pyq' && (
            <span className="rounded-full bg-[#0A0A0A] px-3 py-1 font-mono text-[10.5px] font-medium text-white">
              PYQ Loaded
            </span>
          )}
          {BANKER_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setPresetId(p.id);
                setAlloc(p.allocation.map((r) => [...r]));
                setMaxM(p.max.map((r) => [...r]));
                setAvail([...p.available]);
                pb.reset();
              }}
              className={`rounded-full border px-3 py-1 text-[11px] font-medium ${
                presetId === p.id
                  ? 'border-[#0A0A0A] bg-[#F8F9FA] text-[#0A0A0A]'
                  : 'border-[#E5E7EB] bg-white text-[#52525B] hover:border-[#0A0A0A]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-[#6B7280]">Available:</span>
          {sim.resourceNames.map((r, j) => (
            <label key={r} className="flex items-center gap-1">
              <span className="text-[#0A0A0A] font-medium">{r}</span>
              <input
                type="number"
                min={0}
                max={30}
                value={avail[j]}
                onChange={(e) => {
                  const v = Math.max(0, Math.min(30, parseInt(e.target.value || '0', 10) || 0));
                  setPresetId('custom');
                  setAvail((prev) => prev.map((x, ci) => (ci === j ? v : x)));
                  pb.reset();
                }}
                className="input-light w-11 py-0.5 text-center"
              />
            </label>
          ))}
        </div>
      </div>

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

      {/* Safe Sequence + Work */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-3 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[#6B7280] mr-1">Safe Sequence:</span>
          {step?.safeSequence.length ? (
            step.safeSequence.map((pid, idx) => (
              <React.Fragment key={pid}>
                <motion.span
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="rounded-full bg-[#10B981] px-2.5 py-0.5 text-white font-semibold"
                >
                  {pid}
                </motion.span>
                {idx < step.safeSequence.length - 1 && <span className="text-[#6B7280]">→</span>}
              </React.Fragment>
            ))
          ) : (
            <span className="text-[#9CA3AF]">—</span>
          )}
        </div>
        <span>
          Work: <strong className="text-[#0A0A0A]">[{step?.work.join(', ')}]</strong>
        </span>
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
        <table className="w-full text-xs font-mono">
          <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-[10px] uppercase text-[#6B7280]">
            <tr>
              <th className="px-3 py-2 text-left">Proc</th>
              <th colSpan={resCount} className="px-2 py-2 border-l border-[#E5E7EB]">Allocation</th>
              <th colSpan={resCount} className="px-2 py-2 border-l border-[#E5E7EB]">Max</th>
              <th colSpan={resCount} className="px-2 py-2 border-l border-[#E5E7EB]">Need (Max−Alloc)</th>
              <th className="px-3 py-2 border-l border-[#E5E7EB]">Status</th>
              <th className="px-2 py-2 text-right">
                <button
                  onClick={addRow}
                  disabled={alloc.length >= 7}
                  className="inline-flex items-center gap-0.5 rounded-full border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10px] text-[#0A0A0A]"
                >
                  <Plus className="h-3 w-3" strokeWidth={1.5} /> Row
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {sim.processNames.map((pid, i) => {
              const st = step?.rowStatuses[i] ?? 'pending';
              return (
                <tr
                  key={pid}
                  className={
                    st === 'granted'
                      ? 'bg-[#10B981]/10'
                      : st === 'skipped'
                        ? 'bg-[#F8F9FA]'
                        : ''
                  }
                >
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
                          setPresetId('custom');
                          setAlloc((prev) => prev.map((r, ri) => (ri === i ? r.map((x, ci) => (ci === j ? nv : x)) : r)));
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
                          setPresetId('custom');
                          setMaxM((prev) => prev.map((r, ri) => (ri === i ? r.map((x, ci) => (ci === j ? nv : x)) : r)));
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
                        step && v > step.work[j] && st !== 'granted' ? 'text-[#EF4444] font-bold' : 'text-[#0A0A0A]'
                      }`}
                    >
                      {v}
                    </td>
                  ))}
                  <td className="px-3 py-1.5 text-center border-l border-[#E5E7EB]">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        st === 'granted'
                          ? 'bg-[#10B981]/15 text-[#065F46]'
                          : st === 'skipped'
                            ? 'bg-[#EF4444]/10 text-[#991B1B]'
                            : 'bg-[#F1F2F4] text-[#6B7280]'
                      }`}
                    >
                      {st}
                    </span>
                  </td>
                  <td className="px-2 py-1.5 text-right">
                    <button
                      onClick={() => removeRow(i)}
                      disabled={alloc.length <= 2}
                      className="text-[#9CA3AF] hover:text-[#EF4444] disabled:opacity-25"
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

      <p
        className={`rounded-xl border px-4 py-2.5 text-sm ${
          step?.phase === 'safe'
            ? 'border-[#10B981]/40 bg-[#10B981]/10 text-[#065F46]'
            : step?.phase === 'unsafe'
              ? 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#991B1B]'
              : 'border-[#E5E7EB] bg-[#F8F9FA] text-[#0A0A0A]'
        }`}
      >
        {step?.narration}
      </p>
    </div>
  );
};
