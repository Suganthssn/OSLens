import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { usePlayback } from '../../hooks/usePlayback';
import { PlaybackControls } from '../PlaybackControls';
import type { SegmentDef } from '../../data/paperTypes';

interface SegmentationLabProps {
  initialSegments?: SegmentDef[];
  initialQueries?: Array<{ seg: number; offset: number }>;
  note?: string;
}

export const SegmentationLab: React.FC<SegmentationLabProps> = ({
  initialSegments = [
    { id: 0, base: 4000, limit: 1000 },
    { id: 1, base: 8000, limit: 12000 },
  ],
  initialQueries = [
    { seg: 1, offset: 12033 },
    { seg: 0, offset: 500 },
    { seg: 2, offset: 1000 },
    { seg: 1, offset: 6789 },
  ],
  note,
}) => {
  const [segments, setSegments] = useState<SegmentDef[]>(() =>
    initialSegments.map((s) => ({ ...s }))
  );

  const steps = useMemo(() => {
    return initialQueries.map((q, idx) => {
      const entry = segments.find((s) => s.id === q.seg);
      if (!entry) {
        return {
          idx,
          seg: q.seg,
          offset: q.offset,
          found: false,
          valid: false,
          physical: null as number | null,
          base: null as number | null,
          limit: null as number | null,
          caption: `Query (${q.seg}, ${q.offset}): Segment ${q.seg} is missing from the table → TRAP (invalid segment).`,
        };
      }
      const valid = q.offset >= 0 && q.offset < entry.limit;
      return {
        idx,
        seg: q.seg,
        offset: q.offset,
        found: true,
        valid,
        physical: valid ? entry.base + q.offset : null,
        base: entry.base,
        limit: entry.limit,
        caption: valid
          ? `Query (${q.seg}, ${q.offset}): ${q.offset} < ${entry.limit} (valid) → Physical = ${entry.base} + ${q.offset} = ${entry.base + q.offset}.`
          : `Query (${q.seg}, ${q.offset}): ${q.offset} ≥ ${entry.limit} → TRAP (out-of-bounds offset!).`,
      };
    });
  }, [segments, initialQueries]);

  const pb = usePlayback({ totalSteps: steps.length, baseIntervalMs: 1400 });
  const cur = steps[pb.stepIndex];

  const updateSeg = (id: number, field: 'base' | 'limit', val: string) => {
    const n = Math.max(0, parseInt(val || '0', 10) || 0);
    setSegments((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: n } : s)));
  };

  return (
    <div className="space-y-4">
      <div className="border-y border-[#E5E7EB] py-3">
        <PlaybackControls
          stepIndex={pb.stepIndex}
          totalSteps={steps.length}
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

      {/* Query pills */}
      <div className="flex flex-wrap gap-2">
        {steps.map((s, i) => {
          const active = i === pb.stepIndex;
          return (
            <button
              key={`${s.seg}-${s.offset}-${i}`}
              onClick={() => pb.jumpTo(i)}
              className={`rounded-full border px-3.5 py-1 font-mono text-xs font-medium transition-colors ${
                active
                  ? s.valid
                    ? 'border-[#10B981] bg-[#10B981] text-white'
                    : 'border-[#EF4444] bg-[#EF4444] text-white'
                  : 'border-[#E5E7EB] bg-white text-[#52525B] hover:border-[#0A0A0A]'
              }`}
            >
              ({s.seg}, {s.offset})
            </button>
          );
        })}
      </div>

      {/* Editable Segment Table + Translation Check */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
          <div className="border-b border-[#E5E7EB] bg-[#F8F9FA] px-3.5 py-2 text-[11px] font-semibold text-[#0A0A0A]">
            Editable Segment Table
          </div>
          <table className="w-full font-mono text-xs">
            <thead className="border-b border-[#E5E7EB] text-[10px] uppercase text-[#6B7280]">
              <tr>
                <th className="px-3 py-2 text-left">Seg</th>
                <th className="px-2 py-2 text-center">Base</th>
                <th className="px-2 py-2 text-center">Limit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {segments.map((s) => {
                const isCur = cur.seg === s.id;
                return (
                  <tr
                    key={s.id}
                    className={
                      isCur
                        ? cur.valid
                          ? 'bg-[#10B981]/10'
                          : 'bg-[#EF4444]/10'
                        : ''
                    }
                  >
                    <td className="px-3 py-2 font-bold text-[#0A0A0A]">S{s.id}</td>
                    <td className="px-2 py-1.5 text-center">
                      <input
                        type="number"
                        value={s.base}
                        onChange={(e) => updateSeg(s.id, 'base', e.target.value)}
                        className="input-light w-20 py-0.5 text-center"
                      />
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      <input
                        type="number"
                        value={s.limit}
                        onChange={(e) => updateSeg(s.id, 'limit', e.target.value)}
                        className="input-light w-20 py-0.5 text-center"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Translation result card */}
        <motion.div
          key={`${cur.seg}-${cur.offset}-${cur.valid}-${cur.physical}`}
          initial={{ opacity: 0.5, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-xl border p-5 flex flex-col justify-center items-center text-center space-y-2 ${
            cur.valid
              ? 'border-[#10B981] bg-[#10B981]/[0.06]'
              : 'border-[#EF4444] bg-[#EF4444]/[0.06]'
          }`}
        >
          <div className="font-mono text-[11px] uppercase tracking-wider text-[#52525B]">
            Bounds Check: offset &lt; limit
          </div>
          <div className="font-mono text-sm font-semibold text-[#0A0A0A]">
            {cur.found ? `${cur.offset} ${cur.valid ? '<' : '≥'} ${cur.limit}` : `Seg ${cur.seg} not found`}
          </div>
          <div
            className={`font-mono text-2xl font-bold ${
              cur.valid ? 'text-[#059669]' : 'text-[#EF4444]'
            }`}
          >
            {cur.valid ? `PA = ${cur.physical}` : 'TRAP'}
          </div>
          {cur.valid && (
            <div className="font-mono text-[11px] text-[#52525B]">
              {cur.base} + {cur.offset} = {cur.physical}
            </div>
          )}
        </motion.div>
      </div>

      <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm text-[#0A0A0A]">
        {cur.caption}
      </p>
      {note && <p className="text-xs text-[#52525B]">{note}</p>}
    </div>
  );
};
