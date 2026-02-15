import type { GameState } from '@/types';

const STORAGE_KEY = 'promptly-trainer-state';
const STORAGE_VERSION = 1;

interface StorageEnvelope {
  version: number;
  state: GameState;
  updatedAt: string;
}

export const DEFAULT_GAME_STATE: GameState = {
  profile: {
    totalXP: 0,
    totalSetsCompleted: 0,
    averageScore: 0,
    scoreHistory: [],
    categoriesPlayed: [],
    frameworksUsed: [],
    difficultiesCompleted: [],
  },
  streak: {
    currentStreak: 0,
    longestStreak: 0,
    lastCompletionDate: null,
    shields: 0,
    milestonesReached: [],
  },
  achievements: [],
  settings: {
    preferredFramework: 'cics',
    anthropicApiKey: null,
    timerEnabled: false,
  },
  currentSet: null,
  setHistory: [],
  dailyCompletedDates: [],
  learningProgress: {
    completedLessons: [],
    currentTrackId: null,
  },
};

function migrate(envelope: StorageEnvelope): StorageEnvelope {
  // Future migrations go here
  // if (envelope.version === 1) { ... envelope.version = 2; }
  return envelope;
}

export function loadState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_GAME_STATE;

    const envelope: StorageEnvelope = JSON.parse(raw);
    const migrated = migrate(envelope);

    // Merge with defaults to handle new fields added in updates
    return {
      ...DEFAULT_GAME_STATE,
      ...migrated.state,
      profile: { ...DEFAULT_GAME_STATE.profile, ...migrated.state.profile },
      streak: { ...DEFAULT_GAME_STATE.streak, ...migrated.state.streak },
      settings: { ...DEFAULT_GAME_STATE.settings, ...migrated.state.settings },
      learningProgress: { ...DEFAULT_GAME_STATE.learningProgress, ...migrated.state.learningProgress },
    };
  } catch {
    console.warn('Failed to load state from localStorage, using defaults');
    return DEFAULT_GAME_STATE;
  }
}

export function saveState(state: GameState): void {
  try {
    const envelope: StorageEnvelope = {
      version: STORAGE_VERSION,
      state,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
  } catch (e) {
    console.error('Failed to save state to localStorage:', e);
  }
}

export function clearState(): void {
  localStorage.removeItem(STORAGE_KEY);
}
