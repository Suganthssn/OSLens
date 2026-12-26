import React from 'react';
import { CheckCircle2 } from 'lucide-react';

interface MilestoneBarProps {
  percent: number;
  label?: string;
}

const MILESTONES = [25, 50, 75, 100];

export const MilestoneBar: React.FC<MilestoneBarProps> = ({ percent, label }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));

  return (
    <div className="space-y-1.5" aria-label={label ?? `Level progress ${clamped}%`}>
      <div className="flex items-center justify-between font-mono text-[10.5px] text-[#52525B]">
        <span>{label ?? 'Level progress'}</span>
        <span className="font-semibold text-[#0A0A0A]">{clamped}%</span>
      </div>
      <div className="relative h-2 w-full rounded-full bg-[#F1F2F4]">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            clamped >= 100 ? 'bg-[#10B981]' : 'bg-[#0A0A0A]'
          }`}
          style={{ width: `${clamped}%` }}
        />
        {MILESTONES.map((m) => (
          <span
            key={m}
            style={{ left: `${m}%` }}
            className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full border-2 border-white ${
              clamped >= m ? 'bg-[#10B981]' : 'bg-[#D1D5DB]'
            }`}
            title={`${m}% milestone`}
          />
        ))}
      </div>
      <div className="flex justify-between font-mono text-[9.5px] text-[#6B7280]">
        {MILESTONES.map((m) => (
          <span key={m} className="inline-flex items-center gap-0.5">
            {clamped >= m && <CheckCircle2 className="h-2.5 w-2.5 text-[#10B981]" strokeWidth={2} />}
            {m}%
          </span>
        ))}
      </div>
    </div>
  );
};
