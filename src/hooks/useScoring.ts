import { useState, useCallback } from 'react';
import type { Exercise, Difficulty, ScoringResult, FrameworkDimension } from '@/types';
import { scorePrompt, fallbackScore } from '@/lib/scoring';

interface UseScoringReturn {
  isScoring: boolean;
  error: string | null;
  result: ScoringResult | null;
  score: (
    prompt: string,
    exercise: Exercise,
    framework: string,
    difficulty: Difficulty,
    dimensions?: FrameworkDimension[]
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
      difficulty: Difficulty,
      dimensions?: FrameworkDimension[]
    ): Promise<ScoringResult> => {
      setIsScoring(true);
      setError(null);

      try {
        const scoringResult = await scorePrompt(prompt, exercise, framework, difficulty, dimensions);
        setResult(scoringResult);
        return scoringResult;
      } catch (err) {
        console.warn('API scoring failed, using fallback:', err);
        const dimensionKeys = dimensions?.map((d) => d.key);
        const fallbackResult = fallbackScore(prompt, exercise, dimensionKeys);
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
