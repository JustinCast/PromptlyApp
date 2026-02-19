import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import type { Track } from '@/types';
import tracksData from '@/data/tracks.json';

const tracks = tracksData as unknown as Track[];

// ─── Scoring weights ───
const WEIGHTS: Record<string, Record<string, number>> = {
  'goal:content': {
    'co-star': 3, 'bab': 3, 'scqa': 3, 'crispe': 3, 'create': 3, 'risen': 3,
    'role-prompting': 2, 'rtf': 2,
  },
  'goal:reasoning': {
    'chain-of-thought': 3, 'tree-of-thought': 3, 'self-consistency': 3,
    'least-to-most': 3, 'graph-of-thought': 2,
  },
  'goal:agents': {
    'react': 3, 'reflexion': 3, 'prompt-chaining': 3, 'graph-of-thought': 2,
  },
  'goal:quick': {
    'zero-shot': 3, 'few-shot': 3, 'role-prompting': 3, 'rtf': 3,
  },
  'goal:optimize': {
    'meta-prompting': 3, 'reflexion': 3, 'self-consistency': 2, 'prompt-chaining': 2,
  },

  'complexity:simple': {
    'zero-shot': 2, 'rtf': 2, 'role-prompting': 2, 'bab': 2, 'few-shot': 1,
  },
  'complexity:moderate': {
    'few-shot': 2, 'co-star': 2, 'risen': 2, 'scqa': 2, 'chain-of-thought': 2,
    'crispe': 1, 'create': 1,
  },
  'complexity:complex': {
    'tree-of-thought': 2, 'graph-of-thought': 2, 'prompt-chaining': 2,
    'least-to-most': 2, 'self-consistency': 2, 'meta-prompting': 1,
  },

  'examples:yes': {
    'few-shot': 2, 'create': 2, 'self-consistency': 2, 'crispe': 2,
  },
  'examples:no': {
    'zero-shot': 2, 'co-star': 2, 'risen': 2, 'rtf': 2, 'role-prompting': 1,
  },
};

interface WizardStep {
  id: string;
  question: string;
  subtitle: string;
  options: { key: string; label: string; description: string; icon: string }[];
}

const STEPS: WizardStep[] = [
  {
    id: 'goal',
    question: 'What are you trying to do?',
    subtitle: 'Pick the category that best fits your task.',
    options: [
      { key: 'content', label: 'Write content', description: 'Marketing, emails, reports, blog posts', icon: '✍️' },
      { key: 'reasoning', label: 'Solve a problem', description: 'Math, logic, analysis, multi-step reasoning', icon: '🧩' },
      { key: 'agents', label: 'Build an agent', description: 'Tool use, autonomous workflows, retrieval', icon: '🤖' },
      { key: 'quick', label: 'Quick results', description: 'Simple tasks, classification, translation', icon: '⚡' },
      { key: 'optimize', label: 'Optimize prompts', description: 'Improve existing prompts, A/B test', icon: '🔧' },
    ],
  },
  {
    id: 'complexity',
    question: 'How complex is the task?',
    subtitle: 'Think about the number of steps or decisions involved.',
    options: [
      { key: 'simple', label: 'Simple', description: 'One-step, clear instructions', icon: '🟢' },
      { key: 'moderate', label: 'Moderate', description: 'Needs some structure or multiple parts', icon: '🟡' },
      { key: 'complex', label: 'Complex', description: 'Multi-step, requires planning or iteration', icon: '🔴' },
    ],
  },
  {
    id: 'examples',
    question: 'Do you have examples of desired output?',
    subtitle: 'Examples help the model learn the pattern you want.',
    options: [
      { key: 'yes', label: 'Yes, I have examples', description: 'I can provide input-output pairs', icon: '📋' },
      { key: 'no', label: 'No examples', description: 'I only have the task description', icon: '📝' },
    ],
  },
];

