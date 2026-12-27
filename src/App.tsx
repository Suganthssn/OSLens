import React, { useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink } from 'lucide-react';
import { ACADEMIC_UNITS } from './data/academicUnits';
import { INTERVIEW_TOPICS } from './data/interviewTopics';
import { PAPER_MAY_2024 } from './data/paperMay2024';
import { PAPER_NOV_DEC_2025 } from './data/paperNovDec2025';
import type { OfficialQuestion } from './data/paperTypes';
import {
  CONTRIBUTE_ISSUE_URL,
  EXP_TOPICS,
  EXPERIENCES,
  FREE_RESOURCES,
  type ExpTopic,
} from './data/experiences';
import { useHashRouter } from './lib/router';
import { useProgressStore } from './store/useProgressStore';
import { TopBar } from './components/layout/TopBar';
import { HomeDashboard } from './components/layout/HomeDashboard';
import { SearchModal } from './components/layout/SearchModal';
import { NotesToolsSection } from './components/layout/NotesToolsSection';
import { PracticeView } from './components/practice/PracticeView';
import { LevelWorkspace } from './components/workspace/LevelWorkspace';
import { CpuSchedulerLevel } from './components/workspace/CpuSchedulerLevel';
import { PageReplacementLevel } from './components/workspace/PageReplacementLevel';
import { BankerLevel } from './components/workspace/BankerLevel';
import { DiskSchedulerLevel } from './components/workspace/DiskSchedulerLevel';
import { NotesView } from './components/NotesView';
import { LessonQuiz } from './components/LessonQuiz';
import { QuestionSolutionModal } from './components/QuestionSolutionModal';
import { PapersView } from './components/papers/PapersView';
import { PlaybackControls } from './components/PlaybackControls';
import { usePlayback } from './hooks/usePlayback';
import { ProcessStateLab } from './components/visualizers/ProcessStateLab';
import { CpuSchedulerLab } from './components/visualizers/CpuSchedulerLab';
import { IpcLab } from './components/visualizers/IpcLab';
import { SyncLab } from './components/visualizers/SyncLab';
import { DeadlockLab } from './components/visualizers/DeadlockLab';
import { BankerLab } from './components/visualizers/BankerLab';
import { MemoryFitLab } from './components/visualizers/MemoryFitLab';
import { PageReplacementLab } from './components/visualizers/PageReplacementLab';
import { PagingLab } from './components/visualizers/PagingLab';
import { RtosLab } from './components/visualizers/RtosLab';
import { InterviewPrepView } from './components/interview/InterviewPrepView';

const ALL_QUESTIONS: OfficialQuestion[] = [...PAPER_MAY_2024, ...PAPER_NOV_DEC_2025];
const CO_BY_UNIT: Record<string, OfficialQuestion['co']> = {
  'unit-1': 'CO1',
  'unit-2': 'CO2',
  'unit-3': 'CO3',
  'unit-4': 'CO4',
  'unit-5': 'CO5',
};

const ALL_LESSONS = [...ACADEMIC_UNITS, ...INTERVIEW_TOPICS];

