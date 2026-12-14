import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const TONES = {
  blue: 'from-blue-500 to-indigo-600 shadow-blue-500/30',
  violet: 'from-violet-500 to-fuchsia-600 shadow-violet-500/30',
  emerald: 'from-emerald-500 to-teal-600 shadow-emerald-500/30',
  amber: 'from-amber-500 to-orange-600 shadow-amber-500/30',
  rose: 'from-rose-500 to-pink-600 shadow-rose-500/30',
  slate: 'from-slate-500 to-slate-700 shadow-slate-500/30',
};

export type StatTone = keyof typeof TONES;

/**
 * KPI tile. `glass` renders frosted over photography (dashboard hero); `solid`
 * is the standard light surface used everywhere else.
 */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'blue',
  variant = 'solid',
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  tone?: StatTone;
  variant?: 'solid' | 'glass';
  className?: string;
}) {
  const glass = variant === 'glass';
  return (
    <div
      className={cn(
        'group relative flex h-full items-center gap-4 overflow-hidden rounded-2xl p-4 transition-shadow sm:p-5',
        glass ? 'glass text-white hover:bg-white/20' : 'surface hover:shadow-depth',
        className,
      )}
    >
      {Icon && (
        <div
          className={cn(
            'hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg sm:flex',
            TONES[tone],
          )}
        >
          <Icon className="h-6 w-6" />
        </div>
      )}
      <div className="min-w-0">
        <p className="font-display text-4xl leading-none">{value}</p>
        <p className={cn('mt-1.5 text-sm font-medium', glass ? 'text-white/80' : 'text-muted-foreground')}>{label}</p>
        {hint && <p className={cn('mt-0.5 text-xs', glass ? 'text-white/60' : 'text-muted-foreground/80')}>{hint}</p>}
      </div>
    </div>
  );
}
