import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Dices,
  Eraser,
  FlaskConical,
  Lightbulb,
} from 'lucide-react';
import { MilestoneBar } from './MilestoneBar';

export interface MissionObjective {
  id: string;
  label: string;
  done: boolean;
}

interface LevelWorkspaceProps {
  title: string;
  unitLabel: string;
  goal: string;
  progressPercent: number;
  objectives: MissionObjective[];
  hints?: string[];
  onSample?: () => void;
  onRandomize?: () => void;
  onClear?: () => void;
  onOpenTheory?: () => void;
  /** Left pane main content (inputs + canvas + caption) */
  playground: React.ReactNode;
  /** Fixed bottom playback bar on mobile, inline on desktop */
  playbackBar?: React.ReactNode;
  /** Right pane Visualizer tab content */
  visualizer?: React.ReactNode;
  /** Optional caption shown cleanly beneath playground */
  caption?: string;
}

export const LevelWorkspace: React.FC<LevelWorkspaceProps> = ({
  title,
  unitLabel,
  goal,
  progressPercent,
  objectives,
  hints = [],
  onSample,
  onRandomize,
  onClear,
  onOpenTheory,
  playground,
  playbackBar,
  visualizer,
  caption,
}) => {
  const [missionTab, setMissionTab] = useState<'challenge' | 'visualizer'>('challenge');
  const [showHints, setShowHints] = useState(false);

  return (
    <div className="space-y-4 pb-20 lg:pb-6">
      {/* Level header + Milestone bar */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 items-center rounded-2xl border border-[#E5E7EB] bg-white px-5 py-4">
        <div className="space-y-1 min-w-0">
          <div className="font-mono text-[11px] font-medium text-[#6B7280]">{unitLabel}</div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.03em] text-[#0A0A0A] truncate">
            {title}
          </h1>
        </div>
        <MilestoneBar percent={progressPercent} />
      </div>

      {/* Split screen layout: Left Playground | Right Mission Card */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-4 items-start">
        {/* LEFT: Playground pane */}
        <section
          aria-label="Interactive playground"
          className="rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5 space-y-4 min-w-0"
        >
          {(onSample || onRandomize || onClear) && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#6B7280]">
                Inputs
              </span>
              <div className="flex flex-wrap gap-1.5">
                {onSample && (
                  <button onClick={onSample} className="btn-pill-soft py-1 px-3 text-[11px]">
                    <FlaskConical className="h-3 w-3" strokeWidth={1.5} />
                    Sample
                  </button>
                )}
                {onRandomize && (
                  <button onClick={onRandomize} className="btn-pill-soft py-1 px-3 text-[11px]">
                    <Dices className="h-3 w-3" strokeWidth={1.5} />
                    Randomize
                  </button>
                )}
                {onClear && (
                  <button onClick={onClear} className="btn-pill-soft py-1 px-3 text-[11px]">
                    <Eraser className="h-3 w-3" strokeWidth={1.5} />
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Desktop inline playback controls */}
          {playbackBar && (
            <div className="hidden lg:block border-y border-[#E5E7EB] py-3">
              {playbackBar}
            </div>
          )}

          {/* Main animated stage */}
          <div>{playground}</div>

          {/* One caption per step explaining why it happened */}
          {caption && (
            <p className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-sm leading-relaxed text-[#0A0A0A]">
              {caption}
            </p>
          )}
        </section>

        {/* RIGHT: Mission card */}
        <aside
          aria-label="Mission panel"
          className="rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden lg:sticky lg:top-[72px]"
        >
          {/* Mission / Visualizer tab switcher */}
          <div className="border-b border-[#E5E7EB] bg-[#F8F9FA] p-2">
            <div className="grid grid-cols-2 gap-1 rounded-full border border-[#E5E7EB] bg-white p-0.5">
              <button
                onClick={() => setMissionTab('challenge')}
                className={`rounded-full py-1.5 text-xs font-medium transition-colors ${
                  missionTab === 'challenge'
                    ? 'bg-[#0A0A0A] text-white'
                    : 'text-[#52525B] hover:text-[#0A0A0A]'
                }`}
              >
                Challenge
              </button>
              <button
                onClick={() => setMissionTab('visualizer')}
                className={`rounded-full py-1.5 text-xs font-medium transition-colors ${
                  missionTab === 'visualizer'
                    ? 'bg-[#0A0A0A] text-white'
                    : 'text-[#52525B] hover:text-[#0A0A0A]'
                }`}
              >
                Visualizer
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {missionTab === 'challenge' ? (
              <>
                <div className="space-y-1.5">
                  <div className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#6B7280]">
                    Mission Goal
                  </div>
                  <p className="text-sm font-medium leading-snug text-[#0A0A0A]">{goal}</p>
                </div>

                {/* Objectives auto-ticked by real events */}
                <div className="space-y-2">
                  <div className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#6B7280]">
                    Objectives ({objectives.filter((o) => o.done).length}/{objectives.length})
                  </div>
                  <ul className="space-y-1.5">
                    {objectives.map((obj) => (
                      <li
                        key={obj.id}
                        className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                          obj.done
                            ? 'border-[#10B981]/35 bg-[#10B981]/[0.06] text-[#065F46]'
                            : 'border-[#E5E7EB] bg-[#F8F9FA] text-[#52525B]'
                        }`}
                      >
                        {obj.done ? (
                          <CheckCircle2
                            className="h-3.5 w-3.5 text-[#10B981] shrink-0 mt-0.5"
                            strokeWidth={2}
                          />
                        ) : (
                          <Circle
                            className="h-3.5 w-3.5 text-[#9CA3AF] shrink-0 mt-0.5"
                            strokeWidth={1.5}
                          />
                        )}
                        <span className={obj.done ? 'font-medium' : ''}>{obj.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {hints.length > 0 && (
                    <button
                      onClick={() => setShowHints((v) => !v)}
                      className="btn-pill-soft flex-1 text-xs"
                    >
                      <Lightbulb className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>{showHints ? 'Hide Hints' : 'Show Hints'}</span>
                    </button>
                  )}
                  {onOpenTheory && (
                    <button
                      onClick={onOpenTheory}
                      className="btn-pill-primary flex-1 text-xs"
                    >
                      <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Show Story & Theory</span>
                    </button>
                  )}
                </div>

                {showHints && hints.length > 0 && (
                  <ul className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3 space-y-1.5 text-xs text-[#52525B] list-disc pl-6">
                    {hints.map((h, idx) => (
                      <li key={idx}>{h}</li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              visualizer ?? (
                <p className="text-xs text-[#6B7280]">
                  Run the playground steps to populate live metrics and queues here.
                </p>
              )
            )}
          </div>
        </aside>
      </div>

      {/* Mobile fixed bottom playback controls */}
      {playbackBar && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E5E7EB] bg-white/95 backdrop-blur-sm px-3 py-2.5 shadow-sm">
          {playbackBar}
        </div>
      )}
    </div>
  );
};
