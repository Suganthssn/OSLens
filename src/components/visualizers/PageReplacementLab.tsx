import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PAGE_PRESETS,
  parseReferenceString,
  simulatePageReplacement,
  type PageAlgorithm,
} from '../../engine/pageReplacement';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';

export interface PageRepInitialData {
  algorithm: PageAlgorithm;
  frames: number;
  referenceString: string;
}

interface PageReplacementLabProps {
  initialData?: PageRepInitialData;
}

const ALGOS: PageAlgorithm[] = ['FIFO', 'LRU', 'OPTIMAL'];

export const PageReplacementLab: React.FC<PageReplacementLabProps> = ({ initialData }) => {
  const [algorithm, setAlgorithm] = useState<PageAlgorithm>(initialData?.algorithm ?? 'LRU');
  const [refInput, setRefInput] = useState(
    initialData?.referenceString ?? PAGE_PRESETS[0].referenceString
  );
  const [frames, setFrames] = useState(initialData?.frames ?? PAGE_PRESETS[0].frames);
  const [preset, setPreset] = useState(initialData ? 'pyq' : PAGE_PRESETS[0].id);

  const refs = useMemo(() => parseReferenceString(refInput), [refInput]);
  const sim = useMemo(
    () => simulatePageReplacement(refs, frames, algorithm),
    [refs, frames, algorithm]
  );
  const comparison = useMemo(
    () => ALGOS.map((a) => ({ a, faults: simulatePageReplacement(refs, frames, a).totalFaults })),
    [refs, frames]
  );

  const pb = usePlayback({ totalSteps: sim.steps.length, baseIntervalMs: 1050 });
  const step = sim.steps[pb.stepIndex];

  useEffect(() => {
    if (!initialData) return;
    setAlgorithm(initialData.algorithm);
    setRefInput(initialData.referenceString);
    setFrames(initialData.frames);
    setPreset('pyq');
    pb.reset();
  }, [initialData]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
          {ALGOS.map((a) => (
            <button
              key={a}
              onClick={() => {
                setAlgorithm(a);
                pb.reset();
              }}
              className={`rounded-full px-3.5 py-1 text-xs font-medium ${
                algorithm === a ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              {a === 'OPTIMAL' ? 'Optimal' : a}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {preset === 'pyq' && (
            <span className="rounded-full bg-[#0A0A0A] px-3 py-1 font-mono text-[10.5px] font-medium text-white">
              PYQ Loaded
            </span>
          )}
          {PAGE_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setPreset(p.id);
                setRefInput(p.referenceString);
                setFrames(p.frames);
                pb.reset();
              }}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                preset === p.id
                  ? 'border-[#0A0A0A] bg-[#F8F9FA] text-[#0A0A0A]'
                  : 'border-[#E5E7EB] text-[#52525B] hover:border-[#0A0A0A]'
              }`}
            >
              {p.label}
            </button>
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

      {/* Editable inputs */}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex-1 min-w-[220px] flex flex-col gap-1 text-xs font-medium text-[#52525B]">
          Custom Reference String
          <input
            value={refInput}
            onChange={(e) => {
              setPreset('custom');
              setRefInput(e.target.value);
              pb.reset();
            }}
            className="input-light py-1.5"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-[#52525B]">
          Frames: <strong className="font-mono text-[#0A0A0A]">{frames}</strong>
          <input
            type="range"
            min={1}
            max={6}
            value={frames}
            onChange={(e) => {
              setFrames(Number(e.target.value));
              pb.reset();
            }}
            className="w-24 accent-[#0A0A0A] my-1.5"
          />
        </label>
      </div>

      {/* Reference tape */}
      <div className="flex flex-wrap gap-1.5">
        {refs.map((p, i) => {
          const s = sim.steps[i + 1];
          const cur = step?.refIndex === i;
          const past = step ? i < step.refIndex : false;
          const hit = s?.status === 'hit';
          return (
            <button
              key={i}
              onClick={() => pb.jumpTo(i + 1)}
              className={`h-9 w-9 rounded-lg border font-mono text-xs font-semibold transition-all ${
                cur
                  ? hit
                    ? 'border-[#10B981] bg-[#10B981] text-white scale-105'
                    : 'border-[#EF4444] bg-[#EF4444] text-white scale-105'
                  : past
                    ? hit
                      ? 'border-[#10B981]/50 bg-[#10B981]/10 text-[#065F46]'
                      : 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#991B1B]'
                    : 'border-[#E5E7EB] bg-white text-[#52525B]'
              }`}
            >
              {p}
            </button>
          );
        })}
      </div>

      {/* Physical Frames */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
        {step?.frames.map((v, slot) => {
          const active = step.affectedSlot === slot;
          const hit = active && step.status === 'hit';
          const fault = active && (step.status === 'fault' || step.status === 'cold');
          return (
            <div
              key={slot}
              className={`rounded-xl border p-3.5 text-center transition-colors ${
                hit
                  ? 'border-[#10B981] bg-[#10B981]/10'
                  : fault
                    ? 'border-[#EF4444] bg-[#EF4444]/10'
                    : 'border-[#E5E7EB] bg-[#F8F9FA]'
              }`}
            >
              <div className="font-mono text-[10px] text-[#6B7280]">Frame {slot}</div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${slot}-${v ?? 'e'}`}
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 5 }}
                  transition={{ duration: 0.14 }}
                  className={`font-mono text-2xl font-bold my-0.5 ${
                    hit ? 'text-[#059669]' : fault ? 'text-[#EF4444]' : 'text-[#0A0A0A]'
                  }`}
                >
                  {v ?? '—'}
                </motion.div>
              </AnimatePresence>
              <div className="font-mono text-[10px] text-[#6B7280]">{step.frameNotes[slot]}</div>
            </div>
          );
        })}
      </div>

      {/* Stats + Compare */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-mono">
        <div className="flex gap-4">
          <span>Hits: <strong className="text-[#059669]">{step?.hits ?? 0}</strong></span>
          <span>Faults: <strong className="text-[#EF4444]">{step?.faults ?? 0}</strong></span>
          <span>Fault %: <strong className="text-[#0A0A0A]">{step?.faultRate ?? 0}%</strong></span>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {comparison.map((c) => (
            <span
              key={c.a}
              className={`rounded-full border px-2.5 py-0.5 ${
                c.a === algorithm ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white' : 'border-[#E5E7EB] text-[#52525B]'
              }`}
            >
              {c.a === 'OPTIMAL' ? 'OPT' : c.a}: {c.faults}
            </span>
          ))}
        </div>
      </div>

      <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
        {step?.narration}
      </p>
    </div>
  );
};
