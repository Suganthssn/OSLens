import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';

type IpcMode = 'pipe' | 'shm' | 'msg';

const IPC_FLOWS: Record<
  IpcMode,
  {
    title: string;
    cost: string;
    steps: Array<{ packetX: number; label: string; note: string }>;
  }
> = {
  pipe: {
    title: 'Anonymous Pipe (Unidirectional)',
    cost: '2 kernel copies · Parent ↔ Child',
    steps: [
      { packetX: 0, label: 'fd[1]', note: 'Process A prepares bytes "hi" to write into pipe write-end fd[1].' },
      { packetX: 50, label: 'Kernel Buf', note: 'OS copies bytes into a fixed-size FIFO kernel ring buffer.' },
      { packetX: 100, label: 'fd[0]', note: 'Process B reads bytes sequentially from read-end fd[0] (2 copies total).' },
    ],
  },
  shm: {
    title: 'Shared Memory (Zero-Copy After Map)',
    cost: '0 kernel copies · Fastest IPC',
    steps: [
      { packetX: 15, label: 'mmap()', note: 'OS maps the same physical RAM page into both Process A and Process B.' },
      { packetX: 50, label: 'Direct Write', note: 'Process A writes directly to shared RAM — no syscall copy needed.' },
      { packetX: 85, label: 'Direct Read', note: 'Process B reads immediately (use a Mutex/Semaphore to prevent races!).' },
    ],
  },
  msg: {
    title: 'Message Passing (Queue)',
    cost: 'Structured msgs · Sync/Async',
    steps: [
      { packetX: 0, label: 'msgsnd()', note: 'Process A wraps typed message {type: 1, payload: "OK"} into a struct.' },
      { packetX: 50, label: 'Kernel Queue', note: 'Message waits inside the OS-managed queue (ordered by type/priority).' },
      { packetX: 100, label: 'msgrcv()', note: 'Process B selectively dequeues message type 1 with kernel synchronization.' },
    ],
  },
};

export const IpcLab: React.FC = () => {
  const [mode, setMode] = useState<IpcMode>('pipe');
  const flow = IPC_FLOWS[mode];
  const playback = usePlayback({ totalSteps: flow.steps.length, baseIntervalMs: 1400 });
  const step = flow.steps[playback.stepIndex];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
          {([
            ['pipe', 'Pipe'],
            ['shm', 'Shared Memory'],
            ['msg', 'Message Passing'],
          ] as Array<[IpcMode, string]>).map(([id, label]) => (
            <button
              key={id}
              onClick={() => {
                setMode(id);
                playback.reset();
              }}
              className={`rounded-full px-3.5 py-1 text-xs font-medium ${
                mode === id ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[11px] text-[#6B7280]">{flow.cost}</span>
      </div>

      <div className="border-y border-[#E5E7EB] py-3">
        <PlaybackControls
          stepIndex={playback.stepIndex}
          totalSteps={flow.steps.length}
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

      {/* Stage */}
      <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]/60 px-6 py-10">
        <div className="grid grid-cols-[1fr_1.4fr_1fr] items-center gap-3">
          <div className="rounded-xl border border-[#0A0A0A] bg-white p-4 text-center">
            <div className="font-mono text-xs font-bold text-[#0A0A0A]">Process A</div>
            <div className="text-[11px] text-[#52525B]">Sender / Writer</div>
          </div>

          <div className="relative flex flex-col items-center">
            <div className="w-full h-14 rounded-xl border border-dashed border-[#334155] bg-white flex items-center justify-center relative overflow-hidden">
              <span className="font-mono text-[10px] text-[#9CA3AF]">
                {mode === 'pipe' ? 'Kernel Pipe Buffer' : mode === 'shm' ? 'Shared RAM Page' : 'Kernel Message Queue'}
              </span>
              <motion.div
                initial={false}
                animate={{ left: `${step.packetX}%` }}
                transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                style={{ transform: 'translate(-50%, -50%)' }}
                className="absolute top-1/2 rounded-full bg-[#0A0A0A] px-2.5 py-1 font-mono text-[10px] font-semibold text-white whitespace-nowrap"
              >
                {step.label}
              </motion.div>
            </div>
          </div>

          <div className="rounded-xl border border-[#0A0A0A] bg-white p-4 text-center">
            <div className="font-mono text-xs font-bold text-[#0A0A0A]">Process B</div>
            <div className="text-[11px] text-[#52525B]">Receiver / Reader</div>
          </div>
        </div>
      </div>

      <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
        {step.note}
      </p>
    </div>
  );
};
