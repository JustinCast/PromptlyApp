import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { Lesson, Track } from '@/types';

interface TechniqueDetailModalProps {
  lesson: Lesson;
  track: Track;
  onClose: () => void;
}

export function TechniqueDetailModal({ lesson, track, onClose }: TechniqueDetailModalProps) {
  const navigate = useNavigate();

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:items-center sm:p-6">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.2 }}
        className="relative my-8 w-full max-w-3xl rounded-2xl border border-border bg-bg-card shadow-2xl"
        role="dialog"
        aria-modal="true"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-text-muted transition-colors hover:bg-bg-card-alt hover:text-text-primary"
          aria-label="Close"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-medium"
              style={{
                backgroundColor: `${track.color}18`,
                color: track.color,
              }}
            >
              {track.icon} {track.title}
            </span>
            <span className="font-mono text-sm text-text-muted">
              #{lesson.techniqueNumber}
            </span>
            <span className="ml-auto shrink-0 rounded-lg bg-bg-card-alt px-2.5 py-1 font-mono text-sm text-text-muted">
              +{lesson.xpReward} XP
            </span>
          </div>

          <h2 className="mt-2 font-display text-2xl font-bold text-text-primary sm:text-3xl">
            {lesson.title}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-text-secondary sm:text-lg">
            {lesson.summary}
          </p>

          {/* Sections */}
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-border bg-bg-card-alt p-5">
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-text-muted">
                What is it?
              </h3>
              <p className="text-base leading-relaxed text-text-primary">
                {lesson.theory.definition}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-bg-card-alt p-5">
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-score-orange">
                When to use
              </h3>
              <p className="text-base leading-relaxed text-text-primary">
                {lesson.theory.whenToUse}
              </p>
            </div>

            <div className="rounded-xl border border-accent/30 bg-accent/5 p-5">
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-accent">
                Key Insight
              </h3>
              <p className="text-base leading-relaxed text-text-primary">
                {lesson.theory.keyInsight}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-bg-card-alt p-5">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-text-muted">
                Example Prompt
              </h3>
              <pre className="whitespace-pre-wrap rounded-lg bg-bg/60 p-4 font-mono text-base leading-relaxed text-text-secondary">
                {lesson.examplePrompt}
              </pre>
            </div>

            {/* Paper reference */}
            <div className="flex items-center gap-2 text-base text-text-muted">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <a
                href={lesson.keyReference.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-accent hover:underline"
              >
                {lesson.keyReference.label}
              </a>
            </div>

            {/* Go to lesson */}
            <button
              onClick={() => navigate(`/learn/${track.id}/${lesson.id}`)}
              className="w-full rounded-xl bg-accent px-4 py-3.5 text-base font-medium text-white transition-colors hover:bg-accent/90"
            >
              Go to Lesson
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
