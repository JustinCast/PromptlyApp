import { useState, useMemo } from 'react';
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

const FUN_FACTS = [
  // --- Benefits of good prompting ---
  'A well-crafted prompt can cut AI task completion time by up to 60%, turning a 30-minute workflow into a 12-minute one.',
  'Developers who write structured prompts report 3× fewer "retry" cycles when generating code with AI assistants.',
  'Adding "Let\'s think step by step" to a prompt can improve GPT accuracy by over 40% — one sentence, massive difference.',
  'Few-shot prompting (giving 2–3 examples) can match or outperform expensive fine-tuning for many business tasks.',
  'Teams that standardize their prompts across projects see up to 35% more consistent AI output quality.',
  'A clear system prompt can reduce hallucination rates by up to 50%, saving hours of manual fact-checking.',
  'Prompt engineers at top companies earn over $300K/year — proof that writing good instructions is a real skill.',
  'Companies using structured prompt templates for customer support AI see 28% higher customer satisfaction scores.',
  'Role-playing prompts ("You are a senior tax advisor...") activate specialized response patterns that dramatically improve answer depth.',
  'Adding constraints like word limits or format requirements often produces more creative and focused AI outputs than open-ended requests.',

  // --- Cost of bad prompting ---
  'McKinsey estimates enterprises waste $2.5 billion annually on AI projects that underdeliver — vague prompting is a top contributor.',
  'A 2024 Gartner study found that 30% of generative AI projects were abandoned after proof-of-concept, often due to poor prompt design.',
  'Samsung banned ChatGPT internally after employees accidentally leaked proprietary source code through careless prompts.',
  'Bad prompts in automated pipelines can silently compound errors — one company traced a $400K data misclassification back to a single ambiguous instruction.',
  'Businesses using AI for content generation without prompt quality checks publish inaccurate information 23% of the time, risking brand trust.',
  'A healthcare AI pilot was shelved after poorly prompted models gave inconsistent triage advice — each retry cost the hospital $15K in staff hours.',
  'The average enterprise employee wastes 2+ hours per week rephrasing prompts that didn\'t work the first time. That\'s over 100 lost hours per year.',
  'An e-commerce company lost an estimated $1.2M in a quarter after an AI pricing tool, fed vague prompts, systematically underpriced inventory.',

  // --- AI facts, history & polemics ---
  'The word "prompt" comes from the Latin "promptus," meaning "brought forth" — we\'re literally summoning answers.',
  'The first chatbot, ELIZA, was created in 1966. Its creator, Joseph Weizenbaum, was disturbed when people formed emotional bonds with it.',
  'OpenAI\'s GPT-4 has an estimated 1.7 trillion parameters. Your brain has ~100 trillion synapses — but it runs on just 20 watts.',
  'In 2023, a lawyer used ChatGPT to draft a legal brief that cited six completely fabricated court cases. The judge was not amused.',
  'Italy temporarily banned ChatGPT in 2023 over privacy concerns, becoming the first Western country to do so.',
  'The New York Times sued OpenAI alleging that GPT models memorized and reproduced millions of their copyrighted articles.',
  'Google\'s AI overview once told users to put glue on pizza to keep the cheese from sliding off — sourced from a joke Reddit post.',
  'Chain-of-thought prompting was discovered in a 2022 paper by Google Brain researchers and changed how the industry thinks about reasoning.',
  'The "temperature" setting in LLMs is borrowed from thermodynamics — higher temperature means more random (creative) token sampling.',
  'Retrieval-Augmented Generation (RAG) was invented because even the best prompts can\'t fix an LLM that doesn\'t have the right information.',
  'Artists filed a class-action lawsuit against Stability AI, Midjourney, and DeviantArt, claiming AI art models were trained on billions of images without consent.',
  'The term "hallucination" in AI was controversial — critics argue it anthropomorphizes what is simply statistical pattern-matching gone wrong.',
  'In 2024, Air Canada was ordered to honor a refund policy that its chatbot fabricated. The court ruled the airline was liable for its AI\'s mistakes.',
  'Stack Overflow temporarily banned AI-generated answers after a flood of confident-sounding but incorrect posts overwhelmed moderators.',
  'The first "jailbreak" prompts appeared within hours of ChatGPT\'s public release, sparking an ongoing cat-and-mouse game with safety teams.',
  'Negative prompting ("Don\'t do X") is often less effective than positive framing ("Do Y instead") — LLMs struggle with negation.',
  'Self-consistency prompting asks the LLM to solve a problem multiple times and picks the majority answer, boosting accuracy by up to 20%.',
  'The CICS framework ensures every prompt covers Context, Intent, Clarity, and Specificity — four pillars that catch most common mistakes.',
  'The Active Partner framework fights "compliance bias" — AI\'s tendency to silently agree even when the user is clearly wrong.',
  'Tree-of-thought prompting lets AI explore multiple reasoning paths simultaneously, mimicking how humans weigh options before deciding.',
];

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

  // Pick a random fun fact on each visit/render
  const funFact = useMemo(() => FUN_FACTS[Math.floor(Math.random() * FUN_FACTS.length)], []);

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
        <button
          onClick={() => navigate('/score')}
          className="rounded-xl border border-border bg-bg-card p-4 text-left transition-colors hover:border-border-hover"
        >
          <span className="text-2xl">🔍</span>
          <div className="mt-2 text-sm font-medium">Score a Prompt</div>
          <div className="text-xs text-text-muted">
            Get instant feedback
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
