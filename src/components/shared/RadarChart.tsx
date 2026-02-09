import { motion } from 'framer-motion';
import type { CICSScores } from '@/types';

interface RadarChartProps {
  scores: CICSScores;
  size?: number;
  animated?: boolean;
}

const LABELS = [
  { key: 'context' as const, label: 'Context', angle: -90 },
  { key: 'intent' as const, label: 'Intent', angle: 0 },
  { key: 'specificity' as const, label: 'Specificity', angle: 90 },
  { key: 'clarity' as const, label: 'Clarity', angle: 180 },
];

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export function RadarChart({ scores, size = 200, animated = true }: RadarChartProps) {
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = size * 0.38;

  // Grid rings
  const rings = [0.25, 0.5, 0.75, 1.0];

  // Score points
  const points = LABELS.map((l) => {
    const value = scores[l.key] / 10;
    const r = value * maxRadius;
    return polarToCartesian(cx, cy, r, l.angle);
  });

  const pathData = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';

  // Label positions
  const labelPositions = LABELS.map((l) => {
    const pos = polarToCartesian(cx, cy, maxRadius + 20, l.angle);
    return { ...l, ...pos };
  });

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
      {/* Grid rings */}
      {rings.map((ring, i) => {
        const r = ring * maxRadius;
        const gridPoints = LABELS.map((l) => polarToCartesian(cx, cy, r, l.angle));
        const gridPath = gridPoints.map((p, j) => `${j === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
        return (
          <path key={i} d={gridPath} fill="none" stroke="var(--color-border)" strokeWidth="1" opacity={0.5} />
        );
      })}

      {/* Axis lines */}
      {LABELS.map((l, i) => {
        const end = polarToCartesian(cx, cy, maxRadius, l.angle);
        return (
          <line key={i} x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="var(--color-border)" strokeWidth="1" opacity={0.3} />
        );
      })}

      {/* Score area */}
      <motion.path
        d={pathData}
        fill="var(--color-accent)"
        fillOpacity={0.15}
        stroke="var(--color-accent)"
        strokeWidth={2}
        initial={animated ? { opacity: 0, scale: 0.5 } : undefined}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        style={{ transformOrigin: `${cx}px ${cy}px` }}
      />

      {/* Score dots */}
      {points.map((p, i) => (
        <motion.circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={4}
          fill="var(--color-accent)"
          initial={animated ? { opacity: 0, scale: 0 } : undefined}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.5 + i * 0.1 }}
        />
      ))}

      {/* Labels */}
      {labelPositions.map((l, i) => (
        <text
          key={i}
          x={l.x}
          y={l.y}
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-text-secondary font-body text-xs"
        >
          {l.label}
          <tspan x={l.x} dy="14" className="fill-text-primary font-mono text-xs font-semibold">
            {scores[l.key]}/10
          </tspan>
        </text>
      ))}
    </svg>
  );
}
