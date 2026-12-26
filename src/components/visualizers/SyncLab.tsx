import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';

type SyncTab = 'peterson' | 'buffer' | 'rw' | 'dining' | 'primitives';

const PETERSON_STEPS = [
  { flag0: false, flag1: false, turn: 0, p0: 'idle', p1: 'idle', note: 'Initial state: flag = [false, false], turn = 0. Neither process wants the CS.' },
  { flag0: true, flag1: false, turn: 0, p0: 'flag[0]=true', p1: 'idle', note: 'P0 declares intent to enter the Critical Section (flag[0] = true).' },
  { flag0: true, flag1: false, turn: 1, p0: 'turn=1', p1: 'idle', note: 'P0 politely sets turn = 1, yielding tie-breaker priority to P1.' },
  { flag0: true, flag1: true, turn: 1, p0: 'check while', p1: 'flag[1]=true', note: 'P1 also sets flag[1] = true before P0 enters.' },
  { flag0: true, flag1: true, turn: 0, p0: 'in CS', p1: 'wait (turn==0)', note: 'P1 sets turn = 0 — so P0 exits the while loop and enters the CS safely while P1 waits.' },
  { flag0: false, flag1: true, turn: 0, p0: 'exit', p1: 'in CS', note: 'P0 sets flag[0] = false on exit, immediately letting P1 enter the Critical Section.' },
];

const BUFFER_SIZE = 5;
const BUF_DEMO: Array<'produce' | 'consume'> = ['produce', 'produce', 'produce', 'consume', 'produce', 'produce', 'produce'];

interface BufSnap {
  slots: Array<string | null>;
  empty: number;
  full: number;
  next: number;
  note: string;
}

const initBuf = (): BufSnap => ({
  slots: Array(BUFFER_SIZE).fill(null),
  empty: BUFFER_SIZE,
  full: 0,
  next: 1,
  note: 'Bounded buffer ready: empty = 5, full = 0, mutex = 1.',
});

const stepBuf = (prev: BufSnap, act: 'produce' | 'consume'): BufSnap => {
  const slots = [...prev.slots];
  if (act === 'produce') {
    if (prev.empty === 0) return { ...prev, note: 'Producer blocked (empty = 0) — waits until Consumer frees a slot.' };
    const idx = slots.indexOf(null);
    slots[idx] = `J${prev.next}`;
    return { slots, empty: prev.empty - 1, full: prev.full + 1, next: prev.next + 1, note: `Produced J${prev.next} → slot ${idx}: wait(empty), lock(mutex), push, unlock, signal(full).` };
  }
  if (prev.full === 0) return { ...prev, note: 'Consumer blocked (full = 0) — waits until Producer adds an item.' };
  const idx = slots.findIndex(Boolean);
  const removed = slots[idx]!;
  slots[idx] = null;
  return { slots, empty: prev.empty + 1, full: prev.full - 1, next: prev.next, note: `Consumed ${removed} ← slot ${idx}: wait(full), lock(mutex), pop, unlock, signal(empty).` };
};

const PRIMITIVE_ROWS = [
  { name: 'Race Condition', owner: 'None', wait: 'Interleaved', use: 'Bug — lost update on shared count++' },
  { name: 'Mutex', owner: 'Strict (locker unlocks)', wait: 'Sleeps (blocks)', use: 'Protecting critical sections & memory' },
  { name: 'Semaphore', owner: 'None (signaling)', wait: 'Sleeps (counter)', use: 'Producer-Consumer / resource pool' },
  { name: 'Spinlock', owner: 'Strict', wait: 'Busy-waits (spins)', use: 'Tiny multi-core kernel critical sections' },
];

