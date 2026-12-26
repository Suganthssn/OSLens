import React from 'react';
import { Lightbulb } from 'lucide-react';
import type { StructuredNotes } from '../data/academicUnits';

interface NotesViewProps {
  notes: StructuredNotes;
}

export const NotesView: React.FC<NotesViewProps> = ({ notes }) => {
  return (
    <div className="space-y-5">
      {/* Memory Trick Box */}
      <div className="rounded-2xl border border-[#0A0A0A] bg-[#F8F9FA] p-5 flex items-start gap-3.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0A0A0A] text-white mt-0.5">
          <Lightbulb className="h-4 w-4" strokeWidth={1.5} />
        </span>
        <div className="space-y-1">
          <h3 className="font-display text-sm font-bold tracking-[-0.02em] text-[#0A0A0A]">
            {notes.memoryTrickTitle}
          </h3>
          <p className="text-sm leading-relaxed text-[#52525B]">{notes.memoryTrickText}</p>
        </div>
      </div>

      {/* Key Formulas Strip */}
      {notes.formulas.length > 0 && (
        <div className="space-y-2">
          <div className="section-eyebrow">Key Formulas</div>
          <div className="flex flex-wrap gap-2">
            {notes.formulas.map((f) => (
              <span
                key={f}
                className="rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 font-mono text-xs font-medium text-[#0A0A0A]"
              >
                {f}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Structured Bullet Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {notes.bullets.map((section) => (
          <div key={section.heading} className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#0A0A0A]">{section.heading}</h3>
            <ul className="space-y-2">
              {section.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2 text-sm leading-relaxed text-[#52525B]">
                  <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#0A0A0A] shrink-0" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Optional Comparison Table */}
      {notes.comparison && (
        <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
          <div className="border-b border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-xs font-semibold text-[#0A0A0A]">
            {notes.comparison.title}
          </div>
          <table className="w-full text-xs">
            <thead className="border-b border-[#E5E7EB] font-mono text-[10px] uppercase text-[#6B7280]">
              <tr>
                {notes.comparison.headers.map((h) => (
                  <th key={h} className="px-4 py-2 text-left">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {notes.comparison.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, ci) => (
                    <td
                      key={ci}
                      className={`px-4 py-2.5 ${ci === 0 ? 'font-medium text-[#0A0A0A]' : 'text-[#52525B]'}`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
