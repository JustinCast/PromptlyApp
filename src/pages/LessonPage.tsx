import { useState, useCallback, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '@/context/GameContext';
import { useScoring } from '@/hooks/useScoring';
import { useStreak } from '@/hooks/useStreak';
import { calculateXP } from '@/lib/scoring';
import { ExerciseCard } from '@/components/game/ExerciseCard';
import { ScoreReveal } from '@/components/game/ScoreReveal';
import { Button } from '@/components/shared/Button';
import type { Track, Lesson, ScoringResult } from '@/types';
import tracksData from '@/data/tracks.json';

const tracks = tracksData as unknown as Track[];

type LessonStep = 'theory' | 'example' | 'practice' | 'scoring' | 'reveal' | 'complete';

export function LessonPage() {
  const { trackId, lessonId } = useParams<{ trackId: string; lessonId: string }>();
  const navigate = useNavigate();
  const { state, dispatch } = useGame();
  const { isScoring, score } = useScoring();
  const { isStreakActive } = useStreak();

  const [step, setStep] = useState<LessonStep>('theory');
  const [scoringResult, setScoringResult] = useState<ScoringResult | null>(null);
  const [userPrompt, setUserPrompt] = useState('');
  const [earnedXP, setEarnedXP] = useState(0);
  const [practiceStartTime] = useState(Date.now());

  const track = useMemo(() => tracks.find((t) => t.id === trackId), [trackId]);
  const lesson = useMemo(() => track?.lessons.find((l) => l.id === lessonId), [track, lessonId]);
  const lessonIndex = useMemo(() => track?.lessons.findIndex((l) => l.id === lessonId) ?? -1, [track, lessonId]);

  // Reset all local state when navigating to a different lesson
  useEffect(() => {
    setStep('theory');
    setScoringResult(null);
    setUserPrompt('');
    setEarnedXP(0);
  }, [lessonId]);

  const isAlreadyCompleted = state.learningProgress.completedLessons.includes(lessonId ?? '');

  // Next lesson in the track
  const nextLesson = useMemo<Lesson | null>(() => {
    if (!track || lessonIndex < 0) return null;
    return track.lessons[lessonIndex + 1] ?? null;
  }, [track, lessonIndex]);

  if (!track || !lesson) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <p className="text-text-muted">Lesson not found.</p>
        <button onClick={() => navigate('/learn')} className="text-base text-accent hover:underline">
          Back to Learning Paths
        </button>
      </div>
    );
  }

  const steps: { key: LessonStep; label: string }[] = [
    { key: 'theory', label: 'Learn' },
    { key: 'example', label: 'Example' },
    { key: 'practice', label: 'Practice' },
    { key: 'complete', label: 'Done' },
  ];

  const currentStepIndex = (() => {
    if (step === 'theory') return 0;
    if (step === 'example') return 1;
    if (step === 'practice' || step === 'scoring' || step === 'reveal') return 2;
    return 3;
  })();

  const handlePracticeSubmit = useCallback(
    async (prompt: string) => {
      setStep('scoring');
      setUserPrompt(prompt);

      try {
        const exercise = lesson!.practiceExercise;
        const result = await score(prompt, exercise, 'none', exercise.difficulty, lesson!.scoringDimensions);
        const timeSpent = Math.round((Date.now() - practiceStartTime) / 1000);
        const xp = calculateXP(result.overall, exercise.difficulty, isStreakActive) + lesson!.xpReward;

        setScoringResult(result);
        setEarnedXP(xp);
        setStep('reveal');
      } catch {
        setStep('practice');
      }
    },
    [lesson, score, practiceStartTime, isStreakActive],
  );

  const handleComplete = useCallback(() => {
    if (!isAlreadyCompleted && lesson) {
      dispatch({
        type: 'COMPLETE_LESSON',
        payload: { lessonId: lesson.id, trackId: track!.id, xp: earnedXP },
      });
    }
    setStep('complete');
  }, [dispatch, lesson, track, earnedXP, isAlreadyCompleted]);

  const handleSkipPractice = useCallback(() => {
    if (!isAlreadyCompleted && lesson) {
      dispatch({
        type: 'COMPLETE_LESSON',
        payload: { lessonId: lesson.id, trackId: track!.id, xp: lesson.xpReward },
      });
    }
    setStep('complete');
  }, [dispatch, lesson, track, isAlreadyCompleted]);

  return (
    <div className="mx-auto max-w-2xl">
      {/* Breadcrumb */}
      <div className="mb-4 flex items-center gap-2 text-base text-text-muted">
        <Link to="/learn" className="hover:text-text-secondary">
          Learn
        </Link>
        <span>/</span>
        <Link to={`/learn/${track.id}`} className="hover:text-text-secondary">
          {track.title}
        </Link>
        <span>/</span>
        <span className="text-text-secondary">{lesson.title}</span>
      </div>

      {/* Step indicator */}
      <div className="mb-6">
        <div className="flex gap-1.5">
          {steps.map((s, i) => (
            <div key={s.key} className="flex-1">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  i < currentStepIndex
                    ? 'bg-score-green'
                    : i === currentStepIndex
                    ? 'bg-accent'
                    : 'bg-bg-card-alt'
                }`}
              />
              <span className="mt-1 block text-center text-xs text-text-muted">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {step === 'theory' && (
          <TheoryView
            key="theory"
            lesson={lesson}
            onNext={() => setStep('example')}
          />
        )}

        {step === 'example' && (
          <ExampleView
            key="example"
            lesson={lesson}
            onNext={() => setStep('practice')}
            onBack={() => setStep('theory')}
          />
        )}

        {(step === 'practice' || step === 'scoring') && (
          <PracticeView
            key="practice"
            lesson={lesson}
            isScoring={isScoring || step === 'scoring'}
            onSubmit={handlePracticeSubmit}
            onSkip={handleSkipPractice}
          />
        )}

        {step === 'reveal' && scoringResult && (
          <motion.div
            key="reveal"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <ScoreReveal
              result={scoringResult}
              exercise={lesson.practiceExercise}
              userPrompt={userPrompt}
              xpEarned={earnedXP}
              isLastExercise={true}
              onNext={handleComplete}
            />
          </motion.div>
        )}

        {step === 'complete' && (
          <CompleteView
            key="complete"
            lesson={lesson}
            track={track}
            nextLesson={nextLesson}
            isAlreadyCompleted={isAlreadyCompleted}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Theory View ───
function TheoryView({ lesson, onNext }: { lesson: Lesson; onNext: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-4"
    >
      {/* Title */}
      <div>
        <span className="mb-1 block font-mono text-sm text-text-muted">
          Technique #{lesson.techniqueNumber}
        </span>
        <h1 className="font-display text-2xl font-bold">{lesson.title}</h1>
        <p className="mt-1 text-text-secondary">{lesson.summary}</p>
      </div>

      {/* Definition */}
      <div className="rounded-xl border border-border bg-bg-card p-5">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-accent">
          What is it?
        </h2>
        <p className="text-base leading-relaxed text-text-primary">
          {lesson.theory.definition}
        </p>
      </div>

      {/* When to use */}
      <div className="rounded-xl border border-border bg-bg-card p-5">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-score-orange">
          When to use
        </h2>
        <p className="text-base leading-relaxed text-text-primary">
          {lesson.theory.whenToUse}
        </p>
      </div>

      {/* Key insight */}
      <div className="rounded-xl border border-accent/30 bg-accent/5 p-5">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-accent">
          Key Insight
        </h2>
        <p className="text-base leading-relaxed text-text-primary">
          {lesson.theory.keyInsight}
        </p>
      </div>

      {/* Reference */}
      <div className="flex items-center gap-2 text-sm text-text-muted">
        <span>📄</span>
        <a
          href={lesson.keyReference.url}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-accent hover:underline"
        >
          {lesson.keyReference.label}
        </a>
      </div>

      <Button onClick={onNext} fullWidth size="lg">
        See Example &rarr;
      </Button>
    </motion.div>
  );
}

// ─── Example View ───
function ExampleView({
  lesson,
  onNext,
  onBack,
}: {
  lesson: Lesson;
  onNext: () => void;
  onBack: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-4"
    >
      <div>
        <h2 className="font-display text-xl font-bold">Example Prompt</h2>
        <p className="mt-1 text-base text-text-secondary">
          See how {lesson.title} works in practice.
        </p>
      </div>

      {/* Example prompt */}
      <div className="rounded-xl border border-border bg-bg-card p-5">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-text-muted">
          The Prompt
        </h3>
        <pre className="whitespace-pre-wrap font-mono text-base leading-relaxed text-text-primary">
          {lesson.examplePrompt}
        </pre>
      </div>

      {/* Explanation */}
      <div className="rounded-xl border border-border bg-bg-card-alt p-5">
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-score-green">
          Why it works
        </h3>
        <p className="text-base leading-relaxed text-text-secondary">
          {lesson.exampleExplanation}
        </p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={onBack}
          className="flex-1 rounded-xl border border-border bg-bg-card-alt py-3 text-base font-medium text-text-secondary transition-colors hover:border-border-hover hover:text-text-primary"
        >
          &larr; Back to Theory
        </button>
        <Button onClick={onNext} className="flex-1" size="lg">
          Try It Yourself &rarr;
        </Button>
      </div>
    </motion.div>
  );
}

// ─── Practice View ───
function PracticeView({
  lesson,
  isScoring,
  onSubmit,
  onSkip,
}: {
  lesson: Lesson;
  isScoring: boolean;
  onSubmit: (prompt: string) => void;
  onSkip: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-4"
    >
      <div>
        <h2 className="font-display text-xl font-bold">Practice</h2>
        <p className="mt-1 text-base text-text-secondary">
          Apply what you learned about {lesson.title}. Write a prompt using this technique.
        </p>
      </div>

      <ExerciseCard
        exercise={lesson.practiceExercise}
        framework={null}
        isScoring={isScoring}
        onSubmit={onSubmit}
      />

      {!isScoring && (
        <button
          onClick={onSkip}
          className="mt-2 block w-full text-center text-sm text-text-muted hover:text-text-secondary"
        >
          Skip practice &amp; complete lesson (earn {lesson.xpReward} XP only)
        </button>
      )}
    </motion.div>
  );
}

// ─── Complete View ───
function CompleteView({
  lesson,
  track,
  nextLesson,
  isAlreadyCompleted,
}: {
  lesson: Lesson;
  track: Track;
  nextLesson: Lesson | null;
  isAlreadyCompleted: boolean;
}) {
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="space-y-6 text-center"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
        className="text-6xl"
      >
        {isAlreadyCompleted ? '🔄' : '🎉'}
      </motion.div>

      <div>
        <h2 className="font-display text-2xl font-bold">
          {isAlreadyCompleted ? 'Lesson Reviewed!' : 'Lesson Complete!'}
        </h2>
        <p className="mt-1 text-text-secondary">
          {isAlreadyCompleted
            ? `You've revisited ${lesson.title}.`
            : `You've learned ${lesson.title}!`}
        </p>
      </div>

      <div className="mx-auto max-w-xs space-y-3">
        {nextLesson ? (
          <Button
            onClick={() => navigate(`/learn/${track.id}/${nextLesson.id}`)}
            fullWidth
            size="lg"
          >
            Next Lesson: {nextLesson.title} &rarr;
          </Button>
        ) : (
          <div className="rounded-xl border border-score-green/30 bg-score-green/5 p-4">
            <p className="text-base font-medium text-score-green">
              You've completed the {track.title} track!
            </p>
          </div>
        )}

        <button
          onClick={() => navigate(`/learn/${track.id}`)}
          className="block w-full rounded-xl border border-border bg-bg-card-alt py-3 text-base font-medium text-text-secondary transition-colors hover:border-border-hover hover:text-text-primary"
        >
          Back to {track.title}
        </button>

        <button
          onClick={() => navigate('/learn')}
          className="block w-full text-base text-text-muted hover:text-text-secondary"
        >
          All Learning Paths
        </button>
      </div>
    </motion.div>
  );
}
