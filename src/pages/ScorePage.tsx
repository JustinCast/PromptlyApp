import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { scoreFreeformPrompt, getScoreColorClass } from '@/lib/scoring';
import { Button } from '@/components/shared/Button';
import { ScoreDisplay } from '@/components/shared/ScoreDisplay';
import { ProgressBar } from '@/components/shared/ProgressBar';
import { RadarChart } from '@/components/shared/RadarChart';
import type { ScoringResult } from '@/types';

export function ScorePage() {
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [isScoring, setIsScoring] = useState(false);
  const [result, setResult] = useState<ScoringResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hoveredDimension, setHoveredDimension] = useState<string | null>(null);

  const handleScore = async () => {
    if (!prompt.trim()) return;
    setIsScoring(true);
    setError(null);
    setResult(null);

    try {
      const scoringResult = await scoreFreeformPrompt(prompt.trim());
      setResult(scoringResult);
    } catch {
      setError('Scoring failed. Please check your connection and try again.');
    } finally {
      setIsScoring(false);
    }
  };

  const handleReset = () => {
    setPrompt('');
    setResult(null);
    setError(null);
  };

  const dimensions = result
    ? [
        { key: 'context', label: 'Context', value: result.scores.context },
        { key: 'intent', label: 'Intent', value: result.scores.intent },
        { key: 'clarity', label: 'Clarity', value: result.scores.clarity },
        { key: 'specificity', label: 'Specificity', value: result.scores.specificity },
      ]
    : [];

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-12">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-bold">Score a Prompt</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Paste any prompt and get an instant CICS breakdown with improvement suggestions.
        </p>
      </motion.div>

      {/* Input area */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-border bg-bg-card p-5"
      >
        <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-text-muted">
          Your Prompt
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Paste or type your prompt here..."
          rows={6}
          disabled={isScoring}
          className="w-full resize-none rounded-xl border border-border bg-bg-card-alt p-4 font-mono text-sm leading-relaxed text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent disabled:opacity-50"
        />
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-text-muted">
            {prompt.trim().split(/\s+/).filter(Boolean).length} words
          </span>
          <div className="flex gap-2">
            {result && (
              <Button variant="ghost" size="sm" onClick={handleReset}>
                Clear
              </Button>
            )}
            <Button
              onClick={handleScore}
              isLoading={isScoring}
              disabled={!prompt.trim() || isScoring}
              size="sm"
            >
              {isScoring ? 'Analyzing...' : result ? 'Re-score' : 'Score Prompt'}
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Error */}
      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400"
        >
          {error}
        </motion.div>
      )}

      {/* Scoring animation */}
      <AnimatePresence>
        {isScoring && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-12"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="text-center"
            >
              <div className="text-4xl">🔍</div>
              <p className="mt-3 font-display text-sm text-text-secondary">
                Analyzing your prompt...
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results */}
      <AnimatePresence>
        {result && !isScoring && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Score + CICS breakdown */}
            <div className="rounded-2xl border border-border bg-bg-card p-5">
              <div className="flex items-start justify-between gap-6">
                {/* Overall score + radar */}
                <div className="flex flex-col items-center gap-3">
                  <ScoreDisplay score={result.overall} size="xl" animated />
                  <RadarChart scores={result.scores} size={140} />
                </div>

                {/* CICS bars */}
                <div className="flex-1 space-y-3">
                  <h3 className="text-xs font-medium uppercase tracking-wider text-text-muted">
                    CICS Breakdown
                  </h3>
                  {dimensions.map((dim, i) => (
                    <motion.div
                      key={dim.key}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 + i * 0.1 }}
                      className="group cursor-pointer"
                      onMouseEnter={() => setHoveredDimension(dim.key)}
                      onMouseLeave={() => setHoveredDimension(null)}
                    >
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1.5 text-text-secondary transition-colors group-hover:text-text-primary">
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
                </div>
              </div>

              {/* Hover tip */}
              <AnimatePresence>
                {hoveredDimension && result.dimension_tips && (
                  <motion.div
                    key={hoveredDimension}
                    initial={{ opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ opacity: 1, height: 'auto', marginTop: 16 }}
                    exit={{ opacity: 0, height: 0, marginTop: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="rounded-lg border border-white/20 bg-white p-3">
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-accent">
                        <span>💡</span>
                        <span className="capitalize">{hoveredDimension}</span>
                        <span className="font-normal text-neutral-500">— How to improve</span>
                      </div>
                      <p className="text-sm leading-relaxed text-neutral-800">
                        {result.dimension_tips[hoveredDimension as keyof typeof result.dimension_tips]}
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
              transition={{ delay: 0.4 }}
              className="rounded-2xl border border-border bg-bg-card p-5"
            >
              <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-text-muted">
                Feedback
              </h3>
              <p className="text-sm leading-relaxed text-text-secondary">
                {result.feedback}
              </p>
            </motion.div>

            {/* Enhanced prompt */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="rounded-2xl border border-border bg-bg-card p-5"
            >
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-score-green">
                <span>✨</span> Enhanced Prompt
              </h3>
              <div className="whitespace-pre-wrap rounded-xl border border-score-green/20 bg-score-green/5 p-4 text-sm leading-relaxed text-text-primary">
                {result.enhanced_prompt}
              </div>
            </motion.div>

            {/* Improvements */}
            {result.improvements.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="rounded-2xl border border-border bg-bg-card p-5"
              >
                <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-text-muted">
                  What was improved
                </h3>
                <ul className="space-y-2">
                  {result.improvements.map((imp, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-text-secondary">
                      <span className="mt-0.5 text-score-green">→</span>
                      <span>{imp}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}

            {/* CTA to start playing */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="rounded-2xl border border-accent/20 bg-accent/5 p-5 text-center"
            >
              <p className="mb-3 text-sm text-text-secondary">
                Want to practice and level up your prompt skills?
              </p>
              <Button onClick={() => navigate('/')}>
                Start Playing
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CTA when no result yet */}
      {!result && !isScoring && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="rounded-2xl border border-border/50 p-6 text-center"
        >
          <p className="text-sm text-text-muted">
            Or jump straight into practice mode to earn XP and rank up.
          </p>
          <button
            onClick={() => navigate('/')}
            className="mt-2 text-sm font-medium text-accent hover:underline"
          >
            Start Playing →
          </button>
        </motion.div>
      )}
    </div>
  );
}
