import { getMe } from '@/lib/me';
import { PaginatedResult } from '@societyos/shared';
import { CalendarDays, Check, Phone, Plus, Search, ShieldCheck, Sparkles, UserRound, Wrench } from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@/components/avatar';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { HoverLift, Stagger, StaggerItem } from '@/components/motion';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FilterChips, ViewToggle } from '@/components/view-toggle';
import { markAttendanceAction } from '@/lib/actions/attendance';
import { ApiError, apiFetch } from '@/lib/api-client';
import { monthlySummaries, todayStatus } from '@/lib/attendance';
import { humanize, StaffCategory, staffCategory } from '@/lib/format';
import { can } from '@/lib/nav';
import { cn } from '@/lib/utils';

interface StaffRow {
  id: string;
  employeeCode: string;
  fullName: string;
  role: string;
  phone: string;
  status: string;
}

const CATEGORY_META: Record<StaffCategory, { icon: typeof ShieldCheck; badge: 'default' | 'violet' | 'warning' | 'secondary'; band: string }> = {
  Security: { icon: ShieldCheck, badge: 'default', band: 'from-blue-600 to-indigo-700' },
  Housekeeping: { icon: Sparkles, badge: 'violet', band: 'from-violet-600 to-fuchsia-600' },
  Maintenance: { icon: Wrench, badge: 'warning', band: 'from-amber-500 to-orange-600' },
  Other: { icon: UserRound, badge: 'secondary', band: 'from-slate-600 to-slate-800' },
};

const CATEGORIES: StaffCategory[] = ['Security', 'Housekeeping', 'Maintenance', 'Other'];

const TODAY_BADGE = {
  PRESENT: { variant: 'success' as const, label: 'Present today' },
  ABSENT: { variant: 'destructive' as const, label: 'Absent today' },
  LEAVE: { variant: 'warning' as const, label: 'On leave today' },
};

