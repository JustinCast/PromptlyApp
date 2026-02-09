import { useMemo } from 'react';
import { useGame } from '@/context/GameContext';

export function useStreak() {
  const { state, dispatch } = useGame();
  const { streak } = state;

  const isStreakActive = useMemo(() => {
    if (!streak.lastCompletionDate) return false;
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    return streak.lastCompletionDate === today || streak.lastCompletionDate === yesterdayStr;
  }, [streak.lastCompletionDate]);

  const completedToday = useMemo(() => {
    if (!streak.lastCompletionDate) return false;
    return streak.lastCompletionDate === new Date().toISOString().split('T')[0];
  }, [streak.lastCompletionDate]);

  const updateStreak = () => {
    dispatch({ type: 'UPDATE_STREAK' });
  };

  const nextMilestone = useMemo(() => {
    const milestones = [7, 30, 100, 365];
    return milestones.find((m) => m > streak.currentStreak) || null;
  }, [streak.currentStreak]);

  return {
    ...streak,
    isStreakActive,
    completedToday,
    updateStreak,
    nextMilestone,
  };
}
