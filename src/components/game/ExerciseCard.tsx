import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import type { Exercise, Framework } from '@/types';
import { Button } from '@/components/shared/Button';
import { FrameworkReferenceCard } from '@/components/shared/FrameworkReferenceCard';

interface ExerciseCardProps {
  exercise: Exercise;
  framework: Framework | null;
  isScoring: boolean;
  onSubmit: (prompt: string) => void;
}

const TYPE_LABELS: Record<string, { label: string; color: string }> = {
  scenario: { label: 'Scenario Writing', color: 'text-accent' },
  debug: { label: 'Bad Prompt Debugging', color: 'text-score-orange' },
  constraint: { label: 'Constraint Challenge', color: 'text-purple' },
  comparison: { label: 'Comparison', color: 'text-cyan' },
  framework: { label: 'Framework Application', color: 'text-score-green' },
};

export function ExerciseCard({ exercise, framework, isScoring, onSubmit }: ExerciseCardProps) {
  const [prompt, setPrompt] = useState('');
  const [comparisonChoice, setComparisonChoice] = useState<'A' | 'B' | null>(null);
  const [explanation, setExplanation] = useState('');
  const [frameworkInputs, setFrameworkInputs] = useState<Record<string, string>>({});
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Build dynamic framework inputs from the framework's dimensions
  const frameworkDimensions = framework?.dimensions && framework.dimensions.length > 0
    ? framework.dimensions
    : [
        { key: 'context', label: 'Context', description: '', tip: '' },
        { key: 'intent', label: 'Intent', description: '', tip: '' },
        { key: 'clarity', label: 'Clarity', description: '', tip: '' },
        { key: 'specificity', label: 'Specificity', description: '', tip: '' },
      ];

  useEffect(() => {
    setPrompt('');
    setComparisonChoice(null);
    setExplanation('');
    const emptyInputs: Record<string, string> = {};
    for (const dim of frameworkDimensions) {
      emptyInputs[dim.key] = '';
    }
    setFrameworkInputs(emptyInputs);
    textareaRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise.id]);

  const wordCount = prompt.trim() ? prompt.trim().split(/\s+/).length : 0;
  const typeInfo = TYPE_LABELS[exercise.type] || TYPE_LABELS.scenario;

  const handleSubmit = () => {
    let finalPrompt = prompt;

    if (exercise.type === 'comparison') {
      finalPrompt = `Choice: ${comparisonChoice}\nExplanation: ${explanation}`;
    } else if (exercise.type === 'framework') {
      finalPrompt = Object.entries(frameworkInputs)
        .map(([key, val]) => `${key.charAt(0).toUpperCase() + key.slice(1)}: ${val}`)
        .join('\n');
    }

    if (finalPrompt.trim()) {
      onSubmit(finalPrompt.trim());
    }
  };

  const isValid = () => {
    if (exercise.type === 'comparison') return comparisonChoice && explanation.trim().length > 10;
    if (exercise.type === 'framework') return Object.values(frameworkInputs).every((v) => typeof v === 'string' && v.trim().length > 5);
    return prompt.trim().length > 10;
  };

  const isOverLimit = exercise.wordLimit ? wordCount > exercise.wordLimit : false;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-4"
    >
      {/* Type badge */}
      <div className="flex items-center gap-2">
        <span className={`text-sm font-semibold uppercase tracking-wider ${typeInfo.color}`}>
          {typeInfo.label}
        </span>
        <span className="text-sm text-text-muted">•</span>
        <span className="text-sm text-text-muted capitalize">{exercise.category.replace('-', ' ')}</span>
      </div>

      {/* Scenario card */}
      <div className="rounded-xl border border-border bg-bg-card p-4 sm:p-5">
        <p className="text-base leading-relaxed text-text-primary sm:text-lg">
          {exercise.scenario}
        </p>

        {/* Flawed prompt for debug type */}
        {exercise.type === 'debug' && exercise.flawedPrompt && (
          <div className="mt-4 rounded-lg border border-score-orange/20 bg-score-orange/5 p-3">
            <div className="mb-1 text-sm font-semibold text-score-orange">Original Prompt:</div>
            <p className="font-mono text-sm text-text-secondary sm:text-base">{exercise.flawedPrompt}</p>
          </div>
        )}

        {/* Constraint for constraint type */}
        {exercise.type === 'constraint' && exercise.constraint && (
          <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-purple/20 bg-purple/5 px-3 py-1.5">
            <span className="text-sm font-semibold text-purple">{exercise.constraint}</span>
          </div>
        )}

        {/* Comparison options */}
        {exercise.type === 'comparison' && (
          <div className="mt-4 space-y-3">
            {(['A', 'B'] as const).map((option) => (
              <button
                key={option}
                onClick={() => setComparisonChoice(option)}
                className={`w-full rounded-xl border p-3 text-left transition-all ${
                  comparisonChoice === option
                    ? 'border-accent bg-accent/10'
                    : 'border-border bg-bg-card-alt hover:border-border-hover'
                }`}
              >
                <span className="mb-1 block text-sm font-semibold text-text-muted">
                  Option {option}
                </span>
                <p className="text-base text-text-primary">
                  {option === 'A' ? exercise.optionA : exercise.optionB}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Framework reference */}
      {framework && <FrameworkReferenceCard framework={framework} compact />}

      {/* Hints */}
      {exercise.hints && exercise.hints.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer text-sm text-text-muted hover:text-text-secondary">
            💡 Show hints
          </summary>
          <ul className="mt-2 space-y-1 pl-4">
            {exercise.hints.map((hint, i) => (
              <li key={i} className="list-disc text-sm text-text-muted">{hint}</li>
            ))}
          </ul>
        </details>
      )}

      {/* Input area */}
      {exercise.type === 'comparison' ? (
        <div>
          <label className="mb-1 block text-sm font-medium text-text-muted">
            Explain why your choice is better:
          </label>
          <textarea
            ref={textareaRef}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Explain what makes the better prompt more effective..."
            className="min-h-[100px] w-full resize-y rounded-xl border border-border bg-bg-input p-3 text-base text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
            disabled={isScoring}
          />
        </div>
      ) : exercise.type === 'framework' ? (
        <div className="space-y-3">
          {frameworkDimensions.map((dim) => (
            <div key={dim.key}>
              <label className="mb-1 block text-sm font-semibold text-text-secondary">
                {dim.label}
              </label>
              <textarea
                value={frameworkInputs[dim.key] || ''}
                onChange={(e) => setFrameworkInputs(prev => ({ ...prev, [dim.key]: e.target.value }))}
                placeholder={`Write the ${dim.label.toLowerCase()} portion of your prompt...`}
                className="min-h-[60px] w-full resize-y rounded-xl border border-border bg-bg-input p-3 text-base text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
                disabled={isScoring}
              />
            </div>
          ))}
        </div>
      ) : (
        <div>
          <textarea
            ref={textareaRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              exercise.type === 'debug'
                ? 'Write your improved version of the prompt...'
                : 'Write your prompt here...'
            }
            className="min-h-[140px] w-full resize-y rounded-xl border border-border bg-bg-input p-4 text-base text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none sm:text-lg"
            disabled={isScoring}
          />
          <div className="mt-1 flex justify-between text-sm text-text-muted">
            <span className={isOverLimit ? 'text-score-red font-semibold' : ''}>
              {wordCount} word{wordCount !== 1 ? 's' : ''}
              {exercise.wordLimit && ` / ${exercise.wordLimit} max`}
            </span>
            <span>{prompt.length} chars</span>
          </div>
        </div>
      )}

      {/* Submit */}
      <Button
        onClick={handleSubmit}
        isLoading={isScoring}
        disabled={!isValid() || isOverLimit}
        fullWidth
        size="lg"
      >
        {isScoring ? 'Scoring...' : 'Submit Prompt'}
      </Button>
    </motion.div>
  );
}