export const SyncLab: React.FC<{ initialTab?: SyncTab }> = ({ initialTab = 'peterson' }) => {
  const [tab, setTab] = useState<SyncTab>(initialTab);
  const petPb = usePlayback({ totalSteps: PETERSON_STEPS.length, baseIntervalMs: 1300, enableShortcuts: tab === 'peterson' });

  const [demoBuf] = useState<BufSnap[]>(() => {
    const arr = [initBuf()];
    let cur = arr[0];
    for (const a of BUF_DEMO) {
      cur = stepBuf(cur, a);
      arr.push(cur);
    }
    return arr;
  });
  const [customBuf, setCustomBuf] = useState<BufSnap[] | null>(null);
  const bufHist = customBuf ?? demoBuf;
  const bufPb = usePlayback({ totalSteps: bufHist.length, baseIntervalMs: 1100, enableShortcuts: tab === 'buffer' });

  // Dining Philosophers state
  const [diningSafe, setDiningSafe] = useState(false);

  // Readers-Writers lock state
  const [readers, setReaders] = useState(0);
  const [writerActive, setWriterActive] = useState(false);
  const [rwNote, setRwNote] = useState('Multiple readers can read simultaneously; a writer requires exclusive access.');

  const addReader = () => {
    if (writerActive) {
      setRwNote('Reader blocked — writer holds exclusive rw_mutex.');
      return;
    }
    setReaders((r) => r + 1);
    setRwNote(`Reader #${readers + 1} entered — shared reads allowed concurrently.`);
  };
  const removeReader = () => {
    setReaders((r) => Math.max(0, r - 1));
    setRwNote(readers <= 1 ? 'Last reader left — rw_mutex unlocked for waiting writers.' : `${readers - 1} reader(s) still active.`);
  };
  const toggleWriter = () => {
    if (!writerActive && readers > 0) {
      setRwNote(`Writer blocked — ${readers} active reader(s) still hold the read lock.`);
      return;
    }
    setWriterActive((w) => {
      setRwNote(!w ? 'Writer acquired exclusive rw_mutex — all readers and other writers are blocked.' : 'Writer released rw_mutex — resource is free.');
      return !w;
    });
  };

  const pet = PETERSON_STEPS[petPb.stepIndex];
  const buf = bufHist[bufPb.stepIndex] ?? bufHist[0];

  const triggerBuf = (act: 'produce' | 'consume') => {
    const next = stepBuf(buf, act);
    const updated = [...bufHist.slice(0, bufPb.stepIndex + 1), next];
    setCustomBuf(updated);
    bufPb.setIsPlaying(false);
    bufPb.jumpTo(updated.length - 1);
  };

  return (
    <div className="space-y-4">
      <div className="inline-flex flex-wrap rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
        {([
          ['peterson', 'Peterson’s'],
          ['buffer', 'Producer-Consumer'],
          ['rw', 'Readers-Writers'],
          ['dining', 'Dining Philosophers'],
          ['primitives', 'Mutex vs. Spinlock'],
        ] as Array<[SyncTab, string]>).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-full px-3.5 py-1 text-xs font-medium ${
              tab === id ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B] hover:text-[#0A0A0A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'peterson' && (
        <div className="space-y-4">
          <div className="border-y border-[#E5E7EB] py-3">
            <PlaybackControls
              stepIndex={petPb.stepIndex}
              totalSteps={PETERSON_STEPS.length}
              isPlaying={petPb.isPlaying}
              speed={petPb.speed}
              onTogglePlay={petPb.togglePlay}
              onPrev={petPb.prev}
              onNext={petPb.next}
              onReset={petPb.reset}
              onSpeedChange={petPb.setSpeed}
              onJumpTo={petPb.jumpTo}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className={`rounded-xl border p-4 ${pet.p0 === 'in CS' ? 'border-[#10B981] bg-[#10B981]/10' : 'border-[#E5E7EB] bg-white'}`}>
              <div className="font-mono text-xs font-bold text-[#0A0A0A]">Process P0</div>
              <div className="font-mono text-[11px] text-[#52525B] mt-1">flag[0] = {String(pet.flag0)}</div>
              <div className="mt-2 inline-block rounded-full bg-[#F8F9FA] border border-[#E5E7EB] px-2.5 py-0.5 font-mono text-[11px] text-[#0A0A0A]">
                {pet.p0}
              </div>
            </div>
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4 flex flex-col items-center justify-center">
              <div className="font-mono text-[10px] uppercase text-[#6B7280]">Shared tie-breaker</div>
              <div className="font-mono text-xl font-bold text-[#0A0A0A] mt-1">turn = {pet.turn}</div>
            </div>
            <div className={`rounded-xl border p-4 ${pet.p1 === 'in CS' ? 'border-[#10B981] bg-[#10B981]/10' : 'border-[#E5E7EB] bg-white'}`}>
              <div className="font-mono text-xs font-bold text-[#0A0A0A]">Process P1</div>
              <div className="font-mono text-[11px] text-[#52525B] mt-1">flag[1] = {String(pet.flag1)}</div>
              <div className="mt-2 inline-block rounded-full bg-[#F8F9FA] border border-[#E5E7EB] px-2.5 py-0.5 font-mono text-[11px] text-[#0A0A0A]">
                {pet.p1}
              </div>
            </div>
          </div>

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {pet.note}
          </p>
        </div>
      )}

      {tab === 'buffer' && (
        <div className="space-y-4">
          <div className="border-y border-[#E5E7EB] py-3">
            <PlaybackControls
              stepIndex={bufPb.stepIndex}
              totalSteps={bufHist.length}
              isPlaying={bufPb.isPlaying}
              speed={bufPb.speed}
              onTogglePlay={bufPb.togglePlay}
              onPrev={bufPb.prev}
              onNext={bufPb.next}
              onReset={() => {
                setCustomBuf(null);
                bufPb.reset();
              }}
              onSpeedChange={bufPb.setSpeed}
              onJumpTo={bufPb.jumpTo}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span>
              empty = <strong className={buf.empty === 0 ? 'text-[#EF4444]' : 'text-[#0A0A0A]'}>{buf.empty}</strong> · full ={' '}
              <strong className={buf.full > 0 ? 'text-[#10B981]' : 'text-[#0A0A0A]'}>{buf.full}</strong> · mutex = <strong>1</strong>
            </span>
            <div className="flex gap-2">
              <button onClick={() => triggerBuf('produce')} className="btn-pill-primary py-1 px-3 text-xs">
                <Plus className="h-3 w-3" strokeWidth={1.75} /> Produce
              </button>
              <button onClick={() => triggerBuf('consume')} className="btn-pill-secondary py-1 px-3 text-xs">
                <Minus className="h-3 w-3" strokeWidth={1.75} /> Consume
              </button>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2.5">
            {buf.slots.map((item, i) => (
              <div
                key={i}
                className={`h-16 rounded-xl border flex items-center justify-center ${
                  item ? 'border-[#0A0A0A] bg-white' : 'border-dashed border-[#CBD5E1] bg-[#F8F9FA]'
                }`}
              >
                <AnimatePresence mode="wait">
                  {item ? (
                    <motion.span
                      key={item}
                      initial={{ scale: 0.75, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.75, opacity: 0 }}
                      className="rounded-full bg-[#0A0A0A] px-2.5 py-0.5 font-mono text-xs text-white"
                    >
                      {item}
                    </motion.span>
                  ) : (
                    <span className="font-mono text-[10px] text-[#9CA3AF]">{i}</span>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {buf.note}
          </p>
        </div>
      )}

      {tab === 'rw' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-6 flex flex-col items-center gap-4">
            <div className={`rounded-full border px-4 py-1.5 font-mono text-xs font-semibold ${
              writerActive
                ? 'border-[#EF4444] bg-[#EF4444]/10 text-[#991B1B]'
                : readers > 0
                  ? 'border-[#10B981] bg-[#10B981]/10 text-[#065F46]'
                  : 'border-[#E5E7EB] bg-white text-[#0A0A0A]'
            }`}>
              {writerActive ? 'Exclusive Write Lock' : readers > 0 ? `Shared Read (${readers} active)` : 'Unlocked'}
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              <button onClick={addReader} className="btn-pill-secondary py-1.5 px-4 text-xs">+ Add Reader</button>
              <button onClick={removeReader} disabled={readers === 0} className="btn-pill-soft py-1.5 px-4 text-xs">− Remove Reader</button>
              <button onClick={toggleWriter} className="btn-pill-primary py-1.5 px-4 text-xs">
                {writerActive ? 'Release Writer' : 'Acquire Writer'}
              </button>
            </div>
          </div>

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {rwNote}
          </p>
        </div>
      )}

      {tab === 'dining' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#E5E7EB] py-3">
            <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5 text-xs">
              <button
                onClick={() => setDiningSafe(false)}
                className={`rounded-full px-3.5 py-1 font-medium ${!diningSafe ? 'bg-[#EF4444] text-white' : 'text-[#52525B]'}`}
              >
                Naive (Deadlock)
              </button>
              <button
                onClick={() => setDiningSafe(true)}
                className={`rounded-full px-3.5 py-1 font-medium ${diningSafe ? 'bg-[#10B981] text-white' : 'text-[#52525B]'}`}
              >
                Resource Ordering (Safe)
              </button>
            </div>
            <span className={`font-mono text-[11px] font-semibold ${diningSafe ? 'text-[#065F46]' : 'text-[#991B1B]'}`}>
              {diningSafe ? 'No Circular Wait' : 'Circular Wait Deadlock'}
            </span>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
            <svg viewBox="0 0 360 220" className="w-full max-w-sm mx-auto h-auto select-none">
              <circle cx={180} cy={110} r={68} fill="#FFFFFF" stroke="#E5E7EB" strokeWidth={1.5} />
              {[0, 1, 2, 3, 4].map((i) => {
                const ang = (i * 2 * Math.PI) / 5 - Math.PI / 2;
                const px = 180 + 82 * Math.cos(ang);
                const py = 110 + 82 * Math.sin(ang);
                const fang = ang + Math.PI / 5;
                const fx = 180 + 54 * Math.cos(fang);
                const fy = 110 + 54 * Math.sin(fang);
                const isEating = diningSafe && (i === 0 || i === 2);
                const isBlocked = !diningSafe;
                return (
                  <g key={i}>
                    <line
                      x1={180 + 42 * Math.cos(fang)}
                      y1={110 + 42 * Math.sin(fang)}
                      x2={fx + 8 * Math.cos(fang)}
                      y2={fy + 8 * Math.sin(fang)}
                      stroke={isBlocked ? '#EF4444' : '#0A0A0A'}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                    />
                    <circle
                      cx={px}
                      cy={py}
                      r={20}
                      fill={isEating ? '#10B981' : isBlocked ? '#FEE2E2' : '#FFFFFF'}
                      stroke={isEating ? '#10B981' : isBlocked ? '#EF4444' : '#0A0A0A'}
                      strokeWidth={1.75}
                    />
                    <text
                      x={px}
                      y={py + 4}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={700}
                      fill={isEating ? '#FFFFFF' : '#0A0A0A'}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      P{i}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {diningSafe
              ? 'Safe ordering: P4 picks fork 0 before fork 4 (breaks circular wait), so P0 and P2 can eat concurrently!'
              : 'Deadlock: all 5 philosophers grabbed their left fork simultaneously and wait forever for their right fork.'}
          </p>
        </div>
      )}

      {tab === 'primitives' && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
            <table className="w-full text-xs">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] font-mono text-[10px] uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-2.5 text-left">Primitive</th>
                  <th className="px-3 py-2.5 text-left">Ownership</th>
                  <th className="px-3 py-2.5 text-left">Wait Behavior</th>
                  <th className="px-4 py-2.5 text-left">Best Use Case</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {PRIMITIVE_ROWS.map((row) => (
                  <tr key={row.name}>
                    <td className="px-4 py-3 font-semibold text-[#0A0A0A]">{row.name}</td>
                    <td className="px-3 py-3 text-[#52525B]">{row.owner}</td>
                    <td className="px-3 py-3 font-mono text-[11px] text-[#334155]">{row.wait}</td>
                    <td className="px-4 py-3 text-[#52525B]">{row.use}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            Interview rule of thumb: mutex = ownership, semaphore = signaling, spinlock = tiny multi-core hold time.
          </p>
        </div>
      )}
    </div>
  );
};
