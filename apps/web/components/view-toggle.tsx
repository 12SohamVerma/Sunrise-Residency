import { LayoutGrid, List } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

/** Server-rendered segmented control that switches a list between table and card views via ?view=. */
export function ViewToggle({
  basePath,
  searchParams,
  view,
}: {
  basePath: string;
  searchParams: Record<string, string | undefined>;
  view: 'table' | 'cards';
}) {
  const href = (v: 'table' | 'cards') => {
    const params = new URLSearchParams();
    for (const [k, val] of Object.entries(searchParams)) if (val && k !== 'view') params.set(k, val);
    params.set('view', v);
    return `${basePath}?${params.toString()}`;
  };
  const item = (v: 'table' | 'cards', label: string, Icon: typeof List) => (
    <Link
      href={href(v)}
      aria-current={view === v ? 'page' : undefined}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold transition-colors',
        view === v ? 'bg-white text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      <Icon className="h-4 w-4" /> {label}
    </Link>
  );
  return (
    <div className="inline-flex rounded-xl bg-muted p-1">
      {item('cards', 'Cards', LayoutGrid)}
      {item('table', 'Table', List)}
    </div>
  );
}

/** Pill-style filter chips driven by a single query param. */
export function FilterChips({
  basePath,
  searchParams,
  param,
  options,
}: {
  basePath: string;
  searchParams: Record<string, string | undefined>;
  param: string;
  options: { value: string | undefined; label: string; count?: number | null }[];
}) {
  const current = searchParams[param];
  const href = (value: string | undefined) => {
    const params = new URLSearchParams();
    for (const [k, val] of Object.entries(searchParams)) if (val && k !== param && k !== 'page') params.set(k, val);
    if (value) params.set(param, value);
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = (o.value ?? undefined) === (current ?? undefined);
        return (
          <Link
            key={o.label}
            href={href(o.value)}
            className={cn(
              'inline-flex h-9 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition-all',
              active
                ? 'border-transparent bg-brand-gradient text-white shadow-glow'
                : 'border-border bg-white text-muted-foreground hover:border-primary/40 hover:text-foreground',
            )}
          >
            {o.label}
            {o.count !== undefined && o.count !== null && (
              <span className={cn('rounded-full px-1.5 text-[11px]', active ? 'bg-white/25' : 'bg-muted')}>{o.count}</span>
            )}
          </Link>
        );
      })}
    </div>
  );
}
