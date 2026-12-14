import { getMe } from '@/lib/me';
import { PaginatedResult } from '@societyos/shared';
import { Building2, Mail, Pencil, Phone, Plus, Search, Star } from 'lucide-react';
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
import { ViewToggle } from '@/components/view-toggle';
import { ApiError, apiFetch } from '@/lib/api-client';
import { humanize } from '@/lib/format';
import { can } from '@/lib/nav';

interface ResidentRow {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  relation: string;
  isPrimary: boolean;
  flat: { number: string; block: { name: string } };
}

interface BlockOption {
  id: string;
  name: string;
  building: { name: string };
}

const RELATION_VARIANT: Record<string, 'default' | 'violet' | 'secondary'> = {
  OWNER: 'default',
  TENANT: 'violet',
  FAMILY_MEMBER: 'secondary',
};

export default async function ResidentsPage({
  searchParams,
}: {
  searchParams: { q?: string; page?: string; blockId?: string; view?: string };
}) {
  const me = await getMe();
  const societyId = me.activeSocietyId;
  if (!societyId) {
    return <EmptyState className="mt-4" title="No active society" />;
  }

  const view = searchParams.view === 'table' ? 'table' : 'cards';
  const page = Number(searchParams.page ?? '1') || 1;
  const q = searchParams.q ?? '';
  const query = new URLSearchParams({ page: String(page), pageSize: view === 'cards' ? '24' : '20' });
  if (q) query.set('q', q);
  if (searchParams.blockId) query.set('blockId', searchParams.blockId);

  let result: PaginatedResult<ResidentRow>;
  let blocks: BlockOption[] = [];
  try {
    [result, blocks] = await Promise.all([
      apiFetch<PaginatedResult<ResidentRow>>(`/societies/${societyId}/residents?${query.toString()}`),
      can(me, 'property.read') ? apiFetch<BlockOption[]>(`/societies/${societyId}/blocks`).catch(() => []) : Promise.resolve([]),
    ]);
  } catch (err) {
    return <ErrorState className="mt-4" description={err instanceof ApiError ? err.message : 'Failed to load residents.'} />;
  }

  const canCreate = can(me, 'residents.create');
  const canEdit = can(me, 'residents.update');
  const filtered = Boolean(q || searchParams.blockId);

  return (
    <div className="space-y-6 pt-4">
      <PageHeader
        scene="towerA"
        eyebrow="Community"
        title="Residents"
        actions={
          canCreate && (
            <Button asChild>
              <Link href="/residents/new">
                <Plus className="h-4 w-4" /> New Resident
              </Link>
            </Button>
          )
        }
      >
        <div className="flex flex-wrap gap-3">
          <div className="glass rounded-xl px-4 py-2 text-white">
            <span className="font-display text-2xl">{result.total}</span>
            <span className="ml-2 text-sm text-white/75">{filtered ? 'matching residents' : 'active residents'}</span>
          </div>
        </div>
      </PageHeader>

      <div className="surface flex flex-col gap-3 p-3 md:flex-row md:items-center">
        <form className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center" action="/residents">
          <input type="hidden" name="view" value={view} />
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search residents by name…"
              className="h-11 w-full rounded-xl border border-input bg-white pl-10 pr-3 text-sm shadow-sm focus:border-primary/60 focus:outline-none focus:ring-4 focus:ring-primary/15"
            />
          </div>
          {blocks.length > 0 && (
            <select name="blockId" defaultValue={searchParams.blockId ?? ''} className="native-select sm:max-w-[220px]" aria-label="Filter by block">
              <option value="">All blocks</option>
              {blocks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.building.name} · {b.name}
                </option>
              ))}
            </select>
          )}
          <Button type="submit" variant="secondary">
            Apply
          </Button>
          {filtered && (
            <Link href={`/residents?view=${view}`} className="px-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
              Clear
            </Link>
          )}
        </form>
        <ViewToggle basePath="/residents" searchParams={searchParams} view={view} />
      </div>

      {result.items.length === 0 ? (
        <EmptyState
          scene="towerA"
          title={filtered ? 'No matching residents' : 'No residents yet'}
          description={q ? `No match for “${q}”.` : filtered ? 'Try another block.' : undefined}
          action={
            !filtered &&
            canCreate && (
              <Button asChild size="sm">
                <Link href="/residents/new">Add resident</Link>
              </Button>
            )
          }
        />
      ) : view === 'cards' ? (
        <>
          <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {result.items.map((r) => (
              <StaggerItem key={r.id}>
                <HoverLift className="h-full">
                  <article className="surface relative flex h-full flex-col overflow-hidden transition-shadow hover:shadow-depth">
                    <div className="h-16 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 opacity-90" />
                    <div className="-mt-8 flex flex-1 flex-col px-5 pb-5">
                      <div className="flex items-end justify-between">
                        <Avatar name={r.fullName} size="lg" className="ring-4" />
                        {r.isPrimary && (
                          <Badge variant="warning">
                            <Star className="h-3 w-3" /> Primary
                          </Badge>
                        )}
                      </div>
                      <h3 className="mt-3 truncate font-display text-xl">{r.fullName}</h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <Badge variant={RELATION_VARIANT[r.relation] ?? 'secondary'}>{humanize(r.relation)}</Badge>
                        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                          <Building2 className="h-3 w-3" /> {r.flat.block.name}-{r.flat.number}
                        </span>
                      </div>
                      <dl className="mt-4 space-y-1.5 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5" /> <span className="text-foreground">{r.phone}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Mail className="h-3.5 w-3.5" /> <span className="truncate">{r.email ?? 'No email'}</span>
                        </div>
                      </dl>
                      {canEdit && (
                        <Link
                          href={`/residents/${r.id}`}
                          className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border py-2 text-sm font-semibold transition-colors hover:border-primary/40 hover:bg-accent hover:text-accent-foreground"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit profile
                        </Link>
                      )}
                    </div>
                  </article>
                </HoverLift>
              </StaggerItem>
            ))}
          </Stagger>
          <Pagination page={result.page} pageSize={result.pageSize} total={result.total} basePath="/residents" searchParams={searchParams} />
        </>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Resident</TableHead>
                <TableHead>Flat</TableHead>
                <TableHead>Relation</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar name={r.fullName} size="sm" />
                      <div>
                        <p className="font-semibold">{r.fullName}</p>
                        {r.isPrimary && <p className="text-xs font-medium text-[hsl(32_90%_38%)]">Primary contact</p>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-xs font-semibold">
                      <Building2 className="h-3 w-3" /> {r.flat.block.name}-{r.flat.number}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={RELATION_VARIANT[r.relation] ?? 'secondary'}>{humanize(r.relation)}</Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">{r.phone}</TableCell>
                  <TableCell className="text-muted-foreground">{r.email ?? '—'}</TableCell>
                  <TableCell className="text-right">
                    {canEdit && (
                      <Link href={`/residents/${r.id}`} className="text-sm font-semibold text-primary hover:underline">
                        Edit
                      </Link>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={result.page} pageSize={result.pageSize} total={result.total} basePath="/residents" searchParams={searchParams} />
        </>
      )}
    </div>
  );
}
