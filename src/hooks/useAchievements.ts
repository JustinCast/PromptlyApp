import { useCallback } from 'react';
import { useGame } from '@/context/GameContext';
import type { ExerciseResult, SetResult, Achievement } from '@/types';
import achievementsData from '@/data/achievements.json';

const achievements = achievementsData as Achievement[];

export function useAchievements() {
  const { state, dispatch } = useGame();

  const unlockAchievement = useCallback(
    (id: string) => {
      if (!state.achievements.includes(id)) {
        dispatch({ type: 'UNLOCK_ACHIEVEMENT', payload: id });
        return true;
      }
      return false;
    },
    [state.achievements, dispatch]
  );

  const checkAfterExercise = useCallback(
    (result: ExerciseResult, exerciseType: string): string[] => {
      const newlyUnlocked: string[] = [];

      // Prompt Whisperer — 90+ on single exercise
      if (result.scoring.overall >= 90 && !state.achievements.includes('prompt-whisperer')) {
        if (unlockAchievement('prompt-whisperer')) newlyUnlocked.push('prompt-whisperer');
      }

      // CICS Master — 9+ on all four dimensions
      const { context, intent, clarity, specificity } = result.scoring.scores;
      if (
        context >= 9 && intent >= 9 && clarity >= 9 && specificity >= 9 &&
        !state.achievements.includes('cics-master')
      ) {
        if (unlockAchievement('cics-master')) newlyUnlocked.push('cics-master');
      }

      // Efficiency Expert — 80+ with under 50 words
      const wordCount = result.userPrompt.trim().split(/\s+/).length;
      if (
        result.scoring.overall >= 80 && wordCount < 50 &&
        !state.achievements.includes('efficiency-expert')
      ) {
        if (unlockAchievement('efficiency-expert')) newlyUnlocked.push('efficiency-expert');
      }

      // The Reversal — 90+ on debug exercise
      if (
        exerciseType === 'debug' && result.scoring.overall >= 90 &&
        !state.achievements.includes('the-reversal')
      ) {
        if (unlockAchievement('the-reversal')) newlyUnlocked.push('the-reversal');
      }

      return newlyUnlocked;
    },
    [state.achievements, unlockAchievement]
  );

  const checkAfterSet = useCallback(
    (setResult: SetResult, timeSpentSeconds: number): string[] => {
      const newlyUnlocked: string[] = [];

      // First Steps — first set
      if (
        state.profile.totalSetsCompleted === 0 &&
        !state.achievements.includes('first-steps')
      ) {
        if (unlockAchievement('first-steps')) newlyUnlocked.push('first-steps');
      }

      // Getting Warmed Up — 5 sets
      if (
        state.profile.totalSetsCompleted + 1 >= 5 &&
        !state.achievements.includes('getting-warmed-up')
      ) {
        if (unlockAchievement('getting-warmed-up')) newlyUnlocked.push('getting-warmed-up');
      }

      // Dedicated Learner — 10 sets
      if (
        state.profile.totalSetsCompleted + 1 >= 10 &&
        !state.achievements.includes('ten-sets')
      ) {
        if (unlockAchievement('ten-sets')) newlyUnlocked.push('ten-sets');
      }

      // Perfect Set — all 5 score 85+
      if (
        setResult.exerciseResults.every((r) => r.scoring.overall >= 85) &&
        !state.achievements.includes('perfect-set')
      ) {
        if (unlockAchievement('perfect-set')) newlyUnlocked.push('perfect-set');
      }

      // One-Shot Wonder — 95+ on Hallucination Mode
      if (
        setResult.difficulty === 'hard' &&
        setResult.exerciseResults.some((r) => r.scoring.overall >= 95) &&
        !state.achievements.includes('one-shot-wonder')
      ) {
        if (unlockAchievement('one-shot-wonder')) newlyUnlocked.push('one-shot-wonder');
      }

      // Speedrunner — full set in under 3 minutes
      if (
        timeSpentSeconds < 180 &&
        !state.achievements.includes('speedrunner')
      ) {
        if (unlockAchievement('speedrunner')) newlyUnlocked.push('speedrunner');
      }

      // Night Owl — between midnight and 5am
      const hour = new Date().getHours();
      if (
        hour >= 0 && hour < 5 &&
        !state.achievements.includes('night-owl')
      ) {
        if (unlockAchievement('night-owl')) newlyUnlocked.push('night-owl');
      }

      // Difficulty Climber — all 3 difficulties
      const diffs = new Set([...state.profile.difficultiesCompleted, setResult.difficulty]);
      if (
        diffs.size >= 3 &&
        !state.achievements.includes('difficulty-climber')
      ) {
        if (unlockAchievement('difficulty-climber')) newlyUnlocked.push('difficulty-climber');
      }

      // Genre Bender — 5+ categories
      if (
        state.profile.categoriesPlayed.length >= 5 &&
        !state.achievements.includes('genre-bender')
      ) {
        if (unlockAchievement('genre-bender')) newlyUnlocked.push('genre-bender');
      }

      // Framework Collector — all frameworks used
      if (
        state.profile.frameworksUsed.length >= 2 &&
        !state.achievements.includes('framework-collector')
      ) {
        if (unlockAchievement('framework-collector')) newlyUnlocked.push('framework-collector');
      }

      // Comeback Kid — 85+ after previously below 50
      if (
        state.profile.scoreHistory.some((s) => s < 50) &&
        setResult.overallScore >= 85 &&
        !state.achievements.includes('comeback-kid')
      ) {
        if (unlockAchievement('comeback-kid')) newlyUnlocked.push('comeback-kid');
      }

      // Streak badges
      const streak = state.streak.currentStreak;
      if (streak >= 7 && !state.achievements.includes('daily-driver')) {
        if (unlockAchievement('daily-driver')) newlyUnlocked.push('daily-driver');
      }
      if (streak >= 30 && !state.achievements.includes('prompt-machine')) {
        if (unlockAchievement('prompt-machine')) newlyUnlocked.push('prompt-machine');
      }
      if (streak >= 100 && !state.achievements.includes('centurion')) {
        if (unlockAchievement('centurion')) newlyUnlocked.push('centurion');
      }

      return newlyUnlocked;
    },
    [state, unlockAchievement]
  );

  const getAchievement = useCallback((id: string): Achievement | undefined => {
    return achievements.find((a) => a.id === id);
  }, []);

  const getVisibleAchievements = useCallback((): Achievement[] => {
    return achievements.filter(
      (a) => !a.isHidden || state.achievements.includes(a.id)
    );
  }, [state.achievements]);

  return {
    unlockedIds: state.achievements,
    checkAfterExercise,
    checkAfterSet,
    getAchievement,
    getVisibleAchievements,
    allAchievements: achievements,
  };
}
