import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function Pagination({
  page,
  pageSize,
  total,
  basePath,
  searchParams,
}: {
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
  searchParams: Record<string, string | undefined>;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const buildHref = (targetPage: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (value && key !== 'page') params.set(key, value);
    }
    params.set('page', String(targetPage));
    return `${basePath}?${params.toString()}`;
  };

  const linkClass = (disabled: boolean) =>
    cn(
      'inline-flex h-9 items-center gap-1 rounded-lg border border-input bg-white px-3 text-[13px] font-semibold shadow-sm transition-colors hover:border-primary/40 hover:bg-accent hover:text-accent-foreground',
      disabled && 'pointer-events-none opacity-40',
    );

  return (
    <div className="flex items-center justify-between px-1 py-3">
      <p className="text-sm text-muted-foreground">
        Page <span className="font-semibold text-foreground">{page}</span> of {totalPages} &middot; {total} total
      </p>
      <div className="flex gap-2">
        <Link href={buildHref(Math.max(1, page - 1))} aria-disabled={page <= 1} className={linkClass(page <= 1)}>
          <ChevronLeft className="h-4 w-4" /> Previous
        </Link>
        <Link href={buildHref(Math.min(totalPages, page + 1))} aria-disabled={page >= totalPages} className={linkClass(page >= totalPages)}>
          Next <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
