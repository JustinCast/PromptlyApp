import type { Difficulty, CICSScores, ScoringResult, ExerciseResult, Exercise } from '@/types';
import { BASE_XP } from '@/types';

// ─── XP Calculation ───
export function calculateXP(
  score: number,
  difficulty: Difficulty,
  streakActive: boolean,
  timeSpentSeconds?: number,
  parTimeSeconds?: number
): number {
  const base = BASE_XP[difficulty];
  const scoreBonus = Math.floor(score / 10);
  let xp = base + scoreBonus;

  // Streak bonus: +10%
  if (streakActive) {
    xp = Math.round(xp * 1.1);
  }

  // Speed bonus: +5 if under par time
  if (timeSpentSeconds && parTimeSeconds && timeSpentSeconds < parTimeSeconds) {
    xp += 5;
  }

  return xp;
}

// ─── Rank from XP ───
import { RANKS, type RankInfo } from '@/types';

export function getRankFromXP(xp: number): RankInfo {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (xp >= RANKS[i].minXP) return RANKS[i];
  }
  return RANKS[0];
}

export function getXPProgress(xp: number): { current: number; needed: number; percentage: number } {
  const rank = getRankFromXP(xp);
  const nextRankIndex = RANKS.findIndex((r) => r.minXP === rank.minXP) + 1;

  if (nextRankIndex >= RANKS.length) {
    return { current: xp - rank.minXP, needed: 1, percentage: 100 };
  }

  const nextRank = RANKS[nextRankIndex];
  const current = xp - rank.minXP;
  const needed = nextRank.minXP - rank.minXP;
  const percentage = Math.min(100, Math.round((current / needed) * 100));

  return { current, needed, percentage };
}

// ─── Score Colors ───
export function getScoreColor(score: number): string {
  if (score >= 85) return 'var(--color-score-green)';
  if (score >= 60) return 'var(--color-score-orange)';
  return 'var(--color-score-red)';
}

export function getScoreColorClass(score: number): string {
  if (score >= 85) return 'text-score-green';
  if (score >= 60) return 'text-score-orange';
  return 'text-score-red';
}

export function getScoreEmoji(score: number): string {
  if (score >= 85) return '🟩';
  if (score >= 60) return '🟨';
  return '🟥';
}

// ─── Overall score from CICS dimensions ───
export function calculateOverallScore(
  scores: CICSScores,
  rubricWeights: Exercise['rubricWeights'],
  difficulty: Difficulty
): number {
  const totalWeight =
    rubricWeights.context + rubricWeights.intent + rubricWeights.clarity + rubricWeights.specificity;

  const weightedSum =
    (scores.context * rubricWeights.context +
      scores.intent * rubricWeights.intent +
      scores.clarity * rubricWeights.clarity +
      scores.specificity * rubricWeights.specificity) /
    totalWeight;

  // Scale 1-10 to 0-100
  const baseScore = (weightedSum / 10) * 100;

  // Difficulty multiplier (higher difficulty = slightly stricter)
  const multipliers: Record<Difficulty, number> = {
    easy: 1.05,
    medium: 1.0,
    hard: 0.95,
  };

  return Math.min(100, Math.round(baseScore * multipliers[difficulty]));
}

// ─── API Client ───
export async function scorePrompt(
  prompt: string,
  exercise: Exercise,
  framework: string,
  difficulty: Difficulty
): Promise<ScoringResult> {
  const response = await fetch('/api/score', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      scenario: exercise.scenario,
      exerciseType: exercise.type,
      framework,
      difficulty,
      flawedPrompt: exercise.flawedPrompt || null,
      constraint: exercise.constraint || null,
    }),
  });

  if (!response.ok) {
    throw new Error(`Scoring failed: ${response.status}`);
  }

  return response.json();
}

