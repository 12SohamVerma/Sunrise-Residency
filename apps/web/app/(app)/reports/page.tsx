import { getMe } from '@/lib/me';
import { Building2, CalendarCheck, Clock, Download, Megaphone, Users, UserRound, Wrench } from 'lucide-react';
import { BarList, ColumnChart } from '@/components/bar-list';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FadeIn, Stagger, StaggerItem } from '@/components/motion';
import { OccupancyDonut } from '@/components/occupancy-donut';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { ApiError, apiFetch } from '@/lib/api-client';
import { humanize } from '@/lib/format';
import { can } from '@/lib/nav';
import { formatHours, monthLabel, ReportOverview } from '@/lib/reports';

function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`surface p-6 ${className ?? ''}`}>
      <h2 className="mb-5 font-display text-2xl">{title}</h2>
      {children}
    </section>
  );
}

export default async function ReportsPage() {
  const me = await getMe();
  const societyId = me.activeSocietyId;
  if (!societyId) return <EmptyState className="mt-4" title="No active society" />;

  let r: ReportOverview;
  try {
    r = await apiFetch<ReportOverview>(`/societies/${societyId}/reports/overview`);
  } catch (err) {
    return <ErrorState className="mt-4" description={err instanceof ApiError ? err.message : 'Failed to load reports.'} />;
  }

  const openRequests = r.maintenance.byStatus.OPEN + r.maintenance.byStatus.IN_PROGRESS;
  const pct = (n: number | null) => (n === null ? '—' : `${n}%`);

  return (
    <div className="space-y-6 pt-4">
      <PageHeader
        scene="skyline"
        eyebrow={new Date(`${r.month}-01T00:00:00Z`).toLocaleString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
        title="Reports"
        actions={
          can(me, 'reports.read') && (
            <Button asChild variant="glass">
              <a href="/reports/export" download>
                <Download className="h-4 w-4" /> Export CSV
              </a>
            </Button>
          )
        }
      />

      <Stagger className="grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        <StaggerItem>
          <StatCard icon={Building2} tone="blue" label="Occupancy" value={pct(r.flats.occupancyRate)} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={Users} tone="violet" label="Residents" value={r.residents.total} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={UserRound} tone="emerald" label="Active staff" value={r.staff.byStatus.ACTIVE} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={CalendarCheck} tone="emerald" label="Attendance" value={pct(r.attendance.presentRate)} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={Wrench} tone="amber" label="Open requests" value={openRequests} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={Clock} tone="slate" label="Avg. resolution" value={formatHours(r.maintenance.avgResolutionHours)} />
        </StaggerItem>
      </Stagger>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <FadeIn delay={0.1}>
          <Panel title="Occupancy" className="h-full">
            <div className="flex flex-col items-center gap-6">
              <OccupancyDonut
                size={180}
                centerValue={pct(r.flats.occupancyRate)}
                centerLabel={`${r.flats.total} flats`}
                segments={[
                  { label: 'Occupied', value: r.flats.byStatus.OCCUPIED, colors: ['#3b82f6', '#4f46e5'] },
                  { label: 'Vacant', value: r.flats.byStatus.VACANT, colors: ['#c7d2fe', '#a5b4fc'] },
                  { label: 'Under maintenance', value: r.flats.byStatus.UNDER_MAINTENANCE, colors: ['#a855f7', '#7c3aed'] },
                ]}
              />
              <ul className="w-full space-y-2 text-sm">
                {[
                  ['Occupied', r.flats.byStatus.OCCUPIED, 'bg-gradient-to-br from-blue-500 to-indigo-600'],
                  ['Vacant', r.flats.byStatus.VACANT, 'bg-indigo-200'],
                  ['Under maintenance', r.flats.byStatus.UNDER_MAINTENANCE, 'bg-gradient-to-br from-purple-500 to-violet-600'],
                ].map(([label, value, dot]) => (
                  <li key={label as string} className="flex items-center gap-3">
                    <span className={`h-3 w-3 rounded-full ${dot}`} />
                    <span className="flex-1 text-muted-foreground">{label}</span>
                    <span className="font-semibold tabular-nums">{value}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>
        </FadeIn>

        <FadeIn delay={0.15} className="lg:col-span-2">
          <Panel title="Maintenance requests · last 6 months" className="h-full">
            <ColumnChart data={r.maintenance.trend.map((t) => ({ label: monthLabel(t.month), value: t.count }))} />
          </Panel>
        </FadeIn>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
        <FadeIn delay={0.2}>
          <Panel title="Requests by status" className="h-full">
            <BarList rows={(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const).map((s) => ({ label: humanize(s), value: r.maintenance.byStatus[s] }))} />
          </Panel>
        </FadeIn>
        <FadeIn delay={0.24}>
          <Panel title="Open by priority" className="h-full">
            <BarList
              barClassName="bg-gradient-to-r from-orange-400 to-rose-500"
              emptyLabel="Nothing open"
              rows={(['URGENT', 'HIGH', 'MEDIUM', 'LOW'] as const).map((p) => ({ label: humanize(p), value: r.maintenance.openByPriority[p] }))}
            />
          </Panel>
        </FadeIn>
        <FadeIn delay={0.28}>
          <Panel title="Requests by category" className="h-full">
            <BarList
              barClassName="bg-gradient-to-r from-violet-500 to-fuchsia-600"
              rows={Object.entries(r.maintenance.byCategory)
                .sort((a, b) => b[1] - a[1])
                .map(([k, v]) => ({ label: humanize(k), value: v }))}
            />
          </Panel>
        </FadeIn>
        <FadeIn delay={0.32}>
          <Panel title="Residents" className="h-full">
            <BarList
              barClassName="bg-gradient-to-r from-emerald-500 to-teal-600"
              rows={(['OWNER', 'TENANT', 'FAMILY_MEMBER'] as const).map((k) => ({ label: humanize(k), value: r.residents.byRelation[k] }))}
            />
          </Panel>
        </FadeIn>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <FadeIn delay={0.36}>
          <Panel title="Staff attendance · this month">
            <BarList
              barClassName="bg-gradient-to-r from-blue-500 to-indigo-600"
              emptyLabel="No attendance marked this month"
              rows={(['PRESENT', 'ABSENT', 'LEAVE'] as const).map((k) => ({ label: humanize(k), value: r.attendance.byStatus[k] }))}
            />
          </Panel>
        </FadeIn>
        <FadeIn delay={0.4}>
          <section className="surface flex h-full items-center gap-5 p-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-lg">
              <Megaphone className="h-7 w-7" />
            </div>
            <div>
              <p className="font-display text-5xl leading-none">{r.notices.active}</p>
              <p className="mt-1 text-sm text-muted-foreground">Active notices</p>
            </div>
          </section>
        </FadeIn>
      </div>
    </div>
  );
}
