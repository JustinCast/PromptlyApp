import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '@/context/GameContext';
import { useScoring } from '@/hooks/useScoring';
import { useStreak } from '@/hooks/useStreak';
import { useAchievements } from '@/hooks/useAchievements';
import { useToast } from '@/components/shared/Toast';
import { calculateXP } from '@/lib/scoring';
import { getExerciseById } from '@/data/exercises';
import { ExerciseCard } from '@/components/game/ExerciseCard';
import { ScoreReveal } from '@/components/game/ScoreReveal';
import type { Exercise, Framework, ExerciseResult, ScoringResult } from '@/types';
import { getFrameworkDimensions } from '@/types';
import frameworksData from '@/data/frameworks.json';

const frameworks = frameworksData as Framework[];

type Phase = 'exercise' | 'scoring' | 'reveal';

export function PlayPage() {
  const navigate = useNavigate();
  const { state, dispatch } = useGame();
  const { isScoring, score } = useScoring();
  const { isStreakActive, updateStreak } = useStreak();
  const { checkAfterExercise, getAchievement } = useAchievements();
  const { showToast } = useToast();

  const [phase, setPhase] = useState<Phase>('exercise');
  const [currentResult, setCurrentResult] = useState<ScoringResult | null>(null);
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [currentXP, setCurrentXP] = useState(0);
  const [exerciseStartTime, setExerciseStartTime] = useState(Date.now());

  // Ref to prevent redirect when intentionally completing a set
  const isCompletingRef = useRef(false);

  // Redirect if no active set (but not when completing → navigating to results)
  useEffect(() => {
    if (!state.currentSet && !isCompletingRef.current) {
      navigate('/');
    }
  }, [state.currentSet, navigate]);

  const currentSet = state.currentSet;

  const currentExercise = useMemo<Exercise | null>(() => {
    if (!currentSet) return null;
    const id = currentSet.exerciseIds[currentSet.currentIndex];
    return id ? getExerciseById(id) || null : null;
  }, [currentSet]);

  const framework = useMemo<Framework | null>(() => {
    if (!currentSet) return null;
    return frameworks.find((f) => f.id === currentSet.framework) || null;
  }, [currentSet]);

  const handleSubmit = useCallback(async (prompt: string) => {
    if (!currentExercise || !currentSet) return;

    setPhase('scoring');
    setCurrentPrompt(prompt);

    try {
      // If the exercise's rubricWeights keys indicate a specific framework
      // (e.g. DPI or AP dimensions), use that framework for scoring instead of
      // the user's selection so the scored result aligns with the rubric.
      const rubricKeys = Object.keys(currentExercise.rubricWeights);
      const exerciseFramework = frameworks.find((f) =>
        f.dimensions.length > 0 &&
        rubricKeys.every((k) => f.dimensions.some((d) => d.key === k))
      );
      const effectiveFrameworkId = exerciseFramework?.id ?? currentSet.framework;
      const dims = exerciseFramework?.dimensions ?? getFrameworkDimensions(framework);
      const result = await score(prompt, currentExercise, effectiveFrameworkId, currentSet.difficulty, dims);
      const timeSpent = Math.round((Date.now() - exerciseStartTime) / 1000);
      const xp = calculateXP(result.overall, currentSet.difficulty, isStreakActive);

      const exerciseResult: ExerciseResult = {
        exerciseId: currentExercise.id,
        userPrompt: prompt,
        scoring: result,
        timeSpentSeconds: timeSpent,
        xpEarned: xp,
      };

      // Save result
      dispatch({ type: 'SUBMIT_EXERCISE', payload: exerciseResult });

      // Check achievements
      const newAchievements = checkAfterExercise(exerciseResult, currentExercise.type);
      newAchievements.forEach((id) => {
        const achievement = getAchievement(id);
        if (achievement) {
          showToast(`Achievement unlocked: ${achievement.title}`, achievement.icon, 4000);
        }
      });

      setCurrentResult(result);
      setCurrentXP(xp);
      setPhase('reveal');
    } catch {
      setPhase('exercise');
      showToast('Scoring failed. Please try again.', '❌');
    }
  }, [currentExercise, currentSet, exerciseStartTime, isStreakActive, score, dispatch, checkAfterExercise, getAchievement, showToast]);

  const handleNext = useCallback(() => {
    if (!currentSet) return;

    const isLast = currentSet.currentIndex >= currentSet.exerciseIds.length - 1;

    if (isLast) {
      // Mark that we're intentionally completing — prevent redirect to home
      isCompletingRef.current = true;
      updateStreak();
      dispatch({ type: 'COMPLETE_SET' });
      navigate('/play/results');
    } else {
      dispatch({ type: 'ADVANCE_EXERCISE' });
      setPhase('exercise');
      setCurrentResult(null);
      setCurrentPrompt('');
      setExerciseStartTime(Date.now());
    }
  }, [currentSet, dispatch, navigate, updateStreak]);

  if (!currentSet || !currentExercise) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-text-muted">Loading exercise...</p>
      </div>
    );
  }

  const exerciseNumber = currentSet.currentIndex + 1;
  const totalExercises = currentSet.exerciseIds.length;

  return (
    <div className="mx-auto max-w-2xl">
      {/* Progress bar */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-base text-text-secondary">
            {exerciseNumber} of {totalExercises}
          </span>
          <button
            onClick={() => {
              dispatch({ type: 'CLEAR_CURRENT_SET' });
              navigate('/');
            }}
            className="text-sm text-text-muted hover:text-text-secondary"
          >
            Quit
          </button>
        </div>
        <div className="flex gap-1.5">
          {currentSet.exerciseIds.map((_, i) => (
            <motion.div
              key={i}
              className={`h-1.5 flex-1 rounded-full ${
                i < currentSet.currentIndex
                  ? 'bg-score-green'
                  : i === currentSet.currentIndex
                  ? 'bg-accent'
                  : 'bg-bg-card-alt'
              }`}
              initial={i === currentSet.currentIndex ? { scaleX: 0 } : undefined}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.3 }}
            />
          ))}
        </div>
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {phase === 'exercise' || phase === 'scoring' ? (
          <ExerciseCard
            key={`exercise-${currentExercise.id}`}
            exercise={currentExercise}
            framework={framework}
            isScoring={isScoring || phase === 'scoring'}
            onSubmit={handleSubmit}
          />
        ) : currentResult ? (
          <ScoreReveal
            key={`reveal-${currentExercise.id}`}
            result={currentResult}
            exercise={currentExercise}
            userPrompt={currentPrompt}
            xpEarned={currentXP}
            isLastExercise={currentSet.currentIndex >= totalExercises - 1}
            onNext={handleNext}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
