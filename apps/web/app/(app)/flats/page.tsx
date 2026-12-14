import { getMe } from '@/lib/me';
import { PaginatedResult } from '@societyos/shared';
import { Building2, Layers, Plus, Wrench } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FadeIn, HoverLift, Stagger, StaggerItem, TiltCard } from '@/components/motion';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { SceneImage } from '@/components/scene-image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FilterChips, ViewToggle } from '@/components/view-toggle';
import { ApiError, apiFetch } from '@/lib/api-client';
import { humanize } from '@/lib/format';
import { can } from '@/lib/nav';
import { towerSceneFor } from '@/lib/scenes';
import { cn } from '@/lib/utils';

interface FlatRow {
  id: string;
  number: string;
  floorNumber: number;
  type: string | null;
  status: string;
  block: { id: string; name: string; building: { id: string; name: string } };
}

interface BlockOption {
  id: string;
  name: string;
  building: { id: string; name: string };
}

const STATUSES = ['OCCUPIED', 'VACANT', 'UNDER_MAINTENANCE'] as const;

const STATUS_BADGE: Record<string, 'default' | 'success' | 'violet' | 'outline'> = {
  OCCUPIED: 'default',
  VACANT: 'success',
  UNDER_MAINTENANCE: 'violet',
};

const STATUS_TILE: Record<string, string> = {
  OCCUPIED: 'border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-100/70 text-blue-900',
  VACANT: 'border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-900',
  UNDER_MAINTENANCE: 'border-violet-200 bg-gradient-to-br from-violet-50 to-fuchsia-100/60 text-violet-900',
};

const STATUS_DOT: Record<string, string> = {
  OCCUPIED: 'bg-blue-500',
  VACANT: 'bg-emerald-500',
  UNDER_MAINTENANCE: 'bg-violet-500',
};

async function count(path: string): Promise<number | null> {
  try {
    return (await apiFetch<PaginatedResult<unknown>>(path)).total;
  } catch {
    return null;
  }
}

