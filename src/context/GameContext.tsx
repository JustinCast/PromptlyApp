import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  type ReactNode,
  type Dispatch,
} from 'react';
import type {
  GameState,
  Difficulty,
  ExerciseResult,
  SetResult,
  CurrentSetState,
} from '@/types';
import { loadState, saveState, DEFAULT_GAME_STATE } from '@/lib/storage';

// ─── Action Types ───
export type GameAction =
  | { type: 'START_SET'; payload: { difficulty: Difficulty; framework: string; exerciseIds: string[]; isDaily: boolean } }
  | { type: 'SUBMIT_EXERCISE'; payload: ExerciseResult }
  | { type: 'ADVANCE_EXERCISE' }
  | { type: 'COMPLETE_SET' }
  | { type: 'UNLOCK_ACHIEVEMENT'; payload: string }
  | { type: 'UPDATE_STREAK' }
  | { type: 'CONSUME_SHIELD' }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<GameState['settings']> }
  | { type: 'RESET_PROGRESS' }
  | { type: 'CLEAR_CURRENT_SET' }
  | { type: 'COMPLETE_LESSON'; payload: { lessonId: string; trackId: string; xp: number } };

// ─── Helpers ───
function getTodayDate(): string {
  return new Date().toISOString().split('T')[0];
}

function isYesterday(dateStr: string): boolean {
  const date = new Date(dateStr);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return date.toISOString().split('T')[0] === yesterday.toISOString().split('T')[0];
}

function isToday(dateStr: string): boolean {
  return dateStr === getTodayDate();
}

// ─── Reducer ───
function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_SET': {
      const { difficulty, framework, exerciseIds, isDaily } = action.payload;
      const currentSet: CurrentSetState = {
        difficulty,
        framework,
        exerciseIds,
        currentIndex: 0,
        results: [],
        startedAt: new Date().toISOString(),
        isDaily,
      };
      return { ...state, currentSet };
    }

    case 'SUBMIT_EXERCISE': {
      if (!state.currentSet) return state;
      return {
        ...state,
        currentSet: {
          ...state.currentSet,
          results: [...state.currentSet.results, action.payload],
        },
      };
    }

    case 'ADVANCE_EXERCISE': {
      if (!state.currentSet) return state;
      return {
        ...state,
        currentSet: {
          ...state.currentSet,
          currentIndex: state.currentSet.currentIndex + 1,
        },
      };
    }

    case 'COMPLETE_SET': {
      if (!state.currentSet) return state;
      const { currentSet } = state;
      const results = currentSet.results;

      const overallScore =
        results.length > 0
          ? Math.round(results.reduce((sum, r) => sum + r.scoring.overall, 0) / results.length)
          : 0;

      const totalXP = results.reduce((sum, r) => sum + r.xpEarned, 0);

      const setResult: SetResult = {
        id: `set-${Date.now()}`,
        date: getTodayDate(),
        difficulty: currentSet.difficulty,
        framework: currentSet.framework,
        exerciseResults: results,
        overallScore,
        totalXP,
        isDaily: currentSet.isDaily,
      };

      // Update profile
      const newScoreHistory = [...state.profile.scoreHistory, overallScore];
      const newAvgScore =
        Math.round(newScoreHistory.reduce((a, b) => a + b, 0) / newScoreHistory.length);

      const newCategories = new Set(state.profile.categoriesPlayed);
      results.forEach((r) => {
        // Categories come from exercise data, not stored in result
        // We'll track them from the exercise ID prefix for now
      });

      const newFrameworks = new Set(state.profile.frameworksUsed);
      newFrameworks.add(currentSet.framework);

      const newDifficulties = new Set(state.profile.difficultiesCompleted);
      newDifficulties.add(currentSet.difficulty);

      const newDailyDates = currentSet.isDaily
        ? [...new Set([...state.dailyCompletedDates, getTodayDate()])]
        : state.dailyCompletedDates;

      return {
        ...state,
        profile: {
          ...state.profile,
          totalXP: state.profile.totalXP + totalXP,
          totalSetsCompleted: state.profile.totalSetsCompleted + 1,
          averageScore: newAvgScore,
          scoreHistory: newScoreHistory,
          categoriesPlayed: [...newCategories],
          frameworksUsed: [...newFrameworks],
          difficultiesCompleted: [...newDifficulties],
        },
        setHistory: [...state.setHistory, setResult],
        currentSet: null,
        dailyCompletedDates: newDailyDates,
      };
    }

    case 'UNLOCK_ACHIEVEMENT': {
      if (state.achievements.includes(action.payload)) return state;
      return {
        ...state,
        achievements: [...state.achievements, action.payload],
      };
    }

    case 'UPDATE_STREAK': {
      const today = getTodayDate();
      const { streak } = state;

      // Already completed today
      if (streak.lastCompletionDate && isToday(streak.lastCompletionDate)) {
        return state;
      }

      let newStreak = streak.currentStreak;
      let newShields = streak.shields;

      if (streak.lastCompletionDate && isYesterday(streak.lastCompletionDate)) {
        // Continuing streak
        newStreak += 1;
      } else if (streak.lastCompletionDate && !isToday(streak.lastCompletionDate)) {
        // Streak broken — check shields
        if (streak.shields > 0) {
          newShields -= 1;
          newStreak += 1; // Shield saves the streak
        } else {
          newStreak = 1; // Reset
        }
      } else {
        // First ever completion
        newStreak = 1;
      }

      // Award shields at milestones
      const milestones = [7, 14, 21, 28, 35, 42, 49, 56, 63, 70];
      const newMilestonesReached = [...streak.milestonesReached];
      for (const m of milestones) {
        if (newStreak >= m && !newMilestonesReached.includes(m)) {
          newMilestonesReached.push(m);
          if (newShields < 3) newShields += 1;
        }
      }

      return {
        ...state,
        streak: {
          currentStreak: newStreak,
          longestStreak: Math.max(streak.longestStreak, newStreak),
          lastCompletionDate: today,
          shields: newShields,
          milestonesReached: newMilestonesReached,
        },
      };
    }

    case 'CONSUME_SHIELD': {
      if (state.streak.shields <= 0) return state;
      return {
        ...state,
        streak: {
          ...state.streak,
          shields: state.streak.shields - 1,
        },
      };
    }

    case 'UPDATE_SETTINGS': {
      return {
        ...state,
        settings: { ...state.settings, ...action.payload },
      };
    }

    case 'RESET_PROGRESS': {
      return { ...DEFAULT_GAME_STATE, settings: state.settings };
    }

    case 'CLEAR_CURRENT_SET': {
      return { ...state, currentSet: null };
    }

    case 'COMPLETE_LESSON': {
      const { lessonId, xp } = action.payload;
      if (state.learningProgress.completedLessons.includes(lessonId)) return state;
      return {
        ...state,
        profile: {
          ...state.profile,
          totalXP: state.profile.totalXP + xp,
        },
        learningProgress: {
          ...state.learningProgress,
          completedLessons: [...state.learningProgress.completedLessons, lessonId],
          currentTrackId: action.payload.trackId,
        },
      };
    }

    default:
      return state;
  }
}

// ─── Context ───
interface GameContextValue {
  state: GameState;
  dispatch: Dispatch<GameAction>;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, null, () => loadState());

  // Auto-save to localStorage on every state change
  useEffect(() => {
    saveState(state);
  }, [state]);

  return (
    <GameContext.Provider value={{ state, dispatch }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
