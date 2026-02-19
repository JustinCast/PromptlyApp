import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '@/context/GameContext';
import { ProgressBar } from '@/components/shared/ProgressBar';
import { ResourcesView } from '@/components/learn/ResourcesView';
import type { Track } from '@/types';
import tracksData from '@/data/tracks.json';

const tracks = tracksData as unknown as Track[];

type LearnTab = 'paths' | 'resources';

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
  const [activeTab, setActiveTab] = useState<LearnTab>('paths');

  const totalLessons = tracks.reduce((sum, t) => sum + t.lessons.length, 0);
  const totalCompleted = tracks.reduce(
    (sum, t) => sum + t.lessons.filter((l) => completedLessons.has(l.id)).length,
    0,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Learn</h1>
          <p className="mt-1 text-base text-text-secondary">
            {totalCompleted} of {totalLessons} lessons completed
          </p>
        </div>
        <div className="hidden w-32 sm:block">
          <ProgressBar
            value={totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0}
            height="h-1"
          />
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 rounded-lg bg-bg-card-alt p-1.5">
        {([
          { key: 'paths' as LearnTab, label: 'Learning Paths' },
          { key: 'resources' as LearnTab, label: 'Resources' },
        ]).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`relative flex-1 rounded-md px-4 py-3 text-base font-medium transition-colors ${
              activeTab === tab.key
                ? 'text-text-primary'
                : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            {activeTab === tab.key && (
              <motion.div
                layoutId="learn-tab-bg"
                className="absolute inset-0 rounded-md bg-bg-card shadow-sm"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        {activeTab === 'paths' ? (
          <motion.div
            key="paths"
            variants={container}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0, y: -8 }}
            className="space-y-3"
          >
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
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-semibold ${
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

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-medium text-text-primary">{track.title}</h2>
                        {isComplete && (
                          <span className="rounded-full bg-score-green/10 px-2 py-0.5 text-xs font-medium text-score-green">
                            Done
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-base text-text-secondary line-clamp-1">
                        {track.description}
                      </p>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="h-1 flex-1 max-w-48 overflow-hidden rounded-full bg-bg-card-alt">
                          <div
                            className="h-full rounded-full bg-accent transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="shrink-0 font-mono text-sm text-text-muted">
                          {completed}/{total}
                        </span>
                      </div>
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
                </motion.button>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            key="resources"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <ResourcesView />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
