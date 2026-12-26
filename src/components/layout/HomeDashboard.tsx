import React from 'react';
import { ArrowRight, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { HOME_UNIT_CARDS } from '../../data/phases';
import { ACADEMIC_UNITS } from '../../data/academicUnits';
import { useProgressStore } from '../../store/useProgressStore';
import { ProgressRing } from './ProgressRing';
import type { Route } from '../../lib/router';

interface HomeDashboardProps {
  onNavigate: (next: Route) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({ onNavigate }) => {
  const levels = useProgressStore((s) => s.levels);
  const lastLevelId = useProgressStore((s) => s.lastLevelId);
  const xp = useProgressStore((s) => s.xp);
  const revisedCount = useProgressStore((s) => s.revisedQuestions.length);

  const lastUnit = lastLevelId
    ? ACADEMIC_UNITS.find((u) => u.id === lastLevelId)
    : ACADEMIC_UNITS[0];

  const dailyKey = new Date().toISOString().slice(0, 10);
  const dailyDone = levels['daily']?.completedObjectives.includes(dailyKey) ?? false;

  const unitPercent = (levelId: string) => {
    if (levelId === 'unit-2') {
      return Math.max(levels['unit-2']?.percent ?? 0, levels['unit-2-cpu']?.percent ?? 0);
    }
    if (levelId === 'unit-3') {
      return Math.max(levels['unit-3']?.percent ?? 0, levels['unit-3-banker']?.percent ?? 0);
    }
    if (levelId === 'unit-4') {
      return Math.max(
        levels['unit-4']?.percent ?? 0,
        levels['unit-4-page-rep']?.percent ?? 0,
        levels['unit-4-disk']?.percent ?? 0
      );
    }
    return levels[levelId]?.percent ?? 0;
  };

  const completedUnits = HOME_UNIT_CARDS.filter(
    (c) => unitPercent(c.levelId) >= 100
  ).length;

  const weakUnits = ACADEMIC_UNITS.filter((u) => {
    const sc = levels[u.id]?.bestQuizScore;
    return sc !== undefined && sc < u.quiz.length;
  });

  return (
    <div className="space-y-8">
      {/* Compact editorial header + stats */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#0A0A0A]">
            Operating Systems Workbench
          </h1>
          <p className="text-sm text-[#52525B]">
            Interactive labs, step-by-step derivations, and verified UCS2402 exam papers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F8F9FA] px-3 py-1 text-[#0A0A0A]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.75} />
            {completedUnits}/{HOME_UNIT_CARDS.length} units
          </span>
          <span className="rounded-full border border-[#E5E7EB] bg-[#F8F9FA] px-3 py-1 text-[#0A0A0A]">
            {xp} XP
          </span>
          {revisedCount > 0 && (
            <span className="rounded-full border border-[#E5E7EB] bg-[#F8F9FA] px-3 py-1 text-[#0A0A0A]">
              {revisedCount} revised
            </span>
          )}
        </div>
      </div>

      {/* Continue where you left off + Daily Challenge */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {lastUnit && (
          <div className="lg:col-span-2 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0A0A0A] bg-[#F8F9FA] p-5">
            <div className="space-y-1 min-w-0">
              <div className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#52525B]">
                {lastLevelId ? 'Continue where you left off' : 'Recommended starting point'}
              </div>
              <h2 className="font-display text-lg font-bold text-[#0A0A0A]">
                {lastUnit.label} — {lastUnit.title}
              </h2>
              <p className="text-xs text-[#52525B]">{lastUnit.summary}</p>
            </div>
            <button
              onClick={() => onNavigate({ page: 'level', id: lastUnit.id })}
              className="btn-pill-primary text-xs px-5 py-2.5 shrink-0"
            >
              <span>{lastLevelId ? 'Resume unit' : 'Open unit'}</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        )}

        <button
          onClick={() => onNavigate({ page: 'practice' })}
          className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 text-left transition-colors hover:border-[#0A0A0A] hover:bg-[#F8F9FA]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0A]"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0A0A0A]">
                <Sparkles className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.75} />
                Daily Challenge
              </span>
              <span className={dailyDone ? 'text-[#065F46]' : 'text-[#6B7280]'}>
                {dailyDone ? 'Done' : '+30 XP'}
              </span>
            </div>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Today’s date-seeded OS numerical, plus unlimited practice &amp; badges.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0A0A0A]">
            {dailyDone ? 'Practice more' : 'Solve challenge'}
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </span>
        </button>
      </div>

      {/* Weak Topics (only rendered when quiz data identifies weak spots) */}
      {weakUnits.length > 0 && (
        <div className="rounded-2xl border border-[#EF4444]/35 bg-[#EF4444]/[0.04] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-[#7F1D1D]">
            <AlertCircle className="h-4 w-4 text-[#EF4444] shrink-0" strokeWidth={1.75} />
            <span>
              <strong className="font-semibold">Needs revision:</strong>{' '}
              {weakUnits.map((u) => u.label).join(', ')}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {weakUnits.map((u) => (
              <button
                key={u.id}
                onClick={() => onNavigate({ page: 'level', id: u.id })}
                className="rounded-full border border-[#EF4444]/40 bg-white px-3 py-1 text-xs font-medium text-[#991B1B] hover:border-[#EF4444]"
              >
                Review {u.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Academic Unit Cards with Progress Rings */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#0A0A0A]">Academic Units</h2>
          <button
            onClick={() => onNavigate({ page: 'papers' })}
            className="text-xs font-medium text-[#52525B] hover:text-[#0A0A0A] underline underline-offset-4"
          >
            Browse UCS2402 papers →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {HOME_UNIT_CARDS.map((card) => {
            const pct = unitPercent(card.levelId);
            return (
              <button
                key={card.id}
                onClick={() => onNavigate({ page: 'level', id: card.levelId })}
                className="group flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5 text-left transition-colors hover:border-[#0A0A0A] hover:bg-[#F8F9FA]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0A]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-[#6B7280]">
                      {card.unitLabel} · {card.levelCount} {card.levelCount === 1 ? 'lab' : 'labs'}
                    </span>
                    <ProgressRing percent={pct} label={`${card.unitLabel} ${pct}% complete`} />
                  </div>
                  <h3 className="font-display text-base font-bold tracking-[-0.02em] text-[#0A0A0A]">
                    {card.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#52525B]">{card.description}</p>
                </div>

                <div className="mt-5 flex items-center gap-1 text-xs font-medium text-[#0A0A0A]">
                  <span>{pct >= 100 ? 'Review' : pct > 0 ? 'Continue' : 'Start'}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    strokeWidth={1.5}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
