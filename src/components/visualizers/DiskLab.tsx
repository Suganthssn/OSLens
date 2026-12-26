import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  parseTrackQueue,
  simulateDiskScheduling,
  type DiskAlgorithm,
} from '../../engine/diskScheduling';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';

interface DiskLabProps {
  initialAlgorithm?: DiskAlgorithm;
  initialHead?: number;
  initialDiskSize?: number;
  initialDirection?: 'right' | 'left';
  initialRequests?: string;
}

const ALL_ALGOS: Array<{ id: DiskAlgorithm; label: string }> = [
  { id: 'FCFS', label: 'FCFS' },
  { id: 'SSTF', label: 'SSTF' },
  { id: 'SCAN', label: 'SCAN' },
  { id: 'LOOK', label: 'LOOK' },
  { id: 'CSCAN', label: 'C-SCAN' },
  { id: 'CLOOK', label: 'C-LOOK' },
];

export const DiskLab: React.FC<DiskLabProps> = ({
  initialAlgorithm = 'SCAN',
  initialHead = 305,
  initialDiskSize = 1000,
  initialDirection = 'left',
  initialRequests = '23, 374, 622, 435, 135, 676',
}) => {
  const [algo, setAlgo] = useState<DiskAlgorithm>(initialAlgorithm);
  const [head, setHead] = useState(initialHead);
  const [diskSize, setDiskSize] = useState(initialDiskSize);
  const [direction, setDirection] = useState<'right' | 'left'>(initialDirection);
  const [reqInput, setReqInput] = useState(initialRequests);

  const maxTrack = diskSize - 1;
  const requests = useMemo(() => parseTrackQueue(reqInput, maxTrack), [reqInput, maxTrack]);
  const sim = useMemo(
    () => simulateDiskScheduling(requests, head, algo, diskSize, direction),
    [requests, head, algo, diskSize, direction]
  );
  const comparison = useMemo(
    () =>
      ALL_ALGOS.map((a) => ({
        ...a,
        total: simulateDiskScheduling(requests, head, a.id, diskSize, direction).totalSeek,
      })),
    [requests, head, diskSize, direction]
  );

  const pb = usePlayback({ totalSteps: sim.steps.length, baseIntervalMs: 1000 });
  const step = sim.steps[pb.stepIndex];
  const curTrack = step?.toTrack ?? head;

  const svgW = 680;
  const padX = 32;
  const plotW = svgW - padX * 2;
  const moves = Math.max(sim.steps.length - 1, 1);
  const rowH = Math.min(26, Math.max(17, Math.floor(210 / moves)));
  const svgH = Math.max(165, (moves + 1) * rowH + 38);
  const xFor = (t: number) => padX + (t / maxTrack) * plotW;
  const yFor = (i: number) => 30 + i * rowH;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
          {ALL_ALGOS.map((a) => (
            <button
              key={a.id}
              onClick={() => {
                setAlgo(a.id);
                pb.reset();
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                algo === a.id ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-full border border-[#E5E7EB] bg-white p-0.5 text-[11px]">
          <button onClick={() => { setDirection('left'); pb.reset(); }} className={`rounded-full px-2.5 py-0.5 ${direction === 'left' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}>← 0</button>
          <button onClick={() => { setDirection('right'); pb.reset(); }} className={`rounded-full px-2.5 py-0.5 ${direction === 'right' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}>→ {maxTrack}</button>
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

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-[#52525B]">
          Head
          <input type="number" min={0} max={maxTrack} value={head} onChange={(e) => { setHead(Number(e.target.value) || 0); pb.reset(); }} className="input-light w-20 py-1.5" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-[#52525B]">
          Cylinders
          <input type="number" min={50} max={2000} value={diskSize} onChange={(e) => { setDiskSize(Math.max(50, Number(e.target.value) || 200)); pb.reset(); }} className="input-light w-20 py-1.5" />
        </label>
        <label className="flex-1 min-w-[200px] flex flex-col gap-1 text-xs text-[#52525B]">
          Request Queue
          <input value={reqInput} onChange={(e) => { setReqInput(e.target.value); pb.reset(); }} className="input-light py-1.5" />
        </label>
      </div>

      {/* Live arm ruler */}
      <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-5 pt-8 pb-3 space-y-2">
        <div className="relative h-1.5 w-full rounded-full bg-[#D1D5DB]">
          {requests.map((t, i) => {
            const pending = step?.pendingRequests.includes(t) ?? true;
            return (
              <span
                key={`${t}-${i}`}
                style={{ left: `${(t / maxTrack) * 100}%` }}
                className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full border ${
                  pending ? 'border-[#0A0A0A] bg-white' : 'border-[#10B981] bg-[#10B981]'
                }`}
              />
            );
          })}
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

      {/* Trajectory SVG */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-3 overflow-x-auto">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full min-w-[480px] h-auto">
          {[0, Math.round(maxTrack * 0.25), Math.round(maxTrack * 0.5), Math.round(maxTrack * 0.75), maxTrack].map((t) => (
            <g key={t}>
              <line x1={xFor(t)} y1={20} x2={xFor(t)} y2={svgH - 10} stroke="#F1F2F4" />
              <text x={xFor(t)} y={13} textAnchor="middle" fill="#6B7280" fontSize={9.5} fontFamily="JetBrains Mono, monospace">
                {t}
              </text>
            </g>
          ))}
          {step?.visitedPath.slice(1).map((pt, i) => {
            const prev = step.visitedPath[i];
            return (
              <line
                key={i}
                x1={xFor(prev.track)}
                y1={yFor(i)}
                x2={xFor(pt.track)}
                y2={yFor(i + 1)}
                stroke={pt.isWrapJump ? '#9CA3AF' : '#0A0A0A'}
                strokeWidth={pt.isWrapJump ? 1.5 : 2}
                strokeDasharray={pt.isWrapJump ? '5 4' : undefined}
              />
            );
          })}
          {step?.visitedPath.map((pt, i) => (
            <g key={`p-${i}`}>
              <circle
                cx={xFor(pt.track)}
                cy={yFor(i)}
                r={i === step.visitedPath.length - 1 ? 4.5 : 3}
                fill={i === step.visitedPath.length - 1 ? '#10B981' : '#0A0A0A'}
              />
              <text
                x={xFor(pt.track) + (xFor(pt.track) > svgW - 60 ? -7 : 7)}
                y={yFor(i) + 3.5}
                textAnchor={xFor(pt.track) > svgW - 60 ? 'end' : 'start'}
                fontSize={9.5}
                fill="#0A0A0A"
                fontFamily="JetBrains Mono, monospace"
              >
                {pt.track}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* All 6 compare */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 font-mono text-[11px]">
        <span>Seek: <strong className="text-[#0A0A0A]">{step?.cumulativeSeek ?? 0}</strong></span>
        <div className="flex flex-wrap gap-1.5">
          {comparison.map((c) => (
            <span
              key={c.id}
              className={`rounded-full border px-2 py-0.5 ${
                c.id === algo ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white' : 'border-[#E5E7EB] text-[#52525B]'
              }`}
            >
              {c.label}: {c.total}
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
