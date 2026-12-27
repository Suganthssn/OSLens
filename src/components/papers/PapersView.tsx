import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, Bookmark, CheckCircle2, Play, Timer } from 'lucide-react';
import { PAPER_MAY_2024 } from '../../data/paperMay2024';
import { PAPER_NOV_DEC_2025 } from '../../data/paperNovDec2025';
import type { OfficialQuestion, PaperId, PaperPart } from '../../data/paperTypes';
import { useProgressStore } from '../../store/useProgressStore';
import { QuestionSolutionModal } from '../QuestionSolutionModal';

const ALL_PAPERS: OfficialQuestion[] = [...PAPER_MAY_2024, ...PAPER_NOV_DEC_2025];

interface PapersViewProps {
  initialQuestionId?: string;
}

export const PapersView: React.FC<PapersViewProps> = ({ initialQuestionId }) => {
  const [paperFilter, setPaperFilter] = useState<'both' | PaperId>('may-2024');
  const [partFilter, setPartFilter] = useState<'All' | PaperPart>('All');
  const [coFilter, setCoFilter] = useState<'All' | OfficialQuestion['co']>('All');
  const [marksFilter, setMarksFilter] = useState<'All' | OfficialQuestion['marks']>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'revised' | 'bookmarked' | 'unrevised'>('All');
  const [showStats, setShowStats] = useState(false);

  // Timed Mock Exam state
  const [mockActive, setMockActive] = useState(false);
  const [mockSeconds, setMockSeconds] = useState(180 * 60);
  const [mockMarks, setMockMarks] = useState<Record<string, number>>({});

  const [modalIdx, setModalIdx] = useState<number | null>(null);

  const revised = useProgressStore((s) => s.revisedQuestions);
  const bookmarked = useProgressStore((s) => s.bookmarkedQuestions);

  useEffect(() => {
    if (!mockActive || mockSeconds <= 0) return;
    const id = window.setInterval(() => setMockSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [mockActive, mockSeconds]);

  const filtered = useMemo(
    () =>
      ALL_PAPERS.filter((q) => {
        if (paperFilter !== 'both' && q.paperId !== paperFilter) return false;
        if (partFilter !== 'All' && q.part !== partFilter) return false;
        if (coFilter !== 'All' && q.co !== coFilter) return false;
        if (marksFilter !== 'All' && q.marks !== marksFilter) return false;
        if (statusFilter === 'revised' && !revised.includes(q.id)) return false;
        if (statusFilter === 'bookmarked' && !bookmarked.includes(q.id)) return false;
        if (statusFilter === 'unrevised' && revised.includes(q.id)) return false;
        return true;
      }),
    [paperFilter, partFilter, coFilter, marksFilter, statusFilter, revised, bookmarked]
  );

  // Topic frequency across BOTH official papers (labelled as past data)
  const topicCounts = useMemo(() => {
    const map = new Map<string, number>();
    ALL_PAPERS.forEach((q) => {
      map.set(q.topic, (map.get(q.topic) ?? 0) + 1);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, []);
  const maxTopicCount = Math.max(...topicCounts.map((t) => t[1]), 1);

  const fmtTime = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const mockTotal = Object.values(mockMarks).reduce((sum, v) => sum + v, 0);
  useEffect(() => {
    if (!initialQuestionId) return;
    const match = ALL_PAPERS.find((q) => q.id === initialQuestionId);
    if (!match) return;
    setPaperFilter('both');
    setPartFilter('All');
    setCoFilter('All');
    setMarksFilter('All');
    setStatusFilter('All');
    setModalIdx(ALL_PAPERS.findIndex((q) => q.id === initialQuestionId));
  }, [initialQuestionId]);

  const activeModalQ = modalIdx !== null ? filtered[modalIdx] ?? null : null;

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-[#0A0A0A]">
            UCS2402 Official Question Papers
          </h1>
          <p className="text-sm text-[#52525B] mt-0.5">
            Verified against SSN College PDFs — April/May 2024 &amp; Nov/Dec 2025 (40 questions).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowStats((v) => !v)}
            className={`btn-pill-soft py-1.5 px-3.5 text-xs ${showStats ? 'border-[#0A0A0A] bg-[#F8F9FA]' : ''}`}
          >
            <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Topic Frequency</span>
          </button>
          <button
            onClick={() => {
              if (!mockActive) setMockSeconds(180 * 60);
              setMockActive((v) => !v);
            }}
            className={mockActive ? 'btn-pill-secondary py-1.5 px-3.5 text-xs' : 'btn-pill-primary py-1.5 px-3.5 text-xs'}
          >
            <Timer className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{mockActive ? 'Exit Mock Exam' : 'Mock Exam Timer'}</span>
          </button>
        </div>
      </div>

      {/* Mock Exam Timer Bar */}
      {mockActive && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0A0A0A] bg-[#0A0A0A] px-5 py-3 text-white font-mono text-xs">
          <div className="flex items-center gap-3">
            <Timer className="h-4 w-4 text-[#10B981]" strokeWidth={1.75} />
            <span className="text-base font-bold">{fmtTime(mockSeconds)}</span>
            <div className="hidden sm:flex gap-1.5">
              {[30, 60, 180].map((min) => (
                <button
                  key={min}
                  onClick={() => setMockSeconds(min * 60)}
                  className="rounded-full border border-white/25 px-2.5 py-0.5 text-[10px] hover:bg-white/10"
                >
                  {min}m
                </button>
              ))}
            </div>
          </div>
          <span>
            Self-score: <strong className="text-[#10B981]">{mockTotal}</strong> / 100M
          </span>
        </div>
      )}

      {/* Past-Data Topic Frequency Chart */}
      {showStats && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8F9FA] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[#0A0A0A]">
              Topic Frequency Across Both Papers
            </h2>
            <span className="font-mono text-[10.5px] text-[#6B7280]">
              Past data (2 papers) — not a prediction
            </span>
          </div>
          <div className="space-y-2">
            {topicCounts.map(([topic, count]) => (
              <div key={topic} className="flex items-center gap-3 text-xs">
                <span className="w-40 shrink-0 font-medium text-[#0A0A0A] truncate">{topic}</span>
                <div className="flex-1 h-2.5 rounded-full bg-white border border-[#E5E7EB] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0A0A0A]"
                    style={{ width: `${(count / maxTopicCount) * 100}%` }}
                  />
                </div>
                <span className="w-6 text-right font-mono text-[#52525B]">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Paper Switcher + Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
            {([
              ['may-2024', 'April / May 2024'],
              ['nov-dec-2025', 'Nov / Dec 2025'],
              ['both', 'Both Papers'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setPaperFilter(id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                  paperFilter === id ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B] hover:text-[#0A0A0A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <span className="font-mono text-xs text-[#6B7280]">
            Showing {filtered.length} question{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={partFilter} onChange={(e) => setPartFilter(e.target.value as typeof partFilter)} aria-label="Filter by part" className="input-light rounded-full px-3 py-1">
            <option value="All">All Parts</option>
            <option value="A">Part A (2M)</option>
            <option value="B">Part B (6M)</option>
            <option value="C">Part C (12M)</option>
          </select>
          <select value={coFilter} onChange={(e) => setCoFilter(e.target.value as typeof coFilter)} aria-label="Filter by CO" className="input-light rounded-full px-3 py-1">
            <option value="All">All COs</option>
            <option value="CO1">CO1</option>
            <option value="CO2">CO2</option>
            <option value="CO3">CO3</option>
            <option value="CO4">CO4</option>
            <option value="CO5">CO5</option>
          </select>
          <select value={marksFilter} onChange={(e) => setMarksFilter(e.target.value as typeof marksFilter)} aria-label="Filter by marks" className="input-light rounded-full px-3 py-1">
            <option value="All">All Marks</option>
            <option value="2M">2 Marks</option>
            <option value="6M">6 Marks</option>
            <option value="12M">12 Marks</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} aria-label="Filter by status" className="input-light rounded-full px-3 py-1">
            <option value="All">All Status</option>
            <option value="revised">Revised</option>
            <option value="bookmarked">Bookmarked</option>
            <option value="unrevised">Unrevised</option>
          </select>
        </div>
      </div>

      {/* Question Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((q, idx) => {
          const isRev = revised.includes(q.id);
          const isBm = bookmarked.includes(q.id);
          const maxM = parseInt(q.marks, 10);
          return (
            <div
              key={q.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5 transition-colors hover:border-[#0A0A0A]"
            >
              <button onClick={() => setModalIdx(idx)} className="text-left space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#0A0A0A] px-2.5 py-0.5 text-white font-semibold">
                      Part {q.part} · {q.number}
                    </span>
                    <span className="rounded-full border border-[#E5E7EB] bg-[#F8F9FA] px-2 py-0.5 text-[#0A0A0A]">
                      {q.marks}
                    </span>
                    <span className="text-[#52525B]">{q.co} · {q.kl}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {isRev && <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2} />}
                    {isBm && <Bookmark className="h-3.5 w-3.5 text-[#0A0A0A]" strokeWidth={2} />}
                    {q.animation && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/10 px-2 py-0.5 text-[10px] font-semibold text-[#065F46]">
                        <Play className="h-2.5 w-2.5" strokeWidth={2} />
                        Animated
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-sm font-medium leading-relaxed text-[#0A0A0A] line-clamp-3">
                  {q.question}
                </p>
              </button>

              <div className="mt-4 pt-3 border-t border-[#F1F2F4] flex items-center justify-between gap-2 font-mono text-[10.5px] text-[#6B7280]">
                <span>{q.paperLabel} · {q.orGroup ?? q.topic}</span>
                {mockActive && (
                  <label className="inline-flex items-center gap-1 text-[#0A0A0A]">
                    <span>Mark:</span>
                    <input
                      type="number"
                      min={0}
                      max={maxM}
                      value={mockMarks[q.id] ?? 0}
                      onChange={(e) => {
                        const v = Math.max(0, Math.min(maxM, Number(e.target.value) || 0));
                        setMockMarks((prev) => ({ ...prev, [q.id]: v }));
                      }}
                      className="input-light w-11 py-0.5 text-center"
                    />
                    <span>/{maxM}</span>
                  </label>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <QuestionSolutionModal
        question={activeModalQ}
        onClose={() => setModalIdx(null)}
        hasPrev={modalIdx !== null && modalIdx > 0}
        hasNext={modalIdx !== null && modalIdx < filtered.length - 1}
        onPrev={() => setModalIdx((i) => (i !== null && i > 0 ? i - 1 : i))}
        onNext={() => setModalIdx((i) => (i !== null && i < filtered.length - 1 ? i + 1 : i))}
      />
    </section>
  );
};
