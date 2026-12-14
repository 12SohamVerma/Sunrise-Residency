'use server';

import { MeResponse, PaginatedResult } from '@societyos/shared';
import { apiFetch } from '../api-client';
import { can } from '../nav';

export interface SocietyOverview {
  societyName: string | null;
  flats: { total: number; occupied: number; vacant: number; maintenance: number } | null;
  residents: number | null;
  staff: number | null;
  openRequests: number | null;
  notices: number | null;
}

async function count(path: string): Promise<number | null> {
  try {
    const res = await apiFetch<PaginatedResult<unknown>>(path);
    return res.total;
  } catch {
    return null;
  }
}

/**
 * Live, permission-checked figures for the assistant. Every number comes from the
 * authenticated API; anything the caller may not read comes back as null.
 */
export async function assistantOverviewAction(): Promise<SocietyOverview> {
  const me = await apiFetch<MeResponse>('/auth/me');
  const societyId = me.activeSocietyId;
  const societyName = me.memberships.find((m) => m.societyId === societyId)?.societyName ?? null;
  if (!societyId) return { societyName, flats: null, residents: null, staff: null, openRequests: null, notices: null };

  const base = `/societies/${societyId}`;
  const summary = can(me, 'maintenance.read')
    ? apiFetch<Record<string, number>>(`${base}/maintenance-requests/summary`).catch(() => null)
    : Promise.resolve(null);
  const [total, occupied, vacant, maintenance, residents, staff, notices, requests] = await Promise.all([
    can(me, 'property.read') ? count(`${base}/flats?pageSize=1`) : null,
    can(me, 'property.read') ? count(`${base}/flats?pageSize=1&status=OCCUPIED`) : null,
    can(me, 'property.read') ? count(`${base}/flats?pageSize=1&status=VACANT`) : null,
    can(me, 'property.read') ? count(`${base}/flats?pageSize=1&status=UNDER_MAINTENANCE`) : null,
    can(me, 'residents.read') ? count(`${base}/residents?pageSize=1`) : null,
    can(me, 'staff.read') ? count(`${base}/staff?pageSize=1`) : null,
    can(me, 'notices.read') ? count(`${base}/notices?pageSize=1`) : null,
    summary,
  ]);

  return {
    societyName,
    flats:
      total === null
        ? null
        : { total, occupied: occupied ?? 0, vacant: vacant ?? 0, maintenance: maintenance ?? 0 },
    residents,
    staff,
    openRequests: requests ? (requests.OPEN ?? 0) + (requests.IN_PROGRESS ?? 0) : null,
    notices,
  };
}
