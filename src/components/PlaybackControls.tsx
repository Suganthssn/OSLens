import React from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import type { PlaybackSpeed } from '../hooks/usePlayback';

interface PlaybackControlsProps {
  stepIndex: number;
  totalSteps: number;
  isPlaying: boolean;
  speed?: PlaybackSpeed;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReset: () => void;
  onSpeedChange?: (speed: PlaybackSpeed) => void;
  onJumpTo?: (index: number) => void;
  disabled?: boolean;
}

const SPEEDS: PlaybackSpeed[] = [0.5, 1, 2, 4];

export const PlaybackControls: React.FC<PlaybackControlsProps> = ({
  stepIndex,
  totalSteps,
  isPlaying,
  speed = 1,
  onTogglePlay,
  onPrev,
  onNext,
  onReset,
  onSpeedChange,
  onJumpTo,
  disabled = false,
}) => {
  const maxIndex = Math.max(0, totalSteps - 1);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {/* Pill transport buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={onPrev}
          disabled={disabled || stepIndex <= 0}
          className="btn-pill-soft py-1.5 px-3.5"
          title="Previous step (Left Arrow)"
          aria-label="Previous step"
        >
          <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Prev</span>
        </button>

        <button
          onClick={onTogglePlay}
          disabled={disabled || maxIndex === 0}
          className="btn-pill-primary py-1.5 px-4 text-xs"
          title="Play or Pause (Space)"
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
          ) : (
            <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
          )}
          <span>
            {isPlaying ? 'Pause' : stepIndex >= maxIndex && maxIndex > 0 ? 'Replay' : 'Play'}
          </span>
        </button>

        <button
          onClick={onNext}
          disabled={disabled || stepIndex >= maxIndex}
          className="btn-pill-soft py-1.5 px-3.5"
          title="Next step (Right Arrow)"
          aria-label="Next step"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>

        <button
          onClick={onReset}
          disabled={disabled || (stepIndex === 0 && !isPlaying)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#4A4A4A] transition-colors hover:border-[#0A0A0A] hover:text-[#0A0A0A] disabled:opacity-35 disabled:pointer-events-none"
          title="Reset (R)"
          aria-label="Reset"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      </div>

      {/* Right side: Speed + scrubber + counter */}
      <div className="flex flex-wrap items-center gap-3">
        {onSpeedChange && (
          <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
            {SPEEDS.map((s) => (
              <button
                key={s}
                onClick={() => onSpeedChange(s)}
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] transition-colors ${
                  speed === s
                    ? 'bg-[#0A0A0A] text-white font-medium'
                    : 'text-[#4A4A4A] hover:text-[#0A0A0A]'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        )}

        {onJumpTo && maxIndex > 0 && (
          <input
            type="range"
            min={0}
            max={maxIndex}
            value={stepIndex}
            onChange={(e) => onJumpTo(Number(e.target.value))}
            aria-label="Step timeline"
            className="hidden sm:block w-24 h-1 rounded-full bg-[#E5E7EB] accent-[#0A0A0A] cursor-pointer"
          />
        )}

        <span className="font-mono text-xs text-[#6B7280] tabular-nums">
          Step <strong className="text-[#0A0A0A]">{stepIndex + 1}</strong> /{' '}
          {Math.max(1, totalSteps)}
        </span>
      </div>
    </div>
  );
};
