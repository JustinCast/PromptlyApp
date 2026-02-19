import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TechniqueCard } from './TechniqueCard';
import { TechniqueDetailModal } from './TechniqueDetailModal';
import type { Lesson, Track } from '@/types';
import tracksData from '@/data/tracks.json';

const tracks = tracksData as unknown as Track[];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

export function TechniqueCards() {
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [selected, setSelected] = useState<{ lesson: Lesson; track: Track } | null>(null);

  const allTechniques = useMemo(
    () => tracks.flatMap((track) => track.lessons.map((lesson) => ({ lesson, track }))),
    [],
  );

  const filtered = useMemo(
    () =>
      activeFilter === 'all'
        ? allTechniques
        : allTechniques.filter((t) => t.track.id === activeFilter),
    [activeFilter, allTechniques],
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-text-primary sm:text-2xl">
          Technique Reference
        </h2>
        <p className="mt-1 text-base text-text-secondary">
          All {allTechniques.length} prompting techniques at a glance. Click any card to learn more.
        </p>
      </div>

      {/* Filter bar */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        <FilterPill
          label="All"
          active={activeFilter === 'all'}
          onClick={() => setActiveFilter('all')}
        />
        {tracks.map((track) => (
          <FilterPill
            key={track.id}
            label={track.title}
            icon={track.icon}
            color={track.color}
            active={activeFilter === track.id}
            onClick={() => setActiveFilter(track.id)}
          />
        ))}
      </div>

      {/* Cards grid */}
      <motion.div
        key={activeFilter}
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {filtered.map(({ lesson, track }) => (
          <motion.div key={lesson.id} variants={item}>
            <TechniqueCard
              lesson={lesson}
              track={track}
              onSelect={() => setSelected({ lesson, track })}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* Detail modal */}
      <AnimatePresence>
        {selected && (
          <TechniqueDetailModal
            key={selected.lesson.id}
            lesson={selected.lesson}
            track={selected.track}
            onClose={() => setSelected(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterPill({
  label,
  icon,
  color,
  active,
  onClick,
}: {
  label: string;
  icon?: string;
  color?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-base font-medium transition-all ${
        active
          ? 'bg-accent text-white shadow-sm'
          : 'bg-bg-card-alt text-text-secondary hover:text-text-primary'
      }`}
    >
      {icon && <span>{icon}</span>}
      {!active && color && (
        <span
          className="inline-block h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: color }}
        />
      )}
      {label}
    </button>
  );
}
