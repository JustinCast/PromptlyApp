import { motion } from 'framer-motion';
import type { DimensionScores } from '@/types';

interface RadarLabel {
  key: string;
  label: string;
}

interface RadarChartProps {
  scores: DimensionScores;
  labels?: RadarLabel[];
  size?: number;
  animated?: boolean;
}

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

export function RadarChart({ scores, labels, size = 200, animated = true }: RadarChartProps) {
  // Build labels from scores keys if not provided
  const resolvedLabels: (RadarLabel & { angle: number })[] = (() => {
    const keys = labels || Object.keys(scores).map((k) => ({ key: k, label: k.charAt(0).toUpperCase() + k.slice(1) }));
    const n = keys.length;
    return keys.map((l, i) => ({
      ...l,
      angle: (360 / n) * i - 90,
    }));
  })();

  // Add padding so labels fit inside the SVG bounds
  const padding = 45;
  const viewSize = size + padding * 2;
  const cx = viewSize / 2;
  const cy = viewSize / 2;
  const maxRadius = size * 0.38;

  // Grid rings
  const rings = [0.25, 0.5, 0.75, 1.0];

  // Score points
  const points = resolvedLabels.map((l) => {
    const value = (scores[l.key] || 0) / 10;
    const r = value * maxRadius;
    return polarToCartesian(cx, cy, r, l.angle);
  });

  const pathData = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';

  // Label positions
  const labelPositions = resolvedLabels.map((l) => {
    const pos = polarToCartesian(cx, cy, maxRadius + 20, l.angle);
    return { ...l, ...pos };
  });

  return (
    <svg width={viewSize} height={viewSize} viewBox={`0 0 ${viewSize} ${viewSize}`}>
      {/* Grid rings */}
      {rings.map((ring, i) => {
        const r = ring * maxRadius;
        const gridPoints = resolvedLabels.map((l) => polarToCartesian(cx, cy, r, l.angle));
        const gridPath = gridPoints.map((p, j) => `${j === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
        return (
          <path key={i} d={gridPath} fill="none" stroke="var(--color-border)" strokeWidth="1" opacity={0.5} />
        );
      })}

      {/* Axis lines */}
      {resolvedLabels.map((l, i) => {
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
          className="fill-text-secondary font-body text-sm"
        >
          {l.label}
          <tspan x={l.x} dy="14" className="fill-text-primary font-mono text-sm font-semibold">
            {scores[l.key] || 0}/10
          </tspan>
        </text>
      ))}
    </svg>
  );
}
