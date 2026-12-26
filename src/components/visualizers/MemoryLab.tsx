import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import {
  parseSizeList,
  simulateMemoryAllocation,
  type FitAlgorithm,
} from '../../engine/memoryAllocation';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';

export interface FitInitialData {
  algorithm: FitAlgorithm;
  blocks: string;
  requests: string;
}

interface MemoryLabProps {
  initialTab?: 'fit' | 'tlb' | 'file';
  initialFit?: FitInitialData;
  initialAddr?: string;
}

const PAGE_TABLE = [
  { page: 0, frame: 5, valid: true },
  { page: 2, frame: 3, valid: true },
  { page: 3, frame: 12, valid: true },
  { page: 4, frame: null, valid: false },
  { page: 5, frame: 7, valid: true },
];

const TLB_DEFAULT = [
  { page: 0, frame: 5 },
  { page: 2, frame: 3 },
  { page: 5, frame: 7 },
];

export const MemoryLab: React.FC<MemoryLabProps> = ({
  initialTab = 'fit',
  initialFit,
  initialAddr,
}) => {
  const [tab, setTab] = useState<'fit' | 'tlb' | 'file'>(initialTab);

  // Fit state
  const [fitAlgo, setFitAlgo] = useState<FitAlgorithm>(initialFit?.algorithm ?? 'best');
  const [blocksInput, setBlocksInput] = useState(initialFit?.blocks ?? '100, 500, 200, 300, 600');
  const [reqsInput, setReqsInput] = useState(initialFit?.requests ?? '212, 417, 112, 426');
  const [compacted, setCompacted] = useState(false);

  const blocks = useMemo(() => parseSizeList(blocksInput), [blocksInput]);
  const reqs = useMemo(() => parseSizeList(reqsInput), [reqsInput]);
  const fitSim = useMemo(
    () => simulateMemoryAllocation(blocks, reqs, fitAlgo),
    [blocks, reqs, fitAlgo]
  );
  const fitPb = usePlayback({
    totalSteps: fitSim.steps.length,
    baseIntervalMs: 1100,
    enableShortcuts: tab === 'fit',
  });
  const fitStep = fitSim.steps[fitPb.stepIndex];

  // TLB state
  const [addrHex, setAddrHex] = useState(initialAddr ?? '0x21A4');
  const [tlb, setTlb] = useState(TLB_DEFAULT);
  const parsedAddr = useMemo(() => {
    const clean = addrHex.trim();
    const n = parseInt(clean, clean.toLowerCase().startsWith('0x') ? 16 : 10);
    return Number.isFinite(n) ? Math.max(0, Math.min(0x7fff, n)) : 0x21a4;
  }, [addrHex]);
  const pageNum = parsedAddr >> 12;
  const offset = parsedAddr & 0xfff;
  const tlbHit = tlb.find((e) => e.page === pageNum);
  const ptRow = PAGE_TABLE.find((e) => e.page === pageNum);
  const tlbSteps = useMemo(() => {
    const off = `0x${offset.toString(16).toUpperCase().padStart(3, '0')}`;
    if (tlbHit) {
      const phys = `0x${((tlbHit.frame << 12) | offset).toString(16).toUpperCase().padStart(4, '0')}`;
      return [
        `Split logical address into Page #${pageNum} and Offset ${off}.`,
        `TLB HIT! Page #${pageNum} maps directly to Frame #${tlbHit.frame} (10ns).`,
        `Physical Address = ${phys} (110ns total: 10ns TLB + 100ns RAM).`,
      ];
    }
    if (!ptRow || !ptRow.valid || ptRow.frame === null) {
      return [
        `Split logical address into Page #${pageNum} and Offset ${off}.`,
        `TLB MISS for Page #${pageNum} — checking Page Table in RAM.`,
        `Page Fault (valid=0): OS kernel loads Page #${pageNum} from disk swap.`,
      ];
    }
    const phys = `0x${((ptRow.frame << 12) | offset).toString(16).toUpperCase().padStart(4, '0')}`;
    return [
      `Split logical address into Page #${pageNum} and Offset ${off}.`,
      `TLB MISS for Page #${pageNum} — walking Page Table in RAM (+100ns).`,
      `Page Table HIT: Page #${pageNum} → Frame #${ptRow.frame} (warm TLB).`,
      `Physical Address = ${phys} (210ns total: TLB + PT + RAM).`,
    ];
  }, [pageNum, offset, tlbHit, ptRow]);
  const tlbPb = usePlayback({
    totalSteps: tlbSteps.length,
    baseIntervalMs: 1200,
    enableShortcuts: tab === 'tlb',
  });

  // File Allocation
  const [fileAlgo, setFileAlgo] = useState<'contiguous' | 'linked' | 'indexed'>('indexed');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!initialFit) return;
    setFitAlgo(initialFit.algorithm);
    setBlocksInput(initialFit.blocks);
    setReqsInput(initialFit.requests);
    setCompacted(false);
    fitPb.reset();
  }, [initialFit]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!initialAddr) return;
    setAddrHex(initialAddr);
    tlbPb.reset();
  }, [initialAddr]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <div className="inline-flex flex-wrap rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
        {([
          ['fit', 'First / Best / Worst Fit'],
          ['tlb', 'Paging & TLB'],
          ['file', 'File Allocation'],
        ] as Array<['fit' | 'tlb' | 'file', string]>).map(([id, label]) => (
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

      {tab === 'fit' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
              {(['first', 'best', 'worst'] as FitAlgorithm[]).map((a) => (
                <button
                  key={a}
                  onClick={() => {
                    setFitAlgo(a);
                    setCompacted(false);
                    fitPb.reset();
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                    fitAlgo === a ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'
                  }`}
                >
                  {a} fit
                </button>
              ))}
            </div>
            <button onClick={() => setCompacted((c) => !c)} className="btn-pill-secondary py-1 px-3.5 text-xs">
              {compacted ? 'Undo Compaction' : 'Compact Free Space'}
            </button>
          </div>

          <div className="border-y border-[#E5E7EB] py-3">
            <PlaybackControls
              stepIndex={fitPb.stepIndex}
              totalSteps={fitSim.steps.length}
              isPlaying={fitPb.isPlaying}
              speed={fitPb.speed}
              onTogglePlay={fitPb.togglePlay}
              onPrev={fitPb.prev}
              onNext={fitPb.next}
              onReset={fitPb.reset}
              onSpeedChange={fitPb.setSpeed}
              onJumpTo={fitPb.jumpTo}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-[#52525B]">
              Memory Blocks (KB)
              <input
                value={blocksInput}
                onChange={(e) => {
                  setBlocksInput(e.target.value);
                  fitPb.reset();
                }}
                className="input-light py-1.5"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-[#52525B]">
              Process Requests (KB)
              <input
                value={reqsInput}
                onChange={(e) => {
                  setReqsInput(e.target.value);
                  fitPb.reset();
                }}
                className="input-light py-1.5"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {fitStep?.holes.map((h) => {
              const isChosen = fitStep.chosenHoleId === h.id;
              return (
                <div
                  key={h.id}
                  className={`rounded-xl border p-3 space-y-2 transition-colors ${
                    isChosen ? 'border-[#10B981] bg-[#10B981]/5' : 'border-[#E5E7EB] bg-[#F8F9FA]'
                  }`}
                >
                  <div className="flex justify-between font-mono text-[10px] text-[#6B7280]">
                    <span>{h.label}</span>
                    <span>{h.initialSize}K</span>
                  </div>
                  <div className="space-y-1 min-h-[54px]">
                    {h.allocations.map((a) => (
                      <div key={a.pid} className="rounded-md bg-[#0A0A0A] px-2 py-1 font-mono text-[10.5px] text-white flex justify-between">
                        <span>{a.pid}</span>
                        <span>{a.size}K</span>
                      </div>
                    ))}
                    {!compacted && h.freeSize > 0 && (
                      <div className="rounded-md border border-dashed border-[#CBD5E1] bg-white px-2 py-1 font-mono text-[10px] text-[#6B7280] text-center">
                        free {h.freeSize}K
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {compacted && (
            <div className="rounded-xl border border-[#10B981] bg-[#10B981]/10 px-4 py-2.5 font-mono text-xs text-[#065F46]">
              Compacted free block: {fitStep?.totalFree ?? 0}K contiguous (zero external fragmentation).
            </div>
          )}

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {fitStep?.narration}
          </p>
        </div>
      )}

      {tab === 'tlb' && (
        <div className="space-y-4">
          <div className="border-y border-[#E5E7EB] py-3">
            <PlaybackControls
              stepIndex={tlbPb.stepIndex}
              totalSteps={tlbSteps.length}
              isPlaying={tlbPb.isPlaying}
              speed={tlbPb.speed}
              onTogglePlay={tlbPb.togglePlay}
              onPrev={tlbPb.prev}
              onNext={tlbPb.next}
              onReset={tlbPb.reset}
              onSpeedChange={tlbPb.setSpeed}
              onJumpTo={tlbPb.jumpTo}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs text-[#52525B]">
              Logical Address
              <input
                value={addrHex}
                onChange={(e) => {
                  setAddrHex(e.target.value);
                  tlbPb.reset();
                }}
                className="input-light w-24 py-1"
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {['0x21A4', '0x3420', '0x4080'].map((a) => (
                <button
                  key={a}
                  onClick={() => {
                    setAddrHex(a);
                    tlbPb.reset();
                  }}
                  className="btn-pill-soft py-1 px-2.5 font-mono text-[11px]"
                >
                  {a} {a === '0x21A4' ? '(Hit)' : a === '0x3420' ? '(Miss)' : '(Fault)'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-5 font-mono text-sm">
            <span className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 font-bold">Page {pageNum}</span>
            <ArrowRight className="h-4 w-4 text-[#6B7280]" strokeWidth={1.5} />
            <span className={`rounded-lg border px-3 py-1.5 font-bold ${tlbHit ? 'border-[#10B981] bg-[#10B981]/10 text-[#065F46]' : 'border-[#E5E7EB] bg-white text-[#52525B]'}`}>
              TLB {tlbHit ? `HIT → F${tlbHit.frame}` : 'MISS'}
            </span>
            <ArrowRight className="h-4 w-4 text-[#6B7280]" strokeWidth={1.5} />
            <span className={`rounded-lg border px-3 py-1.5 font-bold ${ptRow?.valid ? 'border-[#0A0A0A] bg-white' : 'border-[#EF4444] bg-[#EF4444]/10 text-[#991B1B]'}`}>
              PT {ptRow?.valid ? `F${ptRow.frame}` : 'FAULT'}
            </span>
          </div>

          {!tlbHit && ptRow?.valid && ptRow.frame !== null && (
            <button
              onClick={() => {
                setTlb((prev) => [{ page: pageNum, frame: ptRow.frame! }, ...prev.slice(0, 3)]);
                tlbPb.reset();
              }}
              className="btn-pill-soft text-xs"
            >
              Cache Page {pageNum} → Frame {ptRow.frame} in TLB & retry
            </button>
          )}

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {tlbSteps[tlbPb.stepIndex]}
          </p>
        </div>
      )}

      {tab === 'file' && (
        <div className="space-y-4">
          <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
            {(['contiguous', 'linked', 'indexed'] as const).map((a) => (
              <button
                key={a}
                onClick={() => setFileAlgo(a)}
                className={`rounded-full px-3.5 py-1 text-xs font-medium capitalize ${
                  fileAlgo === a ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'
                }`}
              >
                {a}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {Array.from({ length: 16 }, (_, b) => {
              const isContig = fileAlgo === 'contiguous' && b >= 2 && b <= 5;
              const isLinked = fileAlgo === 'linked' && [1, 6, 9, 14].includes(b);
              const isIndexBlock = fileAlgo === 'indexed' && b === 4;
              const isIndexData = fileAlgo === 'indexed' && [1, 7, 11, 13].includes(b);
              return (
                <motion.div
                  key={b}
                  layout
                  className={`h-14 rounded-lg border flex flex-col items-center justify-center font-mono text-[11px] ${
                    isIndexBlock
                      ? 'border-[#10B981] bg-[#10B981] text-white font-bold'
                      : isContig || isLinked || isIndexData
                        ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white font-semibold'
                        : 'border-[#E5E7EB] bg-[#F8F9FA] text-[#6B7280]'
                  }`}
                >
                  <span>B{b}</span>
                  {isLinked && <span className="text-[9px] opacity-75">→next</span>}
                  {isIndexBlock && <span className="text-[9px]">IDX</span>}
                </motion.div>
              );
            })}
          </div>

          <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
            {fileAlgo === 'contiguous'
              ? 'Contiguous: B2–B5 stored back-to-back — fast random access, causes external fragmentation.'
              : fileAlgo === 'linked'
                ? 'Linked: B1→B6→B9→B14 scattered — zero external fragmentation, slow sequential traversal.'
                : 'Indexed: B4 index block points directly to [B1, B7, B11, B13] — fast direct access, no external fragmentation.'}
          </p>
        </div>
      )}
    </div>
  );
};
