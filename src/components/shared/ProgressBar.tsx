import { motion } from 'framer-motion';

interface ProgressBarProps {
  value: number; // 0-100
  max?: number;
  color?: string;
  height?: string;
  showLabel?: boolean;
  animated?: boolean;
}

export function ProgressBar({
  value,
  max = 100,
  color = 'bg-accent',
  height = 'h-2',
  showLabel = false,
  animated = true,
}: ProgressBarProps) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className="w-full">
      {showLabel && (
        <div className="mb-1 flex justify-between text-xs">
          <span className="text-text-secondary">{value}</span>
          <span className="text-text-muted">/ {max}</span>
        </div>
      )}
      <div className={`w-full overflow-hidden rounded-full bg-bg-card-alt ${height}`}>
        <motion.div
          className={`${height} rounded-full ${color}`}
          initial={animated ? { width: 0 } : undefined}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}
