import { getMe } from '@/lib/me';
import { PaginatedResult } from '@societyos/shared';
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  ClipboardList,
  FileEdit,
  MapPin,
  Megaphone,
  Pin,
  Settings2,
  UserMinus,
  UserPlus,
  UserRound,
  Users,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { FadeIn, HoverLift, Stagger, StaggerItem, TiltCard } from '@/components/motion';
import { OccupancyDonut } from '@/components/occupancy-donut';
import { Depth, LightSweep, Scene3D } from '@/components/scene-3d';
import { SceneImage } from '@/components/scene-image';
import { StatCard } from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { apiFetch } from '@/lib/api-client';
import { greeting, humanize, timeAgo } from '@/lib/format';
import { can } from '@/lib/nav';
import { cn } from '@/lib/utils';

interface SocietyDetail {
  name: string;
  city: string;
  state: string;
}

interface ActivityItem {
  id: string;
  action: string;
  subject: string | null;
  actorName: string | null;
  createdAt: string;
}

interface NoticeRow {
  id: string;
  title: string;
  category: string;
  isPinned: boolean;
  createdAt: string;
}

async function total(path: string): Promise<number | null> {
  try {
    return (await apiFetch<PaginatedResult<unknown>>(path)).total;
  } catch {
    return null;
  }
}

async function optional<T>(path: string): Promise<T | null> {
  try {
    return await apiFetch<T>(path);
  } catch {
    return null;
  }
}

const ACTIVITY: Record<string, { label: string; icon: typeof Users; tone: string }> = {
  'resident.created': { label: 'Resident added', icon: UserPlus, tone: 'bg-emerald-500/10 text-emerald-600' },
  'resident.updated': { label: 'Resident updated', icon: FileEdit, tone: 'bg-blue-500/10 text-blue-600' },
  'resident.archived': { label: 'Resident archived', icon: UserMinus, tone: 'bg-rose-500/10 text-rose-600' },
  'staff.created': { label: 'Staff added', icon: UserRound, tone: 'bg-violet-500/10 text-violet-600' },
  'staff.updated': { label: 'Staff updated', icon: FileEdit, tone: 'bg-blue-500/10 text-blue-600' },
  'staff.deactivated': { label: 'Staff deactivated', icon: UserMinus, tone: 'bg-rose-500/10 text-rose-600' },
  'attendance.marked': { label: 'Attendance marked', icon: CalendarCheck, tone: 'bg-indigo-500/10 text-indigo-600' },
  'flat.created': { label: 'Flat added', icon: Building2, tone: 'bg-sky-500/10 text-sky-600' },
  'flat.updated': { label: 'Flat updated', icon: Building2, tone: 'bg-sky-500/10 text-sky-600' },
  'building.created': { label: 'Building added', icon: Building2, tone: 'bg-sky-500/10 text-sky-600' },
  'block.created': { label: 'Block added', icon: Building2, tone: 'bg-sky-500/10 text-sky-600' },
  'maintenance.created': { label: 'Request raised', icon: Wrench, tone: 'bg-amber-500/10 text-amber-600' },
  'maintenance.updated': { label: 'Request updated', icon: Wrench, tone: 'bg-amber-500/10 text-amber-600' },
  'notice.published': { label: 'Notice published', icon: Megaphone, tone: 'bg-rose-500/10 text-rose-600' },
  'notice.archived': { label: 'Notice archived', icon: Megaphone, tone: 'bg-slate-500/10 text-slate-600' },
  'society.settings_updated': { label: 'Settings updated', icon: Settings2, tone: 'bg-amber-500/10 text-amber-600' },
  'society.member_added': { label: 'Member added', icon: UserPlus, tone: 'bg-emerald-500/10 text-emerald-600' },
  'society.created': { label: 'Society created', icon: Building2, tone: 'bg-sky-500/10 text-sky-600' },
};

