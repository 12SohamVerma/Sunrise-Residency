import { getMe } from '@/lib/me';
import { noticeCategoryValues, PaginatedResult } from '@societyos/shared';
import { Archive, CalendarClock, Pin, Plus } from 'lucide-react';
import Link from 'next/link';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { HoverLift, Stagger, StaggerItem } from '@/components/motion';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FilterChips } from '@/components/view-toggle';
import { archiveNoticeAction } from '@/lib/actions/notices';
import { ApiError, apiFetch } from '@/lib/api-client';
import { humanize, timeAgo } from '@/lib/format';
import { can } from '@/lib/nav';
import { cn } from '@/lib/utils';

interface NoticeRow {
  id: string;
  title: string;
  body: string;
  category: (typeof noticeCategoryValues)[number];
  isPinned: boolean;
  expiresAt: string | null;
  createdAt: string;
  publishedBy: { fullName: string } | null;
}

const CATEGORY_STYLE: Record<NoticeRow['category'], { badge: 'default' | 'violet' | 'warning' | 'destructive' | 'secondary'; band: string }> = {
  GENERAL: { badge: 'secondary', band: 'from-slate-500 to-slate-700' },
  EVENT: { badge: 'violet', band: 'from-violet-500 to-fuchsia-600' },
  MAINTENANCE: { badge: 'warning', band: 'from-amber-500 to-orange-600' },
  MEETING: { badge: 'default', band: 'from-blue-500 to-indigo-600' },
  EMERGENCY: { badge: 'destructive', band: 'from-rose-500 to-red-600' },
};

export default async function NoticesPage({ searchParams }: { searchParams: { category?: string; page?: string } }) {
  const me = await getMe();
  const societyId = me.activeSocietyId;
  if (!societyId) return <EmptyState className="mt-4" title="No active society" />;

  const category = (noticeCategoryValues as readonly string[]).includes(searchParams.category ?? '') ? searchParams.category : undefined;
  const page = Number(searchParams.page ?? '1') || 1;
  const query = new URLSearchParams({ page: String(page), pageSize: '18' });
  if (category) query.set('category', category);

  let result: PaginatedResult<NoticeRow>;
  try {
    result = await apiFetch<PaginatedResult<NoticeRow>>(`/societies/${societyId}/notices?${query.toString()}`);
  } catch (err) {
    return <ErrorState className="mt-4" description={err instanceof ApiError ? err.message : 'Failed to load notices.'} />;
  }

  const canCreate = can(me, 'notices.create');
  const canDelete = can(me, 'notices.delete');

  return (
    <div className="space-y-6 pt-4">
      <PageHeader
        scene="garden"
        title="Notices"
        actions={
          canCreate && (
            <Button asChild>
              <Link href="/notices/new">
                <Plus className="h-4 w-4" /> New Notice
              </Link>
            </Button>
          )
        }
      />

      <FilterChips
        basePath="/notices"
        searchParams={searchParams}
        param="category"
        options={[{ value: undefined, label: 'All' }, ...noticeCategoryValues.map((c) => ({ value: c, label: humanize(c) }))]}
      />

      {result.items.length === 0 ? (
        <EmptyState
          scene="garden"
          title="No notices"
          action={
            canCreate &&
            !category && (
              <Button asChild size="sm">
                <Link href="/notices/new">Publish a notice</Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <Stagger className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {result.items.map((n) => {
              const style = CATEGORY_STYLE[n.category];
              return (
                <StaggerItem key={n.id}>
                  <HoverLift className="h-full">
                    <article
                      className={cn(
                        'surface relative flex h-full flex-col overflow-hidden transition-shadow hover:shadow-depth',
                        n.isPinned && 'ring-2 ring-violet-400/50',
                      )}
                    >
                      <div className={cn('h-1.5 bg-gradient-to-r', style.band)} />
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-center gap-2">
                          <Badge variant={style.badge}>{humanize(n.category)}</Badge>
                          {n.isPinned && (
                            <Badge variant="violet">
                              <Pin className="h-3 w-3" /> Pinned
                            </Badge>
                          )}
                          <span className="ml-auto text-xs text-muted-foreground">{timeAgo(n.createdAt)}</span>
                        </div>
                        <h3 className="mt-3 font-display text-2xl leading-tight">{n.title}</h3>
                        <p className="mt-2 flex-1 whitespace-pre-line text-sm text-muted-foreground">{n.body}</p>
                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                          <span className="truncate">{n.publishedBy?.fullName ?? ''}</span>
                          <div className="flex items-center gap-3">
                            {n.expiresAt && (
                              <span className="inline-flex items-center gap-1">
                                <CalendarClock className="h-3.5 w-3.5" />
                                {new Date(n.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                              </span>
                            )}
                            {canDelete && (
                              <ConfirmDialog
                                trigger={
                                  <button className="rounded-lg p-1.5 hover:bg-accent hover:text-foreground" aria-label={`Archive ${n.title}`}>
                                    <Archive className="h-4 w-4" />
                                  </button>
                                }
                                title="Archive this notice?"
                                description="It will be removed from the notice board."
                                action={archiveNoticeAction.bind(null, societyId, n.id)}
                                confirmLabel="Archive"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  </HoverLift>
                </StaggerItem>
              );
            })}
          </Stagger>
          <Pagination page={result.page} pageSize={result.pageSize} total={result.total} basePath="/notices" searchParams={searchParams} />
        </>
      )}
    </div>
  );
}