// ─── Freeform scoring (no exercise context) ───
export async function scoreFreeformPrompt(prompt: string): Promise<ScoringResult> {
  const response = await fetch('/api/score', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      scenario: 'Evaluate this prompt as a general-purpose AI prompt. The user wants to know how well-crafted it is.',
      exerciseType: 'scenario',
      framework: 'cics',
      difficulty: 'medium',
    }),
  });

  if (!response.ok) {
    throw new Error(`Scoring failed: ${response.status}`);
  }

  return response.json();
}

// ─── Fallback scoring (client-side, for when API is unavailable) ───
export function fallbackScore(prompt: string, exercise: Exercise): ScoringResult {
  const words = prompt.trim().split(/\s+/).length;
  const sentences = prompt.split(/[.!?]+/).filter(Boolean).length;

  // Simple heuristic scoring
  const hasContext = words > 20 ? 7 : words > 10 ? 5 : 3;
  const hasIntent = /\b(create|write|generate|build|help|explain|analyze|fix|review|design)\b/i.test(prompt) ? 7 : 4;
  const hasClarity = sentences >= 2 && words > 15 ? 7 : 5;
  const hasSpecificity =
    (/\b(format|example|length|output|constraint|requirement|must|should)\b/i.test(prompt) ? 2 : 0) +
    (words > 30 ? 3 : words > 15 ? 2 : 1) +
    (/\d/.test(prompt) ? 2 : 0);

  const scores: CICSScores = {
    context: Math.min(10, hasContext + Math.floor(Math.random() * 2)),
    intent: Math.min(10, hasIntent + Math.floor(Math.random() * 2)),
    clarity: Math.min(10, hasClarity + Math.floor(Math.random() * 2)),
    specificity: Math.min(10, hasSpecificity + Math.floor(Math.random() * 2)),
  };

  const overall = calculateOverallScore(scores, exercise.rubricWeights, exercise.difficulty);

  return {
    scores,
    overall,
    feedback: generateFallbackFeedback(scores),
    enhanced_prompt: `[Enhanced version would be generated by AI] ${prompt}`,
    improvements: generateFallbackImprovements(scores),
    dimension_tips: generateFallbackDimensionTips(scores),
  };
}

function generateFallbackFeedback(scores: CICSScores): string {
  const weakest = Object.entries(scores).sort(([, a], [, b]) => a - b)[0];
  const strongest = Object.entries(scores).sort(([, a], [, b]) => b - a)[0];

  const feedbackMap: Record<string, string> = {
    context: 'Try adding more background information about your situation and needs.',
    intent: 'Make your goal or desired outcome more explicit.',
    clarity: 'Consider restructuring for clarity — break complex requests into steps.',
    specificity: 'Add concrete details like format, length, or constraints.',
  };

  return `Strong ${strongest[0]}, but ${feedbackMap[weakest[0]]}`;
}

function generateFallbackImprovements(scores: CICSScores): string[] {
  const improvements: string[] = [];
  if (scores.context < 7) improvements.push('Add more context about your situation and background');
  if (scores.intent < 7) improvements.push('State your goal or desired outcome more clearly');
  if (scores.clarity < 7) improvements.push('Break down the request into clearer steps');
  if (scores.specificity < 7) improvements.push('Include specific details like format, length, or examples');
  return improvements.length > 0 ? improvements : ['Good prompt overall! Minor refinements could improve specificity.'];
}

function generateFallbackDimensionTips(scores: CICSScores) {
  return {
    context: scores.context < 7
      ? 'Try adding background details like your role, the project type, and any relevant constraints.'
      : 'Good context! You could further improve by mentioning the target audience or environment.',
    intent: scores.intent < 7
      ? 'Make your goal explicit — start with "I need you to..." or "Generate a..." to clarify the desired outcome.'
      : 'Clear intent! Consider specifying the format or type of response you expect.',
    clarity: scores.clarity < 7
      ? 'Break your prompt into numbered steps or sections to make it easier to follow.'
      : 'Well-structured! You could add section headers for even more clarity.',
    specificity: scores.specificity < 7
      ? 'Add concrete details: word count, format, examples, edge cases, or constraints.'
      : 'Good specificity! Consider adding example input/output pairs for even better results.',
  };
}
