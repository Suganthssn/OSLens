import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';

interface PagingLabProps {
  mode?: 'standard' | 'inverted';
  pageCount?: number;
  frameCount?: number;
  pageSizeBytes?: number;
  pageTable?: Array<{ page: number; frame: number }>;
  logicalAddresses?: number[];
  vmSizeGb?: number;
  pmSizeGb?: number;
  pageSizeKb?: number;
  processSizesKb?: Array<{ name: string; kb: number }>;
}

export const PagingLab: React.FC<PagingLabProps> = ({
  mode = 'standard',
  pageCount = 8,
  frameCount = 32,
  pageSizeBytes = 1024,
  pageTable = [
    { page: 0, frame: 5 },
    { page: 2, frame: 3 },
    { page: 5, frame: 8 },
  ],
  logicalAddresses = [510, 4100],
  vmSizeGb = 16,
  pmSizeGb = 4,
  pageSizeKb = 4,
  processSizesKb = [
    { name: 'Process A', kb: 12 },
    { name: 'Process B', kb: 15 },
  ],
}) => {
  const [addrInput, setAddrInput] = useState(String(logicalAddresses[0] ?? 510));

  const offsetBits = Math.round(Math.log2(pageSizeBytes));
  const pageBits = Math.round(Math.log2(pageCount));
  const frameBits = Math.round(Math.log2(frameCount));

  const addr = Math.max(0, parseInt(addrInput || '0', 10) || 0);
  const pageNum = Math.floor(addr / pageSizeBytes);
  const offset = addr % pageSizeBytes;
  const entry = pageTable.find((e) => e.page === pageNum);
  const physical = entry ? entry.frame * pageSizeBytes + offset : null;

  const stdSteps = useMemo(
    () => [
      `Logical space = ${pageCount} pages × ${pageSizeBytes}B (${pageBits} + ${offsetBits} = ${pageBits + offsetBits} bits).`,
      `Split logical address ${addr}: Page # = ⌊${addr}/${pageSizeBytes}⌋ = ${pageNum}, Offset = ${offset}.`,
      entry
        ? `Page ${pageNum} maps to Frame ${entry.frame} → Physical = (${entry.frame} × ${pageSizeBytes}) + ${offset} = ${physical}.`
        : `Page ${pageNum} is NOT in the page table → Page Fault / unmapped entry.`,
    ],
    [addr, pageCount, pageSizeBytes, pageBits, offsetBits, pageNum, offset, entry, physical]
  );

  const pb = usePlayback({ totalSteps: stdSteps.length, baseIntervalMs: 1400 });

  if (mode === 'inverted') {
    const vmBits = Math.round(Math.log2(vmSizeGb)) + 30;
    const pmBits = Math.round(Math.log2(pmSizeGb)) + 30;
    const offBits = Math.round(Math.log2(pageSizeKb)) + 10;
    const pagesPow = vmBits - offBits;
    const framesPow = pmBits - offBits;

    const iptRows: Array<{ frame: number; pid: string; page: number; usedKb: number }> = [];
    let f = 0;
    processSizesKb.forEach((proc) => {
      const needed = Math.ceil(proc.kb / pageSizeKb);
      for (let p = 0; p < needed; p++) {
        const rem = Math.min(pageSizeKb, proc.kb - p * pageSizeKb);
        iptRows.push({ frame: f++, pid: proc.name, page: p, usedKb: rem });
      }
    });

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center font-mono text-xs">
          {[
            ['VA Bits', `${vmBits}b`],
            ['PA Bits', `${pmBits}b`],
            ['Offset', `${offBits}b`],
            ['# Pages', `2^${pagesPow}`],
            ['IPT Entries', `2^${framesPow}`],
          ].map(([label, val]) => (
            <div key={label} className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3">
              <div className="text-[10px] text-[#6B7280]">{label}</div>
              <div className="text-base font-bold text-[#0A0A0A] mt-0.5">{val}</div>
            </div>
          ))}
        </div>

        <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
          <div className="border-b border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2 text-xs font-semibold text-[#0A0A0A]">
            Sample Inverted Page Table (1 Entry per Physical Frame)
          </div>
          <table className="w-full font-mono text-xs">
            <thead className="border-b border-[#E5E7EB] text-[10px] uppercase text-[#6B7280]">
              <tr>
                <th className="px-3 py-2 text-left">Frame #</th>
                <th className="px-3 py-2 text-left">PID</th>
                <th className="px-3 py-2 text-center">Virtual Page</th>
                <th className="px-3 py-2 text-right">Used / Int. Frag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {iptRows.map((row) => (
                <tr key={row.frame}>
                  <td className="px-3 py-2 font-bold text-[#0A0A0A]">F{row.frame}</td>
                  <td className="px-3 py-2 text-[#0A0A0A]">{row.pid}</td>
                  <td className="px-3 py-2 text-center text-[#52525B]">P{row.page}</td>
                  <td className="px-3 py-2 text-right">
                    {row.usedKb} KB
                    {row.usedKb < pageSizeKb && (
                      <span className="ml-1.5 text-[#EF4444]">
                        ({pageSizeKb - row.usedKb} KB frag)
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
          One shared table of 2^{framesPow} entries maps all processes — Process A (12 KB) uses 3 frames, Process B (15 KB) uses 4 frames (1 KB internal fragmentation).
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="border-y border-[#E5E7EB] py-3">
        <PlaybackControls
          stepIndex={pb.stepIndex}
          totalSteps={stdSteps.length}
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

      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-[#52525B]">
          Logical Address:
          <input
            type="number"
            min={0}
            value={addrInput}
            onChange={(e) => {
              setAddrInput(e.target.value);
              pb.reset();
            }}
            className="input-light w-24 py-1"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {logicalAddresses.map((la) => (
            <button
              key={la}
              onClick={() => {
                setAddrInput(String(la));
                pb.reset();
              }}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] ${
                addr === la ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white' : 'border-[#E5E7EB] text-[#52525B]'
              }`}
            >
              LA = {la}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono text-xs">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-2.5">
          <div className="text-[10px] text-[#6B7280]">Logical Bits</div>
          <div className="font-bold">{pageBits}+{offsetBits} = {pageBits + offsetBits}b</div>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-2.5">
          <div className="text-[10px] text-[#6B7280]">Physical Bits</div>
          <div className="font-bold">{frameBits}+{offsetBits} = {frameBits + offsetBits}b</div>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-2.5">
          <div className="text-[10px] text-[#6B7280]">Logical Size</div>
          <div className="font-bold">{(pageCount * pageSizeBytes) / 1024} KB</div>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-2.5">
          <div className="text-[10px] text-[#6B7280]">Physical Size</div>
          <div className="font-bold">{(frameCount * pageSizeBytes) / 1024} KB</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-5 font-mono text-sm">
        <span className="rounded-lg border border-[#0A0A0A] bg-white px-3.5 py-2 font-bold">
          P{pageNum} | +{offset}
        </span>
        <ArrowRight className="h-4 w-4 text-[#6B7280]" strokeWidth={1.5} />
        <span
          className={`rounded-lg border px-3.5 py-2 font-bold ${
            entry
              ? 'border-[#10B981] bg-[#10B981]/10 text-[#065F46]'
              : 'border-[#EF4444] bg-[#EF4444]/10 text-[#991B1B]'
          }`}
        >
          {entry ? `F${entry.frame} → PA ${physical}` : 'PAGE FAULT'}
        </span>
      </div>

      <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
        {stdSteps[pb.stepIndex]}
      </p>
    </div>
  );
};
