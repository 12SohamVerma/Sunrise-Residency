import { getMe } from '@/lib/me';
import { PaginatedResult } from '@societyos/shared';
import { CalendarCheck, CalendarDays, CalendarX, Clock, Palmtree } from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@/components/avatar';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FadeIn, Stagger, StaggerItem } from '@/components/motion';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { markAttendanceAction } from '@/lib/actions/attendance';
import { ApiError, apiFetch } from '@/lib/api-client';
import { monthlySummaries, todayStatus } from '@/lib/attendance';
import { humanize, staffCategory } from '@/lib/format';
import { can } from '@/lib/nav';
import { cn } from '@/lib/utils';

interface StaffRow {
  id: string;
  employeeCode: string;
  fullName: string;
  role: string;
  status: string;
}

/** Today's attendance board for every active staff member, built on the per-staff attendance API. */
export default async function AttendanceBoardPage() {
  const me = await getMe();
  const societyId = me.activeSocietyId;
  if (!societyId) {
    return <EmptyState className="mt-4" title="No active society" />;
  }
  if (!can(me, 'attendance.read') || !can(me, 'staff.read')) {
    return <ErrorState className="mt-4" title="No access" description="Your role can't view staff attendance." />;
  }

  let staff: PaginatedResult<StaffRow>;
  try {
    staff = await apiFetch<PaginatedResult<StaffRow>>(`/societies/${societyId}/staff?pageSize=100`);
  } catch (err) {
    return <ErrorState className="mt-4" description={err instanceof ApiError ? err.message : 'Failed to load staff.'} />;
  }

  const active = staff.items.filter((s) => s.status === 'ACTIVE');
  const summaries = await monthlySummaries(societyId, active.map((s) => s.id));
  const now = new Date();
  const statuses = active.map((s) => todayStatus(summaries.get(s.id)));
  const present = statuses.filter((s) => s === 'PRESENT').length;
  const absent = statuses.filter((s) => s === 'ABSENT').length;
  const leave = statuses.filter((s) => s === 'LEAVE').length;
  const pending = statuses.filter((s) => s === null).length;
  const canMark = can(me, 'attendance.mark');
  const todayLabel = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6 pt-4">
      <PageHeader scene="garden" eyebrow={todayLabel} title="Attendance" />

      <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StaggerItem>
          <StatCard icon={CalendarCheck} tone="emerald" label="Present today" value={present} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={CalendarX} tone="rose" label="Absent today" value={absent} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={Palmtree} tone="amber" label="On leave" value={leave} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={Clock} tone="slate" label="Not yet marked" value={pending} hint={`${active.length} active staff`} />
        </StaggerItem>
      </Stagger>

      {active.length === 0 ? (
        <EmptyState
          scene="clubhouse"
          title="No active staff"
          action={
            can(me, 'staff.create') && (
              <Button asChild size="sm">
                <Link href="/staff/new">Add staff</Link>
              </Button>
            )
          }
        />
      ) : (
        <FadeIn delay={0.1}>
          <section className="surface divide-y divide-border/70">
            {active.map((s, i) => {
              const today = statuses[i];
              const summary = summaries.get(s.id);
              const mark = (status: 'PRESENT' | 'ABSENT' | 'LEAVE') => markAttendanceAction.bind(null, societyId, s.id, status);
              return (
                <div key={s.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={s.fullName} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{s.fullName}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {s.role} · {staffCategory(s.role)} · <span className="font-mono">{s.employeeCode}</span>
                      </p>
                    </div>
                  </div>

                  {summary && (
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>
                        <span className="font-bold text-success">{summary.counts.PRESENT}</span> P
                      </span>
                      <span>
                        <span className="font-bold text-destructive">{summary.counts.ABSENT}</span> A
                      </span>
                      <span>
                        <span className="font-bold text-[hsl(32_90%_38%)]">{summary.counts.LEAVE}</span> L
                      </span>
                      <span className="hidden md:inline">this month</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    {today ? (
                      <Badge
                        variant={today === 'PRESENT' ? 'success' : today === 'ABSENT' ? 'destructive' : 'warning'}
                        className="h-9 rounded-xl px-4"
                      >
                        {humanize(today)}
                      </Badge>
                    ) : canMark ? (
                      <div className="flex rounded-xl bg-muted p-1">
                        {(['PRESENT', 'ABSENT', 'LEAVE'] as const).map((st) => (
                          <form key={st} action={mark(st)}>
                            <button
                              type="submit"
                              className={cn(
                                'h-8 rounded-lg px-3 text-xs font-semibold transition-colors',
                                st === 'PRESENT'
                                  ? 'text-success hover:bg-success hover:text-white'
                                  : st === 'ABSENT'
                                    ? 'text-destructive hover:bg-destructive hover:text-white'
                                    : 'text-[hsl(32_90%_38%)] hover:bg-warning hover:text-white',
                              )}
                            >
                              {humanize(st)}
                            </button>
                          </form>
                        ))}
                      </div>
                    ) : (
                      <Badge variant="outline">Not marked</Badge>
                    )}
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/staff/${s.id}/attendance`} aria-label={`${s.fullName}'s calendar`}>
                        <CalendarDays className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </section>
        </FadeIn>
      )}
    </div>
  );
}
