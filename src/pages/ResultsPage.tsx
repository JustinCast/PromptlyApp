import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '@/context/GameContext';
import { useStreak } from '@/hooks/useStreak';
import { useAchievements } from '@/hooks/useAchievements';
import { useToast } from '@/components/shared/Toast';
import { getRankFromXP, getScoreColorClass } from '@/lib/scoring';
import { generateEmojiGrid, copyToClipboard, getTwitterShareUrl } from '@/lib/share';
import { getExerciseById } from '@/data/exercises';
import { Button } from '@/components/shared/Button';
import { ScoreDisplay } from '@/components/shared/ScoreDisplay';
import { RadarChart } from '@/components/shared/RadarChart';
import { ProgressBar } from '@/components/shared/ProgressBar';
import { Confetti } from '@/components/shared/Confetti';
import type { CICSScores, SetResult } from '@/types';

export function ResultsPage() {
  const navigate = useNavigate();
  const { state } = useGame();
  const { currentStreak } = useStreak();
  const { checkAfterSet, getAchievement } = useAchievements();
  const { showToast } = useToast();

  const [showResults, setShowResults] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  // Get the last completed set
  const lastSet: SetResult | null = useMemo(() => {
    if (state.setHistory.length === 0) return null;
    return state.setHistory[state.setHistory.length - 1];
  }, [state.setHistory]);

  // Calculate CICS averages
  const cicsAverages = useMemo<CICSScores>(() => {
    if (!lastSet || lastSet.exerciseResults.length === 0) {
      return { context: 0, intent: 0, clarity: 0, specificity: 0 };
    }
    const results = lastSet.exerciseResults;
    return {
      context: Math.round(results.reduce((s, r) => s + r.scoring.scores.context, 0) / results.length * 10) / 10,
      intent: Math.round(results.reduce((s, r) => s + r.scoring.scores.intent, 0) / results.length * 10) / 10,
      clarity: Math.round(results.reduce((s, r) => s + r.scoring.scores.clarity, 0) / results.length * 10) / 10,
      specificity: Math.round(results.reduce((s, r) => s + r.scoring.scores.specificity, 0) / results.length * 10) / 10,
    };
  }, [lastSet]);

  // Check achievements on mount
  useEffect(() => {
    if (lastSet) {
      const totalTime = lastSet.exerciseResults.reduce((s, r) => s + r.timeSpentSeconds, 0);
      const newAchievements = checkAfterSet(lastSet, totalTime);
      newAchievements.forEach((id) => {
        const achievement = getAchievement(id);
        if (achievement) {
          showToast(`Achievement unlocked: ${achievement.title}`, achievement.icon, 4000);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Show results after animation
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowResults(true);
      if (lastSet && lastSet.overallScore >= 85) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 4000);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [lastSet]);

  const handleShare = async () => {
    if (!lastSet) return;
    const grid = generateEmojiGrid(lastSet, currentStreak, state.profile.totalXP);
    const success = await copyToClipboard(grid);
    if (success) {
      showToast('Copied to clipboard!', '📋');
    }
  };

  const handleShareTwitter = () => {
    if (!lastSet) return;
    const grid = generateEmojiGrid(lastSet, currentStreak, state.profile.totalXP);
    window.open(getTwitterShareUrl(grid), '_blank');
  };

  if (!lastSet) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <p className="text-text-muted">No results to show</p>
        <Button onClick={() => navigate('/')}>Go Home</Button>
      </div>
    );
  }

  const rank = getRankFromXP(state.profile.totalXP);

  return (
    <div className="mx-auto max-w-2xl">
      {showConfetti && <Confetti />}

      <AnimatePresence mode="wait">
        {!showResults ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex min-h-[50vh] flex-col items-center justify-center"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="text-center"
            >
              <div className="text-4xl">🧠</div>
              <p className="mt-3 font-display text-lg text-text-secondary">
                Calculating your results...
              </p>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6 pb-8"
          >
            {/* Overall Score */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center"
            >
              <h1 className="font-display text-xl font-bold text-text-secondary">
                {lastSet.overallScore >= 85
                  ? 'Outstanding!'
                  : lastSet.overallScore >= 70
                  ? 'Great work!'
                  : lastSet.overallScore >= 50
                  ? 'Good effort!'
                  : 'Keep practicing!'}
              </h1>
              <div className="mt-3 flex justify-center">
                <ScoreDisplay score={lastSet.overallScore} size="xl" />
              </div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1 }}
                className="mt-2 space-y-1"
              >
                <div className="font-mono text-sm text-accent">
                  +{lastSet.totalXP} XP earned
                </div>
                <div className="text-xs text-text-muted">
                  {rank.title} &bull; Level {rank.level}
                </div>
              </motion.div>
            </motion.div>

            {/* Radar Chart */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}
              className="flex justify-center rounded-2xl border border-border bg-bg-card p-6"
            >
              <RadarChart scores={cicsAverages} size={220} />
            </motion.div>

            {/* Share buttons (above exercises so user sees them) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="flex gap-2"
            >
              <Button onClick={handleShare} variant="secondary" fullWidth>
                📋 Copy Score Card
              </Button>
              <Button onClick={handleShareTwitter} variant="secondary" fullWidth>
                Share on 𝕏
              </Button>
            </motion.div>

            {/* Exercise-by-Exercise Breakdown */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="space-y-4"
            >
              <h2 className="font-display text-lg font-semibold">Exercise Breakdown</h2>

              {lastSet.exerciseResults.map((result, index) => {
                const exercise = getExerciseById(result.exerciseId);

                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 + index * 0.15 }}
                    className="rounded-2xl border border-border bg-bg-card"
                  >
                    {/* Exercise header with score */}
                    <div className="flex items-center justify-between border-b border-border p-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-card-alt font-mono text-sm font-bold">
                          {index + 1}
                        </span>
                        <div>
                          <div className="text-sm font-semibold capitalize">
                            {exercise?.category.replace('-', ' ') || 'Exercise'}
                          </div>
                          <div className="text-xs text-text-muted capitalize">
                            {exercise?.type || 'scenario'}
                          </div>
                        </div>
                      </div>
                      <span className={`font-mono text-2xl font-bold ${getScoreColorClass(result.scoring.overall)}`}>
                        {result.scoring.overall}
                        <span className="text-sm text-text-muted">/100</span>
                      </span>
                    </div>

                    <div className="space-y-4 p-4">
                      {/* Scenario reminder */}
                      {exercise && (
                        <div>
                          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
                            Scenario
                          </h4>
                          <p className="text-sm leading-relaxed text-text-secondary">
                            {exercise.scenario}
                          </p>
                        </div>
                      )}

                      {/* CICS dimension bars */}
                      <div>
                        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
                          CICS Breakdown
                        </h4>
                        <div className="grid grid-cols-2 gap-2">
                          {Object.entries(result.scoring.scores).map(([key, val]) => (
                            <div key={key} className="rounded-lg bg-bg-card-alt p-2.5">
                              <div className="mb-1 flex items-center justify-between text-xs">
                                <span className="capitalize text-text-secondary">{key}</span>
                                <span className={`font-mono font-semibold ${getScoreColorClass(val * 10)}`}>
                                  {val}/10
                                </span>
                              </div>
                              <ProgressBar
                                value={val}
                                max={10}
                                color={val >= 8.5 ? 'bg-score-green' : val >= 6 ? 'bg-score-orange' : 'bg-score-red'}
                                height="h-1.5"
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Your Prompt */}
                      <div>
                        <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
                          Your Prompt
                        </h4>
                        <div className="whitespace-pre-wrap rounded-lg bg-bg-card-alt p-3 font-mono text-xs leading-relaxed text-text-secondary">
                          {result.userPrompt}
                        </div>
                      </div>

                      {/* Enhanced Prompt */}
                      <div>
                        <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-score-green">
                          <span>✨</span> Enhanced Prompt
                        </h4>
                        <div className="whitespace-pre-wrap rounded-lg border border-score-green/20 bg-score-green/5 p-3 text-sm leading-relaxed text-text-primary">
                          {result.scoring.enhanced_prompt}
                        </div>
                      </div>

                      {/* Improvements */}
                      {result.scoring.improvements.length > 0 && (
                        <div>
                          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
                            What was improved
                          </h4>
                          <ul className="space-y-1">
                            {result.scoring.improvements.map((imp, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-text-secondary">
                                <span className="mt-0.5 text-score-green">→</span>
                                <span>{imp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Feedback */}
                      <div className="rounded-lg bg-accent/5 p-3 text-sm text-text-secondary">
                        💡 {result.scoring.feedback}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* Bottom Actions */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2 }}
              className="grid grid-cols-2 gap-2 pt-2"
            >
              <Button onClick={() => navigate('/')} variant="primary" fullWidth>
                Play Again
              </Button>
              <Button onClick={() => navigate('/achievements')} variant="secondary" fullWidth>
                View Achievements
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
