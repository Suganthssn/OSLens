import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Link2,
  Play,
  X,
} from 'lucide-react';
import type { OfficialQuestion } from '../data/paperTypes';
import { useProgressStore } from '../store/useProgressStore';
import { SegmentationLab } from './visualizers/SegmentationLab';
import { PagingLab } from './visualizers/PagingLab';
import { PageReplacementLab } from './visualizers/PageReplacementLab';
import { CpuSchedulerLab } from './visualizers/CpuSchedulerLab';
import { BankerLab } from './visualizers/BankerLab';
import { MemoryFitLab } from './visualizers/MemoryFitLab';
import { DiskLab } from './visualizers/DiskLab';
import { FileAllocationLab } from './visualizers/FileAllocationLab';
import { SyncLab } from './visualizers/SyncLab';

interface QuestionSolutionModalProps {
  question: OfficialQuestion | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

const AndroidDiagram: React.FC = () => (
  <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4 space-y-2 max-w-md mx-auto">
    {[
      { label: 'Applications', sub: 'Home · Contacts · Browser · User Apps', dark: false },
      { label: 'Application Framework', sub: 'Activity Mgr · Content Providers · Views', dark: false },
      { label: 'Libraries & ART Runtime', sub: 'SQLite · OpenGL · libc · Core Java APIs', dark: false },
      { label: 'HAL & Linux Kernel', sub: 'Drivers · Memory · Process · Power · Security', dark: true },
    ].map((layer) => (
      <div
        key={layer.label}
        className={`rounded-lg border px-4 py-2.5 text-center ${
          layer.dark ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white' : 'border-[#E5E7EB] bg-white text-[#0A0A0A]'
        }`}
      >
        <div className="text-xs font-bold">{layer.label}</div>
        <div className={`text-[10.5px] font-mono ${layer.dark ? 'text-white/70' : 'text-[#6B7280]'}`}>
          {layer.sub}
        </div>
      </div>
    ))}
  </div>
);

const OsStructuresDiagram: React.FC = () => (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center text-[11px] font-mono">
    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3 space-y-1.5">
      <div className="font-sans text-xs font-bold text-[#0A0A0A]">Monolithic</div>
      <div className="rounded border border-[#E5E7EB] bg-white py-1.5">User Programs</div>
      <div className="rounded bg-[#0A0A0A] text-white py-4">FS · Sched · Drivers · IPC</div>
      <div className="rounded border border-[#E5E7EB] bg-white py-1">Hardware</div>
    </div>
    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3 space-y-1.5">
      <div className="font-sans text-xs font-bold text-[#0A0A0A]">Layered</div>
      <div className="rounded border border-[#E5E7EB] bg-white py-1">Layer N (UI)</div>
      <div className="rounded border border-[#CBD5E1] bg-white py-1.5">Layer 2 (FS / I/O)</div>
      <div className="rounded border border-[#334155] bg-[#F1F2F4] py-1.5">Layer 1 (Mem / CPU)</div>
      <div className="rounded bg-[#0A0A0A] text-white py-1">Layer 0 (Hardware)</div>
    </div>
    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3 space-y-1.5">
      <div className="font-sans text-xs font-bold text-[#0A0A0A]">Microkernel</div>
      <div className="grid grid-cols-2 gap-1">
        <div className="rounded border border-[#E5E7EB] bg-white py-2 text-[9.5px]">FS Server</div>
        <div className="rounded border border-[#E5E7EB] bg-white py-2 text-[9.5px]">Drivers</div>
      </div>
      <div className="rounded bg-[#0A0A0A] text-white py-2">IPC · Mem · Sched</div>
      <div className="rounded border border-[#E5E7EB] bg-white py-1">Hardware</div>
    </div>
  </div>
);

function defaultOutline(marks: OfficialQuestion['marks']): string[] {
  if (marks === '2M') {
    return ['1 crisp definition or rule (1M)', '1 formula / example / comparison row (1M)'];
  }
  if (marks === '6M') {
    return ['Brief definition / setup (1M)', 'Core steps, diagram or comparison table (4M)', 'Final boxed answer / takeaway (1M)'];
  }
  return ['Problem setup, formulas & assumptions (2M)', 'Complete worked tables / Gantt / matrix steps (7M)', 'Comparison, insight & boxed final answer (3M)'];
}

export const QuestionSolutionModal: React.FC<QuestionSolutionModalProps> = ({
  question,
  onClose,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
}) => {
  const [modalTab, setModalTab] = useState<'solution' | 'animation'>('solution');
  const [tryFirst, setTryFirst] = useState(false);
  const [copied, setCopied] = useState(false);

  const revisedQuestions = useProgressStore((s) => s.revisedQuestions);
  const bookmarkedQuestions = useProgressStore((s) => s.bookmarkedQuestions);
  const toggleRevised = useProgressStore((s) => s.toggleRevised);
  const toggleBookmark = useProgressStore((s) => s.toggleBookmark);

  useEffect(() => {
    setModalTab('solution');
    setCopied(false);
  }, [question?.id]);

  useEffect(() => {
    if (!question) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [question, onClose]);

  const copyShareLink = () => {
    if (!question) return;
    const url = `${window.location.origin}${window.location.pathname}#/papers?q=${encodeURIComponent(question.id)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const renderAnimation = (q: OfficialQuestion) => {
    const cfg = q.animation;
    if (!cfg) return null;
    switch (cfg.kind) {
      case 'segmentation':
        return <SegmentationLab key={q.id} initialSegments={cfg.segments} initialQueries={cfg.queries} note={cfg.note} />;
      case 'paging':
        return (
          <PagingLab
            key={q.id}
            mode={cfg.mode}
            pageCount={cfg.pageCount}
            frameCount={cfg.frameCount}
            pageSizeBytes={cfg.pageSizeBytes}
            pageTable={cfg.pageTable}
            logicalAddresses={cfg.logicalAddresses}
            vmSizeGb={cfg.vmSizeGb}
            pmSizeGb={cfg.pmSizeGb}
            pageSizeKb={cfg.pageSizeKb}
            processSizesKb={cfg.processSizesKb}
          />
        );
      case 'page-replacement':
        return (
          <PageReplacementLab
            key={q.id}
            initialData={{ algorithm: cfg.algorithm, frames: cfg.frames, referenceString: cfg.referenceString }}
          />
        );
      case 'cpu':
        return (
          <CpuSchedulerLab
            key={q.id}
            initialData={{ algorithm: cfg.algorithm, quantum: cfg.quantum, processes: cfg.processes }}
          />
        );
      case 'banker':
        return (
          <div className="space-y-3">
            {cfg.requestNote && (
              <p className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] px-3 py-2 text-xs text-[#52525B]">
                {cfg.requestNote}
              </p>
            )}
            <BankerLab
              key={q.id}
              initialData={{ available: cfg.available, allocation: cfg.allocation, max: cfg.max }}
            />
          </div>
        );
      case 'memory-fit':
        return (
          <MemoryFitLab
            key={q.id}
            initialAlgorithm={cfg.algorithm}
            initialBlocks={cfg.blocks}
            initialRequests={cfg.requests}
          />
        );
      case 'disk':
        return (
          <DiskLab
            key={q.id}
            initialAlgorithm={cfg.algorithm}
            initialHead={cfg.head}
            initialDiskSize={cfg.diskSize}
            initialDirection={cfg.direction}
            initialRequests={cfg.requests}
          />
        );
      case 'file-alloc':
        return (
          <FileAllocationLab
            key={q.id}
            mode={cfg.mode}
            totalBlocks={cfg.totalBlocks}
            blockSizeKb={cfg.blockSizeKb}
            freeBlocks={cfg.freeBlocks}
            files={cfg.files}
          />
        );
      case 'producer-consumer':
        return <SyncLab key={q.id} initialTab="buffer" />;
    }
  };

  const isRevised = question ? revisedQuestions.includes(question.id) : false;
  const isBookmarked = question ? bookmarkedQuestions.includes(question.id) : false;

  return (
    <AnimatePresence>
      {question && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true">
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
            className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] px-5 sm:px-6 py-4">
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10.5px]">
                <span className="rounded-full bg-[#0A0A0A] px-2.5 py-0.5 text-white font-semibold">
                  {question.paperLabel}
                </span>
                <span className="rounded-full border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 py-0.5 text-[#0A0A0A]">
                  Part {question.part} · {question.number}
                </span>
                <span className="rounded-full border border-[#E5E7EB] bg-white px-2 py-0.5 text-[#52525B]">
                  {question.marks}
                </span>
                <span className="rounded-full border border-[#E5E7EB] bg-white px-2 py-0.5 text-[#52525B]">
                  {question.co} · {question.kl}
                </span>
                {question.orGroup && (
                  <span className="rounded-full bg-[#F8F9FA] px-2 py-0.5 text-[#6B7280]">
                    {question.orGroup}
                  </span>
                )}
              </div>

              <button
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-full border border-[#E5E7EB] p-1.5 text-[#52525B] hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
              {question.verifyNote && (
                <div className="rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/[0.05] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#991B1B]">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#EF4444]" strokeWidth={1.75} />
                  <span>{question.verifyNote}</span>
                </div>
              )}

              <p className="font-display text-base sm:text-lg font-semibold leading-snug text-[#0A0A0A]">
                {question.question}
              </p>

              {/* Controls bar: Solution/Animation tabs + Try First + Bookmark/Revised */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  {question.animation && (
                    <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
                      <button
                        onClick={() => setModalTab('solution')}
                        className={`rounded-full px-3.5 py-1 text-xs font-medium ${modalTab === 'solution' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}
                      >
                        Step-by-Step Solution
                      </button>
                      <button
                        onClick={() => setModalTab('animation')}
                        className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-medium ${modalTab === 'animation' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'}`}
                      >
                        <Play className="h-3 w-3" strokeWidth={1.75} />
                        Interactive Animation
                      </button>
                    </div>
                  )}
                  <button
                    onClick={() => setTryFirst((v) => !v)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${tryFirst ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white' : 'border-[#E5E7EB] text-[#52525B]'}`}
                  >
                    {tryFirst ? 'Try First ON' : 'Try First'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => toggleRevised(question.id)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium ${isRevised ? 'border-[#10B981] bg-[#10B981]/10 text-[#065F46]' : 'border-[#E5E7EB] text-[#52525B]'}`}
                  >
                    <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                    {isRevised ? 'Revised' : 'Mark revised'}
                  </button>
                  <button
                    onClick={() => toggleBookmark(question.id)}
                    aria-label="Toggle bookmark"
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium ${isBookmarked ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white' : 'border-[#E5E7EB] text-[#52525B]'}`}
                  >
                    <Bookmark className="h-3 w-3" strokeWidth={1.75} />
                    {isBookmarked ? 'Saved' : 'Bookmark'}
                  </button>
                  <button
                    onClick={copyShareLink}
                    className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] px-2.5 py-1 text-[11px] font-medium text-[#52525B] hover:border-[#0A0A0A]"
                  >
                    {copied ? <Check className="h-3 w-3 text-[#10B981]" strokeWidth={2} /> : <Link2 className="h-3 w-3" strokeWidth={1.5} />}
                    {copied ? 'Copied' : 'Link'}
                  </button>
                </div>
              </div>

              {tryFirst && modalTab === 'solution' ? (
                <div className="rounded-xl border border-dashed border-[#0A0A0A]/40 bg-[#F8F9FA] p-6 text-center space-y-3">
                  <p className="text-sm text-[#52525B]">
                    Try solving this on paper first, then reveal the worked solution when ready.
                  </p>
                  <button onClick={() => setTryFirst(false)} className="btn-pill-primary py-1.5 px-4 text-xs">
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.5} /> Reveal Solution
                  </button>
                </div>
              ) : modalTab === 'solution' || !question.animation ? (
                <div className="space-y-4">
                  {/* How to write it in the exam outline */}
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3.5 space-y-1.5">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                      How to write it in the exam ({question.marks})
                    </div>
                    <ul className="list-disc pl-5 text-xs text-[#52525B] space-y-0.5">
                      {(question.examOutline ?? defaultOutline(question.marks)).map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>

                  {question.diagram === 'android' && <AndroidDiagram />}
                  {question.diagram === 'os-structures' && <OsStructuresDiagram />}

                  <ol className="space-y-2 text-sm leading-relaxed text-[#52525B] list-decimal pl-5">
                    {question.answerSteps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>

                  {question.comparisonTable && (
                    <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
                      <table className="w-full text-xs">
                        <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] font-mono text-[10px] uppercase text-[#6B7280]">
                          <tr>
                            {question.comparisonTable.headers.map((h) => (
                              <th key={h} className="px-4 py-2 text-left">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E7EB] bg-white">
                          {question.comparisonTable.rows.map((row) => (
                            <tr key={row[0]}>
                              {row.map((cell, ci) => (
                                <td key={ci} className={`px-4 py-2.5 ${ci === 0 ? 'font-medium text-[#0A0A0A]' : 'text-[#52525B]'}`}>
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {question.finalAnswer && (
                    <div className="rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-3 font-mono text-xs font-semibold text-[#065F46]">
                      Final Answer: {question.finalAnswer}
                    </div>
                  )}
                </div>
              ) : (
                renderAnimation(question)
              )}
            </div>

            {/* Footer Prev / Next Question Navigation */}
            {(onPrev || onNext) && (
              <div className="flex items-center justify-between border-t border-[#E5E7EB] bg-[#F8F9FA] px-5 sm:px-6 py-3">
                <button
                  onClick={onPrev}
                  disabled={!hasPrev}
                  className="btn-pill-soft py-1.5 px-3.5 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} /> Previous Q
                </button>
                <button
                  onClick={onNext}
                  disabled={!hasNext}
                  className="btn-pill-soft py-1.5 px-3.5 text-xs"
                >
                  Next Q <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
