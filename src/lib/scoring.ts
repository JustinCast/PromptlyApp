import type { Difficulty, DimensionScores, ScoringResult, Exercise, FrameworkDimension } from '@/types';
import { BASE_XP, CICS_DIMENSIONS, RANKS, type RankInfo } from '@/types';

// ─── XP Calculation ───
export function calculateXP(
  score: number,
  difficulty: Difficulty,
  streakActive: boolean,
  timeSpentSeconds?: number,
  parTimeSeconds?: number
): number {
  // No XP for very poor scores (off-topic, irrelevant, or lazy responses)
  if (score < 20) return 0;

  // Smoothly ramp base XP from 0% at score 20 to 100% at score 60.
  // This avoids the harsh cliff that existed at score 40 where XP would
  // jump by 11+ points for a single score point increase.
  const scaleFactor = Math.min(1, (score - 20) / 40);
  const base = Math.round(BASE_XP[difficulty] * scaleFactor);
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

// ─── Overall score from dynamic dimensions ───
export function calculateOverallScore(
  scores: DimensionScores,
  rubricWeights: Record<string, number>,
  difficulty: Difficulty
): number {
  const scoreKeys = Object.keys(scores);

  // Check if rubricWeights keys match scores keys; if not, use equal weights
  const weightsMatch = scoreKeys.every((k) => rubricWeights[k] !== undefined);
  const weights = weightsMatch
    ? rubricWeights
    : Object.fromEntries(scoreKeys.map((k) => [k, 1]));

  const totalWeight = scoreKeys.reduce((sum, k) => sum + (weights[k] || 1), 0);
  const weightedSum = scoreKeys.reduce((sum, k) => sum + scores[k] * (weights[k] || 1), 0) / totalWeight;

  // Scale 1-10 to 0-100
  const baseScore = (weightedSum / 10) * 100;

  // Difficulty multiplier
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
  difficulty: Difficulty,
  dimensions?: FrameworkDimension[]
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
      dimensions: dimensions || undefined,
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
      freeform: true,
      dimensions: CICS_DIMENSIONS.map(({ key, label, description }) => ({ key, label, description })),
    }),
  });

  if (!response.ok) {
    throw new Error(`Scoring failed: ${response.status}`);
  }

  return response.json();
}

// ─── Fallback scoring (client-side, for when API is unavailable) ───
export function fallbackScore(
  prompt: string,
  exercise: Exercise,
  dimensionKeys?: string[]
): ScoringResult {
  const keys = dimensionKeys || CICS_DIMENSIONS.map((d) => d.key);
  const words = prompt.trim().split(/\s+/).length;
  const sentences = prompt.split(/[.!?]+/).filter(Boolean).length;

  // Heuristic base scores
  const baseHeuristic = words > 20 ? 7 : words > 10 ? 5 : 3;
  const intentBonus = /\b(create|write|generate|build|help|explain|analyze|fix|review|design|plan|implement)\b/i.test(prompt) ? 2 : 0;
  const clarityBonus = sentences >= 2 && words > 15 ? 2 : 0;
  const specificityBonus =
    (/\b(format|example|length|output|constraint|requirement|must|should|step)\b/i.test(prompt) ? 1 : 0) +
    (words > 30 ? 1 : 0) +
    (/\d/.test(prompt) ? 1 : 0);

  const scores: DimensionScores = {};
  for (const key of keys) {
    const base = baseHeuristic + Math.floor(Math.random() * 2);
    // Give slight bonuses based on key-agnostic heuristics
    const bonus = intentBonus + clarityBonus + specificityBonus;
    scores[key] = Math.min(10, Math.max(1, base + Math.floor(bonus / keys.length)));
  }

  const overall = calculateOverallScore(scores, exercise.rubricWeights, exercise.difficulty);

  return {
    scores,
    overall,
    feedback: generateFallbackFeedback(scores),
    enhanced_prompt: `[Enhanced version would be generated by AI] ${prompt}`,
    improvements: generateFallbackImprovements(scores),
    dimension_tips: generateFallbackDimensionTips(keys, scores),
  };
}

function generateFallbackFeedback(scores: DimensionScores): string {
  const entries = Object.entries(scores);
  const weakest = entries.sort(([, a], [, b]) => a - b)[0];
  const strongest = entries.sort(([, a], [, b]) => b - a)[0];
  return `Strong ${strongest[0]}, but consider improving your ${weakest[0]} score.`;
}

function generateFallbackImprovements(scores: DimensionScores): string[] {
  const improvements: string[] = [];
  for (const [key, val] of Object.entries(scores)) {
    if (val < 7) {
      improvements.push(`Improve your ${key} — add more detail and structure for this dimension.`);
    }
  }
  return improvements.length > 0 ? improvements : ['Good prompt overall! Minor refinements could improve your scores.'];
}

function generateFallbackDimensionTips(keys: string[], scores: DimensionScores): Record<string, string> {
  const tips: Record<string, string> = {};
  for (const key of keys) {
    tips[key] = scores[key] < 7
      ? `Your ${key} score is low. Try adding more explicit detail related to ${key} in your prompt.`
      : `Good ${key}! You could further refine this dimension with more specific examples.`;
  }
  return tips;
}
