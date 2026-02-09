import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useGame } from '@/context/GameContext';
import { useStreak } from '@/hooks/useStreak';
import { getRankFromXP, getXPProgress } from '@/lib/scoring';
import { getDailyChallenge, getRandomExerciseSet } from '@/data/exercises';
import { Button } from '@/components/shared/Button';
import { ProgressBar } from '@/components/shared/ProgressBar';
import type { Difficulty } from '@/types';
import { DIFFICULTY_LABELS, DIFFICULTY_EMOJI, DIFFICULTY_COLORS } from '@/types';
import frameworksData from '@/data/frameworks.json';
import type { Framework } from '@/types';

const frameworks = frameworksData as Framework[];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

export function HomePage() {
  const navigate = useNavigate();
  const { state, dispatch } = useGame();
  const { currentStreak, isStreakActive, completedToday, shields } = useStreak();
  const rank = getRankFromXP(state.profile.totalXP);
  const xpProgress = getXPProgress(state.profile.totalXP);

  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('medium');
  const [selectedFramework, setSelectedFramework] = useState(state.settings.preferredFramework);

  const dailyChallenge = getDailyChallenge();
  const dailyCompleted = dailyChallenge
    ? state.dailyCompletedDates.includes(dailyChallenge.date)
    : false;

  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

  const startPractice = () => {
    const exercises = getRandomExerciseSet(selectedDifficulty, 5);
    dispatch({
      type: 'START_SET',
      payload: {
        difficulty: selectedDifficulty,
        framework: selectedFramework,
        exerciseIds: exercises.map((e) => e.id),
        isDaily: false,
      },
    });
    navigate('/play');
  };

  const startDaily = () => {
    if (!dailyChallenge) return;
    dispatch({
      type: 'START_SET',
      payload: {
        difficulty: dailyChallenge.difficulty,
        framework: selectedFramework,
        exerciseIds: dailyChallenge.exerciseIds,
        isDaily: true,
      },
    });
    navigate('/play');
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Greeting */}
      <motion.div variants={item} className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            {getGreeting()}
          </h1>
          <p className="mt-1 text-text-secondary">
            Ready to sharpen your prompt skills?
          </p>
        </div>
        {currentStreak > 0 && (
          <motion.div
            className="flex flex-col items-center rounded-xl border border-border bg-bg-card px-4 py-3"
            animate={isStreakActive ? { borderColor: ['#262626', '#f59e0b40', '#262626'] } : {}}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <motion.span
              className="text-2xl"
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              🔥
            </motion.span>
            <span className="font-mono text-lg font-bold text-score-orange">{currentStreak}</span>
            <span className="text-xs text-text-muted">day streak</span>
            {shields > 0 && (
              <span className="mt-1 text-xs text-text-muted">🛡️ ×{shields}</span>
            )}
          </motion.div>
        )}
      </motion.div>

      {/* Stats Row */}
      <motion.div variants={item} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Rank" value={rank.title} sub={`Level ${rank.level}`} />
        <StatCard label="Total XP" value={state.profile.totalXP.toLocaleString()} sub={
          <ProgressBar value={xpProgress.percentage} height="h-1" />
        } />
        <StatCard label="Sets Completed" value={state.profile.totalSetsCompleted.toString()} />
        <StatCard label="Avg Score" value={
          state.profile.averageScore > 0 ? `${state.profile.averageScore}` : '—'
        } />
      </motion.div>

      {/* Daily Challenge */}
      {dailyChallenge && (
        <motion.div
          variants={item}
          className="relative overflow-hidden rounded-2xl border border-border bg-bg-card p-5"
        >
          <div className="absolute right-0 top-0 rounded-bl-xl bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
            Daily Challenge
          </div>
          <h2 className="font-display text-lg font-semibold">Today's Challenge</h2>
          <p className="mt-1 text-sm text-text-secondary">
            5 exercises at {DIFFICULTY_LABELS[dailyChallenge.difficulty]} difficulty. Same set for everyone today.
          </p>
          <div className="mt-4">
            {dailyCompleted ? (
              <div className="flex items-center gap-2 text-sm text-score-green">
                <span>✓</span> Completed today
              </div>
            ) : (
              <Button onClick={startDaily}>
                Play Daily Challenge
              </Button>
            )}
          </div>
        </motion.div>
      )}

      {/* Practice Mode */}
      <motion.div variants={item} className="rounded-2xl border border-border bg-bg-card p-5">
        <h2 className="font-display text-lg font-semibold">Practice Mode</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Pick your difficulty and framework, then tackle 5 exercises.
        </p>

        {/* Difficulty Selection — compact segmented control */}
        <div className="mt-4">
          <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-text-muted">
            Difficulty
          </label>
          <div className="relative inline-flex rounded-full border border-border bg-bg-card-alt p-0.5">
            {difficulties.map((d) => {
              const isSelected = selectedDifficulty === d;
              // WCAG AA: use dark text on colored backgrounds for ≥4.5:1 contrast
              const selectedStyles: Record<Difficulty, { bg: string; text: string }> = {
                easy:   { bg: '#22c55e', text: '#052e16' },
                medium: { bg: '#f59e0b', text: '#451a03' },
                hard:   { bg: '#ef4444', text: '#fff' },
              };
              return (
                <button
                  key={d}
                  onClick={() => setSelectedDifficulty(d)}
                  className={`relative z-10 flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                    isSelected ? 'shadow-sm' : 'text-text-secondary hover:text-text-primary'
                  }`}
                  style={
                    isSelected
                      ? { backgroundColor: selectedStyles[d].bg, color: selectedStyles[d].text }
                      : undefined
                  }
                >
                  <span className="text-[11px]">{DIFFICULTY_EMOJI[d]}</span>
                  <span>{DIFFICULTY_LABELS[d]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Framework Selection */}
        <div className="mt-4">
          <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-text-muted">
            Framework
          </label>
          <div className="flex gap-2">
            {frameworks.map((f) => (
              <button
                key={f.id}
                onClick={() => setSelectedFramework(f.id)}
                className={`rounded-xl border px-4 py-2 text-sm transition-all ${
                  selectedFramework === f.id
                    ? 'border-accent bg-accent/10 text-text-primary'
                    : 'border-border bg-bg-card-alt text-text-secondary hover:border-border-hover'
                }`}
              >
                <span className="font-mono font-medium">{f.acronym}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <Button onClick={startPractice} size="lg" fullWidth>
            Start Practice Set
          </Button>
        </div>
      </motion.div>

      {/* Quick Links */}
      <motion.div variants={item} className="grid grid-cols-2 gap-3">
        <button
          onClick={() => navigate('/achievements')}
          className="rounded-xl border border-border bg-bg-card p-4 text-left transition-colors hover:border-border-hover"
        >
          <span className="text-2xl">🏆</span>
          <div className="mt-2 text-sm font-medium">Achievements</div>
          <div className="text-xs text-text-muted">
            {state.achievements.length} unlocked
          </div>
        </button>
        <a
          href="https://promptly.app"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-xl border border-border bg-bg-card p-4 text-left transition-colors hover:border-border-hover"
        >
          <span className="text-2xl">🚀</span>
          <div className="mt-2 text-sm font-medium">Promptly Extension</div>
          <div className="text-xs text-text-muted">
            Get the Cursor extension
          </div>
        </a>
      </motion.div>
    </motion.div>
  );
}

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-bg-card p-3">
      <div className="text-xs text-text-muted">{label}</div>
      <div className="mt-1 font-mono text-lg font-semibold text-text-primary">{value}</div>
      {sub && <div className="mt-1">{typeof sub === 'string' ? <span className="text-xs text-text-muted">{sub}</span> : sub}</div>}
    </div>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 5) return 'Burning the midnight oil';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Late night session';
}
