import type { Exercise, DailyChallenge } from '@/types';
import easyExercises from './easy.json';
import mediumExercises from './medium.json';
import hardExercises from './hard.json';
import dailyChallenges from '../daily.json';

export const exercises: Exercise[] = [
  ...(easyExercises as unknown as Exercise[]),
  ...(mediumExercises as unknown as Exercise[]),
  ...(hardExercises as unknown as Exercise[]),
];

export const exerciseMap = new Map<string, Exercise>(
  exercises.map((e) => [e.id, e])
);

export function getExerciseById(id: string): Exercise | undefined {
  return exerciseMap.get(id);
}

export function getExercisesByDifficulty(difficulty: string): Exercise[] {
  return exercises.filter((e) => e.difficulty === difficulty);
}

export function getExercisesByCategory(category: string): Exercise[] {
  return exercises.filter((e) => e.category === category);
}

export function getExercisesByType(type: string): Exercise[] {
  return exercises.filter((e) => e.type === type);
}

export function getDailyChallenge(date?: string): DailyChallenge | undefined {
  const targetDate = date || new Date().toISOString().split('T')[0];
  return (dailyChallenges as DailyChallenge[]).find((d) => d.date === targetDate);
}

export function getRandomExerciseSet(
  difficulty: string,
  count: number = 5
): Exercise[] {
  const pool = getExercisesByDifficulty(difficulty);
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export { dailyChallenges };
