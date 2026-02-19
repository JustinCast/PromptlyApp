import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useGame } from '@/context/GameContext';
import { ProgressBar } from '@/components/shared/ProgressBar';
import type { Track } from '@/types';
import tracksData from '@/data/tracks.json';

const tracks = tracksData as unknown as Track[];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

export function TrackPage() {
  const { trackId } = useParams<{ trackId: string }>();
  const navigate = useNavigate();
  const { state } = useGame();
  const completedLessons = new Set(state.learningProgress.completedLessons);

  const track = tracks.find((t) => t.id === trackId);

  if (!track) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <p className="text-text-muted">Track not found.</p>
        <button
          onClick={() => navigate('/learn')}
          className="text-base text-accent hover:underline"
        >
          Back to Learning Paths
        </button>
      </div>
    );
  }

  const completed = track.lessons.filter((l) => completedLessons.has(l.id)).length;
  const total = track.lessons.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Breadcrumb */}
      <motion.div variants={item} className="flex items-center gap-2 text-base text-text-muted">
        <Link to="/learn" className="hover:text-text-secondary">
          Learning Paths
        </Link>
        <span>/</span>
        <span className="text-text-secondary">{track.title}</span>
      </motion.div>

      {/* Track Header */}
      <motion.div variants={item} className="rounded-2xl border border-border bg-bg-card p-6">
        <div className="flex items-start gap-4">
          <span className="text-4xl">{track.icon}</span>
          <div className="flex-1">
            <h1 className="font-display text-2xl font-bold">{track.title}</h1>
            <p className="mt-1 text-text-secondary">{track.description}</p>
            <div className="mt-4 max-w-xs">
                <div className="flex items-center justify-between text-sm text-text-muted">
                <span>
                  {completed} / {total} lessons
                </span>
                <span className="font-mono">{pct}%</span>
              </div>
              <div className="mt-1">
                <ProgressBar value={pct} height="h-1.5" />
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Lesson List */}
      <div className="space-y-3">
        {track.lessons.map((lesson, index) => {
          const isCompleted = completedLessons.has(lesson.id);
          // A lesson is unlocked if it's the first, or the previous one is completed
          const isUnlocked =
            index === 0 || completedLessons.has(track.lessons[index - 1].id);
          const isCurrent = isUnlocked && !isCompleted;

          return (
            <motion.div key={lesson.id} variants={item}>
              <button
                onClick={() => {
                  if (isUnlocked) navigate(`/learn/${track.id}/${lesson.id}`);
                }}
                disabled={!isUnlocked}
                className={`group relative w-full rounded-xl border p-4 text-left transition-all ${
                  isCurrent
                    ? 'border-accent bg-accent/5 shadow-sm'
                    : isCompleted
                    ? 'border-border bg-bg-card hover:border-border-hover'
                    : 'cursor-not-allowed border-border bg-bg-card opacity-50'
                }`}
              >
                <div className="flex items-center gap-4">
                  {/* Step number / status */}
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                      isCompleted
                        ? 'bg-score-green/20 text-score-green'
                        : isCurrent
                        ? 'bg-accent/20 text-accent'
                        : 'bg-bg-card-alt text-text-muted'
                    }`}
                  >
                    {isCompleted ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : !isUnlocked ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm text-text-muted">
                        #{lesson.techniqueNumber}
                      </span>
                      <h3 className="truncate font-medium text-text-primary">
                        {lesson.title}
                      </h3>
                    </div>
                    <p className="mt-0.5 truncate text-base text-text-secondary">
                      {lesson.summary}
                    </p>
                  </div>

                  {/* XP badge */}
                  <div className="shrink-0 rounded-lg bg-bg-card-alt px-2 py-1 text-sm font-mono text-text-muted">
                    +{lesson.xpReward} XP
                  </div>

                  {/* Arrow */}
                  {isUnlocked && (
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
                  )}
                </div>
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Back */}
      <motion.div variants={item}>
        <button
          onClick={() => navigate('/learn')}
          className="text-base text-text-muted hover:text-text-secondary"
        >
          &larr; Back to Learning Paths
        </button>
      </motion.div>
    </motion.div>
  );
}