export function DecisionTree() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showResults, setShowResults] = useState(false);

  const handleSelect = useCallback(
    (stepId: string, optionKey: string) => {
      const next = { ...answers, [stepId]: optionKey };
      setAnswers(next);

      if (currentStep < STEPS.length - 1) {
        setCurrentStep((s) => s + 1);
      } else {
        setShowResults(true);
      }
    },
    [answers, currentStep],
  );

  const handleBack = useCallback(() => {
    if (showResults) {
      setShowResults(false);
    } else if (currentStep > 0) {
      setCurrentStep((s) => s - 1);
    }
  }, [currentStep, showResults]);

  const handleReset = useCallback(() => {
    setCurrentStep(0);
    setAnswers({});
    setShowResults(false);
  }, []);

  const recommendations = useMemo(() => {
    if (!showResults) return [];

    const scores: Record<string, number> = {};

    for (const [stepId, choice] of Object.entries(answers)) {
      const weightKey = `${stepId}:${choice}`;
      const w = WEIGHTS[weightKey];
      if (!w) continue;
      for (const [techId, pts] of Object.entries(w)) {
        scores[techId] = (scores[techId] ?? 0) + pts;
      }
    }

    const sorted = Object.entries(scores)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3);

    return sorted.map(([techId, matchScore]) => {
      for (const track of tracks) {
        const lesson = track.lessons.find((l) => l.id === techId);
        if (lesson) return { lesson, track, matchScore };
      }
      return null;
    }).filter(Boolean) as { lesson: (typeof tracks)[0]['lessons'][0]; track: Track; matchScore: number }[];
  }, [answers, showResults]);

  const maxScore = recommendations[0]?.matchScore ?? 1;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-text-primary sm:text-2xl">
          Which technique should I use?
        </h2>
        <p className="mt-1 text-base text-text-secondary">
          Answer 3 quick questions and get a personalized recommendation.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-bg-card p-5 sm:p-8">
        {/* Step dots */}
        {!showResults && (
          <div className="mb-6 flex items-center justify-center gap-2">
            {STEPS.map((s, i) => (
              <div
                key={s.id}
                className={`h-2.5 rounded-full transition-all ${
                  i < currentStep
                    ? 'w-2.5 bg-score-green'
                    : i === currentStep
                    ? 'w-8 bg-accent'
                    : 'w-2.5 bg-bg-card-alt'
                }`}
              />
            ))}
          </div>
        )}

        <AnimatePresence mode="wait">
          {!showResults ? (
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.2 }}
            >
              <div className="mb-5 text-center">
                <h3 className="text-xl font-semibold text-text-primary sm:text-2xl">
                  {STEPS[currentStep].question}
                </h3>
                <p className="mt-1.5 text-base text-text-muted">
                  {STEPS[currentStep].subtitle}
                </p>
              </div>

              <div className="space-y-2.5">
                {STEPS[currentStep].options.map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => handleSelect(STEPS[currentStep].id, opt.key)}
                    className={`group w-full rounded-lg border p-4 text-left transition-all sm:p-5 ${
                      answers[STEPS[currentStep].id] === opt.key
                        ? 'border-accent bg-accent/5'
                        : 'border-border hover:border-border-hover hover:bg-bg-card-alt'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{opt.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-lg font-medium text-text-primary">{opt.label}</p>
                        <p className="text-base text-text-muted">{opt.description}</p>
                      </div>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5"
                      >
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  </button>
                ))}
              </div>

              {currentStep > 0 && (
                <button
                  onClick={handleBack}
                  className="mt-5 text-base text-text-muted hover:text-text-secondary"
                >
                  &larr; Back
                </button>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="results"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25 }}
            >
              <div className="mb-6 text-center">
                <h3 className="text-xl font-semibold text-text-primary sm:text-2xl">
                  Recommended Techniques
                </h3>
                <p className="mt-1.5 text-base text-text-muted">
                  Based on your answers, try these techniques:
                </p>
              </div>

              <div className="space-y-4">
                {recommendations.map(({ lesson, track, matchScore }, idx) => {
                  const pct = Math.round((matchScore / maxScore) * 100);

                  return (
                    <motion.div
                      key={lesson.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="overflow-hidden rounded-lg border border-border"
                    >
                      <div className="h-1" style={{ backgroundColor: track.color }} />
                      <div className="p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="mb-1.5 flex items-center gap-2">
                              <span className="text-xl font-bold text-accent">
                                #{idx + 1}
                              </span>
                              <span
                                className="rounded-full px-2.5 py-0.5 text-sm font-medium"
                                style={{
                                  backgroundColor: `${track.color}18`,
                                  color: track.color,
                                }}
                              >
                                {track.icon} {track.title}
                              </span>
                            </div>
                            <h4 className="text-lg font-semibold text-text-primary">{lesson.title}</h4>
                            <p className="mt-1 text-base text-text-secondary">
                              {lesson.summary}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <span className="font-mono text-sm text-text-muted">{pct}% match</span>
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-bg-card-alt">
                              <motion.div
                                className="h-full rounded-full bg-accent"
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.5, delay: idx * 0.1 + 0.2 }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 rounded-md border border-accent/15 bg-accent/5 px-4 py-3">
                          <p className="text-base leading-relaxed text-text-secondary">
                            <span className="font-semibold text-accent">Key: </span>
                            {lesson.theory.keyInsight}
                          </p>
                        </div>

                        <button
                          onClick={() => navigate(`/learn/${track.id}/${lesson.id}`)}
                          className="mt-4 w-full rounded-lg bg-accent/10 px-4 py-3 text-base font-medium text-accent transition-colors hover:bg-accent/20"
                        >
                          Start Lesson &rarr;
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-6 flex items-center justify-between">
                <button
                  onClick={handleBack}
                  className="text-base text-text-muted hover:text-text-secondary"
                >
                  &larr; Back
                </button>
                <button
                  onClick={handleReset}
                  className="text-base font-medium text-accent hover:text-accent/80"
                >
                  Start Over
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
