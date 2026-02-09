import { useState, useCallback } from 'react';
import type { Exercise, Difficulty, ScoringResult } from '@/types';
import { scorePrompt, fallbackScore } from '@/lib/scoring';

interface UseScoringReturn {
  isScoring: boolean;
  error: string | null;
  result: ScoringResult | null;
  score: (
    prompt: string,
    exercise: Exercise,
    framework: string,
    difficulty: Difficulty
  ) => Promise<ScoringResult>;
  reset: () => void;
}

export function useScoring(): UseScoringReturn {
  const [isScoring, setIsScoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScoringResult | null>(null);

  const score = useCallback(
    async (
      prompt: string,
      exercise: Exercise,
      framework: string,
      difficulty: Difficulty
    ): Promise<ScoringResult> => {
      setIsScoring(true);
      setError(null);

      try {
        const scoringResult = await scorePrompt(prompt, exercise, framework, difficulty);
        setResult(scoringResult);
        return scoringResult;
      } catch (err) {
        console.warn('API scoring failed, using fallback:', err);
        // Use fallback scoring when API is unavailable
        const fallbackResult = fallbackScore(prompt, exercise);
        setResult(fallbackResult);
        setError('Using offline scoring — connect to the API for AI-powered feedback.');
        return fallbackResult;
      } finally {
        setIsScoring(false);
      }
    },
    []
  );

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
    setIsScoring(false);
  }, []);

  return { isScoring, error, result, score, reset };
}
