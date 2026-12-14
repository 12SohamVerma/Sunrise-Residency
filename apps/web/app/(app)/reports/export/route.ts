import { MeResponse } from '@societyos/shared';
import { NextResponse } from 'next/server';
import { ApiError, apiFetch } from '@/lib/api-client';
import { ReportOverview } from '@/lib/reports';

function csvCell(v: string | number | null): string {
  const s = v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV download of the society overview report (same data as the Reports page). */
export async function GET() {
  try {
    const me = await apiFetch<MeResponse>('/auth/me');
    if (!me.activeSocietyId) return NextResponse.json({ message: 'No active society' }, { status: 400 });
    const r = await apiFetch<ReportOverview>(`/societies/${me.activeSocietyId}/reports/overview`);

    const rows: [string, string, string | number | null][] = [
      ['Report', 'Generated at', r.generatedAt],
      ['Report', 'Month', r.month],
      ...Object.entries(r.flats.byStatus).map(([k, v]) => ['Flats', k, v] as [string, string, number]),
      ['Flats', 'TOTAL', r.flats.total],
      ['Flats', 'OCCUPANCY_RATE_%', r.flats.occupancyRate],
      ...Object.entries(r.residents.byRelation).map(([k, v]) => ['Residents', k, v] as [string, string, number]),
      ['Residents', 'TOTAL', r.residents.total],
      ...Object.entries(r.staff.byStatus).map(([k, v]) => ['Staff', k, v] as [string, string, number]),
      ...Object.entries(r.attendance.byStatus).map(([k, v]) => ['Attendance (month)', k, v] as [string, string, number]),
      ['Attendance (month)', 'PRESENT_RATE_%', r.attendance.presentRate],
      ...Object.entries(r.maintenance.byStatus).map(([k, v]) => ['Maintenance status', k, v] as [string, string, number]),
      ...Object.entries(r.maintenance.openByPriority).map(([k, v]) => ['Open by priority', k, v] as [string, string, number]),
      ...Object.entries(r.maintenance.byCategory).map(([k, v]) => ['Maintenance category', k, v] as [string, string, number]),
      ['Maintenance', 'AVG_RESOLUTION_HOURS', r.maintenance.avgResolutionHours],
      ...r.maintenance.trend.map((t) => ['Maintenance created', t.month, t.count] as [string, string, number]),
      ['Notices', 'ACTIVE', r.notices.active],
    ];
    const csv = ['section,metric,value', ...rows.map((row) => row.map(csvCell).join(','))].join('\n');

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="society-report-${r.month}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 500;
    return NextResponse.json({ message: err instanceof ApiError ? err.message : 'Export failed' }, { status });
  }
}
