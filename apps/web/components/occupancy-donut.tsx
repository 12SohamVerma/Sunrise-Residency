'use client';

import { motion } from 'framer-motion';

export interface DonutSegment {
  label: string;
  value: number;
  /** [from, to] gradient stops */
  colors: [string, string];
}

/**
 * Depth-shaded donut: gradient strokes, an inner bevel and a soft cast shadow give
 * it a 3D feel while staying a precise, readable chart.
 */
export function OccupancyDonut({
  segments,
  centerValue,
  centerLabel,
  size = 200,
}: {
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
  size?: number;
}) {
  const stroke = 26;
  const r = (size - stroke) / 2 - 6;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const gap = total > 0 && segments.filter((s) => s.value > 0).length > 1 ? 4 : 0;

  let offset = 0;
  const arcs = segments.map((s, i) => {
    const len = total > 0 ? (s.value / total) * c : 0;
    const arc = { ...s, i, len: Math.max(len - gap, 0), offset };
    offset += len;
    return arc;
  });

  return (
    <div className="relative" style={{ width: size, height: size }}>
      {/* cast shadow */}
      <div className="absolute inset-x-6 bottom-0 h-6 rounded-[50%] bg-indigo-900/20 blur-xl" />
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="relative -rotate-90 drop-shadow-[0_10px_18px_rgba(67,56,202,0.28)]">
        <defs>
          {arcs.map((a) => (
            <linearGradient key={a.i} id={`donut-g-${a.i}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={a.colors[0]} />
              <stop offset="100%" stopColor={a.colors[1]} />
            </linearGradient>
          ))}
          <radialGradient id="donut-inner" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#eef1fb" />
          </radialGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e8ecf7" strokeWidth={stroke} />
        {arcs.map((a) =>
          a.len > 0 ? (
            <motion.circle
              key={a.i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={`url(#donut-g-${a.i})`}
              strokeWidth={stroke}
              strokeLinecap={gap ? 'round' : 'butt'}
              strokeDashoffset={-a.offset}
              initial={{ strokeDasharray: `0 ${c}` }}
              animate={{ strokeDasharray: `${a.len} ${c}` }}
              transition={{ duration: 1.1, delay: 0.2 + a.i * 0.15, ease: [0.22, 1, 0.36, 1] }}
            />
          ) : null,
        )}
        {/* bevel highlight */}
        <circle cx={size / 2} cy={size / 2} r={r - stroke / 2 + 1} fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={1.5} />
        <circle cx={size / 2} cy={size / 2} r={r - stroke / 2} fill="url(#donut-inner)" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.p
          className="font-display text-4xl tracking-tight"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          {centerValue}
        </motion.p>
        <p className="text-sm font-medium text-muted-foreground">{centerLabel}</p>
      </div>
    </div>
  );
}