export default async function StaffPage({
  searchParams,
}: {
  searchParams: { page?: string; q?: string; category?: string; view?: string };
}) {
  const me = await getMe();
  const societyId = me.activeSocietyId;
  if (!societyId) {
    return <EmptyState className="mt-4" title="No active society" />;
  }

  const view = searchParams.view === 'table' ? 'table' : 'cards';
  const category = CATEGORIES.includes(searchParams.category as StaffCategory) ? (searchParams.category as StaffCategory) : undefined;
  const page = category ? 1 : Number(searchParams.page ?? '1') || 1;
  const q = searchParams.q ?? '';
  // Roles are free text, so a category filter is applied here over the society's staff
  // (up to the API's page limit) rather than by the API.
  const query = new URLSearchParams({ page: String(page), pageSize: category ? '100' : view === 'cards' ? '24' : '20' });
  if (q) query.set('q', q);

  let result: PaginatedResult<StaffRow>;
  try {
    result = await apiFetch<PaginatedResult<StaffRow>>(`/societies/${societyId}/staff?${query.toString()}`);
  } catch (err) {
    return <ErrorState className="mt-4" description={err instanceof ApiError ? err.message : 'Failed to load staff.'} />;
  }

  const items = category ? result.items.filter((s) => staffCategory(s.role) === category) : result.items;
  const canReadAttendance = can(me, 'attendance.read');
  const canMark = can(me, 'attendance.mark');
  const summaries = canReadAttendance ? await monthlySummaries(societyId, items.map((s) => s.id)) : new Map();
  const activeCount = items.filter((s) => s.status === 'ACTIVE').length;
  const presentToday = canReadAttendance ? items.filter((s) => todayStatus(summaries.get(s.id)) === 'PRESENT').length : null;

  return (
    <div className="space-y-6 pt-4">
      <PageHeader
        scene="clubhouse"
        eyebrow="Team"
        title="Staff"
        actions={
          can(me, 'staff.create') && (
            <Button asChild>
              <Link href="/staff/new">
                <Plus className="h-4 w-4" /> New Staff Member
              </Link>
            </Button>
          )
        }
      >
        <div className="flex flex-wrap gap-3">
          <div className="glass rounded-xl px-4 py-2 text-white">
            <span className="font-display text-2xl">{category ? items.length : result.total}</span>
            <span className="ml-2 text-sm text-white/75">{category ? `${category.toLowerCase()} staff` : 'staff members'}</span>
          </div>
          {presentToday !== null && (
            <div className="glass rounded-xl px-4 py-2 text-white">
              <span className="font-display text-2xl">{presentToday}</span>
              <span className="ml-2 text-sm text-white/75">present today{category || result.total > items.length ? ' (shown)' : ''}</span>
            </div>
          )}
        </div>
      </PageHeader>

      <div className="surface flex flex-col gap-3 p-3 lg:flex-row lg:items-center lg:justify-between">
        <form className="flex flex-1 items-center gap-2" action="/staff">
          <input type="hidden" name="view" value={view} />
          {category && <input type="hidden" name="category" value={category} />}
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search staff by name…"
              className="h-11 w-full rounded-xl border border-input bg-white pl-10 pr-3 text-sm shadow-sm focus:border-primary/60 focus:outline-none focus:ring-4 focus:ring-primary/15"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>
        <div className="flex flex-wrap items-center gap-3">
          <FilterChips
            basePath="/staff"
            searchParams={searchParams}
            param="category"
            options={[{ value: undefined, label: 'All' }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]}
          />
          <ViewToggle basePath="/staff" searchParams={searchParams} view={view} />
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          scene="clubhouse"
          title={q || category ? 'No matching staff' : 'No staff yet'}
          description={q || category ? 'Try another search.' : undefined}
          action={
            !q &&
            !category &&
            can(me, 'staff.create') && (
              <Button asChild size="sm">
                <Link href="/staff/new">Add staff</Link>
              </Button>
            )
          }
        />
      ) : view === 'cards' ? (
        <>
          <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {items.map((s) => {
              const cat = staffCategory(s.role);
              const meta = CATEGORY_META[cat];
              const CatIcon = meta.icon;
              const summary = summaries.get(s.id);
              const today = todayStatus(summary);
              const markPresent = markAttendanceAction.bind(null, societyId, s.id, 'PRESENT');
              return (
                <StaggerItem key={s.id}>
                  <HoverLift className="h-full">
                    <article className="surface flex h-full flex-col overflow-hidden transition-shadow hover:shadow-depth">
                      <div className={cn('relative h-16 bg-gradient-to-br', meta.band)}>
                        <CatIcon className="absolute right-4 top-3 h-8 w-8 text-white/25" />
                        <span className="absolute left-4 top-3 font-mono text-[11px] font-semibold text-white/80">{s.employeeCode}</span>
                      </div>
                      <div className="-mt-7 flex flex-1 flex-col px-5 pb-5">
                        <Avatar name={s.fullName} size="lg" className="ring-4" />
                        <h3 className="mt-3 truncate font-display text-xl">{s.fullName}</h3>
                        <p className="truncate text-sm text-muted-foreground">{s.role}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <Badge variant={meta.badge}>
                            <CatIcon className="h-3 w-3" /> {cat}
                          </Badge>
                          <Badge variant={s.status === 'ACTIVE' ? 'success' : 'outline'}>{humanize(s.status)}</Badge>
                        </div>
                        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                          <Phone className="h-3.5 w-3.5" /> <span className="text-foreground">{s.phone}</span>
                        </p>

                        {summary && (
                          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-muted/60 p-2 text-center">
                            {(['PRESENT', 'ABSENT', 'LEAVE'] as const).map((k) => (
                              <div key={k}>
                                <p
                                  className={cn(
                                    'font-display text-2xl leading-none',
                                    k === 'PRESENT' ? 'text-success' : k === 'ABSENT' ? 'text-destructive' : 'text-[hsl(32_90%_38%)]',
                                  )}
                                >
                                  {summary.counts[k]}
                                </p>
                                <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{humanize(k)}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="mt-auto flex items-center gap-2 pt-4">
                          {today ? (
                            <Badge variant={TODAY_BADGE[today].variant} className="h-9 flex-1 justify-center rounded-xl">
                              <Check className="h-3.5 w-3.5" /> {TODAY_BADGE[today].label}
                            </Badge>
                          ) : canMark && s.status === 'ACTIVE' ? (
                            <form action={markPresent} className="flex-1">
                              <Button type="submit" size="sm" variant="secondary" className="w-full">
                                <Check className="h-4 w-4" /> Mark present
                              </Button>
                            </form>
                          ) : (
                            <span className="flex-1" />
                          )}
                          {canReadAttendance && (
                            <Button asChild size="sm" variant="outline">
                              <Link href={`/staff/${s.id}/attendance`} aria-label={`${s.fullName}'s attendance`}>
                                <CalendarDays className="h-4 w-4" />
                              </Link>
                            </Button>
                          )}
                        </div>
                      </div>
                    </article>
                  </HoverLift>
                </StaggerItem>
              );
            })}
          </Stagger>
          {!category && <Pagination page={result.page} pageSize={result.pageSize} total={result.total} basePath="/staff" searchParams={searchParams} />}
        </>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Staff member</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Today</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((s) => {
                const cat = staffCategory(s.role);
                const today = todayStatus(summaries.get(s.id));
                const markPresent = markAttendanceAction.bind(null, societyId, s.id, 'PRESENT');
                return (
                  <TableRow key={s.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar name={s.fullName} size="sm" />
                        <div>
                          <p className="font-semibold">{s.fullName}</p>
                          <p className="text-xs text-muted-foreground">{s.role}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{s.employeeCode}</TableCell>
                    <TableCell>
                      <Badge variant={CATEGORY_META[cat].badge}>{cat}</Badge>
                    </TableCell>
                    <TableCell className="tabular-nums">{s.phone}</TableCell>
                    <TableCell>
                      <Badge variant={s.status === 'ACTIVE' ? 'success' : 'outline'}>{humanize(s.status)}</Badge>
                    </TableCell>
                    <TableCell>
                      {today ? (
                        <Badge variant={TODAY_BADGE[today].variant}>{humanize(today)}</Badge>
                      ) : canMark && s.status === 'ACTIVE' ? (
                        <form action={markPresent}>
                          <Button type="submit" size="sm" variant="secondary">
                            Mark present
                          </Button>
                        </form>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {canReadAttendance && (
                        <Link href={`/staff/${s.id}/attendance`} className="text-sm font-semibold text-primary hover:underline">
                          Attendance
                        </Link>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {!category && <Pagination page={result.page} pageSize={result.pageSize} total={result.total} basePath="/staff" searchParams={searchParams} />}
        </>
      )}
    </div>
  );
}
