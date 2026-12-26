import { useCallback, useEffect, useState } from 'react';

export type PlaybackSpeed = 0.5 | 1 | 2 | 4;

interface UsePlaybackOptions {
  totalSteps: number;
  baseIntervalMs?: number;
  enableShortcuts?: boolean;
}

export function usePlayback({
  totalSteps,
  baseIntervalMs = 1100,
  enableShortcuts = true,
}: UsePlaybackOptions) {
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const maxIndex = Math.max(0, totalSteps - 1);
  const safeIndex = Math.min(stepIndex, maxIndex);

  useEffect(() => {
    if (stepIndex > maxIndex) {
      setStepIndex(maxIndex);
      setIsPlaying(false);
    }
  }, [maxIndex, stepIndex]);

  const next = useCallback(() => {
    setIsPlaying(false);
    setStepIndex((prev) => Math.min(maxIndex, prev + 1));
  }, [maxIndex]);

  const prev = useCallback(() => {
    setIsPlaying(false);
    setStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const reset = useCallback(() => {
    setIsPlaying(false);
    setStepIndex(0);
  }, []);

  const jumpTo = useCallback(
    (index: number) => {
      setIsPlaying(false);
      setStepIndex(Math.max(0, Math.min(maxIndex, index)));
    },
    [maxIndex]
  );

  const togglePlay = useCallback(() => {
    if (maxIndex === 0) return;
    setIsPlaying((prevPlaying) => {
      if (!prevPlaying && safeIndex >= maxIndex) {
        setStepIndex(0);
        return true;
      }
      return !prevPlaying;
    });
  }, [maxIndex, safeIndex]);

  useEffect(() => {
    if (!isPlaying) return;
    if (safeIndex >= maxIndex) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prevIdx) => {
        if (prevIdx >= maxIndex) {
          setIsPlaying(false);
          return maxIndex;
        }
        return prevIdx + 1;
      });
    }, Math.round(baseIntervalMs / speed));
    return () => window.clearTimeout(timer);
  }, [isPlaying, safeIndex, maxIndex, speed, baseIntervalMs]);

  useEffect(() => {
    if (!enableShortcuts) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      } else if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enableShortcuts, togglePlay, next, prev, reset]);

  return {
    stepIndex: safeIndex,
    maxIndex,
    isPlaying,
    speed,
    setSpeed,
    next,
    prev,
    reset,
    jumpTo,
    togglePlay,
    setIsPlaying,
    canPrev: safeIndex > 0,
    canNext: safeIndex < maxIndex,
  };
}