export default async function FlatsPage({
  searchParams,
}: {
  searchParams: { page?: string; status?: string; blockId?: string; view?: string };
}) {
  const me = await getMe();
  const societyId = me.activeSocietyId;
  if (!societyId) {
    return <EmptyState className="mt-4" title="No active society" />;
  }

  const base = `/societies/${societyId}`;
  const view = searchParams.view === 'table' ? 'table' : 'cards';
  const page = Number(searchParams.page ?? '1') || 1;
  const status = STATUSES.includes(searchParams.status as (typeof STATUSES)[number]) ? searchParams.status : undefined;
  const query = new URLSearchParams({ page: String(page), pageSize: view === 'cards' ? '60' : '20' });
  if (status) query.set('status', status);
  if (searchParams.blockId) query.set('blockId', searchParams.blockId);

  let result: PaginatedResult<FlatRow>;
  let blocks: BlockOption[];
  try {
    [result, blocks] = await Promise.all([
      apiFetch<PaginatedResult<FlatRow>>(`${base}/flats?${query.toString()}`),
      apiFetch<BlockOption[]>(`${base}/blocks`),
    ]);
  } catch (err) {
    return <ErrorState className="mt-4" description={err instanceof ApiError ? err.message : 'Failed to load flats.'} />;
  }

  // Society-wide counts (independent of the current filter) + flats per block.
  const visibleBlocks = blocks.slice(0, 24);
  const [all, occupied, vacant, maintenance, ...perBlock] = await Promise.all([
    count(`${base}/flats?pageSize=1`),
    count(`${base}/flats?pageSize=1&status=OCCUPIED`),
    count(`${base}/flats?pageSize=1&status=VACANT`),
    count(`${base}/flats?pageSize=1&status=UNDER_MAINTENANCE`),
    ...visibleBlocks.map((b) => count(`${base}/flats?pageSize=1&blockId=${b.id}`)),
  ]);
  const blockCount = new Map(visibleBlocks.map((b, i) => [b.id, perBlock[i]]));

  const buildings = new Map<string, { id: string; name: string; blocks: BlockOption[] }>();
  for (const b of blocks) {
    const entry = buildings.get(b.building.id) ?? { id: b.building.id, name: b.building.name, blocks: [] };
    entry.blocks.push(b);
    buildings.set(b.building.id, entry);
  }

  // Group current page: building → block → floor (top floor first).
  const grouped = new Map<string, { title: string; building: string; floors: Map<number, FlatRow[]> }>();
  for (const f of result.items) {
    const key = f.block.id ?? `${f.block.building.name}/${f.block.name}`;
    const g = grouped.get(key) ?? { title: f.block.name, building: f.block.building.name, floors: new Map() };
    const floor = g.floors.get(f.floorNumber) ?? [];
    floor.push(f);
    g.floors.set(f.floorNumber, floor);
    grouped.set(key, g);
  }

  const canCreate = can(me, 'property.manage');
  const activeBlock = blocks.find((b) => b.id === searchParams.blockId);
  const filterParams = { ...searchParams };

  return (
    <div className="space-y-6 pt-4">
      <PageHeader
        scene="towerB"
        eyebrow="Property"
        title="Flats & Buildings"
        actions={
          canCreate && (
            <Button asChild>
              <Link href="/flats/new">
                <Plus className="h-4 w-4" /> New Flat
              </Link>
            </Button>
          )
        }
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: 'Total flats', value: all },
            { label: 'Occupied', value: occupied },
            { label: 'Vacant', value: vacant },
            { label: 'Under maintenance', value: maintenance },
          ].map((s) => (
            <div key={s.label} className="glass rounded-xl px-4 py-3 text-white">
              <p className="font-display text-3xl leading-none">{s.value ?? '—'}</p>
              <p className="mt-1 text-xs text-white/75">{s.label}</p>
            </div>
          ))}
        </div>
      </PageHeader>

      {/* Building overview */}
      {buildings.size > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-2xl">Buildings</h2>
          <Stagger className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[...buildings.values()].map((b) => {
              const flatsInBuilding = b.blocks.reduce((sum, bl) => sum + (blockCount.get(bl.id) ?? 0), 0);
              return (
                <StaggerItem key={b.id}>
                  <TiltCard max={4}>
                    <article className="surface h-full overflow-hidden">
                      <div className="relative h-36">
                        <SceneImage scene={towerSceneFor(b.id)} className="absolute inset-0" sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" />
                        <div className="photo-scrim-bottom absolute inset-0" />
                        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 text-white">
                          <div>
                            <h3 className="font-display text-2xl">{b.name}</h3>
                            <p className="text-xs text-white/75">
                              {b.blocks.length} block{b.blocks.length === 1 ? '' : 's'} · {flatsInBuilding} flat{flatsInBuilding === 1 ? '' : 's'}
                            </p>
                          </div>
                          <Building2 className="h-6 w-6 text-white/80" />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 p-4">
                        {b.blocks.map((bl) => (
                          <Link
                            key={bl.id}
                            href={`/flats?blockId=${bl.id}${view === 'table' ? '&view=table' : ''}`}
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                              searchParams.blockId === bl.id
                                ? 'border-transparent bg-brand-gradient text-white'
                                : 'border-border bg-white hover:border-primary/40 hover:bg-accent',
                            )}
                          >
                            <Layers className="h-3.5 w-3.5" /> Block {bl.name}
                            {blockCount.get(bl.id) !== undefined && blockCount.get(bl.id) !== null && (
                              <span className="opacity-70">· {blockCount.get(bl.id)}</span>
                            )}
                          </Link>
                        ))}
                      </div>
                    </article>
                  </TiltCard>
                </StaggerItem>
              );
            })}
          </Stagger>
        </section>
      )}

      {/* Toolbar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <FilterChips
          basePath="/flats"
          searchParams={filterParams}
          param="status"
          options={[
            { value: undefined, label: 'All', count: activeBlock ? undefined : all },
            { value: 'OCCUPIED', label: 'Occupied', count: activeBlock ? undefined : occupied },
            { value: 'VACANT', label: 'Vacant', count: activeBlock ? undefined : vacant },
            { value: 'UNDER_MAINTENANCE', label: 'Under maintenance', count: activeBlock ? undefined : maintenance },
          ]}
        />
        <div className="flex items-center gap-3">
          {activeBlock && (
            <Link
              href={`/flats?${new URLSearchParams({ ...(status ? { status } : {}), ...(view === 'table' ? { view } : {}) }).toString()}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground hover:bg-accent/70"
            >
              {activeBlock.building.name} · Block {activeBlock.name} ✕
            </Link>
          )}
          <ViewToggle basePath="/flats" searchParams={searchParams} view={view} />
        </div>
      </div>

      {result.items.length === 0 ? (
        <EmptyState
          scene="towerB"
          title={status || activeBlock ? 'No flats match this filter' : 'No flats yet'}
          description={status || activeBlock ? 'Try another filter.' : undefined}
          action={
            !status &&
            !activeBlock &&
            canCreate && (
              <Button asChild size="sm">
                <Link href="/flats/new">Add flat</Link>
              </Button>
            )
          }
        />
      ) : view === 'cards' ? (
        <>
          <div className="space-y-6">
            {[...grouped.entries()].map(([key, g]) => (
              <FadeIn key={key}>
                <section className="surface p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-xl">
                        {g.building} · Block {g.title}
                      </h3>
                                          </div>
                    <div className="hidden items-center gap-4 text-xs text-muted-foreground sm:flex">
                      {STATUSES.map((s) => (
                        <span key={s} className="inline-flex items-center gap-1.5">
                          <span className={cn('h-2 w-2 rounded-full', STATUS_DOT[s])} /> {humanize(s)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {[...g.floors.entries()]
                      .sort((a, b) => b[0] - a[0])
                      .map(([floor, flats]) => (
                        <div key={floor} className="flex items-stretch gap-3">
                          <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-navy-900 text-white">
                            <span className="text-[10px] uppercase tracking-wider text-white/60">Floor</span>
                            <span className="font-display text-2xl leading-none">{floor}</span>
                          </div>
                          <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                            {flats.map((f) => (
                              <HoverLift key={f.id}>
                                <div className={cn('rounded-xl border p-3 shadow-sm transition-shadow hover:shadow-soft', STATUS_TILE[f.status])}>
                                  <div className="flex items-center justify-between">
                                    <span className="font-display text-xl">
                                      {f.block.name}-{f.number}
                                    </span>
                                    {f.status === 'UNDER_MAINTENANCE' ? (
                                      <Wrench className="h-3.5 w-3.5 opacity-70" />
                                    ) : (
                                      <span className={cn('h-2 w-2 rounded-full', STATUS_DOT[f.status])} />
                                    )}
                                  </div>
                                  <p className="mt-1 text-xs opacity-75">
                                    {f.type ?? 'Flat'} · {humanize(f.status)}
                                  </p>
                                </div>
                              </HoverLift>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                </section>
              </FadeIn>
            ))}
          </div>
          <Pagination page={result.page} pageSize={result.pageSize} total={result.total} basePath="/flats" searchParams={searchParams} />
        </>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Flat</TableHead>
                <TableHead>Building</TableHead>
                <TableHead>Floor</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((f) => (
                <TableRow key={f.id}>
                  <TableCell>
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                        <Building2 className="h-4 w-4" />
                      </span>
                      {f.block.name}-{f.number}
                    </span>
                  </TableCell>
                  <TableCell>{f.block.building.name}</TableCell>
                  <TableCell>{f.floorNumber}</TableCell>
                  <TableCell className="text-muted-foreground">{f.type ?? '—'}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_BADGE[f.status] ?? 'outline'}>
                      <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOT[f.status])} />
                      {humanize(f.status)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={result.page} pageSize={result.pageSize} total={result.total} basePath="/flats" searchParams={searchParams} />
        </>
      )}
    </div>
  );
}
