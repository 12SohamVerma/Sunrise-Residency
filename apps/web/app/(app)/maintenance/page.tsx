import { getMe } from '@/lib/me';
import { PaginatedResult } from '@societyos/shared';
import { Building2, CheckCircle2, Clock, Play, Plus, RotateCcw, UserCog, Wrench, XCircle } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { HoverLift, Stagger, StaggerItem } from '@/components/motion';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FilterChips } from '@/components/view-toggle';
import { assignMaintenanceAction, setMaintenanceStatusAction } from '@/lib/actions/maintenance';
import { ApiError, apiFetch } from '@/lib/api-client';
import { humanize, timeAgo } from '@/lib/format';
import { can } from '@/lib/nav';
import { cn } from '@/lib/utils';

type Status = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

interface RequestRow {
  id: string;
  title: string;
  description: string | null;
  category: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: Status;
  createdAt: string;
  resolvedAt: string | null;
  flat: { number: string; block: { name: string } } | null;
  assignedStaff: { id: string; fullName: string } | null;
  raisedBy: { fullName: string } | null;
}

interface StaffOption {
  id: string;
  fullName: string;
  role: string;
  status: string;
}

const STATUSES: Status[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

const STATUS_BADGE: Record<Status, 'default' | 'warning' | 'success' | 'outline'> = {
  OPEN: 'default',
  IN_PROGRESS: 'warning',
  RESOLVED: 'success',
  CLOSED: 'outline',
};

const PRIORITY_STYLE: Record<RequestRow['priority'], string> = {
  URGENT: 'bg-rose-500',
  HIGH: 'bg-orange-500',
  MEDIUM: 'bg-blue-500',
  LOW: 'bg-slate-400',
};

const NEXT_STEPS: Record<Status, { to: Status; label: string; icon: typeof Play; variant: 'default' | 'secondary' | 'outline' }[]> = {
  OPEN: [
    { to: 'IN_PROGRESS', label: 'Start', icon: Play, variant: 'secondary' },
    { to: 'RESOLVED', label: 'Resolve', icon: CheckCircle2, variant: 'default' },
  ],
  IN_PROGRESS: [{ to: 'RESOLVED', label: 'Resolve', icon: CheckCircle2, variant: 'default' }],
  RESOLVED: [
    { to: 'CLOSED', label: 'Close', icon: XCircle, variant: 'secondary' },
    { to: 'OPEN', label: 'Reopen', icon: RotateCcw, variant: 'outline' },
  ],
  CLOSED: [{ to: 'OPEN', label: 'Reopen', icon: RotateCcw, variant: 'outline' }],
};

export default async function MaintenancePage({ searchParams }: { searchParams: { status?: string; page?: string } }) {
  const me = await getMe();
  const societyId = me.activeSocietyId;
  if (!societyId) return <EmptyState className="mt-4" title="No active society" />;

  const status = STATUSES.includes(searchParams.status as Status) ? (searchParams.status as Status) : undefined;
  const page = Number(searchParams.page ?? '1') || 1;
  const query = new URLSearchParams({ page: String(page), pageSize: '20' });
  if (status) query.set('status', status);

  const canUpdate = can(me, 'maintenance.update');
  let result: PaginatedResult<RequestRow>;
  let summary: Record<Status, number>;
  let staff: StaffOption[] = [];
  try {
    [result, summary, staff] = await Promise.all([
      apiFetch<PaginatedResult<RequestRow>>(`/societies/${societyId}/maintenance-requests?${query.toString()}`),
      apiFetch<Record<Status, number>>(`/societies/${societyId}/maintenance-requests/summary`),
      canUpdate && can(me, 'staff.read')
        ? apiFetch<PaginatedResult<StaffOption>>(`/societies/${societyId}/staff?pageSize=100`)
            .then((r) => r.items.filter((s) => s.status === 'ACTIVE'))
            .catch(() => [])
        : Promise.resolve([]),
    ]);
  } catch (err) {
    return <ErrorState className="mt-4" description={err instanceof ApiError ? err.message : 'Failed to load requests.'} />;
  }

  const all = STATUSES.reduce((sum, s) => sum + summary[s], 0);

  return (
    <div className="space-y-6 pt-4">
      <PageHeader
        scene="clubhouse"
        title="Maintenance"
        actions={
          can(me, 'maintenance.create') && (
            <Button asChild>
              <Link href="/maintenance/new">
                <Plus className="h-4 w-4" /> New Request
              </Link>
            </Button>
          )
        }
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {STATUSES.map((s) => (
            <div key={s} className="glass rounded-xl px-4 py-3 text-white">
              <p className="font-display text-3xl leading-none">{summary[s]}</p>
              <p className="mt-1 text-xs text-white/75">{humanize(s)}</p>
            </div>
          ))}
        </div>
      </PageHeader>

      <FilterChips
        basePath="/maintenance"
        searchParams={searchParams}
        param="status"
        options={[{ value: undefined, label: 'All', count: all }, ...STATUSES.map((s) => ({ value: s, label: humanize(s), count: summary[s] }))]}
      />

      {result.items.length === 0 ? (
        <EmptyState
          scene="clubhouse"
          title={status ? `No ${humanize(status).toLowerCase()} requests` : 'No requests yet'}
          action={
            !status &&
            can(me, 'maintenance.create') && (
              <Button asChild size="sm">
                <Link href="/maintenance/new">Raise a request</Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <Stagger className="space-y-3">
            {result.items.map((r) => {
              const assign = assignMaintenanceAction.bind(null, societyId, r.id);
              return (
                <StaggerItem key={r.id}>
                  <HoverLift>
                    <article className="surface flex flex-col gap-4 overflow-hidden p-5 transition-shadow hover:shadow-depth lg:flex-row lg:items-center">
                      <div className={cn('hidden w-1 self-stretch rounded-full lg:block', PRIORITY_STYLE[r.priority])} />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-xl">{r.title}</h3>
                          <Badge variant={STATUS_BADGE[r.status]}>{humanize(r.status)}</Badge>
                        </div>
                        {r.description && <p className="line-clamp-2 text-sm text-muted-foreground">{r.description}</p>}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                            <span className={cn('h-2 w-2 rounded-full', PRIORITY_STYLE[r.priority])} /> {humanize(r.priority)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Wrench className="h-3.5 w-3.5" /> {humanize(r.category)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5" /> {r.flat ? `${r.flat.block.name}-${r.flat.number}` : 'Common area'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" /> {timeAgo(r.createdAt)}
                            {r.raisedBy && ` · ${r.raisedBy.fullName}`}
                          </span>
                          {r.assignedStaff && (
                            <span className="inline-flex items-center gap-1">
                              <UserCog className="h-3.5 w-3.5" /> {r.assignedStaff.fullName}
                            </span>
                          )}
                        </div>
                      </div>

                      {canUpdate && (
                        <div className="flex flex-wrap items-center gap-2">
                          {staff.length > 0 && r.status !== 'CLOSED' && (
                            <form action={assign} className="flex items-center gap-2">
                              <select
                                name="assignedStaffId"
                                defaultValue={r.assignedStaff?.id ?? ''}
                                aria-label="Assign staff"
                                className="native-select h-9 w-44 text-[13px]"
                              >
                                <option value="">Unassigned</option>
                                {staff.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.fullName}
                                  </option>
                                ))}
                              </select>
                              <Button type="submit" size="sm" variant="outline">
                                Assign
                              </Button>
                            </form>
                          )}
                          {NEXT_STEPS[r.status].map((step) => {
                            const Icon = step.icon;
                            return (
                              <form key={step.to} action={setMaintenanceStatusAction.bind(null, societyId, r.id, step.to)}>
                                <Button type="submit" size="sm" variant={step.variant}>
                                  <Icon className="h-4 w-4" /> {step.label}
                                </Button>
                              </form>
                            );
                          })}
                        </div>
                      )}
                    </article>
                  </HoverLift>
                </StaggerItem>
              );
            })}
          </Stagger>
          <Pagination page={result.page} pageSize={result.pageSize} total={result.total} basePath="/maintenance" searchParams={searchParams} />
        </>
      )}
    </div>
  );
}
