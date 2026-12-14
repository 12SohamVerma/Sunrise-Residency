'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * Horizontal magnitude bars: one hue, labels and values in text ink, a native
 * tooltip per row, bars animate in from the baseline.
 */
export function BarList({
  rows,
  barClassName = 'bg-gradient-to-r from-blue-500 to-indigo-600',
  emptyLabel = 'No data yet',
}: {
  rows: { label: string; value: number }[];
  barClassName?: string;
  emptyLabel?: string;
}) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  if (max === 0) return <p className="py-6 text-sm text-muted-foreground">{emptyLabel}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.label} className="group" title={`${r.label}: ${r.value}`}>
          <div className="mb-1 flex items-baseline justify-between text-sm">
            <span className="text-muted-foreground group-hover:text-foreground">{r.label}</span>
            <span className="font-semibold tabular-nums">{r.value}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted">
            <motion.div
              className={cn('h-full rounded-full', barClassName)}
              initial={{ width: 0 }}
              animate={{ width: `${(r.value / max) * 100}%` }}
              transition={{ duration: 0.8, delay: 0.1 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Vertical bars for a short time series (single series: no legend; hover shows the value). */
export function ColumnChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex h-48 items-end gap-3" role="img" aria-label={data.map((d) => `${d.label}: ${d.value}`).join(', ')}>
      {data.map((d, i) => (
        <div key={d.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
          <span className="text-xs font-semibold tabular-nums opacity-0 transition-opacity group-hover:opacity-100">{d.value}</span>
          <div className="flex w-full flex-1 items-end">
            <motion.div
              className="w-full rounded-t-[4px] bg-gradient-to-t from-indigo-600 to-blue-500 group-hover:from-indigo-700 group-hover:to-blue-600"
              initial={{ height: 0 }}
              animate={{ height: `${Math.max((d.value / max) * 100, d.value ? 4 : 1)}%` }}
              transition={{ duration: 0.8, delay: 0.15 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <span className="text-xs text-muted-foreground">{d.label}</span>
        </div>
      ))}
    </div>
  );
}
