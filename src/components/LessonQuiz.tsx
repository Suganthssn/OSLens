import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { LessonDefinition } from '../data/academicUnits';

interface LessonQuizProps {
  lesson: LessonDefinition;
  savedScore?: number;
  onComplete: (score: number, total: number) => void;
}

export const LessonQuiz: React.FC<LessonQuizProps> = ({ lesson, savedScore, onComplete }) => {
  const [answers, setAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    setAnswers({});
  }, [lesson.id]);

  const total = lesson.quiz.length;
  const answered = Object.keys(answers).length;
  const score = lesson.quiz.reduce((s, q) => s + (answers[q.id] === q.correctIndex ? 1 : 0), 0);
  const finished = answered === total;

  const choose = (qId: string, oi: number) => {
    if (answers[qId] !== undefined) return;
    const next = { ...answers, [qId]: oi };
    setAnswers(next);
    if (Object.keys(next).length === total) {
      const finalScore = lesson.quiz.reduce((s, q) => s + (next[q.id] === q.correctIndex ? 1 : 0), 0);
      onComplete(finalScore, total);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h3 className="font-display text-base font-bold text-[#0A0A0A]">3-Question Check</h3>
          {savedScore !== undefined && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#065F46]">
              <CheckCircle2 className="h-3 w-3 text-[#10B981]" strokeWidth={1.75} />
              Best {savedScore}/{total}
            </span>
          )}
        </div>
        {answered > 0 && (
          <button onClick={() => setAnswers({})} className="btn-pill-soft py-1 px-3 text-[11px]">
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
            Retry
          </button>
        )}
      </div>

      <div className="space-y-4">
        {lesson.quiz.map((q, idx) => {
          const picked = answers[q.id];
          const done = picked !== undefined;
          const ok = picked === q.correctIndex;
          return (
            <div key={q.id} className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]/60 p-4 space-y-3">
              <p className="text-sm font-medium text-[#0A0A0A]">
                <span className="font-mono text-xs text-[#6B7280] mr-2">Q{idx + 1}.</span>
                {q.question}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, oi) => {
                  const chosen = picked === oi;
                  const right = oi === q.correctIndex;
                  let cls = 'border-[#E5E7EB] bg-white text-[#0A0A0A] hover:border-[#0A0A0A]';
                  if (done) {
                    if (right) cls = 'border-[#10B981] bg-[#10B981]/10 text-[#065F46] font-medium';
                    else if (chosen) cls = 'border-[#EF4444] bg-[#EF4444]/10 text-[#991B1B]';
                    else cls = 'border-[#E5E7EB] bg-white text-[#9CA3AF]';
                  }
                  return (
                    <button
                      key={opt}
                      onClick={() => choose(q.id, oi)}
                      disabled={done}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${cls}`}
                    >
                      <span>{opt}</span>
                      {done && right && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" strokeWidth={1.75} />}
                      {done && chosen && !right && <XCircle className="h-3.5 w-3.5 shrink-0 text-[#EF4444]" strokeWidth={1.75} />}
                    </button>
                  );
                })}
              </div>
              {done && (
                <p className={`text-xs ${ok ? 'text-[#065F46]' : 'text-[#991B1B]'}`}>
                  {ok ? 'Correct — ' : 'Incorrect — '}
                  {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {finished && (
        <div className="flex items-center justify-between rounded-xl bg-[#0A0A0A] px-4 py-3 text-xs text-white">
          <span>
            Score: <strong className="font-mono">{score}/{total}</strong> — saved locally.
          </span>
          <span className="font-mono text-[#10B981]">{score === total ? 'Mastered' : 'Complete'}</span>
        </div>
      )}
    </div>
  );
};
