import type { Lesson, Track } from '@/types';

interface TechniqueCardProps {
  lesson: Lesson;
  track: Track;
  onSelect: () => void;
}

export function TechniqueCard({ lesson, track, onSelect }: TechniqueCardProps) {
  return (
    <button
      onClick={onSelect}
      className="group w-full cursor-pointer overflow-hidden rounded-xl border border-border bg-bg-card p-5 text-left transition-colors hover:border-border-hover"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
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
          </div>
          <h3 className="text-lg font-semibold text-text-primary">{lesson.title}</h3>
          <p className="mt-1 text-base leading-relaxed text-text-secondary line-clamp-2">
            {lesson.summary}
          </p>
        </div>

        <div className="shrink-0 rounded-lg bg-bg-card-alt px-2.5 py-1 font-mono text-sm text-text-muted">
          +{lesson.xpReward} XP
        </div>
      </div>

      {/* Key Insight preview */}
      <div className="mt-3 rounded-lg border border-accent/20 bg-accent/5 px-3 py-2.5">
        <p className="text-base leading-relaxed text-text-secondary line-clamp-2">
          <span className="font-semibold text-accent">Key Insight: </span>
          {lesson.theory.keyInsight}
        </p>
      </div>
    </button>
  );
}
