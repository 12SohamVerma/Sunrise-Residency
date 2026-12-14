import { getMe } from '@/lib/me';
import { MeResponse, PaginatedResult } from '@societyos/shared';
import { ArrowRight, Building2 } from 'lucide-react';
import { redirect } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { FadeIn } from '@/components/motion';
import { SceneImage } from '@/components/scene-image';
import { selectSocietyAction } from '@/lib/actions/society';
import { ApiError, apiFetch } from '@/lib/api-client';
import { can } from '@/lib/nav';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  let me: MeResponse;
  try {
    me = await getMe();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirect('/login');
    }
    throw err;
  }

  const needsSocietySelection = !me.isPlatformAdmin && !me.activeSocietyId && me.memberships.length > 0;

  // Live counts for sidebar badges; a failure just hides the badge.
  const badges: Record<string, number> = {};
  if (me.activeSocietyId) {
    const base = `/societies/${me.activeSocietyId}`;
    const [notices, maintenance] = await Promise.all([
      can(me, 'notices.read') ? apiFetch<PaginatedResult<unknown>>(`${base}/notices?pageSize=1`).catch(() => null) : null,
      can(me, 'maintenance.read')
        ? apiFetch<Record<string, number>>(`${base}/maintenance-requests/summary`).catch(() => null)
        : null,
    ]);
    if (notices?.total) badges['/notices'] = notices.total;
    const open = maintenance ? (maintenance.OPEN ?? 0) + (maintenance.IN_PROGRESS ?? 0) : 0;
    if (open) badges['/maintenance'] = open;
  }

  return (
    <AppShell me={me} badges={badges}>
      {needsSocietySelection ? (
        <FadeIn className="mx-auto max-w-2xl pt-6">
          <div className="surface overflow-hidden">
            <div className="relative h-44">
              <SceneImage scene="hero" className="absolute inset-0" priority />
              <div className="photo-scrim absolute inset-0" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <h1 className="font-display text-4xl text-white">Choose a society</h1>
              </div>
            </div>
            <div className="space-y-2 p-4">
              {me.memberships.map((m) => (
                <form key={m.societyId} action={selectSocietyAction}>
                  <input type="hidden" name="societyId" value={m.societyId} />
                  <button
                    type="submit"
                    className="group flex w-full items-center gap-4 rounded-xl border border-border bg-white px-4 py-3.5 text-left text-sm transition-all hover:-translate-y-px hover:border-primary/40 hover:shadow-soft"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient text-white">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <span className="flex-1">
                      <span className="block font-semibold">{m.societyName}</span>
                      <span className="text-muted-foreground">{m.roleName}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                  </button>
                </form>
              ))}
            </div>
          </div>
        </FadeIn>
      ) : (
        children
      )}
    </AppShell>
  );
}