/** Shell demo wrapper so Phase 1 clearly demonstrates the split-screen workspace & playback controls */
const Phase1LevelView: React.FC<{
  lessonId: string;
  onBack: () => void;
  onOpenQuestion: (q: OfficialQuestion) => void;
}> = ({ lessonId, onBack, onOpenQuestion }) => {
  const lesson = ALL_LESSONS.find((l) => l.id === lessonId) ?? ACADEMIC_UNITS[0];
  const [pgIdx, setPgIdx] = useState(0);
  const [subTab, setSubTab] = useState<'workspace' | 'notes' | 'pyqs' | 'quiz'>('workspace');

  const levels = useProgressStore((s) => s.levels);
  const setLastLevel = useProgressStore((s) => s.setLastLevel);
  const markObjective = useProgressStore((s) => s.markObjective);
  const saveQuizScore = useProgressStore((s) => s.saveQuizScore);
  const preferredSpeed = useProgressStore((s) => s.preferredSpeed);
  const setPreferredSpeed = useProgressStore((s) => s.setPreferredSpeed);

  const shellPb = usePlayback({ totalSteps: 5, baseIntervalMs: 1200 });

  useEffect(() => {
    setLastLevel(lesson.id);
    setPgIdx(0);
  }, [lesson.id, setLastLevel]);

  const progress = levels[lesson.id];
  const co = CO_BY_UNIT[lesson.id];
  const unitPyqs = useMemo(
    () => (co ? ALL_QUESTIONS.filter((q) => q.co === co) : []),
    [co]
  );

  const objectives = [
    { id: 'open', label: `Open ${lesson.label} workspace`, done: true },
    { id: 'notes', label: 'Read the key formulas & memory trick', done: progress?.completedObjectives.includes('notes') ?? false },
    { id: 'playground', label: 'Run the interactive playground', done: progress?.completedObjectives.includes('playground') ?? false },
    { id: 'quiz', label: 'Complete the 3-question check', done: progress?.bestQuizScore !== undefined },
  ];

  const renderLab = () => {
    const key = lesson.playgrounds[pgIdx]?.key ?? lesson.playgrounds[0].key;
    switch (key) {
      case 'process':
        return <ProcessStateLab initialTab={lesson.track === 'interview' ? 'memory' : 'fsm'} />;
      case 'cpu':
        return <CpuSchedulerLab />;
      case 'ipc':
        return <IpcLab />;
      case 'sync':
        return <SyncLab initialTab={lesson.track === 'interview' ? 'primitives' : 'peterson'} />;
      case 'banker':
        return <BankerLab />;
      case 'rag':
        return <DeadlockLab initialTab="rag" />;
      case 'memory-fit':
        return <MemoryFitLab />;
      case 'page-rep':
        return <PageReplacementLab />;
      case 'tlb':
        return <PagingLab mode="standard" />;
      case 'disk':
        return <DiskSchedulerLevel />;
      case 'rtos':
        return <RtosLab />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] hover:text-[#0A0A0A] rounded-md px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          Back
        </button>

        <div className="flex flex-wrap gap-1.5">
          {([
            ['workspace', 'Workspace'],
            ['notes', 'Notes'],
            ...(unitPyqs.length > 0 ? ([['pyqs', `PYQs (${unitPyqs.length})`]] as Array<[typeof subTab, string]>) : []),
            ['quiz', 'Quiz'],
          ] as Array<[typeof subTab, string]>).map(([id, label]) => (
            <button
              key={id}
              onClick={() => {
                setSubTab(id);
                if (id === 'notes') markObjective(lesson.id, 'notes', objectives.length, 15);
                if (id === 'workspace') markObjective(lesson.id, 'playground', objectives.length, 20);
              }}
              className={`rounded-full border px-3.5 py-1 text-xs font-medium transition-colors ${
                subTab === id
                  ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                  : 'border-[#E5E7EB] bg-white text-[#52525B] hover:border-[#0A0A0A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'workspace' &&
        (lesson.id === 'unit-2' && pgIdx === 0 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {lesson.playgrounds.map((pg, idx) => (
                <button
                  key={pg.key}
                  onClick={() => setPgIdx(idx)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    pgIdx === idx
                      ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                      : 'border-[#E5E7EB] bg-[#F8F9FA] text-[#52525B]'
                  }`}
                >
                  {pg.label}
                </button>
              ))}
            </div>
            <CpuSchedulerLevel />
          </div>
        ) : (lesson.id === 'unit-3' && pgIdx === 0) ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {lesson.playgrounds.map((pg, idx) => (
                <button
                  key={pg.key}
                  onClick={() => setPgIdx(idx)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    pgIdx === idx
                      ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                      : 'border-[#E5E7EB] bg-[#F8F9FA] text-[#52525B]'
                  }`}
                >
                  {pg.label}
                </button>
              ))}
            </div>
            <BankerLevel />
          </div>
        ) : (lesson.id === 'unit-4' && (pgIdx === 0 || pgIdx === 3)) ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {lesson.playgrounds.map((pg, idx) => (
                <button
                  key={pg.key}
                  onClick={() => setPgIdx(idx)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    pgIdx === idx
                      ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                      : 'border-[#E5E7EB] bg-[#F8F9FA] text-[#52525B]'
                  }`}
                >
                  {pg.label}
                </button>
              ))}
            </div>
            {pgIdx === 0 ? <PageReplacementLevel /> : <DiskSchedulerLevel />}
          </div>
        ) : (
          <LevelWorkspace
          title={lesson.title}
          unitLabel={lesson.label}
          goal={lesson.summary}
          progressPercent={Math.max(progress?.percent ?? 0, 25)}
          objectives={objectives}
          hints={lesson.notes.formulas.slice(0, 3)}
          onOpenTheory={() => {
            setSubTab('notes');
            markObjective(lesson.id, 'notes', objectives.length, 15);
          }}
          playbackBar={
            <PlaybackControls
              stepIndex={shellPb.stepIndex}
              totalSteps={5}
              isPlaying={shellPb.isPlaying}
              speed={preferredSpeed}
              onTogglePlay={shellPb.togglePlay}
              onPrev={shellPb.prev}
              onNext={shellPb.next}
              onReset={shellPb.reset}
              onSpeedChange={(s) => {
                shellPb.setSpeed(s);
                setPreferredSpeed(s);
              }}
              onJumpTo={shellPb.jumpTo}
            />
          }
          playground={
            <div className="space-y-4">
              {lesson.playgrounds.length > 1 && (
                <div className="flex flex-wrap gap-1.5 border-b border-[#E5E7EB] pb-3">
                  {lesson.playgrounds.map((pg, idx) => (
                    <button
                      key={pg.key}
                      onClick={() => setPgIdx(idx)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        pgIdx === idx
                          ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                          : 'border-[#E5E7EB] bg-[#F8F9FA] text-[#52525B]'
                      }`}
                    >
                      {pg.label}
                    </button>
                  ))}
                </div>
              )}
              {renderLab()}
            </div>
          }
          visualizer={
            <div className="space-y-3 text-xs">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#6B7280]">
                Key Formulas
              </div>
              <div className="flex flex-wrap gap-1.5">
                {lesson.notes.formulas.map((f) => (
                  <span
                    key={f}
                    className="rounded-full border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 py-1 font-mono text-[11px] text-[#0A0A0A]"
                  >
                    {f}
                  </span>
                ))}
              </div>
              <p className="text-[#52525B] leading-relaxed">
                Dedicated Predict, Compare, and What-If visualizers plug into this pane starting in Phase 2 (CPU Scheduler).
              </p>
            </div>
          }
        />
        ))}

      {subTab === 'notes' && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
          <NotesView notes={lesson.notes} />
        </div>
      )}

      {subTab === 'pyqs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {unitPyqs.map((q) => (
            <button
              key={q.id}
              onClick={() => onOpenQuestion(q)}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-5 text-left hover:border-[#0A0A0A] transition-colors space-y-2.5"
            >
              <div className="flex items-center justify-between font-mono text-[10.5px]">
                <span className="rounded-full bg-[#0A0A0A] px-2.5 py-0.5 text-white">
                  {q.paperLabel} · {q.number}
                </span>
                <span className="text-[#52525B]">{q.marks} · {q.co}</span>
              </div>
              <p className="text-sm font-medium text-[#0A0A0A] line-clamp-3">{q.question}</p>
            </button>
          ))}
        </div>
      )}

      {subTab === 'quiz' && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
          <LessonQuiz
            lesson={lesson}
            savedScore={progress?.bestQuizScore}
            onComplete={(sc, total) => saveQuizScore(lesson.id, sc, total)}
          />
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  const { route, navigate } = useHashRouter();
  const levels = useProgressStore((s) => s.levels);

  const [modalQuestion, setModalQuestion] = useState<OfficialQuestion | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [expTopic, setExpTopic] = useState<ExpTopic>('All');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
          return;
        }
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredExps =
    expTopic === 'All' ? EXPERIENCES : EXPERIENCES.filter((e) => e.topic === expTopic);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-white text-[#0A0A0A]">
        <TopBar
          route={route}
          onNavigate={navigate}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-7 sm:py-9">
          {route.page === 'home' && <HomeDashboard onNavigate={navigate} />}

          {(route.page === 'academic' || route.page === 'interview') && (
            <section className="space-y-6">
              <div className="border-b border-[#E5E7EB] pb-4">
                <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-[#0A0A0A]">
                  {route.page === 'academic' ? 'Academic Track' : 'Interview Prep'}
                </h1>
                <p className="text-sm text-[#52525B] mt-0.5">
                  {route.page === 'academic'
                    ? 'Select a syllabus unit to open its split-screen workspace.'
                    : 'Fast-revision modules focused on interview trade-offs.'}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(route.page === 'academic' ? ACADEMIC_UNITS : INTERVIEW_TOPICS).map((lesson) => {
                  const pct = levels[lesson.id]?.percent ?? 0;
                  return (
                    <button
                      key={lesson.id}
                      onClick={() => navigate({ page: 'level', id: lesson.id })}
                      className="group flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5 text-left transition-colors hover:border-[#0A0A0A] hover:bg-[#F8F9FA]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0A]"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between font-mono text-[11px] text-[#6B7280]">
                          <span>{lesson.label}</span>
                          {pct > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/10 px-2 py-0.5 text-[10px] font-medium text-[#065F46]">
                              <CheckCircle2 className="h-3 w-3 text-[#10B981]" strokeWidth={1.75} />
                              {pct}%
                            </span>
                          )}
                        </div>
                        <h2 className="font-display text-lg font-bold text-[#0A0A0A]">{lesson.title}</h2>
                        <p className="text-sm text-[#52525B]">{lesson.summary}</p>
                      </div>
                      <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#0A0A0A]">
                        <span>Open workspace</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
                      </div>
                    </button>
                  );
                })}
              </div>
              {route.page === 'interview' && (
                <div className="pt-6 border-t border-[#E5E7EB] space-y-3">
                  <h2 className="font-display text-lg font-bold text-[#0A0A0A]">
                    Active Recall: Flashcards & Rapid-Fire
                  </h2>
                  <InterviewPrepView />
                </div>
              )}
            </section>
          )}

          {route.page === 'level' && (
            <Phase1LevelView
              lessonId={route.id}
              onBack={() =>
                navigate({
                  page: route.id.startsWith('int-') ? 'interview' : 'academic',
                })
              }
              onOpenQuestion={setModalQuestion}
            />
          )}

          {route.page === 'papers' && <PapersView initialQuestionId={route.questionId} />}

          {route.page === 'practice' && <PracticeView />}

          {route.page === 'notes' && (
            <section className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-[#0A0A0A]">
                    Notes, Formula Sheet &amp; Tools
                  </h1>
                  <p className="text-sm text-[#52525B] mt-0.5">
                    Personal notes, printable formulas, progress backup, and curated interview experiences.
                  </p>
                </div>
                <a
                  href={CONTRIBUTE_ISSUE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-pill-primary py-2 px-4 text-xs print:hidden"
                >
                  <span>Contribute</span>
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                </a>
              </div>

              <NotesToolsSection />

              <div className="space-y-4 pt-4 border-t border-[#E5E7EB] print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#0A0A0A]">
                    Interview Experiences
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {EXP_TOPICS.map((t) => (
                      <button
                        key={t}
                        onClick={() => setExpTopic(t)}
                        className={`rounded-full border px-3.5 py-1 text-xs font-medium ${
                          expTopic === t
                            ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                            : 'border-[#E5E7EB] bg-white text-[#52525B]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredExps.map((e) => (
                    <article key={e.id} className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-2">
                      <div className="font-mono text-[11px] text-[#6B7280]">{e.topic} · {e.company}</div>
                      <h3 className="font-display text-[15px] font-semibold text-[#0A0A0A]">{e.question}</h3>
                      <p className="text-sm text-[#52525B] leading-relaxed">{e.answer}</p>
                    </article>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-4 border-t border-[#E5E7EB] print:hidden">
                {FREE_RESOURCES.map((r) => (
                  <a
                    key={r.name}
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4 hover:border-[#0A0A0A] transition-colors space-y-1.5"
                  >
                    <div className="font-mono text-[10px] text-[#6B7280]">{r.tag}</div>
                    <div className="text-sm font-semibold text-[#0A0A0A]">{r.name}</div>
                    <p className="text-xs text-[#52525B]">{r.desc}</p>
                  </a>
                ))}
              </div>
            </section>
          )}
        </main>

        <SearchModal
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          onNavigate={navigate}
          onOpenQuestion={setModalQuestion}
        />
        <QuestionSolutionModal question={modalQuestion} onClose={() => setModalQuestion(null)} />
      </div>
    </MotionConfig>
  );
};

export default App;
