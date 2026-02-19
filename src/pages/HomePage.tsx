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
import { DIFFICULTY_LABELS, DIFFICULTY_COLORS } from '@/types';
import frameworksData from '@/data/frameworks.json';
import tracksData from '@/data/tracks.json';
import type { Framework, Track } from '@/types';

const frameworks = frameworksData as Framework[];
const tracks = tracksData as unknown as Track[];

const FUN_FACTS = [
  'A well-crafted prompt can cut AI task completion time by up to 60%.',
  'Developers who write structured prompts report 3x fewer "retry" cycles with AI assistants.',
  'Adding "Let\'s think step by step" to a prompt can improve GPT accuracy by over 40%.',
  'Few-shot prompting (giving 2-3 examples) can match or outperform expensive fine-tuning.',
  'Teams that standardize their prompts see up to 35% more consistent AI output quality.',
  'A clear system prompt can reduce hallucination rates by up to 50%.',
  'Companies using structured prompt templates see 28% higher customer satisfaction scores.',
  'Role-playing prompts activate specialized response patterns that improve answer depth.',
  'Adding constraints like word limits often produces more creative and focused AI outputs.',
  'McKinsey estimates enterprises waste $2.5 billion annually on AI projects — vague prompting is a top contributor.',
  'Samsung banned ChatGPT internally after employees leaked source code through careless prompts.',
  'The average enterprise employee wastes 2+ hours per week rephrasing prompts that didn\'t work.',
  'Chain-of-thought prompting was discovered in a 2022 paper by Google Brain.',
  'The CICS framework covers Context, Intent, Clarity, and Specificity — four pillars that catch most mistakes.',
  'Negative prompting is often less effective than positive framing — LLMs struggle with negation.',
  'Self-consistency prompting picks the majority answer across multiple runs, boosting accuracy by up to 20%.',
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

/* ─── SVG icon components ─── */
const StreakIcon = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-score-orange">
    <path d="M12 2c0 4-4 6-4 10a4 4 0 0 0 8 0c0-4-4-6-4-10z" fill="currentColor" opacity="0.2" />
    <path d="M12 2c0 4-4 6-4 10a4 4 0 0 0 8 0c0-4-4-6-4-10z" />
  </svg>
);

const TrophyIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-score-orange">
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </svg>
);

const EyeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-accent">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
  </svg>
);

// Pick once at module load — pure at render time
const funFact = FUN_FACTS[Math.floor(Math.random() * FUN_FACTS.length)];

