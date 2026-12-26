import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Lightbulb, Play, X } from 'lucide-react';

export interface TheoryContent {
  id: string;
  unitLabel: string;
  title: string;
  story: string;
  coreConcept: {
    beginner: string[];
    exam: string[];
  };
  stepsAndFormulas: {
    beginner: string[];
    exam: string[];
    formulas: string[];
  };
  memoryTrick: {
    title: string;
    text: string;
  };
  commonMistakes: string[];
  tryLabel?: string;
}

interface TheoryModalProps {
  open: boolean;
  content: TheoryContent;
  diagram?: React.ReactNode;
  onClose: () => void;
  onTryInPlayground?: () => void;
}

export const TheoryModal: React.FC<TheoryModalProps> = ({
  open,
  content,
  diagram,
  onClose,
  onTryInPlayground,
}) => {
  const [mode, setMode] = useState<'beginner' | 'exam'>('beginner');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="theory-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0A0A0A]/40 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-6 py-4">
              <div className="space-y-0.5 min-w-0">
                <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#6B7280]">
                  {content.unitLabel} · Story & Theory
                </div>
                <h2
                  id="theory-modal-title"
                  className="font-display text-lg font-bold tracking-[-0.025em] text-[#0A0A0A]"
                >
                  {content.title}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5"
                  role="group"
                  aria-label="Reading mode"
                >
                  <button
                    onClick={() => setMode('beginner')}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      mode === 'beginner'
                        ? 'bg-[#0A0A0A] text-white'
                        : 'text-[#52525B] hover:text-[#0A0A0A]'
                    }`}
                  >
                    Beginner
                  </button>
                  <button
                    onClick={() => setMode('exam')}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      mode === 'exam'
                        ? 'bg-[#0A0A0A] text-white'
                        : 'text-[#52525B] hover:text-[#0A0A0A]'
                    }`}
                  >
                    Exam Mode
                  </button>
                </div>

                <button
                  onClick={onClose}
                  aria-label="Close theory popup"
                  className="rounded-full border border-[#E5E7EB] p-1.5 text-[#52525B] hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Body in exact requested order: Story -> Core Concept -> Steps & Formulas -> Memory Trick -> Diagram -> Common Mistakes */}
            <div className="overflow-y-auto px-6 py-5 space-y-5">
              {/* 1. Story */}
              <section className="space-y-1.5">
                <div className="section-eyebrow">1. Story</div>
                <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-3 text-sm leading-relaxed text-[#0A0A0A]">
                  {content.story}
                </p>
              </section>

              {/* 2. Core Concept */}
              <section className="space-y-2">
                <div className="section-eyebrow">
                  2. Core Concept ({mode === 'beginner' ? 'Plain English' : 'Exam Precision'})
                </div>
                <ul className="space-y-1.5 text-sm leading-relaxed text-[#52525B] list-disc pl-5">
                  {content.coreConcept[mode].map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </section>

              {/* 3. Steps & Formulas */}
              <section className="space-y-2.5">
                <div className="section-eyebrow">3. Steps & Formulas</div>
                <ol className="space-y-1.5 text-sm leading-relaxed text-[#52525B] list-decimal pl-5">
                  {content.stepsAndFormulas[mode].map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
                <div className="flex flex-wrap gap-2 pt-1">
                  {content.stepsAndFormulas.formulas.map((f) => (
                    <span key={f} className="code-pill">
                      {f}
                    </span>
                  ))}
                </div>
              </section>

              {/* 4. Memory Trick */}
              <section className="rounded-xl border border-[#0A0A0A] bg-[#F8F9FA] p-4 flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0A0A0A] text-white mt-0.5">
                  <Lightbulb className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-[#0A0A0A]">
                    4. {content.memoryTrick.title}
                  </div>
                  <p className="text-xs leading-relaxed text-[#52525B]">
                    {content.memoryTrick.text}
                  </p>
                </div>
              </section>

              {/* Optional diagram */}
              {diagram && (
                <section className="space-y-2">
                  <div className="section-eyebrow">Quick Diagram</div>
                  {diagram}
                </section>
              )}

              {/* Common Exam Mistakes */}
              <section className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/[0.04] p-4 space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#991B1B]">
                  <AlertTriangle className="h-3.5 w-3.5 text-[#EF4444]" strokeWidth={1.75} />
                  Common Exam Mistakes
                </div>
                <ul className="space-y-1 text-xs leading-relaxed text-[#7F1D1D] list-disc pl-5">
                  {content.commonMistakes.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </section>
            </div>

            {/* Footer CTA */}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E7EB] bg-[#F8F9FA] px-6 py-3.5">
              <button onClick={onClose} className="btn-pill-soft py-2 px-4 text-xs">
                Close (Esc)
              </button>
              {onTryInPlayground && (
                <button
                  onClick={() => {
                    onTryInPlayground();
                    onClose();
                  }}
                  className="btn-pill-primary py-2 px-4 text-xs"
                >
                  <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{content.tryLabel ?? 'Try it in the playground'}</span>
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
