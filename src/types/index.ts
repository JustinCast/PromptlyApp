// ─── Difficulty ───
export type Difficulty = 'easy' | 'medium' | 'hard';

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Prompt God',
};

export const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  easy: '#22c55e',
  medium: '#f59e0b',
  hard: '#ef4444',
};

export const DIFFICULTY_EMOJI: Record<Difficulty, string> = {
  easy: '🟢',
  medium: '🟡',
  hard: '🔴',
};

// ─── Exercise Types ───
export type ExerciseType =
  | 'scenario'
  | 'debug'
  | 'constraint'
  | 'comparison'
  | 'framework';

export interface Exercise {
  id: string;
  difficulty: Difficulty;
  category: string;
  type: ExerciseType;
  scenario: string;
  flawedPrompt?: string; // For debug type
  optionA?: string; // For comparison type
  optionB?: string; // For comparison type
  correctOption?: 'A' | 'B'; // For comparison type
  constraint?: string; // For constraint type (e.g., "Under 50 words")
  wordLimit?: number; // For constraint type
  rubricWeights: {
    context: number;
    intent: number;
    clarity: number;
    specificity: number;
  };
  hints?: string[];
  tags: string[];
}

export interface ExerciseSet {
  id: string;
  exercises: string[]; // Exercise IDs
  difficulty: Difficulty;
}

// ─── Scoring ───
export interface CICSScores {
  context: number;
  intent: number;
  clarity: number;
  specificity: number;
}

export interface DimensionTips {
  context: string;
  intent: string;
  clarity: string;
  specificity: string;
}

export interface ScoringResult {
  scores: CICSScores;
  overall: number;
  feedback: string;
  enhanced_prompt: string;
  improvements: string[];
  dimension_tips: DimensionTips;
}

export interface ExerciseResult {
  exerciseId: string;
  userPrompt: string;
  scoring: ScoringResult;
  timeSpentSeconds: number;
  xpEarned: number;
}

export interface SetResult {
  id: string;
  date: string;
  difficulty: Difficulty;
  framework: string;
  exerciseResults: ExerciseResult[];
  overallScore: number;
  totalXP: number;
  isDaily: boolean;
}

// ─── XP & Leveling ───
export const BASE_XP: Record<Difficulty, number> = {
  easy: 10,
  medium: 20,
  hard: 35,
};

export interface RankInfo {
  title: string;
  minXP: number;
  maxXP: number;
  level: number;
}

export const RANKS: RankInfo[] = [
  { title: 'Intern', minXP: 0, maxXP: 499, level: 1 },
  { title: 'Copy-Paster', minXP: 500, maxXP: 1499, level: 2 },
  { title: 'Template Tweaker', minXP: 1500, maxXP: 2999, level: 3 },
  { title: 'Prompt Crafter', minXP: 3000, maxXP: 4999, level: 4 },
  { title: 'Context Architect', minXP: 5000, maxXP: 7999, level: 5 },
  { title: 'Token Whisperer', minXP: 8000, maxXP: 11999, level: 6 },
  { title: 'Prompt Engineer', minXP: 12000, maxXP: 17999, level: 7 },
  { title: 'Prompt Sorcerer', minXP: 18000, maxXP: Infinity, level: 8 },
];

// ─── Streaks ───
export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastCompletionDate: string | null; // ISO date string
  shields: number;
  milestonesReached: number[];
}

// ─── Achievements ───
export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type AchievementCategory = 'mastery' | 'consistency' | 'exploration' | 'hidden';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  rarity: AchievementRarity;
  category: AchievementCategory;
  isHidden: boolean;
}

// ─── Frameworks ───
export interface FrameworkDimension {
  key: string;
  label: string;
  description: string;
  tip: string;
}

export interface Framework {
  id: string;
  name: string;
  acronym: string;
  description: string;
  dimensions: FrameworkDimension[];
}

// ─── User Profile / Settings ───
export interface UserProfile {
  totalXP: number;
  totalSetsCompleted: number;
  averageScore: number;
  scoreHistory: number[];
  categoriesPlayed: string[];
  frameworksUsed: string[];
  difficultiesCompleted: Difficulty[];
}

export interface UserSettings {
  preferredFramework: string;
  anthropicApiKey: string | null;
  timerEnabled: boolean;
}

// ─── Game State ───
export interface GameState {
  profile: UserProfile;
  streak: StreakData;
  achievements: string[]; // Unlocked achievement IDs
  settings: UserSettings;
  currentSet: CurrentSetState | null;
  setHistory: SetResult[];
  dailyCompletedDates: string[];
}

export interface CurrentSetState {
  difficulty: Difficulty;
  framework: string;
  exerciseIds: string[];
  currentIndex: number;
  results: ExerciseResult[];
  startedAt: string;
  isDaily: boolean;
}

// ─── Daily Challenge ───
export interface DailyChallenge {
  date: string;
  exerciseIds: string[];
  difficulty: Difficulty;
}