function Hero({ children }: { children: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-navy-900 shadow-depth">
      <Scene3D tilt={3.5}>
        {/* Far plane: the society photo, sunk back and drifting most. */}
        <Depth z={-120} drift={22} className="absolute -inset-[20%]">
          <SceneImage scene="hero" className="absolute inset-0" priority sizes="100vw" />
        </Depth>
        <div className="photo-scrim absolute -inset-[6%]" />
        <div className="absolute -inset-x-[6%] -bottom-[6%] h-2/3 bg-gradient-to-t from-navy-950/85 to-transparent" />
        <LightSweep />
        {children}
      </Scene3D>
    </section>
  );
}

export default async function DashboardPage() {
  const me = await getMe();
  const societyId = me.activeSocietyId;
  const firstName = me.fullName.split(' ')[0];

  if (!societyId) {
    return (
      <div className="pt-4">
        <Hero>
          <Depth z={40} className="relative p-8 md:p-12">
            <h1 className="font-display text-5xl text-white md:text-6xl">Welcome, {firstName}</h1>
            <p className="mt-2 text-white/75">{me.isPlatformAdmin ? 'Platform admin' : 'No society assigned'}</p>
          </Depth>
        </Hero>
      </div>
    );
  }

  const base = `/societies/${societyId}`;
  const canFlats = can(me, 'property.read');
  const [society, flats, occupied, vacant, maintenance, residents, staff, requests, activity, notices] = await Promise.all([
    optional<SocietyDetail>(base),
    canFlats ? total(`${base}/flats?pageSize=1`) : null,
    canFlats ? total(`${base}/flats?pageSize=1&status=OCCUPIED`) : null,
    canFlats ? total(`${base}/flats?pageSize=1&status=VACANT`) : null,
    canFlats ? total(`${base}/flats?pageSize=1&status=UNDER_MAINTENANCE`) : null,
    can(me, 'residents.read') ? total(`${base}/residents?pageSize=1`) : null,
    can(me, 'staff.read') ? total(`${base}/staff?pageSize=1`) : null,
    can(me, 'maintenance.read') ? optional<Record<string, number>>(`${base}/maintenance-requests/summary`) : null,
    optional<ActivityItem[]>(`${base}/activity?limit=6`),
    can(me, 'notices.read') ? optional<PaginatedResult<NoticeRow>>(`${base}/notices?pageSize=3`) : null,
  ]);

  const societyName = society?.name ?? me.memberships.find((m) => m.societyId === societyId)?.societyName ?? 'Your society';
  const location = society ? [society.city, society.state].filter(Boolean).join(', ') : null;
  const occupancyRate = flats && occupied !== null ? Math.round((occupied / flats) * 100) : null;
  const openRequests = requests ? (requests.OPEN ?? 0) + (requests.IN_PROGRESS ?? 0) : null;
  const fmt = (n: number | null) => (n === null ? '—' : n.toLocaleString('en-IN'));

  const quickActions = [
    { label: 'Add Resident', href: '/residents/new', icon: UserPlus, permission: 'residents.create', tone: 'from-blue-500 to-indigo-600' },
    { label: 'Add Flat', href: '/flats/new', icon: Building2, permission: 'property.manage', tone: 'from-sky-500 to-blue-600' },
    { label: 'Add Staff', href: '/staff/new', icon: UserRound, permission: 'staff.create', tone: 'from-emerald-500 to-teal-600' },
    { label: 'Attendance', href: '/attendance', icon: CalendarCheck, permission: 'attendance.mark', tone: 'from-violet-500 to-fuchsia-600' },
    { label: 'Raise Request', href: '/maintenance/new', icon: Wrench, permission: 'maintenance.create', tone: 'from-amber-500 to-orange-600' },
    { label: 'Send Notice', href: '/notices/new', icon: Megaphone, permission: 'notices.create', tone: 'from-rose-500 to-pink-600' },
  ].filter((a) => can(me, a.permission));

  return (
    <div className="space-y-6 pt-4">
      {/* ── 3D hero ─────────────────────────────────────────── */}
      <Hero>
        <div className="relative flex flex-col gap-10 p-6 pt-10 md:p-10 md:pt-14" style={{ transformStyle: 'preserve-3d' }}>
          <Depth z={50} drift={-8} className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <FadeIn>
              <Badge className="mb-4 border-white/20 bg-white/10 text-white backdrop-blur-md">
                <MapPin className="h-3 w-3" />
                {societyName}
                {location ? ` · ${location}` : ''}
              </Badge>
              <h1 className="font-display text-5xl leading-[0.95] text-white sm:text-6xl md:text-7xl">
                {greeting()}, {firstName}
              </h1>
            </FadeIn>
          </Depth>

          <Depth z={90} drift={-14}>
            <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" delay={0.15}>
              <StaggerItem>
                <StatCard variant="glass" icon={Building2} tone="blue" label="Total Flats" value={fmt(flats)} hint={occupancyRate !== null ? `${occupancyRate}% occupied` : undefined} />
              </StaggerItem>
              <StaggerItem>
                <StatCard variant="glass" icon={Users} tone="violet" label="Residents" value={fmt(residents)} />
              </StaggerItem>
              <StaggerItem>
                <StatCard variant="glass" icon={UserRound} tone="emerald" label="Staff" value={fmt(staff)} />
              </StaggerItem>
              <StaggerItem>
                {openRequests !== null ? (
                  <Link href="/maintenance?status=OPEN" className="block h-full">
                    <StatCard variant="glass" icon={ClipboardList} tone="amber" label="Open Requests" value={fmt(openRequests)} />
                  </Link>
                ) : (
                  <StatCard variant="glass" icon={ClipboardList} tone="amber" label="Open Requests" value="—" />
                )}
              </StaggerItem>
            </Stagger>
          </Depth>
        </div>
      </Hero>

      {/* ── Occupancy · Quick actions · Notices ─────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <FadeIn delay={0.1} className="lg:col-span-5 xl:col-span-4">
          <div className="surface h-full p-6">
            <div className="flex items-start justify-between">
              <h2 className="font-display text-2xl">Occupancy</h2>
              {canFlats && (
                <Link href="/flats" className="text-sm font-semibold text-primary hover:underline">
                  View flats
                </Link>
              )}
            </div>
            {flats === null ? (
              <p className="mt-8 text-sm text-muted-foreground">Not available for your role.</p>
            ) : (
              <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row lg:flex-col">
                <OccupancyDonut
                  size={190}
                  centerValue={flats ? `${occupancyRate}%` : '0'}
                  centerLabel={flats ? 'Occupied' : 'No flats'}
                  segments={[
                    { label: 'Occupied', value: occupied ?? 0, colors: ['#3b82f6', '#4f46e5'] },
                    { label: 'Vacant', value: vacant ?? 0, colors: ['#c7d2fe', '#a5b4fc'] },
                    { label: 'Under Maintenance', value: maintenance ?? 0, colors: ['#a855f7', '#7c3aed'] },
                  ]}
                />
                <ul className="w-full flex-1 space-y-3">
                  {[
                    { label: 'Occupied', value: occupied, dot: 'bg-gradient-to-br from-blue-500 to-indigo-600', status: 'OCCUPIED' },
                    { label: 'Vacant', value: vacant, dot: 'bg-indigo-200', status: 'VACANT' },
                    { label: 'Maintenance', value: maintenance, dot: 'bg-gradient-to-br from-purple-500 to-violet-600', status: 'UNDER_MAINTENANCE' },
                  ].map((row) => (
                    <li key={row.label}>
                      <Link href={`/flats?status=${row.status}`} className="flex items-center gap-3 rounded-xl px-2 py-1.5 text-sm transition-colors hover:bg-accent">
                        <span className={cn('h-3 w-3 rounded-full shadow-sm', row.dot)} />
                        <span className="flex-1 text-muted-foreground">{row.label}</span>
                        <span className="font-semibold tabular-nums">{fmt(row.value)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </FadeIn>

        <FadeIn delay={0.15} className="lg:col-span-7 xl:col-span-4">
          <div className="surface h-full p-6">
            <h2 className="font-display text-2xl">Quick Actions</h2>
            {quickActions.length === 0 ? (
              <p className="mt-6 text-sm text-muted-foreground">No actions for your role.</p>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {quickActions.map((a) => {
                  const Icon = a.icon;
                  return (
                    <HoverLift key={a.label}>
                      <Link
                        href={a.href}
                        className="flex h-full flex-col items-center justify-center gap-2.5 rounded-2xl border border-border/70 bg-gradient-to-b from-white to-accent/60 p-4 text-center transition-all hover:border-primary/30 hover:shadow-depth"
                      >
                        <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg', a.tone)}>
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="text-[13px] font-semibold leading-tight">{a.label}</span>
                      </Link>
                    </HoverLift>
                  );
                })}
              </div>
            )}
          </div>
        </FadeIn>

        <FadeIn delay={0.2} className="lg:col-span-12 xl:col-span-4">
          <TiltCard max={4}>
            <div className="relative isolate h-full min-h-[300px] overflow-hidden rounded-2xl bg-navy-900 shadow-depth">
              <SceneImage scene="pool" className="absolute inset-0 -z-10" sizes="(min-width: 1280px) 33vw, 100vw" />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/95 via-navy-950/60 to-navy-950/10" />
              <div className="flex h-full flex-col justify-end p-6 text-white">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-display text-3xl">Notices</h2>
                  {notices && (
                    <Link href="/notices" className="inline-flex items-center gap-1 text-sm font-semibold text-white/80 hover:text-white">
                      All <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
                {!notices || notices.items.length === 0 ? (
                  <p className="text-sm text-white/70">No notices</p>
                ) : (
                  <ul className="space-y-2">
                    {notices.items.map((n) => (
                      <li key={n.id} className="glass flex items-center gap-3 rounded-xl px-3 py-2.5">
                        {n.isPinned ? <Pin className="h-4 w-4 shrink-0 text-violet-200" /> : <Megaphone className="h-4 w-4 shrink-0 text-white/70" />}
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{n.title}</span>
                        <span className="shrink-0 text-[11px] text-white/60">{timeAgo(n.createdAt)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </TiltCard>
        </FadeIn>
      </div>

      {/* ── Activity · Amenities ─────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <FadeIn delay={0.25} className="lg:col-span-5">
          <div className="surface h-full p-6">
            <h2 className="font-display text-2xl">Recent Activity</h2>
            {activity === null || activity.length === 0 ? (
              <p className="mt-6 text-sm text-muted-foreground">No activity yet</p>
            ) : (
              <ol className="relative mt-6 space-y-5 before:absolute before:bottom-2 before:left-[19px] before:top-2 before:w-px before:bg-border">
                {activity.map((item) => {
                  const meta = ACTIVITY[item.action] ?? { label: humanize(item.action.replace('.', ' ')), icon: ClipboardList, tone: 'bg-slate-500/10 text-slate-600' };
                  const Icon = meta.icon;
                  const subject = item.subject ? (/^[A-Z_]+$/.test(item.subject) ? humanize(item.subject) : item.subject) : null;
                  return (
                    <li key={item.id} className="relative flex gap-4">
                      <span className={cn('relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-4 ring-white', meta.tone)}>
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="truncate text-sm font-semibold">
                          {meta.label}
                          {subject && <span className="font-medium text-muted-foreground"> — {subject}</span>}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {timeAgo(item.createdAt)}
                          {item.actorName && ` · ${item.actorName}`}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </FadeIn>

        <FadeIn delay={0.3} className="lg:col-span-7">
          <div className="grid h-full grid-cols-1 gap-6 sm:grid-cols-2">
            {[
              { scene: 'clubhouse' as const, title: 'Clubhouse' },
              { scene: 'garden' as const, title: 'Gardens' },
            ].map((a) => (
              <TiltCard key={a.title} max={6}>
                <div className="relative isolate h-full min-h-[240px] overflow-hidden rounded-2xl bg-navy-900 shadow-depth">
                  <SceneImage scene={a.scene} className="absolute inset-0 -z-10 transition-transform duration-700 hover:scale-105" sizes="(min-width: 1024px) 30vw, 100vw" />
                  <div className="photo-scrim-bottom absolute inset-0 -z-10" />
                  <div className="flex h-full items-end p-5">
                    <h3 className="font-display text-3xl text-white">{a.title}</h3>
                  </div>
                </div>
              </TiltCard>
            ))}
          </div>
        </FadeIn>
      </div>
    </div>
  );
}
