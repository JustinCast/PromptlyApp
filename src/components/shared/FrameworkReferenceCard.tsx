import { motion, AnimatePresence } from 'framer-motion';
import type { Framework } from '@/types';

interface FrameworkReferenceCardProps {
  framework: Framework;
  compact?: boolean;
}

export function FrameworkReferenceCard({ framework, compact = false }: FrameworkReferenceCardProps) {
  if (framework.id === 'none' || framework.dimensions.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        className={`rounded-xl border border-border bg-bg-card ${compact ? 'p-3' : 'p-4'}`}
      >
        <div className="mb-2 flex items-center gap-2">
          <span className="rounded bg-accent/20 px-1.5 py-0.5 font-mono text-sm font-semibold text-accent">
            {framework.acronym}
          </span>
          {!compact && (
            <span className="text-sm text-text-muted">{framework.name}</span>
          )}
        </div>
        <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
          {framework.dimensions.map((dim) => (
            <div key={dim.key} className="rounded-lg bg-bg-card-alt p-2">
              <div className="mb-0.5 text-sm font-semibold text-text-primary">
                {dim.label}
              </div>
              {!compact && (
                <div className="text-sm text-text-muted">{dim.tip}</div>
              )}
            </div>
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
