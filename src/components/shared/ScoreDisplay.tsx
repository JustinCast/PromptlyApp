import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect } from 'react';
import { getScoreColorClass } from '@/lib/scoring';

interface ScoreDisplayProps {
  score: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
  showLabel?: boolean;
  label?: string;
}

const sizeStyles = {
  sm: 'text-lg',
  md: 'text-2xl',
  lg: 'text-4xl',
  xl: 'text-6xl',
};

export function ScoreDisplay({
  score,
  size = 'md',
  animated = true,
  showLabel = true,
  label = '/100',
}: ScoreDisplayProps) {
  const motionValue = useMotionValue(0);
  const rounded = useTransform(motionValue, (v) => Math.round(v));

  useEffect(() => {
    if (animated) {
      const controls = animate(motionValue, score, {
        duration: 1.2,
        ease: 'easeOut',
      });
      return () => controls.stop();
    } else {
      motionValue.set(score);
    }
  }, [score, animated, motionValue]);

  const colorClass = getScoreColorClass(score);

  return (
    <div className="flex items-baseline gap-1">
      <motion.span
        className={`font-mono font-bold ${sizeStyles[size]} ${colorClass}`}
        initial={animated ? { opacity: 0, y: 8 } : undefined}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <motion.span>{rounded}</motion.span>
      </motion.span>
      {showLabel && (
        <span className="text-text-muted text-base font-mono">{label}</span>
      )}
    </div>
  );
}
