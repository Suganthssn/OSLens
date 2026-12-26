import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { ACADEMIC_UNITS } from '../../data/academicUnits';
import { INTERVIEW_TOPICS } from '../../data/interviewTopics';
import { PAPER_MAY_2024 } from '../../data/paperMay2024';
import { PAPER_NOV_DEC_2025 } from '../../data/paperNovDec2025';
import type { OfficialQuestion } from '../../data/paperTypes';
import type { Route } from '../../lib/router';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (r: Route) => void;
  onOpenQuestion: (q: OfficialQuestion) => void;
}

const ALL_QS = [...PAPER_MAY_2024, ...PAPER_NOV_DEC_2025];

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  onClose,
  onNavigate,
  onOpenQuestion,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const lessons = [...ACADEMIC_UNITS, ...INTERVIEW_TOPICS]
      .filter(
        (l) =>
          !q ||
          l.title.toLowerCase().includes(q) ||
          l.summary.toLowerCase().includes(q) ||
          l.notes.formulas.some((f) => f.toLowerCase().includes(q))
      )
      .slice(0, 5);

    const questions = ALL_QS.filter(
      (item) =>
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.number.toLowerCase().includes(q) ||
        item.co.toLowerCase().includes(q)
    ).slice(0, 6);

    return { lessons, questions };
  }, [query]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-3"
          role="dialog"
          aria-modal="true"
          aria-label="Search OSLens"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0A0A0A]/40 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl"
          >
            <div className="flex items-center gap-2.5 border-b border-[#E5E7EB] px-4 py-3">
              <Search className="h-4 w-4 text-[#6B7280]" strokeWidth={1.5} />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search units, formulas, or UCS2402 questions…"
                className="flex-1 text-sm text-[#0A0A0A] placeholder:text-[#9CA3AF] focus:outline-none"
              />
              <button
                onClick={onClose}
                aria-label="Close search"
                className="rounded-full p-1 text-[#6B7280] hover:bg-[#F8F9FA]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
              {results.lessons.length > 0 && (
                <div className="space-y-1">
                  <div className="px-2 font-mono text-[10px] uppercase text-[#6B7280]">
                    Units &amp; Topics
                  </div>
                  {results.lessons.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => {
                        onNavigate({ page: 'level', id: l.id });
                        onClose();
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-[#F8F9FA]"
                    >
                      <span className="font-medium text-[#0A0A0A]">{l.label} · {l.title}</span>
                      <span className="font-mono text-[10px] text-[#6B7280]">{l.track}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.questions.length > 0 && (
                <div className="space-y-1">
                  <div className="px-2 font-mono text-[10px] uppercase text-[#6B7280]">
                    UCS2402 Official Questions
                  </div>
                  {results.questions.map((q) => (
                    <button
                      key={q.id}
                      onClick={() => {
                        onOpenQuestion(q);
                        onClose();
                      }}
                      className="flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left text-xs hover:bg-[#F8F9FA]"
                    >
                      <span className="font-mono text-[10px] text-[#6B7280]">
                        {q.paperLabel} · Part {q.part} {q.number} · {q.marks} · {q.co}
                      </span>
                      <span className="text-[#0A0A0A] line-clamp-1">{q.question}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.lessons.length === 0 && results.questions.length === 0 && (
                <p className="py-8 text-center text-xs text-[#6B7280]">
                  No results match “{query}”.
                </p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