export function HomePage() {
  const navigate = useNavigate();
  const { state, dispatch } = useGame();
  const { currentStreak, shields } = useStreak();
  const rank = getRankFromXP(state.profile.totalXP);
  const xpProgress = getXPProgress(state.profile.totalXP);

  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('medium');
  const [selectedFramework, setSelectedFramework] = useState(state.settings.preferredFramework);

  const dailyChallenge = getDailyChallenge();
  const dailyCompleted = dailyChallenge
    ? state.dailyCompletedDates.includes(dailyChallenge.date)
    : false;

  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

  const totalLessons = tracks.reduce((sum, t) => sum + t.lessons.length, 0);
  const completedLessons = state.learningProgress.completedLessons.length;
  const learningPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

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
      <motion.div variants={item} className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            {getGreeting()}
          </h1>
          <p className="mt-1 text-base text-text-secondary sm:text-lg">
            Ready to sharpen your prompt skills?
          </p>
        </div>
        {currentStreak > 0 && (
          <div className="flex shrink-0 flex-col items-center rounded-xl border border-border bg-bg-card px-3 py-2 sm:px-4 sm:py-3">
            <StreakIcon size={20} />
            <span className="mt-1 font-mono text-base font-bold text-score-orange sm:text-lg">{currentStreak}</span>
            <span className="text-xs text-text-muted sm:text-sm">day streak</span>
            {shields > 0 && (
              <span className="mt-1 text-xs text-text-muted sm:text-sm">{shields} shield{shields > 1 ? 's' : ''}</span>
            )}
          </div>
        )}
      </motion.div>

      {/* Fun Fact */}
      <motion.div
        variants={item}
        className="rounded-xl border border-border bg-bg-card-alt px-5 py-4"
      >
        <p className="text-base leading-relaxed text-text-secondary">
          <span className="mr-1.5 font-semibold text-accent">Did you know?</span>
          {funFact}
        </p>
      </motion.div>

      {/* Stats Row */}
      <motion.div variants={item} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Rank" value={rank.title} sub={`Level ${rank.level}`} />
        <StatCard label="Total XP" value={state.profile.totalXP.toLocaleString()} sub={
          <ProgressBar value={xpProgress.percentage} height="h-1" />
        } />
        <StatCard label="Sets Completed" value={state.profile.totalSetsCompleted.toString()} />
        <StatCard label="Avg Score" value={
          state.profile.averageScore > 0 ? `${state.profile.averageScore}` : '\u2014'
        } />
      </motion.div>

      {/* Learning Paths Banner */}
      <motion.div
        variants={item}
        onClick={() => navigate('/learn')}
        className="group relative overflow-hidden rounded-2xl border border-accent/20 bg-gradient-to-r from-accent/5 via-accent/10 to-purple/5 p-4 transition-all hover:border-accent/40 hover:shadow-lg hover:shadow-accent/5 cursor-pointer sm:p-5"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1">
            <div className="mb-1 text-sm font-medium uppercase tracking-wider text-accent">
              Learning Paths
            </div>
            <h2 className="font-display text-lg font-semibold sm:text-xl">
              Master prompt engineering, one lesson at a time
            </h2>
            <p className="mt-1 text-sm text-text-secondary sm:text-base">
              {completedLessons === 0
                ? `${totalLessons} structured lessons across ${tracks.length} tracks. Start from the basics and work your way up.`
                : `You've completed ${completedLessons} of ${totalLessons} lessons. Keep going!`}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-accent/10 sm:w-32">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{ width: `${Math.max(learningPct, 2)}%` }}
                />
              </div>
              <span className="text-sm font-medium text-text-muted">{learningPct}% complete</span>
            </div>
            <div className="mt-4">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-base font-medium text-white transition-colors group-hover:bg-accent-hover">
                {completedLessons === 0 ? 'Start learning' : 'Continue learning'}
                <ArrowRightIcon />
              </span>
            </div>
          </div>
          {/* Decorative track list */}
          <div className="hidden shrink-0 sm:block">
            <div className="flex flex-col gap-1.5 opacity-60">
              {tracks.slice(0, 3).map((t, i) => (
                <div key={t.id} className="flex items-center gap-2 rounded-lg bg-bg-card/60 px-3 py-1.5 text-sm text-text-muted">
                  <span className="font-mono text-accent" style={{ opacity: 1 - i * 0.2 }}>{String(i + 1).padStart(2, '0')}</span>
                  <span className="truncate">{t.title}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Daily Challenge */}
      {dailyChallenge && (
        <motion.div
          variants={item}
          className="relative overflow-hidden rounded-2xl border border-border bg-bg-card p-5"
        >
          <div className="absolute right-0 top-0 rounded-bl-xl bg-accent/10 px-3 py-1 text-sm font-medium text-accent">
            Daily Challenge
          </div>
          <h2 className="font-display text-lg font-semibold">Today's Challenge</h2>
          <p className="mt-1 text-base text-text-secondary">
            5 exercises at {DIFFICULTY_LABELS[dailyChallenge.difficulty]} difficulty. Same set for everyone today.
          </p>
          <div className="mt-4">
            {dailyCompleted ? (
              <div className="flex items-center gap-2 text-base text-score-green">
                <CheckIcon /> Completed today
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
        <p className="mt-1 text-base text-text-secondary">
          Pick your difficulty and framework, then tackle 5 exercises.
        </p>

        {/* Difficulty Selection */}
        <div className="mt-4">
          <label className="mb-2 block text-sm font-medium uppercase tracking-wider text-text-muted">
            Difficulty
          </label>
          <div className="relative inline-flex flex-wrap rounded-full border border-border bg-bg-card-alt p-0.5">
            {difficulties.map((d) => {
              const isSelected = selectedDifficulty === d;
              const selectedStyles: Record<Difficulty, { bg: string; text: string }> = {
                easy:   { bg: '#22c55e', text: '#052e16' },
                medium: { bg: '#f59e0b', text: '#451a03' },
                hard:   { bg: '#ef4444', text: '#fff' },
              };
              return (
                <button
                  key={d}
                  onClick={() => setSelectedDifficulty(d)}
                  className={`relative z-10 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-all sm:px-4 ${
                    isSelected ? 'shadow-sm' : 'text-text-secondary hover:text-text-primary'
                  }`}
                  style={
                    isSelected
                      ? { backgroundColor: selectedStyles[d].bg, color: selectedStyles[d].text }
                      : undefined
                  }
                >
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: DIFFICULTY_COLORS[d] }}
                  />
                  <span>{DIFFICULTY_LABELS[d]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Framework Selection */}
        <div className="mt-4">
          <label className="mb-2 block text-sm font-medium uppercase tracking-wider text-text-muted">
            Framework
          </label>
          <div className="flex flex-wrap gap-2">
            {frameworks.map((f) => (
              <button
                key={f.id}
                onClick={() => setSelectedFramework(f.id)}
                className={`rounded-xl border px-4 py-2 text-base transition-all ${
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
      <motion.div variants={item} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          onClick={() => navigate('/achievements')}
          className="flex items-center gap-3 rounded-xl border border-border bg-bg-card p-4 text-left transition-colors hover:border-border-hover"
        >
          <div className="shrink-0"><TrophyIcon /></div>
          <div className="min-w-0">
            <div className="text-base font-medium">Achievements</div>
            <div className="text-sm text-text-muted">
              {state.achievements.length} unlocked
            </div>
          </div>
        </button>
        <button
          onClick={() => navigate('/score')}
          className="flex items-center gap-3 rounded-xl border border-border bg-bg-card p-4 text-left transition-colors hover:border-border-hover"
        >
          <div className="shrink-0"><EyeIcon /></div>
          <div className="min-w-0">
            <div className="text-base font-medium">Score a Prompt</div>
            <div className="text-sm text-text-muted">
              Get instant feedback
            </div>
          </div>
        </button>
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
      <div className="text-sm text-text-muted">{label}</div>
      <div className="mt-1 font-mono text-lg font-semibold text-text-primary">{value}</div>
      {sub && <div className="mt-1">{typeof sub === 'string' ? <span className="text-sm text-text-muted">{sub}</span> : sub}</div>}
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
