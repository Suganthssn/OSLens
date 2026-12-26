import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PlaybackSpeed } from '../hooks/usePlayback';

export interface LevelProgress {
  completedObjectives: string[];
  percent: number; // 0..100
  bestQuizScore?: number;
  theorySeen: boolean;
  lastVisitedAt: number;
}

export interface ProgressState {
  levels: Record<string, LevelProgress>;
  notes: Record<string, string>;
  revisedQuestions: string[];
  bookmarkedQuestions: string[];
  xp: number;
  lastLevelId: string | null;
  preferredSpeed: PlaybackSpeed | 4;
  // Actions
  markObjective: (levelId: string, objectiveId: string, totalObjectives: number, xpReward?: number) => void;
  setLevelPercent: (levelId: string, percent: number) => void;
  markTheorySeen: (levelId: string) => void;
  setLastLevel: (levelId: string) => void;
  saveQuizScore: (levelId: string, score: number, total: number) => void;
  saveNote: (key: string, text: string) => void;
  toggleRevised: (questionId: string) => void;
  toggleBookmark: (questionId: string) => void;
  setPreferredSpeed: (speed: PlaybackSpeed | 4) => void;
  exportJson: () => string;
  importJson: (raw: string) => { ok: boolean; error?: string };
  resetAll: () => void;
}

const DEFAULT_LEVEL: LevelProgress = {
  completedObjectives: [],
  percent: 0,
  theorySeen: false,
  lastVisitedAt: 0,
};

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      levels: {},
      notes: {},
      revisedQuestions: [],
      bookmarkedQuestions: [],
      xp: 0,
      lastLevelId: null,
      preferredSpeed: 1,

      markObjective: (levelId, objectiveId, totalObjectives, xpReward = 20) => {
        set((state) => {
          const prev = state.levels[levelId] ?? { ...DEFAULT_LEVEL };
          if (prev.completedObjectives.includes(objectiveId)) return state;
          const nextObjs = [...prev.completedObjectives, objectiveId];
          const pct = Math.min(100, Math.round((nextObjs.length / Math.max(1, totalObjectives)) * 100));
          return {
            xp: state.xp + xpReward,
            levels: {
              ...state.levels,
              [levelId]: {
                ...prev,
                completedObjectives: nextObjs,
                percent: Math.max(prev.percent, pct),
                lastVisitedAt: Date.now(),
              },
            },
          };
        });
      },

      setLevelPercent: (levelId, percent) => {
        set((state) => {
          const prev = state.levels[levelId] ?? { ...DEFAULT_LEVEL };
          return {
            levels: {
              ...state.levels,
              [levelId]: {
                ...prev,
                percent: Math.max(0, Math.min(100, Math.round(percent))),
                lastVisitedAt: Date.now(),
              },
            },
          };
        });
      },

      markTheorySeen: (levelId) => {
        set((state) => {
          const prev = state.levels[levelId] ?? { ...DEFAULT_LEVEL };
          return {
            levels: {
              ...state.levels,
              [levelId]: { ...prev, theorySeen: true, lastVisitedAt: Date.now() },
            },
          };
        });
      },

      setLastLevel: (levelId) => {
        set((state) => {
          const prev = state.levels[levelId] ?? { ...DEFAULT_LEVEL };
          return {
            lastLevelId: levelId,
            levels: {
              ...state.levels,
              [levelId]: { ...prev, lastVisitedAt: Date.now() },
            },
          };
        });
      },

      saveQuizScore: (levelId, score, total) => {
        set((state) => {
          const prev = state.levels[levelId] ?? { ...DEFAULT_LEVEL };
          const best = prev.bestQuizScore !== undefined ? Math.max(prev.bestQuizScore, score) : score;
          const bonus = prev.bestQuizScore === undefined ? score * 15 : Math.max(0, score - prev.bestQuizScore) * 15;
          const pct = score === total ? 100 : Math.max(prev.percent, Math.round((best / Math.max(1, total)) * 100));
          return {
            xp: state.xp + bonus,
            levels: {
              ...state.levels,
              [levelId]: { ...prev, bestQuizScore: best, percent: pct, lastVisitedAt: Date.now() },
            },
          };
        });
      },

      saveNote: (key, text) => {
        set((state) => ({ notes: { ...state.notes, [key]: text } }));
      },

      toggleRevised: (questionId) => {
        set((state) => {
          const has = state.revisedQuestions.includes(questionId);
          return {
            revisedQuestions: has
              ? state.revisedQuestions.filter((id) => id !== questionId)
              : [...state.revisedQuestions, questionId],
          };
        });
      },

      toggleBookmark: (questionId) => {
        set((state) => {
          const has = state.bookmarkedQuestions.includes(questionId);
          return {
            bookmarkedQuestions: has
              ? state.bookmarkedQuestions.filter((id) => id !== questionId)
              : [...state.bookmarkedQuestions, questionId],
          };
        });
      },

      setPreferredSpeed: (speed) => set({ preferredSpeed: speed }),

      exportJson: () => {
        const s = get();
        return JSON.stringify(
          {
            version: 2,
            levels: s.levels,
            notes: s.notes,
            revisedQuestions: s.revisedQuestions,
            bookmarkedQuestions: s.bookmarkedQuestions,
            xp: s.xp,
            lastLevelId: s.lastLevelId,
            preferredSpeed: s.preferredSpeed,
          },
          null,
          2
        );
      },

      importJson: (raw) => {
        try {
          const parsed = JSON.parse(raw);
          if (typeof parsed !== 'object' || parsed === null) {
            return { ok: false, error: 'Invalid JSON object.' };
          }
          set({
            levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
            notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
            revisedQuestions: Array.isArray(parsed.revisedQuestions) ? parsed.revisedQuestions : [],
            bookmarkedQuestions: Array.isArray(parsed.bookmarkedQuestions) ? parsed.bookmarkedQuestions : [],
            xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
            lastLevelId: typeof parsed.lastLevelId === 'string' ? parsed.lastLevelId : null,
            preferredSpeed: [0.5, 1, 2, 4].includes(parsed.preferredSpeed) ? parsed.preferredSpeed : 1,
          });
          return { ok: true };
        } catch {
          return { ok: false, error: 'Could not parse JSON file.' };
        }
      },

      resetAll: () =>
        set({
          levels: {},
          notes: {},
          revisedQuestions: [],
          bookmarkedQuestions: [],
          xp: 0,
          lastLevelId: null,
          preferredSpeed: 1,
        }),
    }),
    {
      name: 'oslens_v2_progress',
    }
  )
);
