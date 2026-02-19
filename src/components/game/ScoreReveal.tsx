import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Exercise, ScoringResult } from '@/types';
import { ScoreDisplay } from '@/components/shared/ScoreDisplay';
import { ProgressBar } from '@/components/shared/ProgressBar';
import { getScoreColorClass } from '@/lib/scoring';

interface ScoreRevealProps {
  result: ScoringResult;
  exercise: Exercise;
  userPrompt: string;
  xpEarned: number;
  isLastExercise: boolean;
  onNext: () => void;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function ScoreReveal({ result, exercise, userPrompt, xpEarned, isLastExercise, onNext }: ScoreRevealProps) {
  const [hoveredDimension, setHoveredDimension] = useState<string | null>(null);

  const dimensions = Object.entries(result.scores).map(([key, value]) => ({
    key,
    label: capitalize(key),
    value,
  }));

  const tips = result.dimension_tips;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Exercise scenario */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="rounded-xl border border-border bg-bg-card p-4"
      >
        <h3 className="mb-2 text-sm font-medium uppercase tracking-wider text-text-muted">
          Exercise
        </h3>
        <p className="text-base leading-relaxed text-text-secondary">
          {exercise.scenario}
        </p>
        {exercise.constraint && (
          <span className="mt-2 inline-block rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-sm font-medium text-accent">
            {exercise.constraint}
          </span>
        )}
      </motion.div>

      {/* User's prompt */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="rounded-xl border border-border bg-bg-card p-4"
      >
        <h3 className="mb-2 text-sm font-medium uppercase tracking-wider text-text-muted">
          Your Prompt
        </h3>
        <p className="whitespace-pre-wrap font-mono text-base leading-relaxed text-text-secondary">
          {userPrompt}
        </p>
      </motion.div>

      {/* Score + CICS bars */}
      <div className="rounded-xl border border-border bg-bg-card p-4">
        <div className="flex items-center justify-between">
          <div>
            <ScoreDisplay score={result.overall} size="lg" animated />
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="mt-1 text-sm text-accent"
            >
              +{xpEarned} XP
            </motion.div>
          </div>

          {/* Dimension bars */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="w-48 space-y-2"
          >
            {dimensions.map((dim, i) => (
              <motion.div
                key={dim.key}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + i * 0.1 }}
                className="group relative cursor-pointer"
                onMouseEnter={() => setHoveredDimension(dim.key)}
                onMouseLeave={() => setHoveredDimension(null)}
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1 text-text-secondary transition-colors group-hover:text-text-primary">
                    {dim.label}
                    <svg className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-60" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm0 11a1 1 0 110-2 1 1 0 010 2zm1-3.5a.5.5 0 01-1 0v-.25a1.75 1.75 0 10-1.75-1.75.5.5 0 01-1 0A2.75 2.75 0 118 9v.5z"/>
                    </svg>
                  </span>
                  <span className={`font-mono font-semibold ${getScoreColorClass(dim.value * 10)}`}>
                    {dim.value}/10
                  </span>
                </div>
                <ProgressBar
                  value={dim.value}
                  max={10}
                  color={dim.value >= 8.5 ? 'bg-score-green' : dim.value >= 6 ? 'bg-score-orange' : 'bg-score-red'}
                  height="h-1.5"
                />
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Dimension tip tooltip - shows below the score card */}
        <AnimatePresence>
          {hoveredDimension && tips && (
            <motion.div
              key={hoveredDimension}
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="rounded-lg border border-white/20 bg-white p-3">
                <div className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-accent">
                  <span>💡</span>
                  <span className="capitalize">{hoveredDimension}</span>
                  <span className="font-normal text-neutral-500">— How to improve</span>
                </div>
                <p className="text-base leading-relaxed text-neutral-800">
                  {tips[hoveredDimension] || `Try improving the ${hoveredDimension} dimension of your prompt.`}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Feedback */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="rounded-xl border border-border bg-bg-card-alt p-4"
      >
        <p className="text-base text-text-secondary">{result.feedback}</p>
      </motion.div>

      {/* Next button */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
      >
        <button
          onClick={onNext}
          className="w-full rounded-xl bg-accent/10 py-3 text-base font-medium text-accent transition-colors hover:bg-accent/20"
        >
          {isLastExercise ? 'View Results →' : 'Next Exercise →'}
        </button>
      </motion.div>
    </motion.div>
  );
}
