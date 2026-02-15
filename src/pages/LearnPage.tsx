import { useNavigate } from 'react-router-dom';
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

export function LearnPage() {
  const navigate = useNavigate();
  const { state } = useGame();
  const completedLessons = new Set(state.learningProgress.completedLessons);

  const totalLessons = tracks.reduce((sum, t) => sum + t.lessons.length, 0);
  const totalCompleted = tracks.reduce(
    (sum, t) => sum + t.lessons.filter((l) => completedLessons.has(l.id)).length,
    0,
  );

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Learning Paths</h1>
          <p className="mt-1 text-sm text-text-secondary">
            {totalCompleted} of {totalLessons} lessons completed
          </p>
        </div>
        <div className="hidden w-32 sm:block">
          <ProgressBar
            value={totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0}
            height="h-1"
          />
        </div>
      </motion.div>

      {/* Track list */}
      <div className="space-y-3">
        {tracks.map((track) => {
          const completed = track.lessons.filter((l) => completedLessons.has(l.id)).length;
          const total = track.lessons.length;
          const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
          const isComplete = completed === total && total > 0;
          const nextLesson = track.lessons.find((l) => !completedLessons.has(l.id));

          return (
            <motion.button
              key={track.id}
              variants={item}
              onClick={() =>
                nextLesson
                  ? navigate(`/learn/${track.id}/${nextLesson.id}`)
                  : navigate(`/learn/${track.id}`)
              }
              className={`group relative w-full rounded-xl border p-4 text-left transition-all sm:p-5 ${
                completed > 0 && !isComplete
                  ? 'border-accent bg-accent/5'
                  : 'border-border bg-bg-card hover:border-border-hover'
              }`}
            >
              <div className="flex items-center gap-4">
                {/* Track number / status */}
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                    isComplete
                      ? 'bg-score-green/20 text-score-green'
                      : completed > 0
                      ? 'bg-accent/20 text-accent'
                      : 'bg-bg-card-alt text-text-muted'
                  }`}
                >
                  {isComplete ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : (
                    <span>{track.icon}</span>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-medium text-text-primary">{track.title}</h2>
                    {isComplete && (
                      <span className="rounded-full bg-score-green/10 px-2 py-0.5 text-[10px] font-medium text-score-green">
                        Done
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-text-secondary line-clamp-1">
                    {track.description}
                  </p>
                  {/* Inline progress */}
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-1 flex-1 max-w-48 overflow-hidden rounded-full bg-bg-card-alt">
                      <div
                        className="h-full rounded-full bg-accent transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="shrink-0 font-mono text-xs text-text-muted">
                      {completed}/{total}
                    </span>
                  </div>
                </div>

                {/* Arrow */}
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
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}
