export interface ReportOverview {
  generatedAt: string;
  month: string;
  flats: { total: number; byStatus: Record<'OCCUPIED' | 'VACANT' | 'UNDER_MAINTENANCE', number>; occupancyRate: number | null };
  residents: { total: number; byRelation: Record<'OWNER' | 'TENANT' | 'FAMILY_MEMBER', number> };
  staff: { byStatus: Record<'ACTIVE' | 'INACTIVE', number> };
  attendance: { byStatus: Record<'PRESENT' | 'ABSENT' | 'LEAVE', number>; presentRate: number | null };
  maintenance: {
    byStatus: Record<'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED', number>;
    byCategory: Record<string, number>;
    openByPriority: Record<'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW', number>;
    avgResolutionHours: number | null;
    trend: { month: string; count: number }[];
  };
  notices: { active: number };
}

export function formatHours(h: number | null): string {
  if (h === null) return '—';
  if (h < 1) return '<1h';
  if (h < 48) return `${Math.round(h)}h`;
  return `${Math.round(h / 24)}d`;
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-IN', { month: 'short', timeZone: 'UTC' });
}
