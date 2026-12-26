import React, { useMemo, useState } from 'react';
import {
  parseSizeList,
  simulateMemoryAllocation,
  type FitAlgorithm,
} from '../../engine/memoryAllocation';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';

interface MemoryFitLabProps {
  initialAlgorithm?: FitAlgorithm;
  initialBlocks?: string;
  initialRequests?: string;
}

export const MemoryFitLab: React.FC<MemoryFitLabProps> = ({
  initialAlgorithm = 'first',
  initialBlocks = '200, 400, 300, 100',
  initialRequests = '150, 350, 250, 200, 100',
}) => {
  const [algo, setAlgo] = useState<FitAlgorithm>(initialAlgorithm);
  const [blocksInput, setBlocksInput] = useState(initialBlocks);
  const [reqsInput, setReqsInput] = useState(initialRequests);

  const blocks = useMemo(() => parseSizeList(blocksInput), [blocksInput]);
  const reqs = useMemo(() => parseSizeList(reqsInput), [reqsInput]);
  const sim = useMemo(() => simulateMemoryAllocation(blocks, reqs, algo), [blocks, reqs, algo]);
  const pb = usePlayback({ totalSteps: sim.steps.length, baseIntervalMs: 1050 });
  const step = sim.steps[pb.stepIndex];

  const totalMem = Math.max(1, blocks.reduce((s, b) => s + b, 0));
  const usedMem = totalMem - (step?.totalFree ?? totalMem);
  const utilPct = ((usedMem / totalMem) * 100).toFixed(1);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
          {(['first', 'best', 'worst'] as FitAlgorithm[]).map((a) => (
            <button
              key={a}
              onClick={() => {
                setAlgo(a);
                pb.reset();
              }}
              className={`rounded-full px-3.5 py-1 text-xs font-medium capitalize ${
                algo === a ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'
              }`}
            >
              {a} fit
            </button>
          ))}
        </div>

        <div className="font-mono text-xs text-[#52525B]">
          Util: <strong className="text-[#0A0A0A]">{utilPct}%</strong> · Free:{' '}
          <strong className="text-[#0A0A0A]">{step?.totalFree ?? totalMem} KB</strong>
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-[#52525B]">
          Memory Blocks (KB)
          <input value={blocksInput} onChange={(e) => { setBlocksInput(e.target.value); pb.reset(); }} className="input-light py-1.5" />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-[#52525B]">
          Process Requests (KB)
          <input value={reqsInput} onChange={(e) => { setReqsInput(e.target.value); pb.reset(); }} className="input-light py-1.5" />
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {step?.holes.map((h) => (
          <div
            key={h.id}
            className={`rounded-xl border p-3 space-y-2 ${
              step.chosenHoleId === h.id ? 'border-[#10B981] bg-[#10B981]/5' : 'border-[#E5E7EB] bg-[#F8F9FA]'
            }`}
          >
            <div className="flex justify-between font-mono text-[10px] text-[#6B7280]">
              <span>{h.label}</span>
              <span>{h.initialSize}K</span>
            </div>
            <div className="space-y-1 min-h-[52px]">
              {h.allocations.map((a) => (
                <div key={a.pid} className="rounded bg-[#0A0A0A] px-2 py-1 font-mono text-[10.5px] text-white flex justify-between">
                  <span>{a.pid}</span>
                  <span>{a.size}K</span>
                </div>
              ))}
              {h.freeSize > 0 && (
                <div className="rounded border border-dashed border-[#CBD5E1] bg-white px-2 py-1 font-mono text-[10px] text-[#6B7280] text-center">
                  free {h.freeSize}K
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {step && step.unallocated.length > 0 && (
        <div className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3.5 py-2 font-mono text-xs text-[#991B1B]">
          Unallocated: {step.unallocated.map((u) => `${u.pid} (${u.size}K)`).join(', ')}
        </div>
      )}

      <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
        {step?.narration}
      </p>
    </div>
  );
};
