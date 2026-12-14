import { getMe } from '@/lib/me';
import { CalendarCheck, CalendarX, ChevronLeft, ChevronRight, Palmtree, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@/components/avatar';
import { ErrorState } from '@/components/error-state';
import { FadeIn, Stagger, StaggerItem } from '@/components/motion';
import { OccupancyDonut } from '@/components/occupancy-donut';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { markAttendanceAction } from '@/lib/actions/attendance';
import { ApiError, apiFetch } from '@/lib/api-client';
import { AttendanceStatus, MonthlySummary, sameDay } from '@/lib/attendance';
import { humanize } from '@/lib/format';
import { can } from '@/lib/nav';
import { cn } from '@/lib/utils';

interface StaffDetail {
  id: string;
  fullName: string;
  employeeCode: string;
  role: string;
}

const DAY_STYLE: Record<AttendanceStatus, string> = {
  PRESENT: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25',
  ABSENT: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25',
  LEAVE: 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md shadow-amber-500/25',
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default async function StaffAttendancePage({
  params,
  searchParams,
}: {
  params: { staffId: string };
  searchParams: { year?: string; month?: string };
}) {
  const me = await getMe();
  const societyId = me.activeSocietyId as string;

  const now = new Date();
  const year = Number(searchParams.year ?? now.getUTCFullYear());
  const month = Number(searchParams.month ?? now.getUTCMonth() + 1);

  let staff: StaffDetail;
  let summary: MonthlySummary;
  try {
    [staff, summary] = await Promise.all([
      apiFetch<StaffDetail>(`/societies/${societyId}/staff/${params.staffId}`),
      apiFetch<MonthlySummary>(
        `/societies/${societyId}/staff/${params.staffId}/attendance/monthly-summary?year=${year}&month=${month}`,
      ),
    ]);
  } catch (err) {
    return <ErrorState className="mt-4" description={err instanceof ApiError ? err.message : 'Failed to load attendance.'} />;
  }

  const markPresent = markAttendanceAction.bind(null, societyId, params.staffId, 'PRESENT');
  const markAbsent = markAttendanceAction.bind(null, societyId, params.staffId, 'ABSENT');
  const markLeave = markAttendanceAction.bind(null, societyId, params.staffId, 'LEAVE');

  const monthName = new Date(Date.UTC(year, month - 1, 1)).toLocaleString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const prev = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
  const next = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  const isCurrentMonth = year === now.getUTCFullYear() && month === now.getUTCMonth() + 1;
  const isFuture = year > now.getUTCFullYear() || (year === now.getUTCFullYear() && month > now.getUTCMonth() + 1);

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstWeekday = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7; // Monday = 0
  const byDay = new Map<number, AttendanceStatus>();
  for (const r of summary.records) byDay.set(new Date(r.date).getUTCDate(), r.status);
  const todayMarked = isCurrentMonth ? summary.records.find((r) => sameDay(r.date, now))?.status : undefined;

  const marked = summary.counts.PRESENT + summary.counts.ABSENT + summary.counts.LEAVE;
  const rate = marked ? Math.round((summary.counts.PRESENT / marked) * 100) : null;
  const canMark = can(me, 'attendance.mark');

  return (
    <div className="space-y-6 pt-4">
      <Link href="/attendance" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" /> Attendance board
      </Link>

      <PageHeader
        scene="clubhouse"
        eyebrow={`${staff.employeeCode} · ${staff.role ?? 'Staff'}`}
        title={
          <span className="flex items-center gap-4">
            <Avatar name={staff.fullName} size="lg" className="ring-white/30" />
            <span>{staff.fullName}&apos;s Attendance</span>
          </span>
        }
        actions={
          canMark && isCurrentMonth && !todayMarked ? (
            <>
              <form action={markPresent}>
                <Button type="submit" size="sm">
                  Mark present today
                </Button>
              </form>
              <form action={markAbsent}>
                <Button type="submit" size="sm" variant="glass">
                  Absent
                </Button>
              </form>
              <form action={markLeave}>
                <Button type="submit" size="sm" variant="glass">
                  Leave
                </Button>
              </form>
            </>
          ) : todayMarked ? (
            <span className="glass rounded-xl px-4 py-2 text-sm font-semibold text-white">Today: {humanize(todayMarked)}</span>
          ) : null
        }
      />

      <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StaggerItem>
          <StatCard icon={CalendarCheck} tone="emerald" label="Present" value={summary.counts.PRESENT} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={CalendarX} tone="rose" label="Absent" value={summary.counts.ABSENT} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={Palmtree} tone="amber" label="Leave" value={summary.counts.LEAVE} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={TrendingUp} tone="violet" label="Attendance rate" value={rate === null ? '—' : `${rate}%`} hint={`${marked} day${marked === 1 ? '' : 's'} marked`} />
        </StaggerItem>
      </Stagger>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <FadeIn delay={0.1} className="lg:col-span-8">
          <section className="surface p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-2xl">{monthName}</h2>
              <div className="flex items-center gap-2">
                <Link
                  href={`?year=${prev.year}&month=${prev.month}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white hover:bg-accent"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Link>
                {!isCurrentMonth && (
                  <Link href="?" className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold hover:bg-accent">
                    Today
                  </Link>
                )}
                <Link
                  href={`?year=${next.year}&month=${next.month}`}
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white hover:bg-accent',
                    (isCurrentMonth || isFuture) && 'pointer-events-none opacity-40',
                  )}
                  aria-label="Next month"
                  aria-disabled={isCurrentMonth || isFuture}
                >
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-2 text-center">
              {WEEKDAYS.map((d) => (
                <div key={d} className="pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {d}
                </div>
              ))}
              {Array.from({ length: firstWeekday }).map((_, i) => (
                <div key={`pad-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const status = byDay.get(day);
                const isToday = isCurrentMonth && day === now.getUTCDate();
                return (
                  <div
                    key={day}
                    title={status ? humanize(status) : 'Not marked'}
                    className={cn(
                      'flex aspect-square flex-col items-center justify-center rounded-xl text-sm font-semibold transition-transform hover:scale-105',
                      status ? DAY_STYLE[status] : 'bg-muted/60 text-muted-foreground',
                      isToday && 'ring-2 ring-primary ring-offset-2',
                    )}
                  >
                    {day}
                    {status && <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider opacity-90">{status === 'PRESENT' ? 'P' : status === 'ABSENT' ? 'A' : 'L'}</span>}
                  </div>
                );
              })}
            </div>
            <div className="mt-5 flex flex-wrap gap-4 text-xs text-muted-foreground">
              {(['PRESENT', 'ABSENT', 'LEAVE'] as const).map((s) => (
                <span key={s} className="inline-flex items-center gap-1.5">
                  <span className={cn('h-3 w-3 rounded', DAY_STYLE[s])} /> {humanize(s)}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-muted" /> Not marked
              </span>
            </div>
          </section>
        </FadeIn>

        <FadeIn delay={0.18} className="lg:col-span-4">
          <section className="surface flex h-full flex-col items-center p-6">
            <h2 className="self-start font-display text-2xl">Monthly breakdown</h2>
            <div className="mt-6">
              <OccupancyDonut
                size={200}
                centerValue={rate === null ? '—' : `${rate}%`}
                centerLabel="Present"
                segments={[
                  { label: 'Present', value: summary.counts.PRESENT, colors: ['#10b981', '#0d9488'] },
                  { label: 'Absent', value: summary.counts.ABSENT, colors: ['#f43f5e', '#db2777'] },
                  { label: 'Leave', value: summary.counts.LEAVE, colors: ['#fbbf24', '#f97316'] },
                ]}
              />
            </div>
            {marked === 0 && <p className="mt-4 text-center text-sm text-muted-foreground">No attendance recorded this month.</p>}
          </section>
        </FadeIn>
      </div>
    </div>
  );
}
